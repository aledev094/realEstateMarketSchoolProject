const upgradeState = {
  plans: [],
  membership: null,
  account: null,
  walletBalance: 0,
  selected: null,
  requestId: null,
  activeTopupTx: null,
  busy: false,
  revision: 0
};

const upgradeMoney = value => Number(value || 0).toLocaleString('vi-VN') + ' VNĐ';

async function loadWalletAndHistory() {
  const balanceEl = document.getElementById('walletBalanceDisplay');
  const tbody = document.getElementById('txHistoryBody');
  if (!localStorage.getItem('landvista_token')) {
    if (balanceEl) balanceEl.textContent = 'Đăng nhập để xem ví';
    if (tbody) tbody.innerHTML = '<tr><td colspan="6" style="color:#64748b;">Vui lòng đăng nhập để xem lịch sử giao dịch.</td></tr>';
    return;
  }
  try {
    const [wallet, history] = await Promise.all([
      workflowRequest('payment', 'payments/wallet'),
      workflowRequest('payment', 'payments/transactions?page=0&size=20')
    ]);
    upgradeState.walletBalance = Number(wallet?.balance || 0);
    if (balanceEl) balanceEl.textContent = upgradeMoney(upgradeState.walletBalance);
    renderTransactionsTable(history?.content || []);
  } catch (e) {
    if (balanceEl) balanceEl.textContent = 'Chưa tải được số dư';
    if (tbody) tbody.innerHTML = '<tr><td colspan="6" style="color:#b91c1c;">Không tải được lịch sử giao dịch.</td></tr>';
  }
}

function renderTransactionsTable(items) {
  const tbody = document.getElementById('txHistoryBody');
  if (!tbody) return;
  tbody.replaceChildren();
  if (!items.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 6;
    td.style.color = '#64748b';
    td.textContent = 'Chưa có giao dịch nào.';
    tr.append(td);
    tbody.append(tr);
    return;
  }
  const typeLabels = { DEPOSIT: 'Nạp ví', VIP_UPGRADE: 'Mua gói VIP', POST_FEE: 'Phí đăng tin' };
  const statusLabels = { SUCCESS: 'Thành công', PENDING: 'Chờ thanh toán', FAILED: 'Thất bại', CANCELLED: 'Đã hủy', EXPIRED: 'Hết hạn' };
  items.forEach(tx => {
    const tr = document.createElement('tr');
    const cells = [
      tx.createdAt ? new Date(tx.createdAt).toLocaleString('vi-VN') : '—',
      tx.description === 'Nap tien vao vi DEMO' ? 'Nạp tiền vào ví thử nghiệm' : (tx.description || tx.transactionReference || tx.reference || '—'),
      typeLabels[tx.transactionType] || tx.transactionType || '—',
      upgradeMoney(tx.amount)
    ];
    cells.forEach(val => {
      const td = document.createElement('td');
      td.textContent = val;
      tr.append(td);
    });
    const tdStatus = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = 'tx-badge ' + (tx.status || 'PENDING');
    badge.textContent = statusLabels[tx.status] || tx.status;
    tdStatus.append(badge);
    tr.append(tdStatus);

    const tdAction = document.createElement('td');
    if (tx.status === 'PENDING' && tx.transactionType === 'DEPOSIT') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = tx.paymentMethod === 'VNPAY_SANDBOX' ? 'Kiểm tra' : 'Xem QR';
      btn.style.cssText = 'border:1px solid #10b981;background:#ecfdf5;color:#047857;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px;font-weight:600;';
      btn.onclick = () => tx.paymentMethod === 'VNPAY_SANDBOX' ? openVnpayDialog(tx) : openTopupQrDialog(tx);
      tdAction.append(btn);
    } else {
      tdAction.textContent = '—';
    }
    tr.append(tdAction);
    tbody.append(tr);
  });
}

