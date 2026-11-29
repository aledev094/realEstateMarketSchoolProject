/* ========================================================
   LANDVISTA - PROPERTY DETAIL SCRIPT
   Interactive features matching Figma Frame #686:1048
   ======================================================== */

let currentPropertyId = null;
let currentPropertyTitle = '';
let propertyForEditing = null;
let editAccessRevision = 0;

async function updatePropertyEditAction() {
  const revision = ++editAccessRevision;
  const button = document.getElementById('btnEditProperty');
  if (!button) return;
  button.hidden = true;
  button.removeAttribute('href');
  const property = propertyForEditing;
  if (!property || typeof canEditProperty !== 'function') return;
  const allowed = await canEditProperty(property);
  if (revision !== editAccessRevision || !allowed) return;
  button.href = 'edit-property.html?id=' + encodeURIComponent(property.id);
  button.hidden = false;
}

window.addEventListener('account-refreshed', updatePropertyEditAction);
window.addEventListener('storage', event => {
  if (!event.key || ['landvista_token', 'landvista_currentUser'].includes(event.key)) updatePropertyEditAction();
});
window.addEventListener('focus', updatePropertyEditAction);

document.addEventListener('DOMContentLoaded', () => {
  initHeaderState();
  initActionButtons();
  initTabsNavigation();
  initBookingModal();
  initPhotoGalleryModal();
  initDocumentActions();
  resetListingSeller();
  const editButton = document.getElementById('btnEditProperty');
  if (editButton) editButton.addEventListener('click', async event => {
    event.preventDefault();
    await updatePropertyEditAction();
    if (!editButton.hidden && editButton.hasAttribute('href')) window.location.href = editButton.href;
  });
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

// 2. Thao tác Lưu tin (API thật), Chia sẻ & Tố cáo
function initActionButtons() {
  const btnSave = document.getElementById('btnSaveFavorite');
  const propId = new URLSearchParams(window.location.search).get('id');

  async function syncSaveButtonState() {
    if (!btnSave || !propId || typeof isAuthenticated !== 'function' || !isAuthenticated()) return;
    const user = getAuthUser();
    if (!user?.profileId) return;
    try {
      const saved = await workflowRequest('profile', 'saved-properties/profile/' + encodeURIComponent(user.profileId));
      const isSaved = Array.isArray(saved) && saved.some(s => s.propertyId === propId);
      btnSave.classList.toggle('active', isSaved);
      const label = btnSave.querySelector('.action-label');
      if (label) label.innerText = isSaved ? 'Đã lưu tin' : 'Lưu tin';
    } catch (_) {}
  }

  if (btnSave) {
    syncSaveButtonState();
    btnSave.addEventListener('click', async function () {
      if (typeof isAuthenticated === 'function' && !isAuthenticated()) {
        requireAuth(window.location.href);
        return;
      }
      if (!propId) return;
      const user = getAuthUser();
      const wasSaved = this.classList.contains('active');
      this.disabled = true;
      try {
        if (wasSaved) {
          await workflowRequest('profile', `saved-properties?propertyId=${encodeURIComponent(propId)}`, { method: 'DELETE' });
          this.classList.remove('active');
          const label = this.querySelector('.action-label');
          if (label) label.innerText = 'Lưu tin';
        } else {
          await workflowRequest('profile', 'saved-properties', {
            method: 'POST',
            body: JSON.stringify({ profileId: user?.profileId || user?.id, propertyId: propId })
          });
          this.classList.add('active');
          const label = this.querySelector('.action-label');
          if (label) label.innerText = 'Đã lưu tin';
        }
      } catch (err) {
        alert('Không thể cập nhật trạng thái lưu tin: ' + (err.message || 'Lỗi máy chủ'));
      } finally {
        this.disabled = false;
      }
    });
  }

  // Nút tố cáo bài đăng
  document.querySelectorAll('.report-link').forEach(link => {
    link.addEventListener('click', async e => {
      e.preventDefault();
      if (typeof isAuthenticated === 'function' && !isAuthenticated()) {
        requireAuth(window.location.href);
        return;
      }
      if (!propId) return;
      const reason = prompt('Nhập lý do tố cáo bài đăng này (VD: Thông tin sai sự thật, lừa đảo, ảnh giả...):');
      if (!reason || !reason.trim()) return;
      try {
        await workflowRequest('profile', 'reports', {
          method: 'POST',
          body: JSON.stringify({
            reportedEntityId: propId,
            reportType: 'PROPERTY',
            reason: reason.trim()
          })
        });
        alert('Đã gửi báo cáo tố cáo thành công! Ban quản trị sẽ xem xét và xử lý sớm.');
      } catch (err) {
        alert('Không thể gửi báo cáo: ' + (err.message || 'Lỗi máy chủ'));
      }
    });
  });

  if (propId) initPropertyComments(propId);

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
  initSharedBooking({triggerId:'btnOpenBookingModal',getContext:()=>({kind:'property',id:currentPropertyId})});
  document.getElementById('btnContactSeller')?.addEventListener('click',event=>{
    if(!getAuthUser()){event.preventDefault();requireAuth(location.href);}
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
  let id = urlParams.get('id');

  try {
    let data = null;

    // 1. Tìm trong custom properties trước nếu có ID hoặc nếu không có ID trên URL
    let customProps = [];
    try {
      customProps = JSON.parse(localStorage.getItem('landvista_custom_properties') || '[]');
    } catch (e) {}

    if (id) {
      if (typeof apiGetPropertyDetail === 'function') {
        try {
          data = await apiGetPropertyDetail(id);
        } catch (e) {
          data = null;
        }
      }
      if (!data || !data.id) {
        data = customProps.find(p => p.id === id);
      }
    } else {
      // Nếu không truyền ID trên URL, tự động nạp bài đăng mới nhất của người dùng hoặc trên hệ thống
      if (customProps.length > 0) {
        data = customProps[0];
        id = data.id;
      } else if (typeof apiGetProperties === 'function') {
        try {
          const res = await apiGetProperties(0, 1);
          if (res?.content && res.content.length > 0) {
            data = res.content[0];
            id = data.id;
          }
        } catch (_) {}
      }
    }

    if (!data || !data.id) { await renderPropertyMedia({images:[],documents:[]}); return; }

    currentPropertyId = data.id;
    currentPropertyTitle = data.title || '';
    propertyForEditing = data;
    updatePropertyEditAction();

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
    const descEl = document.querySelector('.property-desc-text, .description-text');
    if (descEl && data.description) {
      descEl.textContent = data.description;
    }

    // 7. Cập nhật bảng thông số chi tiết (Specs table)
    const specsVals = document.querySelectorAll('.specs-table td.val');
    if (specsVals.length >= 4) {
      if (specsVals[0]) specsVals[0].textContent = data.propertyType || 'Đất thổ cư';
      if (specsVals[1]) specsVals[1].textContent = data.legalStatus || 'Sổ hồng riêng';
      if (specsVals[2]) specsVals[2].textContent = `${data.frontageWidth || 0} m × ${data.area ? (data.area / (data.frontageWidth || 1)).toFixed(1) : 0} m`;
      if (specsVals[3]) specsVals[3].textContent = data.direction || 'Đông Nam';
    }

    // 8. Tải bất động sản tương tự trong cùng khu vực
    loadRelatedProperties(data);

    // Resolve persistent blobs or shared server URLs for this listing.
    await renderPropertyMedia(data);

    // Resolve the listing owner independently of the viewer's logged-in account.
    await renderListingSeller(data);
    const unitPriceEl = document.querySelector('.price-unit-sub');
    if (unitPriceEl && data.area && data.price) {
      const perM2 = (Number(data.price) / Number(data.area) / 1000000).toFixed(1);
      unitPriceEl.textContent = `${perM2} triệu/m² · Có thương lượng`;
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
    let resolved = null;
    try {
      resolved = await resolveSellerProfile(data);
    } catch (_) {}

    let currentUser = null;
    try {
      currentUser = (typeof getAuthUser === 'function' ? getAuthUser() : null) || JSON.parse(localStorage.getItem('landvista_currentUser') || '{}');
    } catch (_) {}

    const isAuthor = Boolean(currentUser && (
      (data.sellerAccountId && currentUser.id === data.sellerAccountId) ||
      (data.profileId && currentUser.profileId === data.profileId) ||
      (data.profileId && currentUser.id === data.profileId)
    ));

    const sellerFullName = data.sellerName || (isAuthor && currentUser?.name) || resolved?.fullName || 'Nguyễn Văn An (Môi Giới Thủ Đức)';
    const sellerPhone = data.sellerPhone || (isAuthor && (currentUser?.phone || currentUser?.phoneNumber)) || resolved?.phone || '0902 000 002';
    const sellerEmail = data.sellerEmail || (isAuthor && currentUser?.email) || resolved?.email || 'minhanh.nguyen@gmail.com';
    const sellerAvatar = resolved?.avatarUrl || (sellerFullName.includes('An') ? 'pictures/profile/user-avatar.png' : 'pictures/profile/user-avatar.png');

    listingSeller = {
      id: resolved?.id || data.profileId || (isAuthor ? currentUser.profileId : 'prof-seller-01'),
      accountId: resolved?.accountId || data.sellerAccountId || (isAuthor ? currentUser.id : 'acc-seller-01'),
      fullName: sellerFullName,
      phone: sellerPhone,
      email: sellerEmail,
      avatarUrl: sellerAvatar,
      kycStatus: resolved?.kycStatus || 'VERIFIED'
    };

    const nameEl = document.querySelector('.seller-name a');
    if (nameEl) nameEl.textContent = sellerFullName;

    const imgEl = document.querySelector('.seller-avatar-img');
    if (imgEl) {
      imgEl.src = sellerAvatar;
      imgEl.alt = sellerFullName;
    }

    const roleEl = document.querySelector('.seller-role');
    if (roleEl) roleEl.textContent = ['Chủ bài đăng', data.district || data.city || 'Thủ Đức'].filter(Boolean).join(' · ');

    const profileUrl = sellerProfileLink(listingSeller, data.id);
    document.querySelectorAll('.seller-profile-box a').forEach(link => {
      link.href = profileUrl;
      link.removeAttribute('aria-disabled');
    });

    const btnContact = document.getElementById('btnContactSeller');
    if (btnContact) {
      btnContact.removeAttribute('aria-disabled');
      btnContact.href = profileUrl;
      btnContact.onclick = null;
    }

    const verifiedTag = document.querySelector('.seller-verified-tag');
    if (verifiedTag) verifiedTag.hidden = !['VERIFIED', 'APPROVED'].includes(listingSeller.kycStatus);

    // Cập nhật liên kết Google Maps theo đúng địa chỉ bài đăng
    const fullAddr = [data.street, data.ward, data.district, data.city].filter(Boolean).join(', ');
    if (fullAddr) {
      document.querySelectorAll('a[href*="maps.google.com"]').forEach(a => {
        a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(fullAddr);
      });
    }

    const sellerInput = document.querySelectorAll('#bookingModal input[disabled]')[1];
    if (sellerInput) sellerInput.value = `${sellerFullName} (${sellerPhone})`;
  } catch (error) {
    console.warn('Lỗi khi render người bán:', error);
  }
}

function initPropertyComments(propertyId) {
  const relatedGrid = document.getElementById('relatedPropertiesGrid');
  const anchor = relatedGrid ? relatedGrid.closest('section') || relatedGrid.parentElement : document.querySelector('main');
  if (!anchor || document.getElementById('lvPropertyCommentsSection')) return;

  const section = document.createElement('section');
  section.id = 'lvPropertyCommentsSection';
  section.style.cssText = 'background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:22px;margin:24px 0;';
  section.innerHTML = `
    <h3 style="margin:0 0 12px;font-size:18px;color:#0f172a;">Bình luận &amp; Hỏi đáp về bất động sản</h3>
    <form id="lvCommentForm" style="display:flex;gap:10px;margin-bottom:16px;flex-wrap:wrap;">
      <input type="text" id="lvCommentInput" placeholder="Đặt câu hỏi hoặc để lại bình luận về mảnh đất này..." style="flex:1;min-width:220px;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;">
      <button type="submit" style="background:#059669;color:#fff;border:0;padding:10px 18px;border-radius:8px;font-weight:700;cursor:pointer;">Gửi bình luận</button>
    </form>
    <div id="lvCommentsList" style="display:flex;flex-direction:column;gap:10px;">
      <p style="color:#64748b;font-size:13px;margin:0;">Đang tải bình luận…</p>
    </div>`;
  anchor.parentNode.insertBefore(section, anchor);

  async function loadComments() {
    const listEl = document.getElementById('lvCommentsList');
    if (!listEl) return;
    try {
      const comments = await workflowRequest('property', `properties/${encodeURIComponent(propertyId)}/comments`);
      const arr = Array.isArray(comments) ? comments : [];
      listEl.replaceChildren();
      if (!arr.length) {
        listEl.innerHTML = '<p style="color:#64748b;font-size:13px;margin:0;">Chưa có bình luận nào. Hãy là người đầu tiên đặt câu hỏi!</p>';
        return;
      }
      const authors = await Promise.all(arr.map(async c => {
        try { return await workflowRequest('profile', 'profiles/' + encodeURIComponent(c.profileId)); }
        catch (_) { return null; }
      }));
      arr.forEach((c, idx) => {
        const card = document.createElement('div');
        card.style.cssText = 'padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;';
        const header = document.createElement('div');
        header.style.cssText = 'display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;';
        const name = document.createElement('strong');
        name.textContent = authors[idx]?.fullName || 'Thành viên LandVista';
        const time = document.createElement('span');
        time.style.color = '#94a3b8';
        time.textContent = c.createdAt ? new Date(c.createdAt).toLocaleString('vi-VN') : '';
        header.append(name, time);
        const body = document.createElement('p');
        body.style.cssText = 'margin:0;font-size:13.5px;color:#334155;';
        body.textContent = c.content || '';
        card.append(header, body);
        listEl.append(card);
      });
    } catch (_) {
      listEl.innerHTML = '<p style="color:#64748b;font-size:13px;margin:0;">Chưa tải được bình luận.</p>';
    }
  }

  section.querySelector('#lvCommentForm').addEventListener('submit', async ev => {
    ev.preventDefault();
    if (typeof isAuthenticated === 'function' && !isAuthenticated()) {
      requireAuth(window.location.href);
      return;
    }
    const input = document.getElementById('lvCommentInput');
    const content = input?.value.trim();
    if (!content) return;
    const btn = ev.target.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    try {
      await workflowRequest('property', `properties/${encodeURIComponent(propertyId)}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content })
      });
      input.value = '';
      await loadComments();
    } catch (err) {
      alert('Không thể gửi bình luận: ' + err.message);
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  loadComments();
}

async function loadRelatedProperties(currentProp) {
  const container = document.getElementById('relatedPropertiesGrid');
  if (!container || !currentProp) return;
  const esc = typeof window.lvEscapeHtml === 'function' ? window.lvEscapeHtml : (v => String(v ?? ''));

  try {
    const res = await workflowRequest('property', `properties/filter?city=${encodeURIComponent(currentProp.city || '')}&status=AVAILABLE&page=0&size=4`);
    const list = (res?.content || (Array.isArray(res) ? res : [])).filter(p => p.id !== currentProp.id);

    if (list.length === 0) {
      container.innerHTML = '<p style="color:var(--text-muted); font-size:14px; grid-column:1/-1;">Chưa có thêm bất động sản nào khác trong cùng khu vực này.</p>';
      return;
    }

    container.innerHTML = list.map(p => {
      const thumb = esc((p.images && p.images.length > 0) ? p.images[0].imageUrl : 'pictures/properties/property-1.png');
      const formattedPrice = esc(typeof formatPriceVND === 'function' ? formatPriceVND(p.price) : p.price);
      const safeTitle = esc(p.title);
      const safeCity = esc(p.city || '');
      return `
        <div style="background:#fff; border:1px solid #e2e8f0; border-radius:10px; overflow:hidden; display:flex; flex-direction:column;">
          <a href="property-detail.html?id=${encodeURIComponent(p.id)}" style="height:140px; display:block; overflow:hidden;">
            <img src="${thumb}" alt="${safeTitle}" style="width:100%; height:100%; object-fit:cover;" onerror="this.src='pictures/properties/property-1.png'">
          </a>
          <div style="padding:12px; display:flex; flex-direction:column; flex:1;">
            <div style="color:#059669; font-weight:700; font-size:15px; margin-bottom:4px;">${formattedPrice}</div>
            <h4 style="margin:0 0 6px; font-size:13.5px; line-height:1.4;">
              <a href="property-detail.html?id=${encodeURIComponent(p.id)}" style="color:#0f172a; text-decoration:none;">${safeTitle}</a>
            </h4>
            <div style="font-size:12px; color:#64748b; margin-top:auto;">${Number(p.area || 0)} m² · ${safeCity}</div>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    container.innerHTML = '<p style="color:var(--text-muted); font-size:14px; grid-column:1/-1;">Chưa thể tải bất động sản tương tự lúc này.</p>';
  }
}
