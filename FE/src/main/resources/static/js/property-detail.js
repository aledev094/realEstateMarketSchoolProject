/* ========================================================
   LANDVISTA - PROPERTY DETAIL SCRIPT
   Interactive features matching Figma Frame #686:1048
   ======================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initHeaderState();
  initActionButtons();
  initTabsNavigation();
  initBookingModal();
  initPhotoGalleryModal();
  initDocumentActions();
  resetListingSeller();
  loadPropertyDetailFromBackend();
});

// 1. Đồng bộ trạng thái Header & Quyền người bán
function initHeaderState() {
  const currentUrl = window.location.href;

  const sellerBtn = document.getElementById('btnRegisterSeller');
  if (sellerBtn) {
    const isLogged = typeof isAuthenticated === 'function' ? isAuthenticated() : !!localStorage.getItem('landvista_currentUser');
    const kycStatus = localStorage.getItem('sellerKycStatus') || (localStorage.getItem('isSeller') === 'true' ? 'APPROVED' : 'NONE');

    if (!isLogged) {
      sellerBtn.className = 'btn-seller';
      sellerBtn.innerText = 'Đăng ký thành người bán';
      sellerBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (typeof requireAuth === 'function') {
          requireAuth(currentUrl);
        } else {
          window.location.href = `login.html?redirect=${encodeURIComponent(currentUrl)}`;
        }
      });
    } else if (kycStatus === 'PENDING') {
      sellerBtn.className = 'btn-seller pending';
      sellerBtn.innerHTML = `
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <circle cx="12" cy="12" r="10"/>
          <polyline points="12 6 12 12 16 14"/>
        </svg>
        <span>Đang chờ duyệt quyền</span>
      `;
      sellerBtn.title = 'Hồ sơ xác thực người bán của bạn đang được ban quản trị xét duyệt.';
      sellerBtn.addEventListener('click', (e) => {
        e.preventDefault();
        alert('⏳ Hồ sơ của bạn đang chờ Admin duyệt quyền người bán.');
      });
    } else if (kycStatus === 'APPROVED' || kycStatus === 'VERIFIED') {
      sellerBtn.className = 'btn-seller verified';
      sellerBtn.innerHTML = `
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        <span>Đăng bài bán đất</span>
      `;
      sellerBtn.title = 'Tài khoản đã có quyền người bán.';
      sellerBtn.addEventListener('click', (e) => {
        e.preventDefault();
        window.location.href = 'post-property.html';
      });
    } else {
      sellerBtn.className = 'btn-seller';
      sellerBtn.innerText = 'Đăng ký thành người bán';
      sellerBtn.addEventListener('click', (e) => {
        e.preventDefault();
        window.location.href = 'seller-verification.html';
      });
    }
  }

  // Nút đăng yêu cầu
  const demandBtn = document.getElementById('btnPostDemand');
  if (demandBtn) {
    demandBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const isLogged = typeof isAuthenticated === 'function' ? isAuthenticated() : !!localStorage.getItem('landvista_currentUser');
      if (!isLogged) {
        if (typeof requireAuth === 'function') {
          requireAuth(currentUrl);
        } else {
          window.location.href = `login.html?redirect=${encodeURIComponent(currentUrl)}`;
        }
        return;
      }
      window.location.href = 'post-demand.html';
    });
  }

  // Avatar click handler
  const avatarBtns = document.querySelectorAll('.user-avatar-btn');
  avatarBtns.forEach(btn => {
    btn.addEventListener('click', function(e) {
      const isLogged = typeof isAuthenticated === 'function' ? isAuthenticated() : !!localStorage.getItem('landvista_currentUser');
      if (!isLogged) {
        e.preventDefault();
        if (typeof requireAuth === 'function') {
          requireAuth(currentUrl);
        } else {
          window.location.href = `login.html?redirect=${encodeURIComponent(currentUrl)}`;
        }
      }
    });
  });
}

// 2. Thao tác Lưu tin & Chia sẻ
function initActionButtons() {
  const btnSave = document.getElementById('btnSaveFavorite');
  if (btnSave) {
    btnSave.addEventListener('click', function () {
      this.classList.toggle('active');
      const isSaved = this.classList.contains('active');
      const label = this.querySelector('.action-label');
      if (isSaved) {
        if (label) label.innerText = 'Đã lưu tin';
        alert('Đã thêm mảnh đất này vào danh sách bài đăng đã lưu!');
      } else {
        if (label) label.innerText = 'Lưu tin';
      }
    });
  }

  const btnShare = document.getElementById('btnShareProperty');
  if (btnShare) {
    btnShare.addEventListener('click', () => {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(window.location.href).then(() => {
          alert('Đã sao chép liên kết chi tiết mảnh đất vào bộ nhớ tạm!\nBạn có thể dán để chia sẻ cho người khác.');
        }).catch(() => {
          prompt('Sao chép đường dẫn bài đăng dưới đây:', window.location.href);
        });
      } else {
        prompt('Sao chép đường dẫn bài đăng dưới đây:', window.location.href);
      }
    });
  }


}

// 3. Cuộn mượt theo các Tab nội dung
function initTabsNavigation() {
  const tabLinks = document.querySelectorAll('.tab-link');
  tabLinks.forEach(tab => {
    tab.addEventListener('click', function () {
      tabLinks.forEach(t => t.classList.remove('active'));
      this.classList.add('active');

      const targetId = this.getAttribute('data-target');
      if (targetId) {
        const el = document.getElementById(targetId);
        if (el) {
          const headerOffset = 90;
          const elementPosition = el.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
          });
        }
      }
    });
  });
}

// 4. Modal đặt lịch hẹn gặp mặt (Booking Service)
function initBookingModal() {
  const modal = document.getElementById('bookingModal');
  const btnOpen = document.getElementById('btnOpenBookingModal');
  const btnClose = document.getElementById('btnCloseBookingModal');
  const btnCancel = document.getElementById('btnCancelBooking');
  const form = document.getElementById('bookingAppointmentForm');

  if (!modal) return;

  function openModal() {
    modal.classList.add('open');
    const dateInput = document.getElementById('bookingDate');
    if (dateInput && !dateInput.value) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      dateInput.value = tomorrow.toISOString().split('T')[0];
    }
  }

  function closeModal() {
    modal.classList.remove('open');
  }

  // Yêu cầu đăng nhập khi bấm đặt lịch hẹn
  btnOpen?.addEventListener('click', (e) => {
    const isLogged = typeof isAuthenticated === 'function' ? isAuthenticated() : !!localStorage.getItem('landvista_currentUser');
    if (!isLogged) {
      e.preventDefault();
      const currentUrl = window.location.href;
      if (typeof requireAuth === 'function') {
        requireAuth(currentUrl);
      } else {
        window.location.href = `login.html?redirect=${encodeURIComponent(currentUrl)}`;
      }
      return;
    }
    openModal();
  });

  // Yêu cầu đăng nhập khi bấm xem liên hệ người bán
  const contactSellerBtn = document.getElementById('btnContactSeller');
  if (contactSellerBtn) {
    contactSellerBtn.addEventListener('click', (e) => {
      const isLogged = typeof isAuthenticated === 'function' ? isAuthenticated() : !!localStorage.getItem('landvista_currentUser');
      if (!isLogged) {
        e.preventDefault();
        const currentUrl = window.location.href;
        if (typeof requireAuth === 'function') {
          requireAuth(currentUrl);
        } else {
          window.location.href = `login.html?redirect=${encodeURIComponent(currentUrl)}`;
        }
      }
    });
  }
  btnClose?.addEventListener('click', closeModal);
  btnCancel?.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const date = document.getElementById('bookingDate')?.value;
    const time = document.getElementById('bookingTime')?.value;
    const purpose = document.getElementById('bookingPurpose')?.value;
    const note = document.getElementById('bookingNote')?.value;

    if (!date || !time) {
      alert('Vui lòng chọn ngày và giờ hẹn!');
      return;
    }

    const currentPropertyTitle = document.querySelector('.property-main-title')?.textContent.trim() || 'Lô đất 150 m² tại Hòa Xuân, Đà Nẵng';
    const currentPropertyLocation = document.querySelector('.property-location-line span')?.textContent.trim() || 'Hòa Xuân, Cẩm Lệ, Đà Nẵng';

    let user = {};
    try {
      user = (typeof getAuthUser === 'function' ? getAuthUser() : null) || JSON.parse(localStorage.getItem('landvista_currentUser') || '{}');
    } catch (e) {
      user = {};
    }
    const buyerName = user.name || 'Nguyễn Hoàng Minh';
    const nameWords = buyerName.trim().split(' ');
    const initials = nameWords.length >= 2 ? (nameWords[0][0] + nameWords[nameWords.length - 1][0]).toUpperCase() : buyerName.slice(0, 2).toUpperCase();

    // 1. Lưu vào danh sách cuộc hẹn của tài khoản
    let appointments = [];
    try {
      appointments = JSON.parse(localStorage.getItem('landvista_appointments') || '[]');
    } catch (err) {
      appointments = [];
    }

    const newAppointment = {
      id: 'apt_' + Date.now(),
      propertyTitle: currentPropertyTitle,
      sellerName: listingSeller?.fullName || '',
      sellerAccountId: listingSeller?.accountId,
      sellerProfileId: listingSeller?.id,
      date: date,
      time: time,
      purpose: purpose,
      note: note,
      status: 'PENDING',
      createdAt: new Date().toISOString()
    };
    appointments.unshift(newAppointment);
    localStorage.setItem('landvista_appointments', JSON.stringify(appointments));

    // 2. Tạo thông báo lịch hẹn chuẩn (matching hình ảnh thông báo)
    let notifications = [];
    try {
      notifications = JSON.parse(localStorage.getItem('landvista_notifications') || '[]');
    } catch (err) {
      notifications = [];
    }

    const appointmentNotif = {
      id: 'notif_apt_' + Date.now(),
      type: 'APPOINTMENT',
      title: 'Thông báo lịch hẹn',
      subtitle: 'Người mua muốn hẹn lịch xem bất động sản',
      senderName: buyerName,
      senderInitials: initials,
      propertyTitle: currentPropertyTitle,
      propertyLocation: currentPropertyLocation,
      appointmentTime: `${time}, ${date}`,
      purpose: purpose,
      note: note,
      status: 'PENDING',
      time: '5 phút trước',
      timestamp: Date.now(),
      unread: true
    };
    notifications.unshift(appointmentNotif);
    localStorage.setItem('landvista_notifications', JSON.stringify(notifications));

    closeModal();
    if (typeof syncHeaderGlobalUI === 'function') syncHeaderGlobalUI();

    alert(
      '🎉 GỬI YÊU CẦU GẶP MẶT THÀNH CÔNG!\n\n' +
      `• Người gửi: ${buyerName}\n` +
      `• Mảnh đất: ${currentPropertyTitle}\n` +
      `• Thời gian: ${time} ngày ${date}\n` +
      `• Mục đích: ${purpose}\n\n` +
      'Yêu cầu hẹn gặp mặt đã được gửi tới chủ bài đăng và lưu vào chuông thông báo!'
    );
  });
}

// Media is derived from the current listing, never a fixed sample album.
let propertyPhotos = [];
let activePhotoIndex = 0;
let mediaRenderVersion = 0;
let viewerObjectUrl = null;

function initPhotoGalleryModal() {
  const dialog = document.getElementById('propertyMediaDialog');
  if (!dialog) return;
  document.getElementById('closeMediaDialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    document.getElementById('mediaDialogContent').replaceChildren();
    if (viewerObjectUrl) { PropertyMedia.release(viewerObjectUrl); viewerObjectUrl = null; }
  });
  document.getElementById('previousPropertyPhoto').addEventListener('click', () => showPropertyPhoto(activePhotoIndex - 1));
  document.getElementById('nextPropertyPhoto').addEventListener('click', () => showPropertyPhoto(activePhotoIndex + 1));
  dialog.addEventListener('keydown', event => {
    if (document.getElementById('galleryControls').hidden) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); showPropertyPhoto(activePhotoIndex - 1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); showPropertyPhoto(activePhotoIndex + 1); }
  });
  if (!new URLSearchParams(location.search).get('id')) {
    renderPropertyMedia({images: [...document.querySelectorAll('.gallery-grid img')].map(img => ({imageUrl:img.getAttribute('src')}))});
  }
}

function showPropertyPhoto(index) {
  if (!propertyPhotos.length) return;
  activePhotoIndex = (index + propertyPhotos.length) % propertyPhotos.length;
  const image = document.createElement('img');
  image.src = propertyPhotos[activePhotoIndex].url;
  image.alt = propertyPhotos[activePhotoIndex].name || 'Ảnh bất động sản ' + (activePhotoIndex + 1);
  document.getElementById('mediaDialogTitle').textContent = 'Ảnh bất động sản';
  document.getElementById('mediaDialogContent').replaceChildren(image);
  document.getElementById('galleryControls').hidden = false;
  document.getElementById('galleryPhotoPosition').textContent = (activePhotoIndex + 1) + ' / ' + propertyPhotos.length;
  document.getElementById('previousPropertyPhoto').disabled = propertyPhotos.length < 2;
  document.getElementById('nextPropertyPhoto').disabled = propertyPhotos.length < 2;
  const dialog = document.getElementById('propertyMediaDialog');
  if (!dialog.open) dialog.showModal();
}

async function renderPropertyMedia(data) {
  const version = ++mediaRenderVersion;
  const resolved = await Promise.all((data.images || []).map(async item => ({...item, url:await PropertyMedia.resolve(item).catch(() => '')})));
  if (version !== mediaRenderVersion) { resolved.forEach(item => PropertyMedia.release(item.url)); return; }
  propertyPhotos.forEach(item => PropertyMedia.release(item.url));
  propertyPhotos = resolved.filter(item => item.url);
  const grid = document.querySelector('.gallery-grid');
  const main = grid.querySelector('.gallery-main');
  const thumbs = grid.querySelector('.gallery-thumbs');
  const viewAll = document.getElementById('btnViewAllPhotos');
  grid.append(viewAll);
  grid.querySelector('.media-empty')?.remove();
  grid.classList.toggle('single-photo', propertyPhotos.length === 1);
  grid.classList.toggle('two-photos', propertyPhotos.length === 2);
  grid.classList.toggle('no-photos', propertyPhotos.length === 0);
  main.hidden = !propertyPhotos.length;
  thumbs.hidden = propertyPhotos.length < 2;
  viewAll.hidden = !propertyPhotos.length;
  viewAll.textContent = 'Xem ' + propertyPhotos.length + ' ảnh';
  viewAll.onclick = () => showPropertyPhoto(0);
  if (!propertyPhotos.length) {
    const empty = document.createElement('p'); empty.className = 'media-empty';
    empty.textContent = (data.images || []).some(item => item.mediaId || String(item.imageUrl).startsWith('blob:'))
      ? 'Ảnh cũ không còn khả dụng. Người đăng cần tải lại ảnh.' : 'Bài đăng chưa có ảnh.';
    grid.append(empty);
  }
  [main, ...thumbs.querySelectorAll('.gallery-thumb-item')].forEach((tile, index) => {
    const photo = propertyPhotos[index]; tile.hidden = !photo;
    const image = tile.querySelector('img');
    if (!photo) { image.removeAttribute('src'); return; }
    image.src = photo.url; image.alt = photo.name || (data.title || 'Bất động sản') + ' — ảnh ' + (index + 1);
    image.dataset.photoIndex = index; tile.tabIndex = 0; tile.setAttribute('role','button');
    tile.setAttribute('aria-label', 'Xem ảnh ' + (index + 1));
    tile.onclick = () => showPropertyPhoto(index);
    tile.onkeydown = event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); showPropertyPhoto(index); } };
  });
  renderPropertyDocuments(data);
}

function initDocumentActions() { /* Actions are bound to each real attachment when loaded. */ }

