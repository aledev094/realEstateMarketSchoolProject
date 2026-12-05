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
  const endpoint=d.posterAccountId?'profiles/public/account/'+encodeURIComponent(d.posterAccountId):d.profileId?'profiles/public/'+encodeURIComponent(d.profileId):null;if(!endpoint)throw Error('Thiếu mã người đăng.');
  const p=await workflowRequest('profile',endpoint);if(!p?.id||!p?.accountId||(d.profileId&&p.id!==d.profileId))throw Error('Không tìm thấy chủ bài đăng.');demandPosterProfile=p;
  setDemandText('#demandPosterName',p.fullName||'Người đăng');const avatar=document.getElementById('demandPosterAvatar');avatar.src=accountAvatarUrl({avatar:p.avatarUrl});avatar.alt=p.fullName||'Người đăng';avatar.onerror=()=>{avatar.onerror=null;avatar.src=accountAvatarUrl(null);};
  const href=sellerProfileLink(p);for(const id of ['demandPoster','demandPosterProfile','contactDemandPoster']){const link=document.getElementById(id);link.href=href;link.removeAttribute('aria-disabled');link.removeAttribute('tabindex');}
  updateDemandMeetingButton();
  setDemandText('#demandPosterVerified',['VERIFIED','APPROVED'].includes(p.kycStatus)?'✓ Đã xác minh danh tính':p.kycStatus==='PENDING'?'Đang chờ xác minh':'Chưa xác minh danh tính');setDemandText('#demandPosterJoined',p.createdAt?'Tham gia từ '+demandDate(p.createdAt):'');
  renderDemandWorkflowPanel();
 }catch(error){setDemandText('#demandPosterName','Không tải được người đăng');document.getElementById('demandPosterAvatar').src=accountAvatarUrl(null);demandPosterProfile=null;updateDemandMeetingButton();for(const id of ['demandPoster','demandPosterProfile','contactDemandPoster']){const link=document.getElementById(id);link.removeAttribute('href');link.setAttribute('aria-disabled','true');link.tabIndex=-1;}}
}

