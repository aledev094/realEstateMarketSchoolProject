
const workflowEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const workflowStatus=value=>({PENDING:'Chờ duyệt',APPROVED:'Đã duyệt',REJECTED:'Bị từ chối',VERIFIED:'Đã xác thực',UNVERIFIED:'Chưa xác thực',ACTIVE:'Hoạt động',LOCKED:'Đã khóa'}[value]||value||'');
async function loadAdminAccounts(){
 const users=document.querySelector('#usersTable tbody'),kyc=document.querySelector('#kycSection tbody');
 if(!users||!kyc)return;
 users.innerHTML='<tr><td colspan="7">Đang tải tài khoản…</td></tr>';kyc.innerHTML='<tr><td colspan="5">Đang tải hồ sơ…</td></tr>';
 try{
 const [accounts,profiles,requests]=await Promise.all([workflowRequest('identity','auth/accounts'),workflowRequest('profile','profiles'),workflowRequest('profile','verifications')]);
 const userCount=document.querySelector('#usersSection .status-pill.info');if(userCount)userCount.textContent=accounts.length+' tài khoản';
 const cards=document.querySelectorAll('.metric-card');
 if(cards[0]){cards[0].querySelector('.metric-number').textContent=accounts.length;cards[0].querySelector('.metric-sub').textContent=accounts.filter(a=>a.status==='ACTIVE').length+' đang hoạt động';}
 if(cards[2]){cards[2].querySelector('.metric-number').textContent=requests.filter(r=>r.status==='PENDING').length;cards[2].querySelector('.metric-sub').textContent='Hồ sơ chờ xét duyệt';}
 const byAccount=new Map(profiles.map(p=>[p.accountId,p])),byProfile=new Map(profiles.map(p=>[p.id,p]));
 users.innerHTML=accounts.map(a=>{const p=byAccount.get(a.id)||{},seller=p.kycStatus==='VERIFIED';return '<tr><td><input type="checkbox"></td><td><strong>'+workflowEscape(p.fullName||a.email)+'</strong><div>'+workflowEscape(a.email)+' · '+workflowEscape(a.phone)+'</div></td><td><span class="role-badge '+(seller?'seller':'buyer')+'">'+(a.role==='ADMIN'?'Quản trị viên':seller?'Người bán':'Người mua')+'</span></td><td>'+workflowEscape(a.createdAt)+'</td><td>'+workflowEscape(workflowStatus(a.status))+' · '+workflowEscape(workflowStatus(p.kycStatus))+'</td><td><a href="user-profile.html?id='+encodeURIComponent(p.id||'')+'">Xem hồ sơ</a></td></tr>';}).join('')||'<tr><td colspan="7">Chưa có tài khoản.</td></tr>';
 kyc.innerHTML=requests.map(r=>{const p=byProfile.get(r.profileId)||{};return '<tr><td><strong>'+workflowEscape(p.fullName)+'</strong><div>'+workflowEscape(p.email)+'</div></td><td>'+workflowEscape(r.id)+'<div>'+workflowEscape(r.createdAt)+'</div></td><td>CCCD hai mặt</td><td>'+workflowEscape(workflowStatus(r.status))+'</td><td style="text-align:right"><a class="btn-review-now" href="admin-kyc-detail.html?id='+encodeURIComponent(r.id)+'">'+(r.status==='PENDING'?'Xem chi tiết & Duyệt':'Xem kết quả')+'</a></td></tr>';}).join('')||'<tr><td colspan="5">Chưa có yêu cầu cấp quyền người bán.</td></tr>';
 const badge=document.querySelector('#kycSection .status-pill');if(badge)badge.textContent=requests.filter(r=>r.status==='PENDING').length+' hồ sơ chờ duyệt';
 }catch(error){for(const body of [users,kyc])body.innerHTML='<tr><td colspan="7">'+workflowEscape(error.message)+'</td></tr>';}
}
async function loadKycDetail(){
 const container=document.querySelector('.kyc-detail-container');if(!container)return;
 container.textContent='Đang tải hồ sơ…';
 try{
 const id=new URLSearchParams(location.search).get('id');if(!id)throw new Error('Thiếu mã hồ sơ cần xét duyệt.');
 const request=await workflowRequest('profile','verifications/'+encodeURIComponent(id));
 const profile=await workflowRequest('profile','profiles/'+encodeURIComponent(request.profileId));
 const localImages=[];
 for (const field of ['idCardFrontUrl','idCardBackUrl','selfieUrl']) {
   const url=request[field];
   if(url?.startsWith('/api/uploads/files/')) {
     const response=await fetch('http://localhost:8082'+url,{headers:{Authorization:'Bearer '+localStorage.getItem('landvista_token')}});
     if(!response.ok)throw new Error('Không tải được ảnh hồ sơ');
     request[field]=URL.createObjectURL(await response.blob());localImages.push(request[field]);
   }
 }
 window.addEventListener('pagehide',()=>localImages.forEach(url=>URL.revokeObjectURL(url)),{once:true});
 const image=(url,label)=>/^(https?:|blob:)/.test(url||'')?'<a target="_blank" rel="noopener" href="'+workflowEscape(url)+'"><img alt="'+label+'" src="'+workflowEscape(url)+'" style="max-width:100%;max-height:340px;object-fit:contain"></a>':'';
 container.innerHTML='<a href="admin.html#kycSection">← Danh sách hồ sơ</a><h1>Hồ sơ đăng ký người bán</h1><h2>'+workflowEscape(profile.fullName)+'</h2><p>'+workflowEscape(profile.email)+' · '+workflowEscape(profile.phone)+'</p><p>CCCD: '+workflowEscape(request.idCardNumber)+'</p><p>Trạng thái: '+workflowEscape(workflowStatus(request.status))+'</p><div style="display:flex;gap:20px">'+image(request.idCardFrontUrl,'Mặt trước CCCD')+image(request.idCardBackUrl,'Mặt sau CCCD')+image(request.selfieUrl,'Ảnh chân dung')+'</div><p>'+workflowEscape(request.adminFeedback||'')+'</p>'+(request.status==='PENDING'?'<p><button class="btn-reject" data-review="REJECTED">Từ chối</button> <button class="btn-approve" data-review="APPROVED">Chấp thuận</button></p>':'');
 for(const button of container.querySelectorAll('[data-review]'))button.addEventListener('click',async()=>{
 const status=button.dataset.review,adminFeedback=status==='REJECTED'?prompt('Nhập lý do từ chối hồ sơ:'):'';if(status==='REJECTED'&&!adminFeedback?.trim())return;
 container.querySelectorAll('button').forEach(b=>b.disabled=true);
 try{await workflowRequest('profile','verifications/'+encodeURIComponent(id)+'/review',{method:'PUT',body:JSON.stringify({status,adminFeedback})});await loadKycDetail();}
 catch(error){alert(error.message);container.querySelectorAll('button').forEach(b=>b.disabled=false);}
 });
 }catch(error){container.textContent=error.message;}
}
document.addEventListener('DOMContentLoaded',()=>{loadAdminAccounts();loadKycDetail();});
window.addEventListener('focus',()=>{if(document.getElementById('usersTable'))loadAdminAccounts();});
