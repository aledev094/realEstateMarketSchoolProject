/* ========================================================
   LANDVISTA - ANOTHER USER PROFILE SCRIPT
   Interactive features matching Figma Frame #678:2
   ======================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initHeaderState();
  loadViewedSeller();
});

function maskPhone(phone) {
  if (!phone) return 'Chưa cập nhật số điện thoại';
  const clean = phone.trim();
  if (clean.length < 7) return clean;
  return clean.substring(0, 4) + ' *** *** (Đã ẩn)';
}

function initContactRequest() {
  const button = document.getElementById('btnRequestContact'),
        phone = document.getElementById('userProfilePhoneText'),
        btnText = document.getElementById('btnRequestContactText');
  if (!button || !phone) return;
  if (!viewedSeller || !viewedSeller.phone) {
    phone.textContent = 'Chưa cập nhật số điện thoại';
    button.disabled = true;
    if (btnText) btnText.textContent = 'Chưa có số';
    return;
  }

  const currentUser = typeof getAuthUser === 'function' ? getAuthUser() : null;
  const isSelf = currentUser && (currentUser.id === viewedSeller.accountId || currentUser.profileId === viewedSeller.id);

  if (isSelf) {
    phone.textContent = viewedSeller.phone;
    button.disabled = false;
    if (btnText) btnText.textContent = 'Gọi người bán';
    button.onclick = () => {
      location.href = 'tel:' + viewedSeller.phone.replace(/[^+0-9]/g, '');
    };
    return;
  }

  let isRevealed = false;
  phone.textContent = maskPhone(viewedSeller.phone);
  button.disabled = false;
  if (btnText) btnText.textContent = 'Hiện số điện thoại';
  button.title = 'Bấm để xem số điện thoại người bán';

  button.onclick = () => {
    if (typeof isAuthenticated === 'function' && !isAuthenticated()) {
      if (confirm('Vui lòng đăng nhập để xem số điện thoại người bán. Bạn có muốn đăng nhập ngay?')) {
        if (typeof requireAuth === 'function') {
          requireAuth(window.location.href);
        } else {
          location.href = 'login.html?redirect=' + encodeURIComponent(window.location.href);
        }
      }
      return;
    }

    if (!isRevealed) {
      isRevealed = true;
      phone.textContent = viewedSeller.phone;
      if (btnText) btnText.textContent = 'Gọi: ' + viewedSeller.phone;
      button.title = 'Bấm để gọi người bán';
    } else {
      location.href = 'tel:' + viewedSeller.phone.replace(/[^+0-9]/g, '');
    }
  };
}

// 1. Đồng bộ trạng thái Header
function initHeaderState() {
  const sellerBtn = document.getElementById('btnRegisterSeller');
  if (sellerBtn) {
    const kycStatus = localStorage.getItem('sellerKycStatus') || (localStorage.getItem('isSeller') === 'true' ? 'APPROVED' : 'NONE');

    if (kycStatus === 'PENDING') {
      sellerBtn.className = 'btn-seller pending';
      sellerBtn.innerHTML = `
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <circle cx="12" cy="12" r="10"/>
          <polyline points="12 6 12 12 16 14"/>
        </svg>
        <span>Đang chờ duyệt quyền</span>
      `;
      sellerBtn.title = 'Hồ sơ xác thực người bán của bạn đang được ban quản trị xét duyệt.';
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

  const demandBtn = document.getElementById('btnPostDemand');
  if (demandBtn) {
    demandBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'post-demand.html';
    });
  }
}

// 2. Bộ lọc danh sách bài đăng
function initListingsFilter() {
  const filterBtns = document.querySelectorAll('.listing-filter-pill');
  const items = document.querySelectorAll('.seller-property-item');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', function () {
      filterBtns.forEach(b => b.classList.remove('active'));
      this.classList.add('active');

      const filter = this.getAttribute('data-filter');
      items.forEach(item => {
        const status = item.getAttribute('data-status');
        if (filter === 'all' || status === filter) {
          item.style.display = 'flex';
        } else {
          item.style.display = 'none';
        }
      });
    });
  });
}

// 3. Modal Đặt lịch hẹn gặp mặt với chủ đất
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

  btnOpen?.addEventListener('click', openModal);
  btnClose?.addEventListener('click', closeModal);
  btnCancel?.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (typeof isAuthenticated === 'function' && !isAuthenticated()) {
      requireAuth(window.location.href);
      return;
    }
    const date = document.getElementById('bookingDate')?.value;
    const time = document.getElementById('bookingTime')?.value;
    const purpose = document.getElementById('bookingPurpose')?.value || '';
    const note = document.getElementById('bookingNote')?.value || '';

    if (!date || !time) {
      alert('Vui lòng chọn ngày và giờ hẹn!');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const appointmentTime = `${date}T${time}:00`;
      const firstProp = Array.isArray(window.__viewedSellerListings) && window.__viewedSellerListings[0]
        ? window.__viewedSellerListings[0].id : null;
      await workflowRequest('booking', 'bookings', {
        method: 'POST',
        body: JSON.stringify({
          propertyId: firstProp,
          sellerProfileId: viewedSeller.id,
          appointmentTime,
          meetingLocation: purpose || 'Thỏa thuận với người bán',
          notes: note,
          clientRequestId: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : ('req-' + Date.now())
        })
      });
      localStorage.setItem('landvista_booking_update', Date.now().toString());
      window.dispatchEvent(new Event('booking-changed'));
      closeModal();
      alert(
        'GỬI YÊU CẦU GẶP MẶT THÀNH CÔNG!\n\n' +
        `• Người nhận: ${viewedSeller.fullName}\n` +
        `• Thời gian: ${time} ngày ${date}\n` +
        `• Mục đích: ${purpose}\n\n` +
        'Yêu cầu đã được lưu lên hệ thống. Chủ đất sẽ nhận thông báo và phản hồi sớm nhất.'
      );
    } catch (err) {
      alert('Không thể gửi lịch hẹn: ' + (err.message || 'Vui lòng thử lại.'));
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

function maskEmail(email) {
  if (!email) return 'Chưa cập nhật email';
  const parts = String(email).split('@');
  if (parts.length !== 2) return email;
  const local = parts[0];
  return (local.length <= 3 ? local.charAt(0) + '***' : local.substring(0, 3) + '***') + '@' + parts[1];
}

function initReviewFeature() {
  const btnOpen = document.getElementById('btnOpenReviewModal');
  const modal = document.getElementById('reviewModal');
  const form = document.getElementById('createReviewForm');
  if (!btnOpen || !viewedSeller) return;

  btnOpen.removeAttribute('onclick');
  btnOpen.onclick = async () => {
    if (typeof isAuthenticated === 'function' && !isAuthenticated()) {
      requireAuth(window.location.href);
      return;
    }
    const me = typeof getAuthUser === 'function' ? getAuthUser() : null;
    if (!me?.profileId) {
      alert('Vui lòng đăng nhập lại để gửi đánh giá.');
      return;
    }
    if (me.profileId === viewedSeller.id) {
      alert('Bạn không thể tự đánh giá chính mình.');
      return;
    }
    try {
      const check = await workflowRequest('booking',
        `bookings/can-review?reviewerProfileId=${encodeURIComponent(me.profileId)}&targetProfileId=${encodeURIComponent(viewedSeller.id)}`);
      if (!check?.canReview) {
        if (typeof openReviewWarningModal === 'function') openReviewWarningModal();
        else alert(check?.reason || 'Bạn chỉ được đánh giá sau khi có lịch hẹn gặp được xác nhận hoặc hoàn tất với người bán này.');
        return;
      }
      if (modal) {
        modal.classList.add('open');
        modal.style.display = 'flex';
      }
    } catch (err) {
      alert('Không kiểm tra được điều kiện đánh giá: ' + err.message);
    }
  };

  if (modal) {
    modal.querySelectorAll('.modal-close-btn, [data-close-review], #btnCancelReview').forEach(b => {
      b.onclick = () => { modal.classList.remove('open'); modal.style.display = 'none'; };
    });
  }

  if (form && !form.dataset.boundReal) {
    form.dataset.boundReal = 'true';
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const ratingEl = form.querySelector('input[name="rating"]:checked, select[name="rating"], #reviewRating');
      const commentEl = form.querySelector('textarea, #reviewComment');
      const rating = Number(ratingEl?.value || 5);
      const comment = commentEl?.value?.trim() || '';
      if (!comment) { alert('Vui lòng nhập nhận xét.'); return; }
      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        await workflowRequest('profile', 'reviews', {
          method: 'POST',
          body: JSON.stringify({
            targetProfileId: viewedSeller.id,
            rating,
            comment
          })
        });
        alert('Cảm ơn bạn đã gửi đánh giá!');
        form.reset();
        if (modal) { modal.classList.remove('open'); modal.style.display = 'none'; }
        await loadSellerReviews();
      } catch (err) {
        alert('Chưa gửi được đánh giá: ' + err.message);
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }
}


let viewedSeller = null;
const sellerText = value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function loadViewedSeller() {
 const body=document.querySelector('.profile-info-body'),list=document.querySelector('.listings-stack'),reviews=document.getElementById('reviewsContainer');
 if(body)body.hidden=true;
 document.querySelector('.profile-user-name').textContent='Đang tải hồ sơ…';
 document.querySelector('.profile-user-role').textContent='';
 document.querySelector('.profile-avatar-large').src=accountAvatarUrl(null);
 document.querySelectorAll('.profile-contacts-row span').forEach(el=>el.textContent='');
 document.querySelectorAll('.profile-verified-badge-icon,.ribbon-status-tag').forEach(el=>el.hidden=true);
 document.querySelectorAll('.section-count-badge').forEach(el=>el.textContent='');
 document.querySelector('.rating-score-num').textContent='—';
 document.querySelector('.rating-stars-row').textContent='';
 document.querySelector('.rating-count-sub').textContent='';
 const ratingSummary=document.querySelector('#reviewsContainer').closest('.section-card').querySelector('.section-header-row > div');if(ratingSummary)ratingSummary.textContent='';
 if(list)list.textContent='Đang tải bài đăng…';if(reviews)reviews.textContent='Đang tải đánh giá…';
 document.querySelectorAll('#btnRequestContact,#btnOpenBookingModal').forEach(button=>button.disabled=true);
 try {
  const params=new URLSearchParams(location.search);
  const accountId=params.get('accountId');const profileId=params.get('profileId')||params.get('id');
  viewedSeller=await resolveSellerProfile({accountId,profileId});
  const name=viewedSeller.fullName||'Người bán';
  document.title='Hồ sơ người bán: '+name+' - LandVista';
  const heading=document.querySelector('.profile-user-name');heading.replaceChildren(document.createTextNode(name));
  document.querySelector('.breadcrumb-nav .current').textContent=name;
  const image=document.querySelector('.profile-avatar-large');image.src=accountAvatarUrl({avatar:viewedSeller.avatarUrl});image.alt=name;image.onerror=()=>{image.onerror=null;image.src=accountAvatarUrl(null);};
  document.querySelector('.profile-user-role').textContent=viewedSeller.bio||'Hồ sơ người bán';
  const contacts=document.querySelectorAll('.profile-contacts-row .contact-pill-item span');
  const me = typeof getAuthUser === 'function' ? getAuthUser() : null;
  const isSelfViewer = me && (me.id === viewedSeller.accountId || me.profileId === viewedSeller.id);
  if(contacts[0])contacts[0].textContent=isSelfViewer?(viewedSeller.email||'Chưa cập nhật email'):maskEmail(viewedSeller.email);
  if(contacts[2])contacts[2].textContent=viewedSeller.createdAt?'Tham gia từ '+new Date(viewedSeller.createdAt).toLocaleDateString('vi-VN'):'Chưa cập nhật ngày tham gia';
  const verified=['VERIFIED','APPROVED'].includes(viewedSeller.kycStatus);
  document.querySelector('.profile-user-role').textContent=viewedSeller.bio||(verified?'Hồ sơ người bán':viewedSeller.kycStatus==='PENDING'?'Đang chờ xác minh người bán':'Hồ sơ người dùng');
  const badge=document.querySelector('.profile-verified-badge-icon');if(badge)badge.hidden=!verified;
  const ribbon=document.querySelector('.ribbon-status-tag');if(ribbon){ribbon.hidden=!verified;}
  const ribbonTitle=document.querySelector('.ribbon-badge-tag');if(ribbonTitle)ribbonTitle.textContent=verified?'Người bán đã xác minh':'Hồ sơ người dùng';
  const bookingInput=document.querySelector('#bookingAppointmentForm input[disabled]');if(bookingInput)bookingInput.value=name;
  const reviewTitle=document.querySelector('#reviewModal .modal-title');if(reviewTitle)reviewTitle.textContent='Viết đánh giá cho '+name;
  if(body)body.hidden=false;
  document.querySelector('#btnOpenBookingModal').disabled=false;
  initContactRequest();initBookingModal();initReviewFeature();
  await Promise.all([loadSellerListings(),loadSellerReviews()]);
 }catch(error){
  const heading=document.querySelector('.profile-user-name');if(heading)heading.textContent='Không tải được hồ sơ';
  if(body)body.hidden=false;
  if(list)list.textContent=error.message;
  if(reviews)reviews.textContent='Không có dữ liệu người bán để hiển thị.';
  document.querySelectorAll('.profile-contacts-row span').forEach(el=>el.textContent='');
  const image=document.querySelector('.profile-avatar-large');if(image)image.src=accountAvatarUrl(null);
  document.querySelector('.breadcrumb-nav .current').textContent='Không tìm thấy hồ sơ';
 }
}
async function loadSellerListings(){
 const list=document.querySelector('.listings-stack');
 try{
  const properties=await accountListings(viewedSeller);
  window.__viewedSellerListings = properties;
  list.replaceChildren();
  const badge=document.querySelector('.section-count-badge');if(badge)badge.textContent=properties.filter(p=>p.status!=='SOLD').length+' tin đang bán';
  for(const p of properties){
   const article=document.createElement('article');article.className='seller-property-item';article.dataset.status=p.status==='SOLD'?'sold':'active';
   article.innerHTML='<img class="seller-prop-thumb"><div class="seller-prop-info"><span class="seller-prop-tag"></span><h3 class="seller-prop-title"></h3><div class="seller-prop-meta"></div><div class="seller-prop-price"></div><a>Xem chi tiết →</a></div>';
   const image=article.querySelector('img');image.src=p.images?.[0]?.imageUrl||'';image.alt=p.title;image.hidden=!image.getAttribute('src');
   article.querySelector('h3').textContent=p.title;article.querySelector('.seller-prop-tag').textContent=p.propertyType||'Bất động sản';article.querySelector('.seller-prop-meta').textContent=[p.street,p.ward,p.district,p.city].filter(Boolean).join(', ');
   article.querySelector('.seller-prop-price').textContent=typeof formatPriceVND==='function'?formatPriceVND(p.price):Number(p.price).toLocaleString('vi-VN')+' đồng';
   article.querySelector('a').href='property-detail.html?id='+encodeURIComponent(p.id);list.append(article);
  }
  if(!properties.length)list.textContent='Người bán chưa có bài đăng công khai.';
  initListingsFilter();
 }catch(error){list.textContent='Không tải được danh sách bài đăng. Vui lòng thử lại.';}
}
async function loadSellerReviews(){
 const container=document.getElementById('reviewsContainer');
 try{
  const reviews=await workflowRequest('profile','reviews/target/'+encodeURIComponent(viewedSeller.id));
  container.replaceChildren();
  const reviewStats=accountReviewSummary(reviews);const average=reviewStats.average;
  document.querySelector('.rating-score-num').textContent=average===null?'—':average.toFixed(1);
  document.querySelector('.rating-stars-row').textContent=average===null?'Chưa có đánh giá':'★'.repeat(Math.round(average));
  document.querySelector('.rating-count-sub').textContent=reviews.length+' lượt đánh giá';
  const section=container.closest('.section-card');const summary=section.querySelector('.section-header-row > div');if(summary)summary.textContent=average===null?'':'★ '+average.toFixed(1)+' / 5.0';section.querySelector('.section-count-badge').textContent=reviews.length+' nhận xét';
  const reviewers = await Promise.all(reviews.map(async r => {
   try { return await workflowRequest('profile', 'profiles/' + encodeURIComponent(r.reviewerProfileId)); }
   catch (_) { return null; }
  }));
  for(let i=0;i<reviews.length;i++){
   const review=reviews[i], reviewer=reviewers[i];
   const item=document.createElement('div');item.className='review-item-card';
   const meta=document.createElement('div');meta.style='display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:13px;';
   const who=document.createElement('strong');who.textContent=reviewer?.fullName||'Người dùng LandVista';
   const stars=document.createElement('span');stars.style='color:#f59e0b;font-weight:700;';stars.textContent='★'.repeat(Math.max(1,Math.min(5,Number(review.rating||5))))+' ('+(review.rating||5)+'/5)';
   meta.append(who,stars);
   const text=document.createElement('p');text.className='review-comment-text';text.textContent=review.comment||'';
   const date=document.createElement('small');date.style='color:#94a3b8;font-size:11px;';date.textContent=review.createdAt?new Date(review.createdAt).toLocaleDateString('vi-VN'):'';
   item.append(meta,text,date);container.append(item);
  }
  if(!reviews.length)container.textContent='Chưa có đánh giá cho người bán này.';
 }catch(error){container.textContent='Không tải được đánh giá.';document.querySelector('.rating-score-num').textContent='—';document.querySelector('.rating-count-sub').textContent='Chưa tải được đánh giá';}
}