let lvTopupGeneration = 0;
let lvTopupTimer = null;
let lvTopupChecking = false;
let lvTopupCountdown = null;
function lvStopTopupWatch(){++lvTopupGeneration;clearTimeout(lvTopupTimer);clearInterval(lvTopupCountdown);}
function lvTopupNotice(message,kind,title){if(window.LVFeedback)return LVFeedback.notify(message,kind,title);document.getElementById('upgradeStatus').textContent=message;}
function lvSetQrExpiry(tx){const label=document.getElementById('lvQrCountdown');if(!label)return;const remain=Math.max(0,Math.ceil((new Date(tx.expiresAt).getTime()-Date.now())/1000));label.textContent=Number.isFinite(remain)?'Thời gian còn lại: '+Math.floor(remain/60)+':'+String(remain%60).padStart(2,'0'):'Đang kiểm tra thời hạn';if(remain===0)label.textContent='Đang kiểm tra hết hạn với máy chủ…';}
async function lvFinishTopup(res,generation){
 if(generation!==lvTopupGeneration)return;
 lvStopTopupWatch();const dialog=document.getElementById('topupDialog');if(dialog.open)dialog.close();await loadWalletAndHistory();
 const state=res.status;const messages={FAILED:['Thanh toán thất bại. Số dư ví không thay đổi.','warning','Giao dịch thất bại'],SUCCESS:['Nạp thành công '+upgradeMoney(res.amount)+' vào ví LandVista!','success','Nạp tiền thành công'],CANCELLED:['Giao dịch đã hủy. Số dư ví không thay đổi.','info','Đã hủy giao dịch'],EXPIRED:['Mã QR đã hết hạn. Vui lòng tạo mã mới. Số dư ví không thay đổi.','warning','Mã QR hết hạn']};
 const m=messages[state]||['Giao dịch không còn khả dụng. Kiểm tra lịch sử.','warning','Trạng thái giao dịch'];document.getElementById('upgradeStatus').textContent=m[0];await lvTopupNotice(...m);
}
async function lvWatchTopup(tx,generation){const dialog=document.getElementById('topupDialog'),status=document.getElementById('topupQrLoading');if(!dialog.open||generation!==lvTopupGeneration)return;
 if(lvTopupChecking){lvTopupTimer=setTimeout(()=>lvWatchTopup(tx,generation),1500);return;}lvTopupChecking=true;
 try{let res=await workflowRequest('payment','payments/transactions/'+encodeURIComponent(tx.id));if(!dialog.open||generation!==lvTopupGeneration)return;if(res?.status&&res.status!=='PENDING'){await lvFinishTopup(res,generation);return;}status.textContent=tx.paymentMethod === 'VNPAY_SANDBOX' ? 'Đang chờ VNPay xác nhận qua máy chủ. Nếu đã thanh toán, không nạp lại khi giao dịch còn chờ.' : 'Quét QR bằng camera điện thoại. Đang chờ thanh toán…';}
 catch(e){if(dialog.open&&generation===lvTopupGeneration)status.textContent='Mất kết nối. Chưa xác định kết quả; đang kiểm tra lại…';}
 finally{lvTopupChecking=false;}
 if(dialog.open&&generation===lvTopupGeneration)lvTopupTimer=setTimeout(()=>lvWatchTopup(tx,generation),1800);
}
async function lvCancelTopup(tx,generation,button){if(button.disabled)return;button.disabled=true;try{const res=await workflowRequest('payment','payments/topups/'+encodeURIComponent(tx.id)+'/cancel',{method:'POST'});await lvFinishTopup(res,generation);}catch(e){document.getElementById('topupError').textContent='Chưa xác nhận được việc hủy. Hãy kiểm tra lại trạng thái.';button.disabled=false;}}
async function openTopupQrDialog(tx){
 lvStopTopupWatch();const generation=lvTopupGeneration;upgradeState.activeTopupTx=tx;const dialog=document.getElementById('topupDialog'),img=document.getElementById('topupQrImg'),loading=document.getElementById('topupQrLoading'),refEl=document.getElementById('topupRefCode'),infoEl=document.getElementById('topupInfo'),errEl=document.getElementById('topupError'),btn=document.getElementById('btnConfirmTopupDemo');
 document.getElementById('lvCheckoutLink')?.remove();document.getElementById('lvQrControls')?.remove();document.getElementById('topupTitle').textContent='Thanh toán QR · Demo Pay';infoEl.textContent='Số tiền nạp: '+upgradeMoney(tx.amount)+' · Không dùng tiền thật';refEl.textContent='Mã giao dịch: '+(tx.reference||tx.transactionReference||tx.id);errEl.textContent='';img.removeAttribute('src');img.style.display='none';loading.style.display='block';loading.textContent='Đang tạo mã QR thanh toán…';if(btn)btn.style.display='none';
 const controls=document.createElement('div');controls.id='lvQrControls';controls.style.cssText='display:grid;gap:9px;margin-top:12px;';controls.innerHTML='<p id="lvQrCountdown" style="text-align:center;font-weight:700;color:#b45309;margin:0"></p><button type="button" data-lv-cancel style="border:1px solid #fecaca;background:#fff;color:#b91c1c;padding:10px;border-radius:8px;cursor:pointer;font-weight:650">Hủy giao dịch</button><button type="button" data-lv-close style="border:1px solid #cbd5e1;background:#f8fafc;color:#334155;padding:10px;border-radius:8px;cursor:pointer">Đóng · tiếp tục sau</button><small style="color:#64748b;text-align:center">Đóng chỉ ẩn mã QR; mã vẫn còn hiệu lực đến hết thời gian. Hủy sẽ vô hiệu hóa mã ngay.</small>';dialog.append(controls);const cancel=controls.querySelector('[data-lv-cancel]');cancel.onclick=()=>lvCancelTopup(tx,generation,cancel);controls.querySelector('[data-lv-close]').onclick=()=>dialog.close();
 if(!dialog.open)dialog.showModal();lvSetQrExpiry(tx);lvTopupCountdown=setInterval(()=>lvSetQrExpiry(tx),1000);
 try{const status=await workflowRequest('payment','payments/transactions/'+encodeURIComponent(tx.id));if(!dialog.open||generation!==lvTopupGeneration)return;if(status?.status!=='PENDING'){await lvFinishTopup(status,generation);return;}const res=await workflowRequest('payment','payments/topups/'+encodeURIComponent(tx.id)+'/checkout');if(!dialog.open||generation!==lvTopupGeneration)return;if(!res?.qrDataUrl?.startsWith('data:image/png;base64,')||!/^https?:\/\//i.test(res?.checkoutUrl||''))throw Error('Không nhận được QR hợp lệ.');img.src=res.qrDataUrl;img.style.display='inline-block';const link=document.createElement('a');link.id='lvCheckoutLink';link.href=res.checkoutUrl;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Mở cổng thanh toán thử nghiệm trên máy này';link.style.cssText='display:block;text-align:center;margin:12px 0;color:#047857;font-weight:650;font-size:13px;';controls.before(link);loading.textContent='Quét QR bằng camera điện thoại. Đang chờ thanh toán…';}
 catch(e){if(!dialog.open||generation!==lvTopupGeneration)return;loading.textContent='Chưa mở được mã QR. Có thể đóng và mở lại từ lịch sử.';errEl.textContent=e.message;}
 if(dialog.open&&generation===lvTopupGeneration)lvTopupTimer=setTimeout(()=>lvWatchTopup(tx,generation),1800);
}

// Only accept the exact hosted VNPAY Sandbox payment URL returned by the backend.
function lvSandboxCheckoutUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.hostname !== 'sandbox.vnpayment.vn' || url.port ||
        url.username || url.password || url.hash || url.pathname !== '/paymentv2/vpcpay.html') return null;
    return url.href;
  } catch (_) { return null; }
}