async function renderDemandWorkflowPanel() {
  if (!currentDemand || !demandPosterProfile) return;
  const user = typeof getAuthUser === 'function' ? getAuthUser() : null;
  const content = document.getElementById('demandDetailContent');
  if (!content) return;

  let panel = document.getElementById('lvDemandWorkflowPanel');
  if (!panel) {
    panel = document.createElement('section');
    panel.id = 'lvDemandWorkflowPanel';
    panel.style.cssText = 'background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:20px;margin:20px 0;';
    const similar = document.getElementById('similarDemandList')?.closest('section');
    if (similar) similar.parentNode.insertBefore(panel, similar);
    else content.append(panel);
  }
  panel.replaceChildren();

  const isOwner = Boolean(user && (user.id === demandPosterProfile.accountId || user.profileId === currentDemand.profileId));
  const isVerifiedSeller = Boolean(user && !isOwner && (user.isSeller || ['VERIFIED', 'APPROVED'].includes(user.kycStatus)));

  if (isOwner) {
    const header = document.createElement('div');
    header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;';
    const h3 = document.createElement('h3');
    h3.style.margin = '0';
    h3.textContent = 'Quản lý bài tìm đất & Đề xuất từ người bán';
    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;';

    const btnEdit = document.createElement('button');
    btnEdit.type = 'button';
    btnEdit.textContent = 'Chỉnh sửa tiêu đề / mô tả';
    btnEdit.style.cssText = 'border:1px solid #cbd5e1;background:#fff;padding:8px 12px;border-radius:8px;cursor:pointer;font-weight:600;';
    btnEdit.onclick = async () => {
      const nextTitle = await LVFeedback.input('Tiêu đề mới:', currentDemand.title || '');
      if (nextTitle === null) return;
      const nextDesc = await LVFeedback.input('Mô tả nhu cầu mới:', currentDemand.description || '');
      if (nextDesc === null) return;
      try {
        await workflowRequest('demand', `demands/${encodeURIComponent(currentDemand.id)}`, {
          method: 'PUT',
          body: JSON.stringify({ title: nextTitle.trim() || currentDemand.title, description: nextDesc.trim() })
        });
        LVFeedback.notify('Đã cập nhật bài tìm đất!', 'success');
        await loadDemandDetail();
      } catch (err) { LVFeedback.notify('Không cập nhật được: ' + err.message, 'error'); }
    };
    actions.append(btnEdit);

    if (currentDemand.status === 'ACTIVE') {
      const btnClose = document.createElement('button');
      btnClose.type = 'button';
      btnClose.textContent = 'Đóng bài tìm đất';
      btnClose.style.cssText = 'border:0;background:#ef4444;color:#fff;padding:8px 12px;border-radius:8px;cursor:pointer;font-weight:600;';
      btnClose.onclick = async () => {
        if (!await LVFeedback.ask('Bạn chắc chắn muốn đóng bài tìm mua này?')) return;
        try {
          await workflowRequest('demand', `demands/${encodeURIComponent(currentDemand.id)}/close`, { method: 'PATCH' });
          LVFeedback.notify('Đã đóng bài tìm mua.', 'success');
          await loadDemandDetail();
        } catch (err) { LVFeedback.notify('Không thể đóng bài: ' + err.message, 'error'); }
      };
      actions.append(btnClose);
    }

    header.append(h3, actions);
    panel.append(header);

    const listBox = document.createElement('div');
    listBox.textContent = 'Đang tải danh sách đề xuất BĐS…';
    listBox.style.cssText = 'display:flex;flex-direction:column;gap:10px;';
    panel.append(listBox);

    try {
      const proposals = await workflowRequest('demand', `demands/${encodeURIComponent(currentDemand.id)}/proposals`);
      const items = Array.isArray(proposals) ? proposals : [];
      listBox.replaceChildren();
      if (!items.length) {
        listBox.innerHTML = '<p style="margin:0;color:#64748b;font-size:13.5px;">Chưa có người bán nào gửi đề xuất bất động sản cho yêu cầu này.</p>';
        return;
      }
      items.forEach(pr => {
        const card = document.createElement('div');
        card.style.cssText = 'padding:14px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;';
        const top = document.createElement('div');
        top.style.cssText = 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;';
        const who = document.createElement('strong');
        who.textContent = (pr.sellerName || 'Người bán') + (pr.sellerPhone ? ' · SĐT: ' + pr.sellerPhone : '');
        const badge = document.createElement('span');
        badge.style.cssText = 'font-size:12px;font-weight:700;color:' + (pr.status === 'ACCEPTED' ? '#059669' : pr.status === 'REJECTED' ? '#dc2626' : '#d97706');
        badge.textContent = ({ PENDING: 'Chờ duyệt', ACCEPTED: 'Đã chấp nhận', REJECTED: 'Đã từ chối' })[pr.status] || pr.status;
        top.append(who, badge);

        const note = document.createElement('p');
        note.style.cssText = 'margin:4px 0 8px;font-size:13.5px;color:#334155;';
        note.textContent = pr.note || '';

        const row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;';
        if (pr.propertyId) {
          const propLink = document.createElement('a');
          propLink.href = 'property-detail.html?id=' + encodeURIComponent(pr.propertyId);
          propLink.textContent = 'Xem BĐS đề xuất →';
          propLink.style.cssText = 'color:#059669;font-weight:700;font-size:13px;';
          row.append(propLink);
        }
        if (pr.status === 'PENDING') {
          for (const [st, lbl] of [['ACCEPTED', 'Chấp nhận đề xuất'], ['REJECTED', 'Từ chối']]) {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = lbl;
            b.style.cssText = st === 'ACCEPTED'
              ? 'border:0;background:#059669;color:#fff;padding:6px 12px;border-radius:6px;cursor:pointer;font-weight:600;font-size:12.5px;'
              : 'border:1px solid #cbd5e1;background:#fff;color:#475569;padding:6px 12px;border-radius:6px;cursor:pointer;font-weight:600;font-size:12.5px;';
            b.onclick = async () => {
              b.disabled = true;
              try {
                await workflowRequest('demand', `demands/proposals/${encodeURIComponent(pr.id)}/status?status=${st}`, { method: 'PATCH' });
                await loadDemandDetail();
              } catch (err) { LVFeedback.notify('Lỗi phản hồi đề xuất: ' + err.message, 'error'); b.disabled = false; }
            };
            row.append(b);
          }
        }
        card.append(top, note, row);
        listBox.append(card);
      });
    } catch (err) {
      listBox.textContent = 'Không tải được danh sách đề xuất: ' + err.message;
    }
  } else if (isVerifiedSeller && demandIsActive(currentDemand)) {
    panel.innerHTML = `
      <h3 style="margin:0 0 8px;font-size:17px;color:#0f172a;">Bạn có bất động sản phù hợp? Gửi đề xuất cho người mua</h3>
      <p style="margin:0 0 12px;font-size:13px;color:#64748b;">Chọn 1 bài đăng đã được duyệt của bạn kèm lời nhắn để đề xuất trực tiếp.</p>
      <form id="lvSendProposalForm" style="display:flex;flex-direction:column;gap:10px;">
        <select id="lvProposalPropertySelect" required style="padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13.5px;">
          <option value="">Đang tải bài đăng của bạn…</option>
        </select>
        <textarea id="lvProposalNote" rows="3" required placeholder="Giới thiệu ngắn gọn vì sao BĐS này phù hợp với yêu cầu của người mua..." style="padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:13.5px;"></textarea>
        <button type="submit" style="align-self:flex-start;border:0;background:#059669;color:#fff;padding:10px 18px;border-radius:8px;font-weight:700;cursor:pointer;">Gửi đề xuất bất động sản</button>
      </form>`;
    const select = panel.querySelector('#lvProposalPropertySelect');
    try {
      const myProps = await workflowRequest('property', 'properties/my-listings');
      const eligible = (Array.isArray(myProps) ? myProps : []).filter(p => p.status === 'AVAILABLE');
      select.replaceChildren();
      if (!eligible.length) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = 'Bạn chưa có bài đăng AVAILABLE nào để đề xuất.';
        select.append(opt);
      } else {
        eligible.forEach(p => {
          const opt = document.createElement('option');
          opt.value = p.id;
          opt.textContent = `${p.title} (${typeof formatPriceVND === 'function' ? formatPriceVND(p.price) : p.price})`;
          select.append(opt);
        });
      }
    } catch (_) {
      select.innerHTML = '<option value="">Không tải được danh sách bài đăng của bạn</option>';
    }
    panel.querySelector('#lvSendProposalForm').addEventListener('submit', async ev => {
      ev.preventDefault();
      const propertyId = select.value;
      const note = panel.querySelector('#lvProposalNote').value.trim();
      if (!propertyId) { LVFeedback.notify('Vui lòng chọn một bài đăng bất động sản đang mở bán.', 'warning'); return; }
      const btn = ev.target.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        await workflowRequest('demand', `demands/${encodeURIComponent(currentDemand.id)}/proposals`, {
          method: 'POST',
          body: JSON.stringify({ propertyId, note })
        });
        LVFeedback.notify('Đã gửi đề xuất bất động sản thành công! Chủ bài đăng sẽ nhận được thông báo.', 'success');
        ev.target.reset();
      } catch (err) {
        LVFeedback.notify('Không thể gửi đề xuất: ' + err.message, 'error');
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  } else {
    panel.hidden = true;
  }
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
async function shareDemand(){const url=new URL(location.href);url.search=new URLSearchParams({id:currentDemand?.id||''}).toString();try{await navigator.clipboard.writeText(url.href);setDemandText('#demandActionMessage','Đã sao chép liên kết.');}catch(error){LVFeedback.share('Sao chép liên kết bài đăng:',url.href);}}
