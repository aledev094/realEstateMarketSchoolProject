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

  button.onclick = async () => {
    if (typeof isAuthenticated === 'function' && !isAuthenticated()) {
      if (await LVFeedback.ask('Vui lòng đăng nhập để xem số điện thoại người bán. Bạn có muốn đăng nhập ngay?')) {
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

  if (!modal || !form) return;
  let bookingRetryKey = '', bookingRequestId = '';
  const listingField = document.createElement('div');
  listingField.className = 'form-group';
  const listingLabel = document.createElement('label');
  listingLabel.className = 'form-label';
  listingLabel.htmlFor = 'lvBookingProperty';
  listingLabel.textContent = 'Bất động sản muốn xem *';
  const listingSelect = document.createElement('select');
  listingSelect.id = 'lvBookingProperty';
  listingSelect.className = 'form-textarea';
  listingSelect.required = true;
  listingField.append(listingLabel, listingSelect);
  form.querySelector('.modal-body').insertBefore(listingField, form.querySelector('.modal-body').firstChild);

  function openModal() {
    listingSelect.replaceChildren(new Option('Chọn bất động sản đang bán', ''));
    const listings = (window.__viewedSellerListings || []).filter(p => p.status === 'AVAILABLE' && (!p.expiresAt || new Date(p.expiresAt) > new Date()));
    listings.forEach(p => listingSelect.add(new Option(p.title || p.id, p.id)));
    if (listings.length === 1) listingSelect.value = listings[0].id;
    listingSelect.disabled = !listings.length;
    const submit = form.querySelector('button[type="submit"]');
    if (submit) submit.disabled = !listings.length;
    if (!listings.length) listingSelect.options[0].textContent = 'Không có bài đang bán để đặt lịch';
    modal.classList.add('open');
    const dateInput = document.getElementById('bookingDate');
    if (dateInput) {
      const localDate = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      const today = new Date();
      dateInput.min = localDate(today);
      if (!dateInput.value || dateInput.value < dateInput.min) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate()+1);
        dateInput.value = localDate(tomorrow);
      }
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
      LVFeedback.notify('Vui lòng chọn ngày và giờ hẹn!', 'warning');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const appointmentTime = `${date}T${time}:00`;
      const firstProp = listingSelect.value;
      const available = (window.__viewedSellerListings || []).some(p => p.id === firstProp && p.status === 'AVAILABLE' && (!p.expiresAt || new Date(p.expiresAt) > new Date()));
      if (!available) throw Error('Vui lòng chọn bất động sản còn đang bán.');
      if (!Number.isFinite(new Date(appointmentTime).getTime()) || new Date(appointmentTime) <= new Date()) throw Error('Thời gian hẹn phải ở tương lai.');
      const retryKey = JSON.stringify([getAuthUser()?.id, viewedSeller.id, firstProp, appointmentTime, purpose, note]);
      if (bookingRetryKey !== retryKey || !bookingRequestId) {
        bookingRetryKey = retryKey;
        bookingRequestId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : ('req-' + Date.now() + '-' + Math.random().toString(36).slice(2,10));
      }
      await workflowRequest('booking', 'bookings', {
        method: 'POST',
        body: JSON.stringify({
          propertyId: firstProp,
          sellerProfileId: viewedSeller.id,
          appointmentTime,
          meetingLocation: purpose || 'Thỏa thuận với người bán',
          notes: note,
          requestId: bookingRequestId
        })
      });
      bookingRetryKey = ''; bookingRequestId = '';
      localStorage.setItem('landvista_booking_update', Date.now().toString());
      window.dispatchEvent(new Event('booking-changed'));
      closeModal();
      await LVFeedback.bookingSuccess({ recipient: viewedSeller.fullName, date, time, purpose });
    } catch (err) {
      await LVFeedback.bookingError(err.message || 'Vui lòng thử lại.');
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
      LVFeedback.notify('Vui lòng đăng nhập lại để gửi đánh giá.', 'warning');
      return;
    }
    if (me.profileId === viewedSeller.id) {
      LVFeedback.notify('Bạn không thể tự đánh giá chính mình.', 'error');
      return;
    }
    try {
      const check = await workflowRequest('booking',
        `bookings/can-review?reviewerProfileId=${encodeURIComponent(me.profileId)}&targetProfileId=${encodeURIComponent(viewedSeller.id)}`);
      if (!check?.canReview) {
        if (typeof openReviewWarningModal === 'function') openReviewWarningModal();
        else LVFeedback.notify(check?.reason || 'Bạn chỉ được đánh giá sau khi có lịch hẹn gặp được xác nhận hoặc hoàn tất với người bán này.', 'warning');
        return;
      }
      if (modal) {
        modal.classList.add('open');
        modal.style.display = 'flex';
      }
    } catch (err) {
      LVFeedback.notify('Không kiểm tra được điều kiện đánh giá: ' + err.message, 'info');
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
      if (!comment) { LVFeedback.notify('Vui lòng nhập nhận xét.', 'warning'); return; }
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
        LVFeedback.notify('Cảm ơn bạn đã gửi đánh giá!', 'success');
        form.reset();
        if (modal) { modal.classList.remove('open'); modal.style.display = 'none'; }
        await loadSellerReviews();
      } catch (err) {
        LVFeedback.notify('Chưa gửi được đánh giá: ' + err.message, 'error');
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
   try { return await workflowRequest('profile', 'profiles/public/' + encodeURIComponent(r.reviewerProfileId)); }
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

function lvShowBookingFeedback({
    recipient = '',
    date = '',
    time = '',
    purpose = '',
    error = ''
} = {}) {
    const old = document.getElementById('lvBookingFeedback');
    if (old) {
        if (old.open) old.close();
        old.remove();
    }

    const failed = Boolean(error);
    const dialog = document.createElement('dialog');
    dialog.id = 'lvBookingFeedback';
    dialog.setAttribute('aria-labelledby', 'lvFeedbackTitle');
    dialog.setAttribute('aria-describedby', 'lvFeedbackMessage');

    dialog.innerHTML = `
        <style>
            #lvBookingFeedback {
                position: fixed;
                top: 50%;
                left: 50%;
                right: auto;
                bottom: auto;
                transform: translate(-50%, -50%);
                margin: 0;
                overflow-y: auto;
                border: none;
                border-radius: 20px;
                padding: 30px;
                width: min(460px, calc(100vw - 32px));
                max-height: 90vh;
                box-sizing: border-box;
                color: #0f172a;
                background: #fff;
                font-family: inherit;
                text-align: center;
                box-shadow: 0 24px 80px #0003;
            }
            #lvBookingFeedback::backdrop {
                background: rgba(15,23,42,.55);
                backdrop-filter: blur(3px);
            }
            #lvBookingFeedback .lv-icon {
                display: grid;
                place-items: center;
                width: 68px;
                height: 68px;
                margin: 0 auto 18px;
                border-radius: 50%;
                background: #dcfce7;
                color: #059669;
                font-size: 34px;
                font-weight: 700;
            }
            #lvBookingFeedback h2 {
                font-size: 21px;
                margin: 0 0 10px;
            }
            #lvBookingFeedback p {
                font-size: 13px;
                color: #64748b;
                line-height: 1.6;
            }
            #lvBookingFeedback .lv-details {
                padding: 16px;
                margin: 20px 0;
                background: #f8fafc;
                border: 1px solid #e2e8f0;
                border-radius: 12px;
                text-align: left;
            }
            #lvBookingFeedback .lv-detail {
                padding: 10px 0;
                border-bottom: 1px solid #e2e8f0;
            }
            #lvBookingFeedback .lv-detail:last-child {
                border-bottom: none;
            }
            #lvBookingFeedback .lv-label {
                display: block;
                color: #64748b;
                font-size: 12px;
                margin-bottom: 5px;
            }
            #lvBookingFeedback .lv-value {
                display: block;
                font-size: 14px;
                font-weight: 600;
                overflow-wrap: anywhere;
            }
            #lvBookingFeedback .lv-close {
                width: 100%;
                border: 0;
                border-radius: 10px;
                padding: 13px;
                background: #059669;
                color: #fff;
                font-family: inherit;
                font-weight: 600;
                cursor: pointer;
                margin-top: 14px;
            }
            #lvBookingFeedback .lv-close:hover {
                background: #047857;
            }
            #lvBookingFeedback .lv-close:focus-visible {
                outline: 3px solid #6ee7b7;
                outline-offset: 3px;
            }
        </style>
        <div class="lv-icon"></div>
        <h2 id="lvFeedbackTitle"></h2>
        <p id="lvFeedbackMessage"></p>
        <div class="lv-details"></div>
        <p class="lv-hint"></p>
        <button type="button" class="lv-close">
            \u0110\u00e3 hi\u1ec3u
        </button>
    `;

    const icon = dialog.querySelector('.lv-icon');
    const title = dialog.querySelector('h2');
    const message = dialog.querySelector('#lvFeedbackMessage');
    const details = dialog.querySelector('.lv-details');
    const hint = dialog.querySelector('.lv-hint');

    icon.textContent = failed ? '!' : '\u2713';

    if (failed) {
        icon.style.background = '#fee2e2';
        icon.style.color = '#dc2626';

        title.textContent =
            'Ch\u01b0a g\u1eedi \u0111\u01b0\u1ee3c y\u00eau c\u1ea7u';

        message.textContent = /400|bad request/i.test(error)
            ? 'Vui l\u00f2ng ki\u1ec3m tra ng\u00e0y h\u1eb9n v\u00e0 th\u00f4ng tin \u0111\u00e3 nh\u1eadp.'
            : 'Vui l\u00f2ng ki\u1ec3m tra m\u1ee5c Cu\u1ed9c h\u1eb9n tr\u01b0\u1edbc khi th\u1eed l\u1ea1i.';

        details.hidden = true;
        details.style.display = 'none';
        hint.hidden = true;
        console.warn('Booking feedback:', error);
    } else {
        title.textContent =
            'G\u1eedi y\u00eau c\u1ea7u th\u00e0nh c\u00f4ng!';

        message.textContent =
            'Y\u00eau c\u1ea7u g\u1eb7p m\u1eb7t \u0111\u00e3 \u0111\u01b0\u1ee3c h\u1ec7 th\u1ed1ng ti\u1ebfp nh\u1eadn.';

        const formattedDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
            ? date.split('-').reverse().join('/')
            : date;

        const rows = [
            ['Ng\u01b0\u1eddi nh\u1eadn', recipient],
            ['Th\u1eddi gian', `${time} - ${formattedDate}`],
            ['M\u1ee5c \u0111\u00edch', purpose],
            ['Tr\u1ea1ng th\u00e1i', 'Ch\u1edd ph\u1ea3n h\u1ed3i']
        ];

        rows.forEach(([label, value], index) => {
            const row = document.createElement('div');
            row.className = 'lv-detail';

            const labelEl = document.createElement('span');
            labelEl.className = 'lv-label';
            labelEl.textContent = label;

            const valueEl = document.createElement('span');
            valueEl.className = 'lv-value';
            valueEl.textContent = value;

            if (index === 3) {
                valueEl.style.color = '#b45309';
            }

            row.append(labelEl, valueEl);
            details.appendChild(row);
        });

        hint.textContent =
            'Theo d\u00f5i ph\u1ea3n h\u1ed3i t\u1ea1i H\u1ed3 s\u01a1 \u2192 Cu\u1ed9c h\u1eb9n.';
    }

    dialog.querySelector('.lv-close').addEventListener(
        'click', () => dialog.close()
    );

    dialog.addEventListener('close', () => dialog.remove(), {
        once: true
    });

    document.body.appendChild(dialog);
    dialog.showModal();
}