async function lvReadTopupMode() {
  const res = await workflowRequest('payment', 'payments/vnpay/mode');
  if (!['DEMO','VNPAY','UNAVAILABLE'].includes(res?.mode)) throw new Error('Cấu hình thanh toán không hợp lệ.');
  return res.mode;
}

function openVnpayDialog(tx, checkoutUrl) {
  lvStopTopupWatch();
  const generation = lvTopupGeneration;
  upgradeState.activeTopupTx = tx;
  const dialog = document.getElementById('topupDialog');
  const img = document.getElementById('topupQrImg');
  const loading = document.getElementById('topupQrLoading');
  document.getElementById('lvCheckoutLink')?.remove();
  document.getElementById('lvQrControls')?.remove();
  document.getElementById('topupTitle').textContent = 'Thanh toán VNPay Sandbox';
  document.getElementById('topupInfo').textContent = 'Số tiền nạp: ' + upgradeMoney(tx.amount) + ' · Môi trường thử nghiệm';
  document.getElementById('topupRefCode').textContent = 'Mã giao dịch: ' + (tx.reference || tx.id);
  document.getElementById('topupError').textContent = '';
  document.getElementById('btnConfirmTopupDemo').style.display = 'none';
  img.removeAttribute('src'); img.style.display = 'none';
  loading.style.display = 'block';
  loading.textContent = 'Đang chờ VNPay xác nhận qua máy chủ.';
  const controls = document.createElement('div');
  controls.id = 'lvQrControls';
  controls.style.cssText = 'display:grid;gap:9px;margin-top:12px;';
  const url = lvSandboxCheckoutUrl(checkoutUrl);
  if (url) {
    const link = document.createElement('a');
    link.id = 'lvCheckoutLink'; link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.textContent = 'Mở cổng VNPay Sandbox';
    link.style.cssText = 'display:block;text-align:center;margin:12px 0;color:#047857;font-weight:650;';
    controls.append(link);
  }
  const check = document.createElement('button');
  check.type = 'button'; check.textContent = 'Tra cứu kết quả từ VNPay';
  check.style.cssText = 'border:1px solid #10b981;background:#ecfdf5;color:#047857;padding:10px;border-radius:8px;cursor:pointer;font-weight:650;';
  check.onclick = async () => {
    if (check.disabled || generation !== lvTopupGeneration) return;
    check.disabled = true;
    const err = document.getElementById('topupError'); err.textContent = '';
    try {
      const result = await workflowRequest('payment', 'payments/vnpay/topups/' + encodeURIComponent(tx.id) + '/reconcile', {method:'POST'});
      if (!dialog.open || generation !== lvTopupGeneration) return;
      if (result?.id !== tx.id || !result.status) throw new Error('Chưa xác định được giao dịch.');
      if (result.status !== 'PENDING') await lvFinishTopup(result,generation);
      else err.textContent = 'VNPay chưa xác nhận kết quả cuối cùng. Vui lòng kiểm tra lại sau, không nạp lại nếu đã thanh toán.';
    } catch (_) {
      if (dialog.open && generation === lvTopupGeneration) err.textContent = 'Chưa tra cứu được VNPay. Vui lòng thử lại sau ít nhất 30 giây.';
    } finally {
      check.disabled = false;
    }
  };
  controls.append(check);
  const close = document.createElement('button');
  close.type = 'button'; close.textContent = 'Đóng · kiểm tra lại sau';
  close.style.cssText = 'border:1px solid #cbd5e1;background:#f8fafc;color:#334155;padding:10px;border-radius:8px;cursor:pointer';
  close.onclick = () => dialog.close(); controls.append(close);
  const note = document.createElement('small');
  note.textContent = url ? 'Thanh toán trên trang VNPay. Quay lại đây để kiểm tra số dư. Đóng cửa sổ không hủy giao dịch.' : 'Kiểm tra trạng thái giao dịch đã tạo. Không tạo giao dịch mới nếu chưa rõ kết quả thanh toán.';
  controls.append(note); dialog.append(controls);
  if (!dialog.open) dialog.showModal();
  lvTopupTimer = setTimeout(() => lvWatchTopup(tx,generation), 0);
}

