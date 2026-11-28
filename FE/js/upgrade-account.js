const upgradeState={plans:[],membership:null,account:null,selected:null,requestId:null,busy:false,revision:0};
const upgradeMoney=value=>Number(value).toLocaleString('vi-VN')+' VNĐ';
async function loadUpgradePage(){
 const revision=++upgradeState.revision,status=document.getElementById('upgradeStatus');
 document.querySelectorAll('[data-choose]').forEach(b=>b.disabled=true);status.textContent='Đang tải thông tin gói…';
 try{
  const plans=await workflowRequest('payment','payments/plans');
  if(!Array.isArray(plans)||!['SILVER','GOLD','DIAMOND'].every(code=>plans.some(p=>p.code===code)))throw Error('Không tải đủ thông tin các gói.');
  let account=null,membership=null;
  if(localStorage.getItem('landvista_token')){account=await workflowRequest('identity','auth/session');membership=await workflowRequest('payment','payments/vip');}
  if(revision!==upgradeState.revision)return;
  Object.assign(upgradeState,{plans,account,membership});
  const ranks={SILVER:1,GOLD:2,DIAMOND:3};
  plans.forEach(plan=>{
   const card=document.querySelector('[data-plan="'+plan.code+'"]');if(!card)return;
   card.querySelector('[data-price]').textContent=Number(plan.price).toLocaleString('vi-VN');
   card.querySelector('[data-duration]').textContent=plan.durationMonths+' tháng';
   const button=card.querySelector('[data-choose]'),current=membership?.active&&membership.planCode===plan.code;
   const lower=membership?.active&&ranks[membership.planCode]>ranks[plan.code];
   button.textContent=current?'Gói đang sử dụng':lower?'Đang sử dụng gói cao hơn':'Chọn '+plan.name.toLocaleLowerCase('vi')+' →';
   button.disabled=current||lower;
  });
  status.textContent=membership?.active?'Gói hiện tại: '+(plans.find(p=>p.code===membership.planCode)?.name||'VIP')+(membership.expiresAt?' · Hết hạn '+new Date(membership.expiresAt).toLocaleDateString('vi-VN'):''):'';
 }catch(e){
  if(revision!==upgradeState.revision)return;
  status.textContent='Chưa tải được thông tin gói hoặc phiên đăng nhập. ';
  const retry=document.createElement('button');retry.textContent='Thử lại';retry.onclick=loadUpgradePage;status.append(retry);
  const login=document.createElement('a');login.textContent=' Đăng nhập lại';login.href='login.html?redirect=upgrade-account.html';status.append(login);
 }
}
async function chooseUpgradePlan(code){
 if(upgradeState.busy)return;
 if(!upgradeState.account){location.href='login.html?redirect=upgrade-account.html';return;}
 const plan=upgradeState.plans.find(p=>p.code===code);if(!plan)return;
 const dialog=document.getElementById('planCheckout'),confirm=document.getElementById('confirmPlanPurchase'),error=document.getElementById('checkoutError');
 upgradeState.selected=plan;upgradeState.requestId=crypto.randomUUID();
 document.getElementById('checkoutSummary').textContent=plan.name+' · '+upgradeMoney(plan.price)+' · '+plan.durationMonths+' tháng';
 document.getElementById('checkoutWallet').textContent='Đang kiểm tra số dư ví…';error.textContent='';confirm.disabled=true;dialog.showModal();
 try{
  const wallet=await workflowRequest('payment','payments/wallet');
  if(upgradeState.selected!==plan)return;
  document.getElementById('checkoutWallet').textContent='Số dư ví: '+upgradeMoney(wallet.balance);
  confirm.disabled=Number(wallet.balance)<Number(plan.price);
  if(confirm.disabled)error.textContent='Số dư ví chưa đủ để mua gói này. Tài khoản chưa bị trừ tiền.';
 }catch(e){error.textContent='Không tải được số dư ví. Vui lòng đóng và thử lại.';}
}
async function confirmUpgradePlan(){
 if(upgradeState.busy||!upgradeState.selected)return;
 const button=document.getElementById('confirmPlanPurchase'),error=document.getElementById('checkoutError');
 const plan=upgradeState.selected,token=localStorage.getItem('landvista_token');
 upgradeState.busy=true;button.disabled=true;error.textContent='';
 document.querySelector('.checkout-close').disabled=true;
 try{
  const account=await workflowRequest('identity','auth/session');
  if(account.id!==upgradeState.account.id)throw Error('Tài khoản đăng nhập đã thay đổi. Vui lòng tải lại trang.');
  const tx=await workflowRequest('payment','payments/plan-purchases',{method:'POST',body:JSON.stringify({planCode:plan.code,requestId:upgradeState.requestId})});
  if(tx.status!=='SUCCESS')throw Error('Giao dịch chưa hoàn tất. Hạng tài khoản chưa được cập nhật.');
  if(localStorage.getItem('landvista_token')!==token)throw Error('Phiên đăng nhập đã thay đổi. Vui lòng kiểm tra lại gói.');
  localStorage.setItem('landvista_membership_updated',account.id+':'+Date.now());
  document.getElementById('planCheckout').close();await loadUpgradePage();
  document.getElementById('upgradeStatus').textContent='Đã kích hoạt '+plan.name+'. Về hồ sơ để xem hạng tài khoản.';
  const back=document.createElement('a');back.href='profile.html';back.textContent=' Về hồ sơ →';document.getElementById('upgradeStatus').append(back);
 }catch(e){error.textContent='Chưa hoàn tất nâng cấp: '+e.message;}
 finally{upgradeState.busy=false;button.disabled=false;document.querySelector('.checkout-close').disabled=false;}
}
document.addEventListener('DOMContentLoaded',()=>{
 document.querySelectorAll('[data-choose]').forEach(button=>button.addEventListener('click',()=>chooseUpgradePlan(button.dataset.choose)));
 document.getElementById('confirmPlanPurchase').addEventListener('click',confirmUpgradePlan);
 document.getElementById('planCheckout').addEventListener('cancel',event=>{if(upgradeState.busy)event.preventDefault();});
 loadUpgradePage();
});