function renderPropertyDocuments(data) {
  const documents = data.documents || [];
  const list = document.getElementById('propertyDocumentList');
  list.replaceChildren();
  document.getElementById('documentCount').textContent = documents.length + ' tài liệu';
  const date = data.createdAt ? new Date(data.createdAt) : null;
  document.getElementById('documentUploadedAt').textContent = 'Do người bán cung cấp' + (date && !isNaN(date) ? ' · Đăng ngày ' + date.toLocaleDateString('vi-VN') : '');
  if (!documents.length) {
    const empty = document.createElement('p'); empty.className = 'media-empty'; empty.textContent = 'Bài đăng chưa có tài liệu đính kèm.'; list.append(empty);
  }
  documents.forEach(item => {
    const row = document.createElement('div'); row.className = 'document-item';
    row.innerHTML = '<div class="document-info"><div class="doc-icon-box" aria-hidden="true">▤</div><div><div class="doc-name"></div><div class="doc-meta"></div></div></div><div class="document-actions"><button type="button" class="btn-doc-action view">Xem tài liệu</button><button type="button" class="btn-doc-action download">Tải về</button></div><p class="document-error" role="alert" hidden></p>';
    row.querySelector('.doc-name').textContent = item.name || 'Tài liệu đính kèm';
    row.querySelector('.doc-meta').textContent = (item.contentType === 'application/pdf' ? 'PDF' : (item.contentType || 'image').split('/').pop().toUpperCase()) + ' · ' + PropertyMedia.sizeLabel(item.size || 0);
    for (const action of ['view', 'download']) row.querySelector('.' + action).addEventListener('click', async event => {
      const button = event.currentTarget; button.disabled = true;
      const error = row.querySelector('.document-error'); error.hidden = true;
      try {
        const blob = await PropertyMedia.documentBlob(item);
        if (action === 'download') PropertyMedia.download(blob, item.name);
        else {
          if (viewerObjectUrl) PropertyMedia.release(viewerObjectUrl);
          viewerObjectUrl = PropertyMedia.objectUrl(blob);
          const isPdf = blob.type === 'application/pdf';
          if (!isPdf && !PropertyMedia.IMAGE_TYPES.includes(blob.type)) throw new Error('Không hỗ trợ xem định dạng này.');
          const preview = document.createElement(isPdf ? 'iframe' : 'img');
          preview.src = viewerObjectUrl; preview.title = item.name || 'Tài liệu'; preview.alt = item.name || 'Tài liệu';
          if (isPdf) preview.setAttribute('sandbox','allow-same-origin');
          document.getElementById('mediaDialogTitle').textContent = item.name || 'Tài liệu';
          document.getElementById('mediaDialogContent').replaceChildren(preview);
          document.getElementById('galleryControls').hidden = true;
          document.getElementById('propertyMediaDialog').showModal();
        }
      } catch (err) { error.textContent = err.message; error.hidden = false; }
      finally { button.disabled = false; }
    });
    list.append(row);
  });
}

