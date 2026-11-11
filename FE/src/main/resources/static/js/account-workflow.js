// Real account and seller verification requests. Writes are never simulated.
async function workflowRequest(service, endpoint, options = {}) {
 const token=localStorage.getItem('landvista_token');
 const headers={...(token?{Authorization:'Bearer '+token}:{}),...(options.body instanceof FormData?{}:{'Content-Type':'application/json'}),...options.headers};
 let response;
 try { response=await fetch('http://localhost:'+({identity:8081,profile:8082,property:8083}[service])+'/api/'+endpoint,{...options,headers}); }
 catch (_) { throw new Error('Không kết nối được máy chủ. Thông tin chưa được gửi, vui lòng thử lại.'); }
 const text=await response.text();let data;try{data=JSON.parse(text)}catch(_){data=text}
 if(!response.ok) throw new Error(data?.message || data?.error || text || 'Yêu cầu thất bại');
 return data;
}
function saveWorkflowSession(account,profile) {
 const seller=['VERIFIED','APPROVED'].includes(profile.kycStatus);
 const user={id:account.id,profileId:profile.id,email:account.email,phone:account.phone,name:profile.fullName,role:account.role==='ADMIN'?'ADMIN':seller||profile.kycStatus==='PENDING'?'SELLER':'BUYER',kycStatus:profile.kycStatus,isSeller:seller,isAdmin:account.role==='ADMIN',avatar:profile.avatarUrl||'pictures/profile/user-avatar.png',accountTier:profile.accountTier,status:account.status};
 localStorage.setItem('landvista_currentUser',JSON.stringify(user));localStorage.setItem('sellerKycStatus',user.kycStatus);localStorage.setItem('isSeller',seller?'true':'false');return user;
}
async function refreshWorkflowSession() {
 const account=await workflowRequest('identity','auth/session');
 const profile=await workflowRequest('profile','profiles/account/'+encodeURIComponent(account.id));
 return saveWorkflowSession(account,profile);
}
