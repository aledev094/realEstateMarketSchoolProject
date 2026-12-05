// Shared meeting request form for property and demand details.
function initSharedBooking({triggerId,getContext,onSuccess}) {
 const trigger=document.getElementById(triggerId);if(!trigger)return;
 if(trigger.dataset.sharedBookingBound)return;trigger.dataset.sharedBookingBound='true';
 if(!document.getElementById('bookingModal'))document.body.insertAdjacentHTML('beforeend',sharedBookingMarkup);
 const modal=document.getElementById('bookingModal'),form=modal.querySelector('form'),error=modal.querySelector('#sharedBookingError');
 const closeButton=modal.querySelector('#btnCloseBookingModal'),cancelButton=modal.querySelector('#btnCancelBooking'),submitButton=modal.querySelector('#btnSubmitBooking');
 let busy=false,version=0,openedContext=null,previousOverflow='',previousFocus=null;
 const localDate=date=>new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,10);
 async function resolveContext(context){
  if(!context?.id||!['property','demand'].includes(context.kind))throw Error('Bài đăng chưa tải xong. Vui lòng thử lại.');
  const demand=context.kind==='demand',row=await workflowRequest(demand?'demand':'property',(demand?'demands/':'properties/')+encodeURIComponent(context.id));
  if(!row?.id||row.id!==context.id)throw Error('Không tìm thấy bài đăng.');
  if(row.status!==(demand?'ACTIVE':'AVAILABLE')||(row.expiresAt&&new Date(row.expiresAt)<=new Date()))throw Error('Bài đăng đã đóng, hết hạn hoặc chưa được duyệt.');
  const accountId=demand?row.posterAccountId:row.sellerAccountId;
  const endpoint=accountId?'profiles/public/account/'+encodeURIComponent(accountId):row.profileId?'profiles/public/'+encodeURIComponent(row.profileId):null;
  if(!endpoint)throw Error('Bài đăng chưa có mã chủ tài khoản.');
  const owner=await workflowRequest('profile',endpoint);
  if(!owner?.id||!owner.accountId||(row.profileId&&owner.id!==row.profileId))throw Error('Không tải được hồ sơ chủ bài đăng.');
  return {row,owner,location:(demand?[row.desiredWard,row.desiredDistrict,row.desiredCity]:[row.street,row.ward,row.district,row.city]).filter(Boolean).join(', ')};
 }
 function close(){
  if(busy)return;
  ++version;modal.classList.remove('open');modal.setAttribute('aria-hidden','true');document.body.style.overflow=previousOverflow;
  previousFocus?.focus();openedContext=null;
 }
 async function open(){
  if(busy||modal.classList.contains('open'))return;
  if(!requireAuth(location.href))return;
  const context=getContext(),current=++version;
  openedContext=null;previousFocus=document.activeElement;previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
  error.textContent='';form.reset();submitButton.disabled=true;
  const inputs=modal.querySelectorAll('input[disabled]');inputs.forEach(input=>input.value='Đang tải…');
  const date=modal.querySelector('#bookingDate'),tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);date.min=localDate(new Date());date.value=localDate(tomorrow);
  modal.querySelector('#sharedBookingTitle').textContent='Gửi yêu cầu gặp mặt xem đất';
  const labels=modal.querySelectorAll('.form-group-booking > label');labels[0].textContent=context?.kind==='demand'?'Bài đăng tìm mua':'Mảnh đất';labels[1].textContent=context?.kind==='demand'?'Người đăng yêu cầu':'Chủ đất';
  modal.classList.add('open');modal.setAttribute('aria-hidden','false');closeButton.focus();
  try{
   const resolved=await resolveContext(context);if(current!==version)return;
   if(resolved.owner.accountId===getAuthUser()?.id)throw Error('Bạn không thể tạo lịch hẹn với chính mình.');
   inputs[0].value=resolved.row.title+(context.kind==='property'&&resolved.row.area?' ('+resolved.row.area+' m²)':'');
   inputs[1].value=(resolved.owner.fullName||'Người đăng')+(resolved.owner.phone?' ('+resolved.owner.phone+')':'');
   openedContext={...context,...resolved,requestId:crypto.randomUUID()};submitButton.disabled=false;date.focus();
  }catch(e){if(current===version){inputs.forEach(input=>input.value='');error.textContent=e.message;}}
 }
 trigger.addEventListener('click',open);closeButton.addEventListener('click',close);cancelButton.addEventListener('click',close);
 modal.addEventListener('click',event=>{if(event.target===modal)close();});
 modal.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();close();}
  if(event.key==='Tab'){
   const fields=Array.from(modal.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])'));
   const first=fields[0],last=fields[fields.length-1];
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  }
 });
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(busy||!openedContext)return;
  const date=modal.querySelector('#bookingDate').value,time=modal.querySelector('#bookingTime').value,purpose=modal.querySelector('#bookingPurpose').value,note=modal.querySelector('#bookingNote').value.trim();
  const appointmentTime=date+'T'+time+':00';
  if(!date||!time||!Number.isFinite(new Date(appointmentTime).getTime())||new Date(appointmentTime)<=new Date()){error.textContent='Vui lòng chọn ngày và khung giờ trong tương lai.';return;}
  busy=true;submitButton.disabled=true;closeButton.disabled=true;cancelButton.disabled=true;error.textContent='';
  const token=localStorage.getItem('landvista_token'),context=openedContext;
  try{
   const account=await workflowRequest('identity','auth/session');
   const resolved=await resolveContext(context);
   if(!account?.id)throw Error('Vui lòng đăng nhập lại.');
   if(account.id===resolved.owner.accountId)throw Error('Bạn không thể tạo lịch hẹn với chính mình.');
   if(localStorage.getItem('landvista_token')!==token)throw Error('Tài khoản đăng nhập đã thay đổi. Vui lòng thử lại.');
   const currentContext=getContext();if(currentContext?.id!==context.id||currentContext.kind!==context.kind)throw Error('Bài đăng đã thay đổi. Vui lòng mở lại form.');
   const payload={requestId:context.requestId,sellerProfileId:resolved.owner.id,appointmentTime,meetingLocation:resolved.location,notes:(purpose?'['+purpose+'] ':'')+note};
   payload[context.kind==='demand'?'demandId':'propertyId']=context.id;
   const result=await workflowRequest('booking','bookings',{method:'POST',headers:{'X-Account-Id':account.id},body:JSON.stringify(payload)});
   if(!result?.id)throw Error('Máy chủ chưa xác nhận cuộc hẹn. Vui lòng kiểm tra mục Cuộc hẹn trước khi thử lại.');
   busy=false;close();
   localStorage.setItem('landvista_booking_update',Date.now().toString());window.dispatchEvent(new Event('booking-changed'));
   if(onSuccess)onSuccess(resolved.owner,result);
   await LVFeedback.bookingSuccess({recipient:resolved.owner.fullName||'Người đăng',date,time,purpose});
  }catch(e){error.textContent='Chưa gửi được yêu cầu: '+e.message;}
  finally{busy=false;submitButton.disabled=!openedContext;closeButton.disabled=false;cancelButton.disabled=false;}
 });
 return {open,close};
}
const sharedBookingMarkup = "<div id=\"bookingModal\" class=\"modal-backdrop shared-booking-backdrop\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"sharedBookingTitle\">\n    <div class=\"booking-modal-card\">\n      <div class=\"modal-header\">\n        <h3 id=\"sharedBookingTitle\" class=\"modal-title\">Gửi yêu cầu gặp mặt xem đất</h3>\n        <button type=\"button\" id=\"btnCloseBookingModal\" class=\"btn-modal-close\">&times;</button>\n      </div>\n      <form id=\"bookingAppointmentForm\">\n        <div class=\"modal-body\">\n          <div class=\"form-group-booking\">\n            <label class=\"form-label-booking\">Mảnh đất</label>\n            <input type=\"text\" class=\"form-input-booking\" value=\"\" disabled style=\"background:#F1F5F9; color:#475569;\">\n          </div>\n\n          <div class=\"form-group-booking\">\n            <label class=\"form-label-booking\">Chủ đất</label>\n            <input type=\"text\" class=\"form-input-booking\" value=\"\" disabled style=\"background:#F1F5F9; color:#475569;\">\n          </div>\n\n          <div style=\"display:grid; grid-template-columns: 1fr 1fr; gap: 12px;\">\n            <div class=\"form-group-booking\">\n              <label for=\"bookingDate\" class=\"form-label-booking\">Ngày hẹn mong muốn *</label>\n              <input type=\"date\" id=\"bookingDate\" class=\"form-input-booking\" required>\n            </div>\n            <div class=\"form-group-booking\">\n              <label for=\"bookingTime\" class=\"form-label-booking\">Khung giờ *</label>\n              <select id=\"bookingTime\" class=\"form-select-booking\" required>\n                <option value=\"08:30\">08:30 - Sáng</option>\n                <option value=\"09:30\" selected>09:30 - Sáng</option>\n                <option value=\"10:30\">10:30 - Sáng</option>\n                <option value=\"14:30\">14:30 - Chiều</option>\n                <option value=\"16:00\">16:00 - Chiều</option>\n                <option value=\"17:00\">17:00 - Chiều</option>\n              </select>\n            </div>\n          </div>\n\n          <div class=\"form-group-booking\">\n            <label for=\"bookingPurpose\" class=\"form-label-booking\">Mục đích gặp mặt</label>\n            <select id=\"bookingPurpose\" class=\"form-select-booking\">\n              <option value=\"Xem thực tế hiện trạng mảnh đất\">Xem thực tế hiện trạng mảnh đất</option>\n              <option value=\"Đối chiếu sổ đỏ và giấy tờ gốc\">Đối chiếu sổ đỏ và giấy tờ gốc</option>\n              <option value=\"Thương lượng giá và điều kiện đặt cọc\">Thương lượng giá và điều kiện đặt cọc</option>\n              <option value=\"Khác\">Khác</option>\n            </select>\n          </div>\n\n          <div class=\"form-group-booking\">\n            <label for=\"bookingNote\" class=\"form-label-booking\">Lời nhắn gửi chủ đất (Tùy chọn)</label>\n            <textarea id=\"bookingNote\" class=\"form-textarea-booking\" rows=\"3\" placeholder=\"Nhập câu hỏi hoặc yêu cầu cụ thể của bạn...\"></textarea>\n          </div>\n        </div>\n        <p id=\"sharedBookingError\" class=\"shared-booking-error\" role=\"alert\"></p><div class=\"modal-footer\">\n          <button type=\"button\" id=\"btnCancelBooking\" class=\"btn-action-outline\">Hủy bỏ</button>\n          <button type=\"submit\" id=\"btnSubmitBooking\" class=\"btn-modal-primary\" style=\"padding:10px 22px; background:#10B981; color:#fff; border:none; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:8px;\">\n            <svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\"><polyline points=\"20 6 9 17 4 12\"/></svg>\n            Gửi yêu cầu gặp mặt\n          </button>\n        </div>\n      </form>\n    </div>\n  </div>";