async function startTopupFlow() {
  if (!localStorage.getItem('landvista_token')) {
    location.href = 'login.html?redirect=upgrade-account.html';
    return;
  }
  const input = document.getElementById('topupAmountInput');
  const amount = Number(input?.value || 0);
  if (!Number.isFinite(amount) || amount < 10000) {
    LVFeedback.notify('Vui lòng nhập số tiền nạp tối thiểu 10.000 VNĐ.', 'warning');
    return;
  }
  const btn = document.getElementById('btnStartTopup');
  btn.disabled = true;
  btn.textContent = 'Đang tạo mã QR...';
  let mode = 'DEMO';
  try {
    mode = await lvReadTopupMode();
    if (mode === 'VNPAY') {
      const result = await workflowRequest('payment', 'payments/vnpay/topups', {
        method: 'POST', body: JSON.stringify({amount})
      });
      const tx = result?.transaction;
      const url = lvSandboxCheckoutUrl(result?.checkoutUrl);
      if (!tx?.id || tx.paymentMethod !== 'VNPAY_SANDBOX' || tx.status !== 'PENDING' || !url) {
        throw new Error('Chưa xác định được yêu cầu VNPay. Kiểm tra lịch sử giao dịch trước khi thử lại.');
      }
      openVnpayDialog(tx, url);
    } else if (mode === 'DEMO') {
      const tx = await workflowRequest('payment', 'payments/topups', {
        method: 'POST', body: JSON.stringify({ amount, paymentMethod: 'DEMO_QR' })
      });
      await openTopupQrDialog(tx);
    } else {
      throw new Error('Cổng thanh toán chưa được cấu hình.');
    }
    await loadWalletAndHistory();
  } catch (e) {
    LVFeedback.notify('Không tạo được yêu cầu nạp tiền: ' + e.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = mode === 'VNPAY' ? 'Nạp qua VNPay' : 'Nạp tiền qua QR';
  }
}

async function loadUpgradePage() {
  const revision = ++upgradeState.revision, status = document.getElementById('upgradeStatus');
  document.querySelectorAll('[data-choose]').forEach(b => b.disabled = true);
  status.textContent = 'Đang tải thông tin gói…';
  try {
    const plans = await workflowRequest('payment', 'payments/plans');
    if (!Array.isArray(plans) || !['SILVER', 'GOLD', 'DIAMOND'].every(code => plans.some(p => p.code === code))) {
      throw Error('Không tải đủ thông tin các gói.');
    }
    let account = null, membership = null;
    if (localStorage.getItem('landvista_token')) {
      account = await workflowRequest('identity', 'auth/session');
      membership = await workflowRequest('payment', 'payments/vip');
    }
    if (revision !== upgradeState.revision) return;
    Object.assign(upgradeState, { plans, account, membership });
    const ranks = { SILVER: 1, GOLD: 2, DIAMOND: 3 };
    plans.forEach(plan => {
      const card = document.querySelector('[data-plan="' + plan.code + '"]');
      if (!card) return;
      card.querySelector('[data-price]').textContent = Number(plan.price).toLocaleString('vi-VN');
      card.querySelector('[data-duration]').textContent = plan.durationMonths + ' tháng';
      const button = card.querySelector('[data-choose]');
      const current = membership?.active && membership.planCode === plan.code;
      const lower = membership?.active && ranks[membership.planCode] > ranks[plan.code];
      button.textContent = current ? 'Gói đang sử dụng' : lower ? 'Đang sử dụng gói cao hơn' : 'Chọn ' + plan.name.toLocaleLowerCase('vi') + ' →';
      button.disabled = current || lower;
    });
    status.textContent = membership?.active
      ? 'Gói hiện tại: ' + (plans.find(p => p.code === membership.planCode)?.name || 'VIP')
        + (membership.expiresAt ? ' · Hết hạn ' + new Date(membership.expiresAt).toLocaleDateString('vi-VN') : '')
      : '';
    await loadWalletAndHistory();
  } catch (e) {
    if (revision !== upgradeState.revision) return;
    status.textContent = 'Chưa tải được thông tin gói hoặc phiên đăng nhập. ';
    const retry = document.createElement('button');
    retry.textContent = 'Thử lại';
    retry.onclick = loadUpgradePage;
    status.append(retry);
    const login = document.createElement('a');
    login.textContent = ' Đăng nhập lại';
    login.href = 'login.html?redirect=upgrade-account.html';
    status.append(login);
  }
}

async function chooseUpgradePlan(code) {
  if (upgradeState.busy) return;
  if (!upgradeState.account) {
    location.href = 'login.html?redirect=upgrade-account.html';
    return;
  }
  const plan = upgradeState.plans.find(p => p.code === code);
  if (!plan) return;
  const dialog = document.getElementById('planCheckout');
  const confirmBtn = document.getElementById('confirmPlanPurchase');
  const goTopupBtn = document.getElementById('btnGoTopupFromCheckout');
  const error = document.getElementById('checkoutError');
  upgradeState.selected = plan;
  upgradeState.requestId = crypto.randomUUID();
  document.getElementById('checkoutSummary').textContent = plan.name + ' · ' + upgradeMoney(plan.price) + ' · ' + plan.durationMonths + ' tháng';
  document.getElementById('checkoutWallet').textContent = 'Đang kiểm tra số dư ví…';
  error.textContent = '';
  confirmBtn.disabled = true;
  if (goTopupBtn) goTopupBtn.style.display = 'none';
  dialog.showModal();
  try {
    const wallet = await workflowRequest('payment', 'payments/wallet');
    if (upgradeState.selected !== plan) return;
    const balance = Number(wallet.balance || 0);
    document.getElementById('checkoutWallet').textContent = 'Số dư ví: ' + upgradeMoney(balance);
    const insufficient = balance < Number(plan.price);
    confirmBtn.disabled = insufficient;
    if (insufficient) {
      const needed = Math.ceil((Number(plan.price) - balance) / 10000) * 10000;
      error.textContent = `Số dư ví chưa đủ để mua gói này (cần nạp thêm ít nhất ${upgradeMoney(needed)}).`;
      if (goTopupBtn) {
        goTopupBtn.style.display = 'inline-block';
        goTopupBtn.onclick = () => {
          dialog.close();
          const input = document.getElementById('topupAmountInput');
          if (input) input.value = Math.max(10000, needed);
          startTopupFlow();
        };
      }
    }
  } catch (e) {
    error.textContent = 'Không tải được số dư ví. Vui lòng đóng và thử lại.';
  }
}

async function confirmUpgradePlan() {
  if (upgradeState.busy || !upgradeState.selected) return;
  const button = document.getElementById('confirmPlanPurchase');
  const error = document.getElementById('checkoutError');
  const plan = upgradeState.selected, token = localStorage.getItem('landvista_token');
  upgradeState.busy = true;
  button.disabled = true;
  error.textContent = '';
  document.querySelector('.checkout-close').disabled = true;
  try {
    const account = await workflowRequest('identity', 'auth/session');
    if (account.id !== upgradeState.account.id) throw Error('Tài khoản đăng nhập đã thay đổi. Vui lòng tải lại trang.');
    const tx = await workflowRequest('payment', 'payments/plan-purchases', {
      method: 'POST',
      body: JSON.stringify({ planCode: plan.code, requestId: upgradeState.requestId })
    });
    if (tx.status !== 'SUCCESS') throw Error('Giao dịch chưa hoàn tất. Hạng tài khoản chưa được cập nhật.');
    if (localStorage.getItem('landvista_token') !== token) throw Error('Phiên đăng nhập đã thay đổi. Vui lòng kiểm tra lại gói.');
    localStorage.setItem('landvista_membership_updated', account.id + ':' + Date.now());
    document.getElementById('planCheckout').close();
    await loadUpgradePage();
    document.getElementById('upgradeStatus').textContent = 'Đã kích hoạt ' + plan.name + '. Về hồ sơ để xem hạng tài khoản.';
    const back = document.createElement('a');
    back.href = 'profile.html';
    back.textContent = ' Về hồ sơ →';
    document.getElementById('upgradeStatus').append(back);
    await LVFeedback.notify('Đã kích hoạt ' + plan.name + '. Bạn có thể xem hạng tài khoản tại hồ sơ.', 'success', 'Nâng cấp thành công');
  } catch (e) {
    error.textContent = 'Chưa hoàn tất nâng cấp: ' + e.message;
  } finally {
    upgradeState.busy = false;
    button.disabled = false;
    document.querySelector('.checkout-close').disabled = false;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-choose]').forEach(button => {
    button.addEventListener('click', () => chooseUpgradePlan(button.dataset.choose));
  });
  document.querySelectorAll('[data-topup-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById('topupAmountInput');
      if (input) input.value = btn.dataset.topupPreset;
    });
  });
  document.getElementById('btnStartTopup')?.addEventListener('click', startTopupFlow);
  document.getElementById('topupDialog')?.addEventListener('close', () => { if (!document.getElementById('topupDialog').open) lvStopTopupWatch(); });
  document.getElementById('closeTopupDialog')?.addEventListener('click', () => document.getElementById('topupDialog').close());
  document.getElementById('confirmPlanPurchase')?.addEventListener('click', confirmUpgradePlan);
  document.getElementById('planCheckout')?.addEventListener('cancel', event => { if (upgradeState.busy) event.preventDefault(); });
  loadUpgradePage();
  if (localStorage.getItem('landvista_token')) {
    lvReadTopupMode().then(mode => {
      const btn = document.getElementById('btnStartTopup');
      if (btn && !btn.disabled && mode === 'VNPAY') btn.textContent = 'Nạp qua VNPay';
    }).catch(() => { /* actual top-up checks configuration and fails closed */ });
  }
  window.addEventListener('focus', () => { if (!document.getElementById('topupDialog')?.open) loadWalletAndHistory(); });
});