async function loadPropertyDetailFromBackend() {
  const urlParams = new URLSearchParams(window.location.search);
  const id = urlParams.get('id');
  if (!id) return;

  try {
    let data = null;
    if (typeof apiGetPropertyDetail === 'function') {
      try {
        data = await apiGetPropertyDetail(id);
      } catch (e) {
        data = null;
      }
    }

    // Nếu không có từ backend, tìm trong custom properties đã đăng
    if (!data || !data.id) {
      let customProps = [];
      try {
        customProps = JSON.parse(localStorage.getItem('landvista_custom_properties') || '[]');
      } catch (e) {}
      data = customProps.find(p => p.id === id);
    }

    if (!data || !data.id) { await renderPropertyMedia({images:[],documents:[]}); return; }

    // 1. Tiêu đề chính
    const titleEl = document.querySelector('.property-main-title');
    if (titleEl) titleEl.textContent = data.title;

    // 2. Breadcrumb
    const breadcrumbCurrent = document.querySelector('.breadcrumb-nav .current');
    if (breadcrumbCurrent) breadcrumbCurrent.textContent = data.title;

    // 3. Vị trí
    const locationEl = document.querySelector('.property-location-line span');
    const fullAddress = [data.street, data.ward, data.district, data.city].filter(Boolean).join(', ');
    if (locationEl) locationEl.textContent = fullAddress;

    // 4. Giá bán
    const formattedPrice = typeof formatPriceVND === 'function' ? formatPriceVND(data.price) : data.price;
    const priceEl = document.querySelector('.price-big-number');
    if (priceEl) priceEl.textContent = formattedPrice;

    // 5. Thẻ diện tích & thông số
    const metricCards = document.querySelectorAll('.key-metrics-grid .metric-card');
    if (metricCards.length >= 3) {
      const areaVal = metricCards[0].querySelector('.metric-value');
      if (areaVal) areaVal.textContent = `${data.area} m²`;

      const typeVal = metricCards[1].querySelector('.metric-value');
      if (typeVal) typeVal.textContent = data.propertyType || 'BĐS';

      const frontageVal = metricCards[2].querySelector('.metric-value');
      if (frontageVal) frontageVal.textContent = `${data.frontageWidth} m`;
    }

    // 6. Mô tả chi tiết
    const descEl = document.querySelector('.property-desc-text');
    if (descEl && data.description) {
      descEl.textContent = data.description;
    }

    // Resolve persistent blobs or shared server URLs for this listing.
    await renderPropertyMedia(data);

    // Resolve the listing owner independently of the viewer's logged-in account.
    await renderListingSeller(data);
    const unitPriceEl = document.querySelector('.price-unit-sub');
    if (unitPriceEl && data.area && data.price) {
      const perM2 = (Number(data.price) / Number(data.area) / 1000000).toFixed(1);
      unitPriceEl.textContent = `${perM2} triệu/m² · Có thương lượng`;
    }

    // 9. Cập nhật nút Sửa bài
    const editBtn = document.querySelector('a[href*="edit-property.html"]');
    if (editBtn) {
      editBtn.href = `edit-property.html?id=${data.id}`;
    }

    // 10. Cập nhật thông tin trong Modal đặt lịch hẹn
    const bookingPropInput = document.querySelector('#bookingModal .form-group-booking:nth-child(1) input');
    if (bookingPropInput) {
      bookingPropInput.value = `${data.title} (${data.area} m²)`;
    }
  } catch (err) {
    console.warn('Backend server is starting, using fallback property details.');
  }
}

