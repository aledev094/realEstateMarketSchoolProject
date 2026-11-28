let currentDemand=null,demandPosterProfile=null,demandSaved=false;
function demandBudgetText(d){const money=value=>typeof formatPriceVND==='function'?formatPriceVND(value):Number(value).toLocaleString('vi-VN')+' đồng';if(d.minPrice!=null&&d.maxPrice!=null)return Number(d.minPrice)===Number(d.maxPrice)?money(d.maxPrice):money(d.minPrice)+' – '+money(d.maxPrice);if(d.maxPrice!=null)return 'Dưới '+money(d.maxPrice);if(d.minPrice!=null)return 'Từ '+money(d.minPrice);return 'Chưa nêu ngân sách';}
function demandAreaText(d){if(d.minArea!=null&&d.maxArea!=null)return d.minArea+' – '+d.maxArea+' m²';if(d.minArea!=null)return 'Từ '+d.minArea+' m²';if(d.maxArea!=null)return 'Đến '+d.maxArea+' m²';return 'Chưa nêu yêu cầu';}
function setDemandText(selector,value){document.querySelectorAll(selector).forEach(el=>el.textContent=value);}
function demandDate(value){const date=new Date(value);return value&&!isNaN(date)?date.toLocaleDateString('vi-VN'):'';}
function demandIsActive(d){return d.status==='ACTIVE'&&(!d.expiresAt||new Date(d.expiresAt)>new Date());}

