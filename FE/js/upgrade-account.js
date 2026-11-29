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
  const statusLabels = { SUCCESS: 'Thành công', PENDING: 'Chờ thanh toán', FAILED: 'Thất bại' };
  items.forEach(tx => {
    const tr = document.createElement('tr');
    const cells = [
      tx.createdAt ? new Date(tx.createdAt).toLocaleString('vi-VN') : '—',
      tx.description || tx.transactionReference || '—',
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
      btn.textContent = 'Xem QR / Xác nhận';
      btn.style.cssText = 'border:1px solid #10b981;background:#ecfdf5;color:#047857;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px;font-weight:600;';
      btn.onclick = () => openTopupQrDialog(tx);
      tdAction.append(btn);
    } else {
      tdAction.textContent = '—';
    }
    tr.append(tdAction);
    tbody.append(tr);
  });
}

async function openTopupQrDialog(tx) {
  upgradeState.activeTopupTx = tx;
  const dialog = document.getElementById('topupDialog');
  const img = document.getElementById('topupQrImg');
  const loading = document.getElementById('topupQrLoading');
  const refEl = document.getElementById('topupRefCode');
  const infoEl = document.getElementById('topupInfo');
  const errEl = document.getElementById('topupError');
  const btnConfirm = document.getElementById('btnConfirmTopupDemo');

  infoEl.textContent = `Số tiền nạp: ${upgradeMoney(tx.amount)}`;
  refEl.textContent = `Mã giao dịch: ${tx.transactionReference || tx.id}`;
  errEl.textContent = '';
  img.style.display = 'none';
  loading.style.display = 'block';
  loading.textContent = 'Đang tải mã QR...';
  btnConfirm.disabled = false;
  btnConfirm.textContent = 'Xác nhận đã chuyển khoản (Demo)';
  dialog.showModal();

  const qrBlobUrl = await window.lvFetchAuthorizedBlobUrl(
    '/api/payments/transactions/' + encodeURIComponent(tx.id) + '/qr',
    'payment'
  );
  if (qrBlobUrl) {
    img.src = qrBlobUrl;
    img.style.display = 'inline-block';
    loading.style.display = 'none';
  } else {
    loading.textContent = 'Không tải được ảnh QR, bạn vẫn có thể bấm nút xác nhận Demo bên dưới.';
  }
}

async function startTopupFlow() {
  if (!localStorage.getItem('landvista_token')) {
    location.href = 'login.html?redirect=upgrade-account.html';
    return;
  }
  const input = document.getElementById('topupAmountInput');
  const amount = Number(input?.value || 0);
  if (!Number.isFinite(amount) || amount < 10000) {
    alert('Vui lòng nhập số tiền nạp tối thiểu 10.000 VNĐ.');
    return;
  }
  const btn = document.getElementById('btnStartTopup');
  btn.disabled = true;
  btn.textContent = 'Đang tạo mã QR...';
  try {
    const tx = await workflowRequest('payment', 'payments/topups', {
      method: 'POST',
      body: JSON.stringify({ amount, paymentMethod: 'DEMO_QR' })
    });
    await openTopupQrDialog(tx);
    await loadWalletAndHistory();
  } catch (e) {
    alert('Không tạo được yêu cầu nạp tiền: ' + e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Nạp tiền qua QR';
  }
}

async function confirmActiveTopupDemo() {
  const tx = upgradeState.activeTopupTx;
  if (!tx) return;
  const btn = document.getElementById('btnConfirmTopupDemo');
  const errEl = document.getElementById('topupError');
  btn.disabled = true;
  btn.textContent = 'Đang xác nhận giao dịch...';
  errEl.textContent = '';
  try {
    const res = await workflowRequest('payment', 'payments/topups/' + encodeURIComponent(tx.id) + '/confirm-demo', {
      method: 'POST'
    });
    if (res?.status !== 'SUCCESS') throw new Error('Giao dịch chưa được xác nhận thành công.');
    document.getElementById('topupDialog').close();
    await loadWalletAndHistory();
    document.getElementById('upgradeStatus').textContent = `Nạp thành công ${upgradeMoney(tx.amount)} vào ví LandVista!`;
  } catch (e) {
    errEl.textContent = 'Lỗi xác nhận: ' + e.message;
    btn.disabled = false;
    btn.textContent = 'Xác nhận đã chuyển khoản (Demo)';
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
  document.getElementById('btnConfirmTopupDemo')?.addEventListener('click', confirmActiveTopupDemo);
  document.getElementById('closeTopupDialog')?.addEventListener('click', () => document.getElementById('topupDialog').close());
  document.getElementById('confirmPlanPurchase')?.addEventListener('click', confirmUpgradePlan);
  document.getElementById('planCheckout')?.addEventListener('cancel', event => { if (upgradeState.busy) event.preventDefault(); });
  loadUpgradePage();
});
