/* Account-scoped profile dashboard. Empty data and request errors are distinct. */
let profileLoadVersion=0;
let profileDashboardToken=null,profileDashboardAccount=null;
const profileEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const profileMoney=value=>typeof formatPriceVND==='function'?formatPriceVND(value):Number(value||0).toLocaleString('vi-VN')+' đồng';
const profileStatus=value=>({AVAILABLE:'Đang bán',APPROVED:'Đang bán',SOLD:'Đã bán',PENDING:'Chờ duyệt',REJECTED:'Bị từ chối',HIDDEN:'Đã gỡ',ACTIVE:'Đang tìm kiếm',COMPLETED:'Hoàn thành',CONFIRMED:'Đã xác nhận',ACCEPTED:'Đã xác nhận',CANCELLED:'Đã hủy',CLOSED:'Đã đóng'}[value]||value||'');
function profileText(selector,value){document.querySelectorAll(selector).forEach(el=>el.textContent=value);}
function profileBadge(tab,value){profileText('.profile-tab-btn[data-tab="'+tab+'"] .tab-badge',value);}
function profileCard(title,description,href){const el=document.createElement('div');el.className='account-data-item';el.style.cssText='padding:14px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:12px';const heading=document.createElement(href?'a':'strong');heading.textContent=title;if(href)heading.href=href;const detail=document.createElement('p');detail.textContent=description;el.append(heading,detail);return el;}
function resetProfileDashboard(){
 document.querySelectorAll('.tab-badge,.pill-count').forEach(el=>el.textContent='—');
 profileText('.rating-score-num,.review-badge-score','—');profileText('.profile-rating-col .rating-stars','');profileText('.rating-count','Đang tải đánh giá…');
 profileText('.panel-sales .panel-title-box p,.panel-demands .panel-title-box p,.review-panel .panel-title-box p','Đang tải dữ liệu…');
 for(const selector of ['.panel-sales .panel-items-list','.panel-demands .panel-items-list','.reviews-list','.appointment-list','.favorites-grid'])profileText(selector,'Đang tải dữ liệu…');
 const link=document.querySelector('.link-view-all-reviews');if(link)link.hidden=true;
}
document.addEventListener('DOMContentLoaded',()=>{
 initProfileUserData();initTabNavigation();initSubFilters();initActionButtons();
 document.querySelector('.btn-edit-profile')?.addEventListener('click',event=>{event.preventDefault();if(typeof openEditProfileModal==='function')openEditProfileModal();});
});
async function initProfileUserData(){
 const user=typeof getAuthUser==='function'?getAuthUser():null;const version=++profileLoadVersion;
 const token=localStorage.getItem('landvista_token'), account=user?.id||null;
 // Retain the rendered dashboard while refreshing the same session.
 if(!account||!token||profileDashboardToken!==token||profileDashboardAccount!==account)resetProfileDashboard();
 profileDashboardToken=token;profileDashboardAccount=account;
 if(!user?.id)return;
 if(user.role==='ADMIN'){location.href='admin.html';return;}
 let profile;
 try{profile=await workflowRequest('profile','profiles/account/'+encodeURIComponent(user.id));}
 catch(error){if(version!==profileLoadVersion)return;document.querySelectorAll('.panel-items-list,.reviews-list,.appointment-list,.favorites-grid').forEach(el=>el.textContent='Không tải được dữ liệu hồ sơ.');profileText('.rating-count','Không tải được đánh giá');return;}
 if(version!==profileLoadVersion||localStorage.getItem('landvista_token')!==token||getAuthUser()?.id!==user.id)return;
 profileText('.profile-name-row h1',profile.fullName||'');profileText('.contact-item:nth-child(1) span',profile.email||'Chưa cập nhật email');profileText('.contact-item:nth-child(2) span',profile.phone||'Chưa cập nhật số điện thoại');
 profileText('.contact-item:nth-child(3) span',profile.createdAt?'Tham gia từ '+new Date(profile.createdAt).toLocaleDateString('vi-VN'):'Chưa cập nhật ngày tham gia');
 const verified=['VERIFIED','APPROVED'].includes(profile.kycStatus);const check=document.querySelector('.profile-name-row .verified-icon');if(check)check.hidden=!verified;
 const postSale=document.querySelector('.panel-sales .btn-panel-action');if(postSale)postSale.hidden=!verified;
 const headerSale=document.getElementById('btnProfilePostSale');if(headerSale){const label=Array.from(headerSale.childNodes).reverse().find(n=>n.nodeType===3&&n.textContent.trim());if(label)label.textContent=verified?' Đăng tin bán':' Đăng ký người bán';}
 profileText('.profile-brand-banner .banner-left span:nth-child(2)',verified?'Người bán đã xác minh':profile.kycStatus==='PENDING'?'Hồ sơ người bán đang chờ duyệt':'Hồ sơ người dùng');
 profileText('.profile-brand-banner .banner-badge span',verified?'Đã xác minh':'Chưa xác minh');
 const personal=document.querySelectorAll('.readonly-input-box span');if(personal[0])personal[0].textContent=profile.phone||'Chưa cập nhật';if(personal[1])personal[1].textContent=profile.email||'Chưa cập nhật';
 document.querySelectorAll('.field-status-badge').forEach(el=>el.hidden=true);
 const current=()=>version===profileLoadVersion&&localStorage.getItem('landvista_token')===token&&getAuthUser()?.id===user.id;
 const run=async(task,render,fail)=>{try{const data=await task();if(current())await render(data);}catch(error){if(current())fail(error);}};
 const bookingVersion=++appointmentRefreshVersion;
 await Promise.allSettled([
 run(()=>accountListings(profile,true),renderOwnListings,()=>{profileText('.panel-sales .panel-items-list','Không tải được bài đăng.');profileText('.panel-sales .panel-title-box p','Chưa tải được số bài đăng');}),
 run(()=>workflowRequest('profile','reviews/target/'+encodeURIComponent(profile.id)),reviews=>renderOwnReviews(reviews,current),()=>{profileText('.rating-count','Không tải được đánh giá');profileText('.review-panel .panel-title-box p','Không tải được đánh giá');profileText('.reviews-list','Không tải được đánh giá.');}),
 run(()=>accountPages('booking','bookings/my-bookings'),items=>{if(bookingVersion===appointmentRefreshVersion)renderOwnAppointments(items,profile);},()=>{if(bookingVersion===appointmentRefreshVersion){profileText('.appointment-list','Không tải được cuộc hẹn.');profileAppointmentSubtitle('Chưa tải được số cuộc hẹn');}}),
 run(()=>accountPages('demand','demands/my-demands?profileId='+encodeURIComponent(profile.id)),renderOwnDemands,()=>{profileText('.panel-demands .panel-items-list','Không tải được yêu cầu tìm mua.');profileText('.panel-demands .panel-title-box p','Chưa tải được yêu cầu');}),
 run(()=>workflowRequest('profile','saved-properties/profile/'+encodeURIComponent(profile.id)),renderOwnFavorites,()=>profileText('.favorites-grid','Không tải được bài đã lưu.'))
 ]);
}
function renderOwnListings(items){
 const list=document.querySelector('.panel-sales .panel-items-list');list.replaceChildren();profileBadge('sales',items.length);
 const active=items.filter(p=>['AVAILABLE','APPROVED'].includes(p.status)).length,sold=items.filter(p=>p.status==='SOLD').length;
 profileText('.panel-sales .panel-title-box p',items.length+' bài đăng · '+active+' đang bán · '+sold+' đã bán');
 profileText('.filter-sale-btn[data-filter="active"] .pill-count',active);profileText('.filter-sale-btn[data-filter="sold"] .pill-count',sold);profileText('.filter-sale-btn[data-filter="all"] .pill-count',items.length);
 for(const item of items){
  const card=document.createElement('article');card.className='sale-list-item';card.dataset.saleStatus=item.status;
  const link='property-detail.html?id='+encodeURIComponent(item.id),edit='edit-property.html?id='+encodeURIComponent(item.id);
  const active=['AVAILABLE','APPROVED'].includes(item.status),pending=item.status==='PENDING';
  card.innerHTML='<img class="sale-thumb" alt=""><div class="sale-info-box"><div class="sale-top-row"><div class="sale-title-col"><h4><a class="sale-title-link"></a></h4></div><span class="status-badge '+(active?'active-green':pending?'active-yellow':'completed-gray')+'"></span></div><div class="item-location"></div><div class="sale-bottom-row"><span class="sale-price"></span><div class="item-actions"><a class="action-link sale-edit-link" style="color:#2563eb">Chỉnh sửa</a><a class="action-link sale-view-link" style="color:var(--primary-color)">Xem</a></div></div></div>';
  const image=card.querySelector('img'),source=item.images?.find(img=>img.isThumbnail||img.thumbnail)||item.images?.[0];
  const fallback=accountAvatarUrl(null).replace('profile/default-avatar.png','properties/property-placeholder.svg');
  image.src=source?.imageUrl||fallback;image.alt=item.title||'Ảnh bất động sản';image.onerror=()=>{image.onerror=null;image.src=fallback;};
  const title=card.querySelector('.sale-title-link');title.textContent=item.title;title.href=link;
  card.querySelector('.status-badge').textContent=profileStatus(item.status);
  card.querySelector('.item-location').textContent=[[item.street,item.ward,item.district,item.city].filter(Boolean).join(', '),item.area!=null?item.area+' m²':''].filter(Boolean).join(' · ');
  card.querySelector('.sale-price').textContent=profileMoney(item.price);
  card.querySelector('.sale-edit-link').href=edit;card.querySelector('.sale-view-link').href=link;list.append(card);
 }
 if(!items.length)list.textContent='Bạn chưa có bài đăng.';
 applyProfileFilter('sale');
}
async function renderOwnReviews(reviews,current){
 const stats=accountReviewSummary(reviews),score=stats.average===null?'—':stats.average.toFixed(1);
 profileText('.profile-rating-col .rating-score-num',score);profileText('.profile-rating-col .rating-stars',stats.average===null?'':'★'.repeat(Math.round(stats.average)));profileText('.rating-count',stats.count+' đánh giá');profileBadge('reviews',stats.count);
 profileText('.review-panel .panel-title-box p',stats.average===null?'Chưa có đánh giá':'Điểm trung bình '+score+' từ '+stats.count+' đánh giá');profileText('.review-badge-score',stats.average===null?'Chưa có đánh giá':'★ '+score);
 const list=document.querySelector('.reviews-list');list.replaceChildren();
 const authors=await Promise.all(reviews.map(async r=>{try{return await workflowRequest('profile','profiles/public/'+encodeURIComponent(r.reviewerProfileId));}catch(_){return null;}}));if(!current())return;
 for(let index=0;index<reviews.length;index++){const r=reviews[index],author=authors[index];const card=profileCard(author?.fullName||'Người dùng',new Date(r.createdAt).toLocaleDateString('vi-VN')+' · '+r.rating+'/5');card.classList.add('review-item-card');const comment=document.createElement('p');comment.className='review-comment';comment.textContent=r.comment||'';card.append(comment);list.append(card);}
 if(!reviews.length)list.textContent='Chưa có đánh giá cho tài khoản này.';
 const link=document.querySelector('.link-view-all-reviews');if(link){link.hidden=!reviews.length;link.textContent='Xem tất cả '+reviews.length+' đánh giá →';link.href='#section-trust';}
}
function profileAppointmentSubtitle(text){const list=document.querySelector('.appointment-list');const panel=list?.closest('.sub-panel');const p=panel?.querySelector('.panel-title-box p');if(p)p.textContent=text;}
let appointmentProfile=null;let appointmentRefreshVersion=0;
let appointmentFocusedBooking='';
let lvAppointmentFilter = 'active';
let lvAppointmentAccount = '';
function renderOwnAppointments(items,profile){
 appointmentProfile=profile;
 const list=document.querySelector('.appointment-list');if(!list)return;
 const accountKey=profile.accountId||profile.id;
 if(lvAppointmentAccount!==accountKey){lvAppointmentAccount=accountKey;lvAppointmentFilter='active';}
 const active=a=>['PENDING','CONFIRMED','ACCEPTED'].includes(a.status);
 const upcoming=items.filter(a=>active(a)&&new Date(a.appointmentTime)>=new Date());
 const requestedBooking=new URLSearchParams(location.search).get('bookingId');
 const focusKey=accountKey+':'+requestedBooking;
 if(requestedBooking&&appointmentFocusedBooking!==focusKey&&items.some(a=>String(a.id)===requestedBooking))lvAppointmentFilter='all';
 const previousFilterFocus=list.contains(document.activeElement)&&document.activeElement.dataset.appointmentFilter;
 list.replaceChildren();profileBadge('appointments',items.length);
 profileAppointmentSubtitle(items.length+' cuộc hẹn · '+upcoming.length+' sắp tới');
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 const filters=make('div','lv-appointment-filter');filters.setAttribute('aria-label','Lọc cuộc hẹn');
 const empty=make('p','lv-appointment-empty');
 const groups=[['active','Đang hoạt động',items.filter(active).length],['history','Lịch sử',items.filter(a=>!active(a)).length],['all','Tất cả',items.length]];
 const apply=()=>{
  let visible=0;
  list.querySelectorAll('.lv-appointment-card').forEach(card=>{const on=lvAppointmentFilter==='all'||(lvAppointmentFilter==='active'?card.dataset.active==='true':card.dataset.active!=='true');card.hidden=!on;if(on)visible++;});
  filters.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.appointmentFilter===lvAppointmentFilter)));
  empty.hidden=visible>0;empty.textContent=items.length?'Không có cuộc hẹn trong nhóm này.':'Bạn chưa có cuộc hẹn.';
 };
 for(const [key,label,count] of groups){const btn=make('button','',label+' ('+count+')');btn.type='button';btn.dataset.appointmentFilter=key;btn.onclick=()=>{lvAppointmentFilter=key;apply();};filters.append(btn);}
 list.append(filters);
 for(const a of items){
  const outgoing=a.buyerProfileId===profile.id;
  const partner=outgoing?a.sellerName:a.buyerName;
  const card=make('article','appointment-item lv-appointment-card');card.dataset.bookingId=a.id;card.dataset.status=a.status;card.dataset.active=String(active(a));
  const top=make('div','lv-appointment-top');top.append(make('strong','lv-appointment-name',partner?'Cuộc hẹn với '+partner:'Cuộc hẹn'),make('span','lv-appointment-status',profileStatus(a.status)));card.append(top);
  const time=new Date(a.appointmentTime);card.append(make('p','lv-appointment-time',Number.isNaN(time.getTime())?'Chưa có thời gian':time.toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'})));
  card.append(make('p','',a.meetingLocation||a.meetingLink||'Chưa có địa điểm'),make('p','',outgoing?'Bạn đã gửi yêu cầu':'Bạn nhận được yêu cầu'));
  if(a.notes)card.append(make('p','lv-appointment-note',a.notes));
  if(a.resultFeedback)card.append(make('p','lv-appointment-note','Phản hồi: '+a.resultFeedback));
  const actions=make('div','lv-appointment-actions');
  if(a.propertyId){const link=make('a','','Xem bài đăng liên quan');link.href='property-detail.html?id='+encodeURIComponent(a.propertyId);actions.append(link);}
  if(a.demandId){const link=make('a','','Xem bài tìm mua');link.href='demand-detail.html?id='+encodeURIComponent(a.demandId);actions.append(link);}
  const addAction=(status,label,cls)=>{const button=make('button',cls,label);button.type='button';button.onclick=async()=>{button.disabled=true;try{if(await updateAccountBooking(a.id,status))await refreshOwnAppointments();}finally{button.disabled=false;}};actions.append(button);};
  if(a.status==='PENDING'&&a.sellerProfileId===profile.id){addAction('CONFIRMED','Chấp nhận','btn-header-outline');addAction('REJECTED','Từ chối','lv-appointment-cancel');}
  if(active(a))addAction('CANCELLED','Hủy cuộc hẹn','lv-appointment-cancel');
  if(actions.childElementCount)card.append(actions);list.append(card);
 }
 list.append(empty);apply();
 if(previousFilterFocus)filters.querySelector('[data-appointment-filter="'+previousFilterFocus+'"]')?.focus({preventScroll:true});
 if(requestedBooking&&appointmentFocusedBooking!==focusKey){
  const target=Array.from(list.querySelectorAll('[data-booking-id]')).find(card=>card.dataset.bookingId===requestedBooking);
  if(target){appointmentFocusedBooking=focusKey;target.tabIndex=-1;target.style.outline='2px solid #059669';target.scrollIntoView?.({behavior:'smooth',block:'center'});target.focus({preventScroll:true});}
 }
 const panel=list.closest('.sub-panel');panel?.querySelectorAll('a[href="#history"],a[href="#calendar"]').forEach(link=>link.hidden=true);
 const create=panel?.querySelector('.sub-panel-header .btn-header-outline, .panel-header .btn-header-outline')||Array.from(panel?.querySelectorAll('.btn-header-outline')||[]).find(b=>!list.contains(b));if(create){create.onclick=()=>location.href='search.html';}
}
function renderOwnDemands(items){
 const list=document.querySelector('.panel-demands .panel-items-list');list.replaceChildren();profileBadge('demands',items.length);profileText('.panel-demands .panel-title-box p',items.length+' yêu cầu tìm mua');
 profileText('.filter-demand-btn[data-filter="active"] .pill-count',items.filter(d=>d.status==='ACTIVE').length);profileText('.filter-demand-btn[data-filter="completed"] .pill-count',items.filter(d=>d.status!=='ACTIVE').length);
 for(const d of items){
  const card=document.createElement('article');card.className='demand-list-item';card.dataset.demandStatus=d.status;
  card.innerHTML='<div class="item-top-row"><div class="item-title-col"><h4></h4><div class="item-location"></div></div><span class="status-badge '+(d.status==='ACTIVE'?'active-green':'completed-gray')+'"></span></div><div class="item-bottom-row"><span class="demand-budget" style="color:var(--primary-color);font-weight:700"></span><div class="item-actions"><a class="action-link" style="color:#2563eb">Xem thị trường</a></div></div>';
  card.querySelector('h4').textContent=d.title;
  const area=[d.minArea,d.maxArea].filter(v=>v!=null).join(' – ');
  card.querySelector('.item-location').textContent=[d.fullLocation||[d.desiredWard,d.desiredDistrict,d.desiredCity].filter(Boolean).join(', '),area?area+' m²':''].filter(Boolean).join(' · ');
  card.querySelector('.status-badge').textContent=profileStatus(d.status);
  const budget=d.formattedPrice||[d.minPrice,d.maxPrice].filter(v=>v!=null).map(profileMoney).join(' – ');
  card.querySelector('.demand-budget').textContent=budget?'Tài chính: '+String(budget).replace(/^(?:Tài chính:\s*)+/i,''):'Giá thỏa thuận';
  const params=new URLSearchParams();if(d.desiredPropertyType)params.set('propertyType',d.desiredPropertyType);if(d.desiredCity)params.set('city',d.desiredCity);if(d.minPrice!=null)params.set('minPrice',d.minPrice);if(d.maxPrice!=null)params.set('maxPrice',d.maxPrice);
  card.querySelector('a').href='search.html?'+params;const detail=document.createElement('a');detail.className='action-link';detail.textContent='Xem chi tiết';detail.href='demand-detail.html?id='+encodeURIComponent(d.id);card.querySelector('.item-actions').prepend(detail);list.append(card);
 }
 if(!items.length)list.textContent='Bạn chưa có yêu cầu tìm mua.';applyProfileFilter('demand');
}
async function renderOwnFavorites(items){
 const grid=document.querySelector('.favorites-grid');if(!grid)return;
 grid.replaceChildren();
 let savedDemands=[];
 try{const res=await workflowRequest('demand','demands/saved');if(Array.isArray(res))savedDemands=res;}catch(_){}
 profileBadge('favorites',items.length+savedDemands.length);
 const resolvedProps=await Promise.all(items.map(async item=>{
  try{const p=await workflowRequest('property','properties/'+encodeURIComponent(item.propertyId));return {item,p};}
  catch(_){return {item,p:null};}
 }));
 for(const {item,p} of resolvedProps){
  const title=p?.title||('Bất động sản #'+String(item.propertyId).slice(0,8));
  const sub=(p?profileMoney(p.price)+' · '+[p.district,p.city].filter(Boolean).join(', '):'Đã lưu ngày '+new Date(item.createdAt).toLocaleDateString('vi-VN'));
  const card=profileCard(title,sub,'property-detail.html?id='+encodeURIComponent(item.propertyId));
  const rm=document.createElement('button');rm.type='button';rm.textContent='Bỏ lưu';rm.className='btn-header-outline';rm.style='margin-top:8px;font-size:12px;padding:4px 10px';
  rm.onclick=async()=>{try{await workflowRequest('profile','saved-properties?propertyId='+encodeURIComponent(item.propertyId),{method:'DELETE'});initProfileUserData();}catch(e){LVFeedback.notify('Không thể bỏ lưu: '+e.message, 'error');}};
  card.append(rm);
  grid.append(card);
 }
 for(const d of savedDemands){
  const card=profileCard('[Tìm đất] '+(d.title||'Yêu cầu tìm mua'),(d.formattedPrice||'Thỏa thuận')+' · '+(d.desiredCity||''),'demand-detail.html?id='+encodeURIComponent(d.id));
  const rm=document.createElement('button');rm.type='button';rm.textContent='Bỏ lưu';rm.className='btn-header-outline';rm.style='margin-top:8px;font-size:12px;padding:4px 10px';
  rm.onclick=async()=>{try{await workflowRequest('demand','demands/'+encodeURIComponent(d.id)+'/save',{method:'DELETE'});initProfileUserData();}catch(e){LVFeedback.notify('Không thể bỏ lưu: '+e.message, 'error');}};
  card.append(rm);
  grid.append(card);
 }
 if(!items.length&&!savedDemands.length)grid.textContent='Bạn chưa lưu bài đăng nào.';
}
function applyProfileFilter(kind){const button=document.querySelector('.filter-'+kind+'-btn.active');const filter=button?.dataset.filter||'active';const selector=kind==='sale'?'[data-sale-status]':'[data-demand-status]';document.querySelectorAll(selector).forEach(card=>{const status=kind==='sale'?card.dataset.saleStatus:card.dataset.demandStatus;const show=kind==='sale'?(filter==='all'?true:filter==='sold'?status==='SOLD':['AVAILABLE','APPROVED'].includes(status)):(filter==='active'?status==='ACTIVE':status!=='ACTIVE');card.hidden=!show;});}
// 2. Xử lý các nút Hành động Đăng tin bán và Đăng yêu cầu
function initActionButtons() {
  async function handlePostSale(e) {
    if (e) e.preventDefault();
    const isLogged = typeof isAuthenticated === 'function' ? isAuthenticated() : !!localStorage.getItem('landvista_currentUser');
    if (!isLogged) {
      if (typeof requireAuth === 'function') {
        requireAuth('post-property.html');
      } else {
        window.location.href = 'login.html?redirect=post-property.html';
      }
      return;
    }

    const kyc = localStorage.getItem('sellerKycStatus') || (localStorage.getItem('isSeller') === 'true' ? 'APPROVED' : 'NONE');
    if (kyc === 'APPROVED' || kyc === 'VERIFIED') {
      window.location.href = 'post-property.html';
    } else if (kyc === 'PENDING') {
      LVFeedback.notify('Hồ sơ xác thực người bán của bạn đang được Ban quản trị (Admin) xét duyệt trong 24h.\n\nBạn sẽ có thể đăng tin bán đất ngay khi nhận được thông báo phê duyệt qua chuông hệ thống!', 'warning');
    } else {
      if (await LVFeedback.ask('Bạn cần đăng ký xác thực quyền người bán trước khi đăng tin bán đất.\n\nChuyển đến trang xác thực ngay bây giờ?')) {
        sessionStorage.setItem('landvista_return_url', 'post-property.html');
        window.location.href = 'seller-verification.html';
      }
    }
  }

  function handlePostDemand(e) {
    if (e) e.preventDefault();
    const isLogged = typeof isAuthenticated === 'function' ? isAuthenticated() : !!localStorage.getItem('landvista_currentUser');
    if (!isLogged) {
      if (typeof requireAuth === 'function') {
        requireAuth('post-demand.html');
      } else {
        window.location.href = 'login.html?redirect=post-demand.html';
      }
      return;
    }
    window.location.href = 'post-demand.html';
  }

  // Header buttons on profile.html
  const headerBtnSale = document.getElementById('btnProfilePostSale');
  const headerBtnDemand = document.getElementById('btnProfilePostDemand');
  headerBtnSale?.addEventListener('click', handlePostSale);
  headerBtnDemand?.addEventListener('click', handlePostDemand);

  // Panel action buttons in Profile Dashboard
  const panelBtnSale = document.querySelector('.panel-sales .btn-panel-action');
  const panelBtnDemand = document.querySelector('.panel-demands .btn-panel-action');
  panelBtnSale?.addEventListener('click', handlePostSale);
  panelBtnDemand?.addEventListener('click', handlePostDemand);
}

// Master Navigation Tabs
function initTabNavigation() {
  const tabs = document.querySelectorAll('.profile-tab-btn');
  tabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      e.preventDefault();
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      const target = tab.getAttribute('data-tab');
      handleTabSwitch(target);
    });
  });
  const requested=location.hash.slice(1);
  if(Array.from(tabs).some(tab=>tab.dataset.tab===requested)){
    tabs.forEach(tab=>tab.classList.toggle('active',tab.dataset.tab===requested));
    handleTabSwitch(requested);
  }
}