function updateDemandMeetingButton(){
 const button=document.getElementById('bookDemandMeeting');if(!button)return;
 const own=Boolean(demandPosterProfile&&getAuthUser()?.id&&demandPosterProfile.accountId===getAuthUser().id);
 button.disabled=!demandPosterProfile||!currentDemand||!demandIsActive(currentDemand)||own;
 button.title=own?'Bạn không thể gửi yêu cầu gặp mặt cho chính mình.':currentDemand&&!demandIsActive(currentDemand)?'Bài đăng đã đóng hoặc hết hạn.':'';
}
function initDemandBooking(){
 initSharedBooking({triggerId:'bookDemandMeeting',getContext:()=>({kind:'demand',id:currentDemand?.id}),
  onSuccess:owner=>setDemandText('#demandActionMessage,#demandBookingStatus','Đã gửi yêu cầu gặp mặt đến '+(owner.fullName||'chủ bài đăng')+'. Bạn có thể theo dõi tại Hồ sơ → Cuộc hẹn.')});
}
window.addEventListener('account-refreshed',updateDemandMeetingButton);
document.addEventListener('DOMContentLoaded',()=>{
 loadDemandDetail();document.getElementById('saveDemand').addEventListener('click',toggleDemandSave);document.getElementById('shareDemand').addEventListener('click',shareDemand);
 initDemandBooking();
});
async function loadDemandDetail(){
 currentDemand=null;demandPosterProfile=null;updateDemandMeetingButton();
 for(const id of ['demandPoster','demandPosterProfile','contactDemandPoster']){const link=document.getElementById(id);link.removeAttribute('href');link.setAttribute('aria-disabled','true');link.tabIndex=-1;}
 const status=document.getElementById('demandPageStatus'),content=document.getElementById('demandDetailContent');content.hidden=true;status.hidden=false;status.textContent='Đang tải bài tìm mua…';
 const id=new URLSearchParams(location.search).get('id');if(!id){status.textContent='Thiếu mã bài đăng tìm mua.';return;}
 try{
  const d=await workflowRequest('demand','demands/'+encodeURIComponent(id));if(!d?.id)throw new Error('Không tìm thấy bài đăng tìm mua.');currentDemand=d;
  document.title=d.title+' — LandVista';setDemandText('#demandDetailTitle',d.title);setDemandText('#demandBreadcrumb',d.title);setDemandText('#demandCode','Mã yêu cầu: '+d.id);
  setDemandText('#demandStatus',demandIsActive(d)?'Đang tìm mua':d.status==='ACTIVE'?'Đã hết hạn':d.status==='MATCHED'?'Đã tìm được đất':'Đã đóng');
  const locationText=[d.desiredWard,d.desiredDistrict,d.desiredCity].filter(Boolean).join(', ');setDemandText('#demandDetailLocation',locationText||'Chưa nêu khu vực');
  const values={budget:demandBudgetText(d),area:demandAreaText(d),type:d.desiredPropertyType||'Chưa nêu yêu cầu',purpose:d.purchasePurpose||'Chưa nêu yêu cầu',legal:d.legalRequirement||'Chưa nêu yêu cầu',timeframe:d.purchaseTimeframe||'Chưa nêu yêu cầu',frontage:d.minFrontage!=null?'Từ '+d.minFrontage+' m':'Chưa nêu yêu cầu',road:d.roadAccess||'Chưa nêu yêu cầu'};
  for(const [key,value]of Object.entries(values))setDemandText('[data-demand="'+key+'"]',value);
  setDemandText('#demandCreatedAt',d.createdAt?'Đăng ngày '+demandDate(d.createdAt):'');setDemandText('#demandUpdatedAt',d.updatedAt?'Cập nhật '+demandDate(d.updatedAt):'');setDemandText('#demandDescription',d.description||'Người đăng chưa bổ sung mô tả.');
  const list=document.getElementById('demandPriorityList');list.replaceChildren();const criteria=(d.priorityCriteria||'').split(/\r?\n/).map(line=>line.replace(/^[•*\-]\s*/, '').trim()).filter(Boolean);for(const line of criteria){const item=document.createElement('li');item.textContent=line;list.append(item);}if(!criteria.length)list.textContent='Chưa có tiêu chí bổ sung.';
  setDemandText('#demandPreferredArea',locationText||'Chưa nêu khu vực');setDemandText('#demandLocationNote',d.locationNote||'');document.getElementById('demandLocationNote').hidden=!d.locationNote;setDemandText('#demandContactArea',demandAreaText(d)+(demandIsActive(d)?' · Đang tìm mua':''));
  content.hidden=false;status.hidden=true;
  await Promise.allSettled([loadDemandPoster(d),loadSimilarDemands(d),loadDemandSaveState()]);
 }catch(error){status.textContent='Không tải được bài đăng tìm mua. Bài có thể không tồn tại hoặc máy chủ chưa kết nối.';status.setAttribute('role','alert');}
}
async function loadDemandPoster(d){
 try{
  const endpoint=d.posterAccountId?'profiles/account/'+encodeURIComponent(d.posterAccountId):d.profileId?'profiles/'+encodeURIComponent(d.profileId):null;if(!endpoint)throw Error('Thiếu mã người đăng.');
  const p=await workflowRequest('profile',endpoint);if(!p?.id||!p?.accountId||(d.profileId&&p.id!==d.profileId))throw Error('Không tìm thấy chủ bài đăng.');demandPosterProfile=p;
  setDemandText('#demandPosterName',p.fullName||'Người đăng');const avatar=document.getElementById('demandPosterAvatar');avatar.src=accountAvatarUrl({avatar:p.avatarUrl});avatar.alt=p.fullName||'Người đăng';avatar.onerror=()=>{avatar.onerror=null;avatar.src=accountAvatarUrl(null);};
  const href=sellerProfileLink(p);for(const id of ['demandPoster','demandPosterProfile','contactDemandPoster']){const link=document.getElementById(id);link.href=href;link.removeAttribute('aria-disabled');link.removeAttribute('tabindex');}
  updateDemandMeetingButton();
  setDemandText('#demandPosterVerified',['VERIFIED','APPROVED'].includes(p.kycStatus)?'✓ Đã xác minh danh tính':p.kycStatus==='PENDING'?'Đang chờ xác minh':'Chưa xác minh danh tính');setDemandText('#demandPosterJoined',p.createdAt?'Tham gia từ '+demandDate(p.createdAt):'');
 }catch(error){setDemandText('#demandPosterName','Không tải được người đăng');document.getElementById('demandPosterAvatar').src=accountAvatarUrl(null);demandPosterProfile=null;updateDemandMeetingButton();for(const id of ['demandPoster','demandPosterProfile','contactDemandPoster']){const link=document.getElementById(id);link.removeAttribute('href');link.setAttribute('aria-disabled','true');link.tabIndex=-1;}}
}
async function loadSimilarDemands(d){
 const grid=document.getElementById('similarDemandList');grid.replaceChildren();
 try{
  const params=new URLSearchParams({status:'ACTIVE',page:'0',size:'4'});if(d.desiredCity)params.set('city',d.desiredCity);if(d.desiredPropertyType)params.set('propertyType',d.desiredPropertyType);
  const result=await workflowRequest('demand','demands?'+params);const items=(result.content||[]).filter(item=>item.id!==d.id&&demandIsActive(item)).slice(0,3);
  for(const item of items){const card=document.createElement('a');card.className='demand-related-card';card.href='demand-detail.html?id='+encodeURIComponent(item.id);card.innerHTML='<span class="demand-tag">CẦN MUA</span><strong class="budget"></strong><h3></h3><p></p><footer>Xem chi tiết →</footer>';card.querySelector('.budget').textContent=demandBudgetText(item);card.querySelector('h3').textContent=item.title;card.querySelector('p').textContent=[item.desiredDistrict,item.desiredCity].filter(Boolean).join(', ');grid.append(card);}
  if(!items.length)grid.textContent='Chưa có yêu cầu tìm mua tương tự.';
 }catch(error){grid.textContent='Không tải được các yêu cầu tương tự.';}
}
function updateDemandSaveButton(){const button=document.getElementById('saveDemand');button.textContent=demandSaved?'♥ Đã lưu':'♡ Lưu tin';button.setAttribute('aria-pressed',String(demandSaved));}
async function loadDemandSaveState(){if(!getAuthUser()||!currentDemand)return;try{const data=await workflowRequest('demand','demands/'+encodeURIComponent(currentDemand.id)+'/saved');demandSaved=data.saved===true;updateDemandSaveButton();}catch(error){/* The save action will show an actionable error if the session expired. */}}
async function toggleDemandSave(){if(!currentDemand)return;if(!requireAuth(location.href))return;const button=document.getElementById('saveDemand');if(button.disabled)return;button.disabled=true;const message=document.getElementById('demandActionMessage');message.textContent='';try{const data=await workflowRequest('demand','demands/'+encodeURIComponent(currentDemand.id)+'/save',{method:demandSaved?'DELETE':'POST'});demandSaved=data.saved===true;updateDemandSaveButton();}catch(error){message.textContent='Không lưu được yêu cầu. Vui lòng đăng nhập lại hoặc thử lại.';}finally{button.disabled=false;}}
async function shareDemand(){const url=new URL(location.href);url.search=new URLSearchParams({id:currentDemand?.id||''}).toString();try{await navigator.clipboard.writeText(url.href);setDemandText('#demandActionMessage','Đã sao chép liên kết.');}catch(error){prompt('Sao chép liên kết bài đăng:',url.href);}}
