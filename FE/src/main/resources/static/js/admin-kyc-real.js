document.addEventListener('DOMContentLoaded',()=>{
 const root=document.querySelector('.kyc-detail-container'),id=new URLSearchParams(location.search).get('id');
 const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let request=null,busy=false;
 async function load(){
  root.textContent='Đang tải hồ sơ xác minh…';
  try{
   if(!id)throw Error('Thiếu mã hồ sơ.');
   const account=await workflowRequest('identity','auth/session');if(account.role!=='ADMIN')throw Error('Cần đăng nhập quản trị viên.');
   request=await workflowRequest('profile','verifications/'+encodeURIComponent(id));
   const profile=await workflowRequest('profile','profiles/'+encodeURIComponent(request.profileId));
   root.innerHTML=`<a class="adm-btn" href="admin.html#kycSection">‹ Về danh sách hồ sơ</a><section class="adm-panel"><div class="adm-panel-header"><div><h2>${escape(profile.fullName||profile.email)}</h2><p>${escape(profile.email)} · ${escape(profile.phone||'')}</p></div></div><div style="padding:0 24px 24px"><p>Mã hồ sơ: ${escape(request.id)}</p><p>Ngày gửi: ${escape(request.createdAt?new Date(request.createdAt).toLocaleString('vi-VN'):'—')}</p><p>CCCD: ${escape(request.idCardNumber||'Chưa có số')}</p><p>Trạng thái: ${escape(({PENDING:'Chờ duyệt',APPROVED:'Đã duyệt',REJECTED:'Bị từ chối'})[request.status]||request.status)}</p><p>${escape(request.adminFeedback||'')}</p><div class="cccd-cards-grid" id="realKycImages"></div><p class="adm-notice">Chỉ đối chiếu giấy tờ khi xét duyệt. Không tải xuống hoặc chia sẻ thông tin cá nhân.</p><div id="realKycActions" class="adm-actions"></div><p id="kycDecisionError" role="alert"></p></div></section>`;
   [request.idCardFrontUrl,request.idCardBackUrl].forEach((value,index)=>{
    const box=document.createElement('div'),title=document.createElement('h3');title.textContent=index?'Mặt sau CCCD':'Mặt trước CCCD';box.append(title);
    let url;try{url=new URL(value,location.href);if(!value||!['http:','https:'].includes(url.protocol))url=null;}catch(_){}
    if(url){const image=document.createElement('img');image.src=url.href;image.alt=title.textContent;image.style='width:100%;max-height:400px;object-fit:contain;border:1px solid #e2e8f0;border-radius:8px';image.onerror=()=>image.replaceWith(document.createTextNode('Không tải được ảnh hồ sơ.'));box.append(image);}else box.append(document.createTextNode('Hồ sơ chưa có ảnh này.'));
    root.querySelector('#realKycImages').append(box);
   });
   if(request.status==='PENDING')for(const [status,label]of [['REJECTED','Từ chối'],['APPROVED','Chấp thuận']]){const button=document.createElement('button');button.className='adm-btn';button.textContent=label;button.onclick=()=>review(status);root.querySelector('#realKycActions').append(button);}
  }catch(e){root.textContent='Không tải được hồ sơ: '+e.message;}
 }
 async function review(status){
  if(busy||request?.status!=='PENDING')return;
  const feedback=status==='REJECTED'?prompt('Nhập lý do từ chối hồ sơ:'):'';if(status==='REJECTED'&&!feedback?.trim())return;
  if(status==='APPROVED'&&!confirm('Chấp thuận hồ sơ và cấp quyền người bán cho tài khoản này?'))return;
  busy=true;root.querySelectorAll('#realKycActions button').forEach(b=>b.disabled=true);
  try{request=await workflowRequest('profile','verifications/'+encodeURIComponent(id)+'/review',{method:'PUT',body:JSON.stringify({status,adminFeedback:feedback?.trim()||''})});await load();}
  catch(e){root.querySelector('#kycDecisionError').textContent='Chưa lưu được quyết định: '+e.message;root.querySelectorAll('#realKycActions button').forEach(b=>b.disabled=false);}
  finally{busy=false;}
 }
 load();
});
