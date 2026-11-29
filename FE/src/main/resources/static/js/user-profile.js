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

    let appointments = [];
    try {
      appointments = JSON.parse(localStorage.getItem('landvista_appointments') || '[]');
    } catch (err) {
      appointments = [];
    }

    const newAppointment = {
      id: 'apt_' + Date.now(),
      propertyTitle: 'Tất cả các tin đăng của chủ đất',
      sellerName: viewedSeller.fullName,
      sellerAccountId: viewedSeller.accountId,
      sellerProfileId: viewedSeller.id,
      date: date,
      time: time,
      purpose: purpose,
      note: note,
      status: 'PENDING',
      createdAt: new Date().toISOString()
    };

    appointments.unshift(newAppointment);
    localStorage.setItem('landvista_appointments', JSON.stringify(appointments));

    closeModal();
    alert(
      '🎉 GỬI YÊU CẦU GẶP MẶT THÀNH CÔNG!\n\n' +
      `• Người nhận: ${viewedSeller.fullName}\n` +
      `• Thời gian: ${time} ngày ${date}\n` +
      `• Mục đích: ${purpose}\n\n` +
      'Yêu cầu của bạn đã được ghi nhận. Chủ đất sẽ liên hệ và xác nhận với bạn sớm nhất.'
    );
  });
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
  if(contacts[0])contacts[0].textContent=viewedSeller.email||'Chưa cập nhật email';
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
  initContactRequest();initBookingModal();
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
  for(const review of reviews){const item=document.createElement('div');item.className='review-item-card';const text=document.createElement('p');text.className='review-comment-text';text.textContent=review.comment||'';item.append(text);container.append(item);}
  if(!reviews.length)container.textContent='Chưa có đánh giá cho người bán này.';
 }catch(error){container.textContent='Không tải được đánh giá.';document.querySelector('.rating-score-num').textContent='—';document.querySelector('.rating-count-sub').textContent='Chưa tải được đánh giá';}
}