let listingSeller = null;
function resetListingSeller(message = 'Đang tải người bán…') {
  document.querySelectorAll('.seller-profile-box a, #btnContactSeller').forEach(link => { link.removeAttribute('href'); link.setAttribute('aria-disabled','true'); });
  const name = document.querySelector('.seller-name a');if(name)name.textContent=message;
  const img=document.querySelector('.seller-avatar-img');if(img){img.src=accountAvatarUrl(null);img.alt='Ảnh đại diện người bán';}
  document.querySelectorAll('.seller-activity-line,.seller-stats-pills,.seller-verified-tag').forEach(el=>el.hidden=true);
}
async function renderListingSeller(data) {
  try {
    listingSeller = await resolveSellerProfile(data);
    const name=document.querySelector('.seller-name a');if(name)name.textContent=listingSeller.fullName || 'Người bán';
    const image=document.querySelector('.seller-avatar-img');if(image){image.src=accountAvatarUrl({avatar:listingSeller.avatarUrl});image.alt=listingSeller.fullName||'Người bán';image.onerror=()=>{image.onerror=null;image.src=accountAvatarUrl(null);};}
    document.querySelectorAll('.seller-profile-box a, #btnContactSeller').forEach(link=>{link.href=sellerProfileLink(listingSeller,data.id);link.removeAttribute('aria-disabled');});
    const role=document.querySelector('.seller-role');if(role)role.textContent=['Người bán',data.district||data.city].filter(Boolean).join(' · ');
    const verified=document.querySelector('.seller-verified-tag');if(verified)verified.hidden=!['VERIFIED','APPROVED'].includes(listingSeller.kycStatus);
    const sellerInput=document.querySelectorAll('#bookingModal input[disabled]')[1];if(sellerInput)sellerInput.value=listingSeller.fullName||'';
  }catch(error){listingSeller=null;resetListingSeller('Không tải được thông tin người bán');}
}