function handleTabSwitch(tabName) {
  const sections = {
    'demands': document.getElementById('section-posts'),
    'sales': document.getElementById('section-posts'),
    'reviews': document.getElementById('section-trust'),
    'info': document.getElementById('section-trust'),
    'appointments': document.getElementById('section-trust'),
    'favorites': document.getElementById('section-favorites')
  };

  const targetSection = sections[tabName];
  if (targetSection) {
    targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // If switched to 'demands' or 'sales', scroll and focus relevant panel
  if (tabName === 'sales') {
    const salePanel = document.querySelector('.panel-sales');
    if (salePanel) {
      salePanel.style.outline = '2px solid var(--primary-color)';
      setTimeout(() => salePanel.style.outline = 'none', 1500);
    }
  } else if (tabName === 'demands') {
    const demandPanel = document.querySelector('.panel-demands');
    if (demandPanel) {
      demandPanel.style.outline = '2px solid var(--primary-color)';
      setTimeout(() => demandPanel.style.outline = 'none', 1500);
    }
  }
}

function initSubFilters(){for(const kind of ['sale','demand'])document.querySelectorAll('.filter-'+kind+'-btn').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('.filter-'+kind+'-btn').forEach(b=>b.classList.remove('active'));button.classList.add('active');applyProfileFilter(kind);}));}

