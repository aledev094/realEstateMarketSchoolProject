const adminDashboard = {accounts:[], profiles:[], requests:[], listings:[], selected:new Set(), busy:new Set(), ready:false,
  tables:Object.fromEntries(['usersSection','listingsSection','kycSection'].map(id=>[id,{page:0,query:'',type:'all',status:'all',newest:true}]))};
const admEscape = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const admDate = value => value ? new Date(value).toLocaleString('vi-VN',{timeZone:'Asia/Bangkok'}) : '—';
const admLabels = {ACTIVE:'Hoạt động',AVAILABLE:'Đang hiển thị',PENDING:'Chờ duyệt',APPROVED:'Đã duyệt',LOCKED:'Đã khóa',UNVERIFIED:'Chưa kích hoạt',HIDDEN:'Đang tạm ẩn',REMOVED:'Đã bị gỡ bỏ',REJECTED:'Bị từ chối',SOLD:'Đã bán',CLOSED:'Đã đóng'};
const admBadge = status => `<span class="adm-status ${['ACTIVE','AVAILABLE','APPROVED'].includes(status)?'good':['REJECTED','REMOVED','LOCKED'].includes(status)?'bad':'warn'}">• ${admEscape(admLabels[status]||status)}</span>`;
const admProfile = row => adminDashboard.profiles.find(p=>p.id===row.profileId || (row.accountId&&p.accountId===row.accountId))||{};
const admAccountProfile = row => adminDashboard.profiles.find(p=>p.accountId===row.id)||{};
const admRole = row => row.role==='ADMIN'?'ADMIN':['VERIFIED','APPROVED'].includes(admAccountProfile(row).kycStatus)?'SELLER':'BUYER';
const admRoleLabel = row => ({ADMIN:'Quản trị viên',SELLER:'Người bán',BUYER:'Người dùng'}[admRole(row)]);
const admProfileLink = accountId => 'user-profile.html?accountId='+encodeURIComponent(accountId||'');
function admView() {
  const view=location.hash.slice(1), isolated=!!adminDashboard.tables[view];
  document.querySelectorAll('.adm-panel').forEach(panel=>panel.hidden=isolated&&panel.id!==view);
  document.querySelector('.metric-cards-row').hidden=isolated;
  document.querySelectorAll('.admin-nav-item').forEach(link=>link.classList.toggle('active',isolated?link.getAttribute('href')==='#'+view:link.getAttribute('href')==='admin.html'));
  Object.keys(adminDashboard.tables).forEach(id=>{
    adminDashboard.tables[id].page=0;
    if(adminDashboard.ready)admRender(id);
  });
}
async function admAllPages(service,endpoint) {
  const rows=[];let page=0;
  while(true){
    const result=await workflowRequest(service,endpoint+(endpoint.includes('?')?'&':'?')+`page=${page}&size=100`);
    if(Array.isArray(result))return result;
    if(!Array.isArray(result?.content)||!Number.isInteger(result.totalElements))throw Error('Máy chủ chưa trả đủ dữ liệu phân trang.');
    rows.push(...result.content);
    if(rows.length>=result.totalElements)return rows;
    if(!result.content.length)throw Error('Danh sách đã thay đổi. Vui lòng tải lại.');
    page++;
  }
}
async function loadAdminDashboard() {
  const revision=adminDashboard.loadRevision=(adminDashboard.loadRevision||0)+1;
  const error=document.getElementById('adminDataError');error.hidden=true;
  try {
    const session=await workflowRequest('identity','auth/session');
    if(session.role!=='ADMIN')throw Error('Bạn cần đăng nhập bằng tài khoản quản trị viên.');
    const results=await Promise.allSettled([
      workflowRequest('identity','auth/accounts'), workflowRequest('profile','profiles'), workflowRequest('profile','verifications'),
      admAllPages('property','properties'), admAllPages('demand','demands?status=')
    ]);
    const failure=results.find(r=>r.status==='rejected');if(failure)throw failure.reason;
    const [accounts,profiles,requests,sales,demands]=results.map(r=>r.value);
    if(revision!==adminDashboard.loadRevision)return;
    if(![accounts,profiles,requests].every(Array.isArray))throw Error('Dữ liệu tài khoản không hợp lệ.');
    Object.assign(adminDashboard,{accounts,profiles,requests,listings:[...sales.map(r=>({...r,kind:'sale'})),...demands.map(r=>({...r,kind:'demand'}))],ready:true});
    const total=adminDashboard.listings.length,pending=requests.filter(r=>r.status==='PENDING').length;
    const cards=document.querySelectorAll('.metric-card');
    [accounts.length,total,pending].forEach((n,i)=>cards[i].querySelector('.metric-number').textContent=n);
    [accounts.filter(r=>r.status==='ACTIVE').length+' đang hoạt động','Bài bán & yêu cầu tìm đất','Hồ sơ chờ xét duyệt'].forEach((text,i)=>cards[i].querySelector('.metric-sub').textContent=text);
    document.querySelectorAll('.admin-nav-item .nav-counter').forEach((el,i)=>el.textContent=[accounts.length,total,pending][i]??'');
    Object.keys(adminDashboard.tables).forEach(admRender);
  }catch(e){
    if(revision!==adminDashboard.loadRevision)return;
    adminDashboard.ready=false;error.hidden=false;error.replaceChildren(document.createTextNode('Không tải đủ dữ liệu: '+e.message+' '));
    const retry=document.createElement('button');retry.textContent='Tải lại';retry.className='adm-btn';retry.onclick=loadAdminDashboard;error.append(retry);
    document.querySelectorAll('.metric-number,.nav-counter,[data-count]').forEach(el=>el.textContent='—');
    document.querySelectorAll('.adm-panel tbody').forEach(el=>el.innerHTML='<tr><td colspan="6">Chưa tải được dữ liệu. Vui lòng tải lại.</td></tr>');
    document.querySelectorAll('[data-prev],[data-next]').forEach(el=>el.disabled=true);
  }
}
function admFiltered(id) {
  const state=adminDashboard.tables[id];
  let rows=id==='usersSection'?adminDashboard.accounts:id==='kycSection'?adminDashboard.requests:adminDashboard.listings;
  rows=rows.filter(row=>{
    const p=id==='usersSection'?admAccountProfile(row):admProfile(row);
    const account=adminDashboard.accounts.find(a=>a.id===p.accountId)||{};
    const matches=[row.title,row.id,row.email,p.fullName,p.email,account.email].join(' ').toLocaleLowerCase('vi').includes(state.query.toLocaleLowerCase('vi'));
    const type=id==='usersSection'?admRole(row):row.kind;
    const status=state.status==='all'||(state.status==='visible'?['ACTIVE','AVAILABLE'].includes(row.status):row.status===state.status);
    return matches&&status&&(state.type==='all'||state.type===type);
  });
  return [...rows].sort((a,b)=>(state.newest?-1:1)*(String(a.createdAt||'').localeCompare(String(b.createdAt||''))||a.id.localeCompare(b.id)));
}
function admAction(label,action,row,style='') {
  return `<button type="button" class="adm-btn ${style}" data-action="${action}" data-id="${admEscape(row.id)}" data-kind="${row.kind||''}" ${adminDashboard.busy.has((row.kind||'user')+':'+row.id)?'disabled':''}>${label}</button>`;
}
function admUserRow(row) {
  const p=admAccountProfile(row),name=p.fullName||row.email;
  return `<tr><td><input type="checkbox" data-select="${admEscape(row.id)}" aria-label="Chọn ${admEscape(name)}" ${adminDashboard.selected.has(row.id)?'checked':''}></td><td><div class="adm-user"><span class="adm-avatar">${admEscape(name.split(' ').map(s=>s[0]).slice(-2).join(''))}</span><div><strong>${admEscape(name)}</strong><small>${admEscape(row.email)}</small></div></div></td><td>${admRoleLabel(row)}</td><td>${admBadge(row.status)}</td><td>${admDate(row.createdAt)}</td><td><div class="adm-actions"><a class="adm-btn" href="${admProfileLink(row.id)}">Xem hồ sơ</a>${row.role!=='ADMIN'&&['ACTIVE','LOCKED'].includes(row.status)?admAction(row.status==='LOCKED'?'Mở khóa':'Khóa','account',row,row.status==='LOCKED'?'':'danger'):''}</div></td></tr>`;
}
function admListingRow(row) {
  const p=admProfile(row),visible=['ACTIVE','AVAILABLE'].includes(row.status);
  let actions='';
  if(visible)actions=admAction('Ẩn bài','hide',row)+admAction('Gỡ bài đăng','remove',row,'danger');
  else if(row.status==='PENDING')actions=admAction('Duyệt bài','approve',row)+admAction('Từ chối','reject',row,'danger');
  else if(row.status==='HIDDEN')actions=admAction('Xem lý do','reason',row)+admAction('Khôi phục','restore',row,'restore');
  else if(['REJECTED','REMOVED'].includes(row.status))actions=admAction('Xem lý do','reason',row);
  else if(['SOLD','CLOSED'].includes(row.status))actions=admAction('Gỡ bài đăng','remove',row,'danger');
  const link=(row.kind==='sale'?'property-detail.html':'demand-detail.html')+'?id='+encodeURIComponent(row.id);
  const status=row.status==='ACTIVE'?'AVAILABLE':row.status;
  return `<tr><td><a class="adm-post-title" href="${link}">${admEscape(row.title)}</a><small>${admEscape(row.id)} · ${admEscape(row.city||row.desiredCity||'')}</small></td><td>${row.kind==='sale'?'Bài bán':'Tìm đất'}</td><td>${p.accountId?`<a href="${admProfileLink(p.accountId)}">${admEscape(p.fullName||p.email)}</a>`:'Không tìm thấy hồ sơ'}</td><td>${admBadge(status)}</td><td>${admDate(row.createdAt)}</td><td><div class="adm-actions"><a class="adm-btn" href="${link}" aria-label="Xem bài đăng">◉ Xem</a>${actions}</div></td></tr>`;
}
function admKycRow(row) {
  const p=admProfile(row),account=adminDashboard.accounts.find(a=>a.id===p.accountId)||{};
  return `<tr><td><strong>${admEscape(p.fullName||account.email||'Không tìm thấy hồ sơ')}</strong><small>${admEscape(account.email||p.email)}</small></td><td><strong>${admEscape(row.id)}</strong><small>${admDate(row.createdAt)}</small></td><td><span class="adm-status">CCCD · Đã nộp hồ sơ</span></td><td>${admBadge(row.status)}</td><td><a class="adm-btn" href="admin-kyc-detail.html?id=${encodeURIComponent(row.id)}">${row.status==='PENDING'?'Xem hồ sơ & xét duyệt':'Xem chi tiết'}</a></td></tr>`;
}
function admRender(id) {
  const panel=document.getElementById(id),state=adminDashboard.tables[id],rows=admFiltered(id),total=rows.length;
  const detailed=location.hash==='#'+id;
  const pageSize=detailed?10:3;
  state.page=Math.max(0,Math.min(state.page,Math.ceil(total/pageSize)-1));
  const start=state.page*pageSize,visible=rows.slice(start,start+pageSize);
  panel.querySelector('tbody').innerHTML=visible.map(id==='usersSection'?admUserRow:id==='listingsSection'?admListingRow:admKycRow).join('')||'<tr><td colspan="6">Không có dữ liệu phù hợp.</td></tr>';
  panel.querySelector('[data-count]').textContent=id==='usersSection'?adminDashboard.accounts.length:id==='listingsSection'?adminDashboard.listings.length:adminDashboard.requests.filter(r=>r.status==='PENDING').length+' chờ duyệt';
  panel.querySelector('[data-range]').textContent=`Hiển thị ${total?start+1:0}–${start+visible.length} trong ${total} ${id==='usersSection'?'người dùng':id==='listingsSection'?'bài đăng':'hồ sơ'}`;
  panel.querySelector('[data-page]').textContent=`${total?state.page+1:0} / ${Math.ceil(total/pageSize)}`;
  panel.querySelector('[data-prev]').disabled=state.page===0;
  panel.querySelector('[data-next]').disabled=start+pageSize>=total;
  const pageControls=panel.querySelector('[data-page]').parentElement;
  pageControls.hidden=false;
  let viewAll=panel.querySelector('.adm-view-all');
  if(!viewAll){viewAll=document.createElement('a');viewAll.className='adm-btn adm-view-all';viewAll.href='#'+id;viewAll.textContent='Xem tất cả →';pageControls.append(viewAll);}
  viewAll.hidden=detailed;
  panel.querySelector('[data-page-count]').textContent=visible.length+' mục trên trang';
  const selectAll=panel.querySelector('[data-select-all]');if(selectAll){selectAll.checked=visible.length>0&&visible.every(r=>adminDashboard.selected.has(r.id));selectAll.indeterminate=visible.some(r=>adminDashboard.selected.has(r.id))&&!selectAll.checked;}
  if(id==='listingsSection'){
    const all=adminDashboard.listings;document.getElementById('listingStatusTotals').textContent=`${all.filter(r=>r.status==='PENDING').length} chờ duyệt · ${all.filter(r=>['AVAILABLE','ACTIVE','SOLD','CLOSED'].includes(r.status)).length} đã duyệt · ${all.filter(r=>r.status==='HIDDEN').length} tạm ẩn · ${all.filter(r=>r.status==='REJECTED').length} từ chối · ${all.filter(r=>r.status==='REMOVED').length} đã gỡ`;
  }
}
async function admHandleAction(button) {
  const {action,id,kind}=button.dataset,key=(kind||'user')+':'+id;
  if(adminDashboard.busy.has(key))return;
  const row=action==='account'?adminDashboard.accounts.find(r=>r.id===id):adminDashboard.listings.find(r=>r.id===id&&r.kind===kind);
  if(!row)return;
  if(action==='reason'){LVFeedback.notify(row.moderationReason||'Bài đăng cũ chưa lưu lý do kiểm duyệt.', 'error');return;}
  const tokenBefore=localStorage.getItem('landvista_token'),oldStatus=row.status;
  let reason='',status;
  if(action==='account') {status=row.status==='LOCKED'?'ACTIVE':'LOCKED';if(!await LVFeedback.ask(`${status==='LOCKED'?'Khóa':'Mở khóa'} tài khoản ${row.email}?`))return;}
  else {
    status=({hide:'HIDDEN',remove:'REMOVED',reject:'REJECTED',approve:kind==='sale'?'AVAILABLE':'ACTIVE',restore:kind==='sale'?'AVAILABLE':'ACTIVE'})[action];
    if(!status)return;
    if(['HIDDEN','REMOVED','REJECTED'].includes(status)){reason=await LVFeedback.input('Nhập lý do '+button.textContent.toLowerCase()+':');if(!reason?.trim())return;}
    else if(!await LVFeedback.ask(button.textContent+' bài đăng này?'))return;
  }
  const latest=action==='account'?adminDashboard.accounts.find(r=>r.id===id):adminDashboard.listings.find(r=>r.id===id&&r.kind===kind);
  if(adminDashboard.busy.has(key)||!latest||latest.status!==oldStatus||localStorage.getItem('landvista_token')!==tokenBefore)return;
  adminDashboard.busy.add(key);button.disabled=true;
  try {
    if(action==='account')await workflowRequest('identity',`auth/accounts/${encodeURIComponent(id)}/status?status=${status}`,{method:'PATCH'});
    else await workflowRequest(kind==='sale'?'property':'demand',`${kind==='sale'?'properties':'demands'}/${encodeURIComponent(id)}/moderation?status=${status}`,{method:'PATCH',body:JSON.stringify({reason:reason.trim()})});
    await loadAdminDashboard();
  } catch(e){LVFeedback.notify('Chưa lưu được thay đổi: '+e.message, 'error');}
  finally {adminDashboard.busy.delete(key);if(adminDashboard.ready)Object.keys(adminDashboard.tables).forEach(admRender);}
}
function admExport() {
  let rows=admFiltered('usersSection');if(adminDashboard.selected.size)rows=rows.filter(r=>adminDashboard.selected.has(r.id));
  const cell=value=>{let s=String(value??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
  const csv=[['ID','Họ tên','Email','Vai trò','Trạng thái','Ngày tham gia'],...rows.map(r=>[r.id,admAccountProfile(r).fullName,r.email,admRoleLabel(r),admLabels[r.status],admDate(r.createdAt)])].map(r=>r.map(cell).join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='landvista-tai-khoan.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
document.addEventListener('DOMContentLoaded',()=>{
  const date=document.querySelector('.dashboard-date-badge');if(date)date.textContent=new Date().toLocaleDateString('vi-VN',{timeZone:'Asia/Bangkok',day:'numeric',month:'long',year:'numeric'});
  Object.keys(adminDashboard.tables).forEach(id=>{
    const panel=document.getElementById(id),state=adminDashboard.tables[id];
    panel.addEventListener('input',e=>{if(e.target.matches('[data-search]')){state.query=e.target.value.trim();state.page=0;if(adminDashboard.ready)admRender(id);}});
    panel.addEventListener('change',e=>{
      if(e.target.matches('[data-type],[data-status]')){state[e.target.hasAttribute('data-type')?'type':'status']=e.target.value;state.page=0;if(adminDashboard.ready)admRender(id);}
      if(e.target.matches('[data-select]')){adminDashboard.selected[e.target.checked?'add':'delete'](e.target.dataset.select);admRender(id);}
      if(e.target.matches('[data-select-all]')){const size=location.hash==='#'+id?10:3,start=state.page*size;admFiltered(id).slice(start,start+size).forEach(row=>adminDashboard.selected[e.target.checked?'add':'delete'](row.id));admRender(id);}
    });
    panel.addEventListener('click',e=>{
      const button=e.target.closest('button');if(!button||!adminDashboard.ready)return;
      if(button.hasAttribute('data-prev')){state.page--;admRender(id);}
      if(button.hasAttribute('data-next')){state.page++;admRender(id);}
      if(button.hasAttribute('data-sort')){state.newest=!state.newest;state.page=0;button.textContent=state.newest?'↧ Mới nhất':'↥ Cũ nhất';admRender(id);}
      if(button.hasAttribute('data-action'))admHandleAction(button);
      if(button.hasAttribute('data-export'))admExport();
    });
  });
  window.addEventListener('hashchange',admView);admView();loadAdminDashboard();loadAdminReports();
  document.getElementById('btnReloadReports')?.addEventListener('click', loadAdminReports);
  let lastAdminFocusRefresh = Date.now();
  window.addEventListener('focus', () => {
    if (Date.now() - lastAdminFocusRefresh > 15000) {
      lastAdminFocusRefresh = Date.now();
      loadAdminDashboard();
      loadAdminReports();
    }
  });
});

async function loadAdminReports() {
  const tbody = document.getElementById('adminReportsTableBody');
  const countEl = document.getElementById('reportsCountBadge');
  if (!tbody) return;
  try {
    const reports = await workflowRequest('profile', 'reports');
    const list = Array.isArray(reports) ? reports : [];
    if (countEl) countEl.textContent = list.length;
    tbody.replaceChildren();
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="6" style="color:#64748b;">Chưa có báo cáo tố cáo nào.</td></tr>';
      return;
    }
    const statusMap = { PENDING: 'Chờ xử lý', RESOLVED: 'Đã xử lý', DISMISSED: 'Đã bỏ qua' };
    list.forEach(rep => {
      const tr = document.createElement('tr');
      const targetCell = document.createElement('td');
      const link = document.createElement('a');
      link.textContent = rep.reportedEntityId;
      link.href = rep.reportType === 'PROPERTY'
        ? 'property-detail.html?id=' + encodeURIComponent(rep.reportedEntityId)
        : 'user-profile.html?profileId=' + encodeURIComponent(rep.reportedEntityId);
      targetCell.append(link);
      const typeCell = document.createElement('td');
      typeCell.textContent = rep.reportType || 'PROPERTY';
      const reasonCell = document.createElement('td');
      reasonCell.textContent = rep.reason || '';
      const statusCell = document.createElement('td');
      statusCell.textContent = statusMap[rep.status] || rep.status;
      const dateCell = document.createElement('td');
      dateCell.textContent = rep.createdAt ? new Date(rep.createdAt).toLocaleString('vi-VN') : '—';
      const actionCell = document.createElement('td');
      if (rep.status === 'PENDING') {
        for (const [st, lbl] of [['RESOLVED', 'Đã xử lý'], ['DISMISSED', 'Bỏ qua']]) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'adm-btn';
          btn.style.marginRight = '6px';
          btn.textContent = lbl;
          btn.onclick = async () => {
            btn.disabled = true;
            try {
              await workflowRequest('profile', `reports/${encodeURIComponent(rep.id)}/status?status=${st}`, { method: 'PATCH' });
              await loadAdminReports();
            } catch (e) {
              LVFeedback.notify('Lỗi cập nhật tố cáo: ' + e.message, 'error');
              btn.disabled = false;
            }
          };
          actionCell.append(btn);
        }
      } else {
        actionCell.textContent = 'Đã đóng';
      }
      tr.append(targetCell, typeCell, reasonCell, statusCell, dateCell, actionCell);
      tbody.append(tr);
    });
  } catch (e) {
    tbody.innerHTML = '<tr><td colspan="6" style="color:#b91c1c;">Không tải được danh sách tố cáo.</td></tr>';
  }
}
