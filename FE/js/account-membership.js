let membershipRevision=0, membershipBadgeToken=null;
async function refreshAccountMembership(){
 const badge=document.getElementById('accountMembership');if(!badge)return;
 const revision=++membershipRevision,token=localStorage.getItem('landvista_token');
 if(!token||membershipBadgeToken!==token){badge.hidden=true;membershipBadgeToken=null;}
 if(!token)return;
 try{
  const account=await workflowRequest('identity','auth/session');
  const viewer=typeof getAuthUser==='function'?getAuthUser():null;
  const requested=new URLSearchParams(location.search).get('accountId');
  if(revision!==membershipRevision)return;
  if(!account?.id||account.id!==viewer?.id||(requested&&requested!==account.id)){badge.hidden=true;membershipBadgeToken=null;return;}
  let membership;
  try{membership=await workflowRequest('payment','payments/vip');}catch(_){membership=null;}
  if(revision!==membershipRevision||localStorage.getItem('landvista_token')!==token||getAuthUser()?.id!==account.id)return;
  badge.className='account-membership';badge.href='upgrade-account.html';
  if(!membership){badge.textContent='Xem hạng / nâng cấp tài khoản';badge.title='Chưa tải được hạng tài khoản. Bấm để thử lại.';}
  else if(membership.active){
   const tiers={SILVER:['Gói Bạc','silver'],GOLD:['Gói Vàng','gold'],DIAMOND:['Gói Kim cương','diamond']};
   const tier=tiers[membership.planCode]||['Gói VIP','vip'];badge.textContent='♛ '+tier[0];badge.classList.add('tier-'+tier[1]);
   badge.title=membership.expiresAt?'Có hiệu lực đến '+new Date(membership.expiresAt).toLocaleDateString('vi-VN'):tier[0];
  }else{badge.textContent='Nâng cấp tài khoản';badge.classList.add('tier-free');badge.title='Xem các gói nâng cấp tài khoản';}
  membershipBadgeToken=token;badge.hidden=false;
 }catch(_){if(revision===membershipRevision){badge.hidden=true;membershipBadgeToken=null;}}
}
document.addEventListener('DOMContentLoaded',refreshAccountMembership);
window.addEventListener('account-refreshed',refreshAccountMembership);
window.addEventListener('focus',refreshAccountMembership);
window.addEventListener('storage',event=>{if(!event.key||['landvista_token','landvista_currentUser','landvista_membership_updated'].includes(event.key))refreshAccountMembership();});