// Favorites hearts toggle
function initFavoriteButtons() {
  const unheartButtons = document.querySelectorAll('.btn-fav-unheart');
  unheartButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.fav-card');
      if (card) {
        card.style.opacity = '0.4';
        card.style.pointerEvents = 'none';
        btn.innerHTML = '<span>Đã bỏ thích</span>';
        setTimeout(() => {
          card.style.display = 'none';
        }, 500);
      }
    });
  });

  const heartIcons = document.querySelectorAll('.fav-heart-btn');
  heartIcons.forEach(icon => {
    icon.addEventListener('click', () => {
      const isLiked = icon.getAttribute('data-liked') === 'true';
      if (isLiked) {
        icon.setAttribute('data-liked', 'false');
        icon.style.color = '#94A3B8';
      } else {
        icon.setAttribute('data-liked', 'true');
        icon.style.color = '#EF4444';
      }
    });
  });
}

window.addEventListener('account-refreshed',initProfileUserData);

let lastProfileFocusRefresh = Date.now();
window.addEventListener('focus', () => {
  if (Date.now() - lastProfileFocusRefresh > 15000) {
    lastProfileFocusRefresh = Date.now();
    initProfileUserData();
  }
});

// Modal Đổi mật khẩu & Đổi Email gắn vào nút Cài đặt trên profile.html
function openAccountSecurityModal() {
  let modal = document.getElementById('lvAccountSecurityModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'lvAccountSecurityModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.55);display:none;align-items:center;justify-content:center;z-index:9999;padding:16px;';
    modal.innerHTML = `
      <div style="background:#fff;border-radius:14px;max-width:460px;width:100%;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,.2);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h3 style="margin:0;font-size:18px;color:#0f172a;">Cài đặt bảo mật tài khoản</h3>
          <button type="button" id="lvSecClose" style="border:0;background:transparent;font-size:22px;cursor:pointer;color:#64748b;">&times;</button>
        </div>
        <form id="lvChangePwdForm" style="margin-bottom:18px;padding-bottom:18px;border-bottom:1px solid #e2e8f0;">
          <h4 style="margin:0 0 10px;font-size:14px;color:#334155;">Đổi mật khẩu</h4>
          <input type="password" id="lvCurPwd" placeholder="Mật khẩu hiện tại" required style="width:100%;padding:9px 12px;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:8px;box-sizing:border-box;">
          <input type="password" id="lvNewPwd" placeholder="Mật khẩu mới (tối thiểu 6 ký tự)" required minlength="6" style="width:100%;padding:9px 12px;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:8px;box-sizing:border-box;">
          <input type="password" id="lvConfPwd" placeholder="Xác nhận mật khẩu mới" required style="width:100%;padding:9px 12px;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:10px;box-sizing:border-box;">
          <button type="submit" style="width:100%;padding:10px;border:0;border-radius:8px;background:#10b981;color:#fff;font-weight:700;cursor:pointer;">Cập nhật mật khẩu</button>
        </form>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <a href="upgrade-account.html" style="color:#059669;font-weight:700;font-size:13px;text-decoration:none;">Quản lý Ví &amp; Gói VIP →</a>
          <button type="button" id="lvSecCancel" style="border:1px solid #cbd5e1;background:#fff;padding:7px 14px;border-radius:8px;cursor:pointer;">Đóng</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    const close = () => { modal.style.display = 'none'; };
    modal.querySelector('#lvSecClose').onclick = close;
    modal.querySelector('#lvSecCancel').onclick = close;
    modal.addEventListener('click', ev => { if (ev.target === modal) close(); });
    modal.querySelector('#lvChangePwdForm').addEventListener('submit', async ev => {
      ev.preventDefault();
      const currentPassword = modal.querySelector('#lvCurPwd').value;
      const newPassword = modal.querySelector('#lvNewPwd').value;
      const conf = modal.querySelector('#lvConfPwd').value;
      if (newPassword !== conf) { LVFeedback.notify('Mật khẩu xác nhận không khớp!', 'warning'); return; }
      try {
        const res = await workflowRequest('identity', 'auth/change-password', {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword })
        });
        if (res?.token) localStorage.setItem('landvista_token', res.token);
        if (res?.refreshToken) localStorage.setItem('landvista_refreshToken', res.refreshToken);
        LVFeedback.notify(res?.message || 'Đổi mật khẩu thành công!', 'success');
        ev.target.reset();
        close();
      } catch (err) {
        LVFeedback.notify('Không thể đổi mật khẩu: ' + err.message, 'error');
      }
    });
  }
  modal.style.display = 'flex';
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('button[title*="Cài đặt"], .btn-settings, #btnAccountSettings').forEach(btn => {
    btn.addEventListener('click', e => { e.preventDefault(); openAccountSecurityModal(); });
  });
});

async function refreshOwnAppointments(){
 const user=getAuthUser(),profile=appointmentProfile,token=localStorage.getItem('landvista_token'),version=++appointmentRefreshVersion;
 if(!user?.id||!profile?.id||profile.accountId!==user.id)return;
 try{const items=await accountPages('booking','bookings/my-bookings');if(version===appointmentRefreshVersion&&getAuthUser()?.id===user.id&&localStorage.getItem('landvista_token')===token)renderOwnAppointments(items,profile);}
 catch(e){profileAppointmentSubtitle('Chưa đồng bộ được cuộc hẹn. Vui lòng thử lại.');}
}
window.addEventListener('booking-changed',refreshOwnAppointments);
window.addEventListener('storage',event=>{if(event.key==='landvista_booking_update')refreshOwnAppointments();});
document.addEventListener('DOMContentLoaded',()=>window.setInterval(()=>{if(!document.hidden)refreshOwnAppointments();},10000));
