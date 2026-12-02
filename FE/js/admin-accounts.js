const workflowEscape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const workflowStatus = value => ({ PENDING: 'Chờ duyệt', APPROVED: 'Đã duyệt', REJECTED: 'Bị từ chối', VERIFIED: 'Đã xác thực', UNVERIFIED: 'Chưa xác thực', ACTIVE: 'Hoạt động', LOCKED: 'Đã khóa' }[value] || value || '');

async function loadAdminAccounts() {
  const users = document.querySelector('#usersTable tbody');
  const kyc = document.querySelector('#kycSection tbody');
  if (!users && !kyc) return;

  if (users) users.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;">Đang tải danh sách tài khoản từ hệ thống…</td></tr>';
  if (kyc) kyc.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:24px;">Đang tải danh sách hồ sơ xác minh…</td></tr>';

  try {
    const [accountsRes, profilesRes, requestsRes, propsRes] = await Promise.allSettled([
      workflowRequest('identity', 'auth/accounts'),
      workflowRequest('profile', 'profiles'),
      workflowRequest('profile', 'verifications'),
      workflowRequest('property', 'properties?page=0&size=1')
    ]);

    const accounts = accountsRes.status === 'fulfilled' ? (Array.isArray(accountsRes.value) ? accountsRes.value : []) : [];
    const profiles = profilesRes.status === 'fulfilled' ? (Array.isArray(profilesRes.value) ? profilesRes.value : []) : [];
    const requests = requestsRes.status === 'fulfilled' ? (Array.isArray(requestsRes.value) ? requestsRes.value : []) : [];
    const totalProps = propsRes.status === 'fulfilled' ? (propsRes.value?.totalElements || 0) : 0;

    // 1. Cập nhật các thẻ Metric trên Dashboard
    const cards = document.querySelectorAll('.metric-card');
    if (cards[0]) {
      cards[0].querySelector('.metric-number').textContent = accounts.length;
      cards[0].querySelector('.metric-sub').textContent = accounts.filter(a => a.status === 'ACTIVE').length + ' đang hoạt động';
    }
    if (cards[1]) {
      cards[1].querySelector('.metric-number').textContent = totalProps;
      cards[1].querySelector('.metric-sub').textContent = 'Bài đăng bán trên hệ thống';
    }
    const pendingKycCount = requests.filter(r => r.status === 'PENDING').length;
    if (cards[2]) {
      cards[2].querySelector('.metric-number').textContent = pendingKycCount;
      cards[2].querySelector('.metric-sub').textContent = 'Hồ sơ chờ xét duyệt';
    }

    // 2. Cập nhật số đếm trên Sidebar Navigation
    const navCounters = document.querySelectorAll('.admin-nav-item .nav-counter');
    if (navCounters.length >= 3) {
      navCounters[0].textContent = accounts.length;
      navCounters[1].textContent = totalProps;
      navCounters[2].textContent = pendingKycCount;
    }

    const userCountPill = document.querySelector('#usersSection .status-pill.info');
    if (userCountPill) userCountPill.textContent = accounts.length + ' tài khoản';

    const kycBadge = document.querySelector('#kycSection .status-pill');
    if (kycBadge) kycBadge.textContent = pendingKycCount + ' hồ sơ chờ duyệt';

    const byAccount = new Map(profiles.map(p => [p.accountId, p]));
    const byProfile = new Map(profiles.map(p => [p.id, p]));

    // 3. Render Bảng Người Dùng
    if (users) {
      if (accounts.length === 0) {
        users.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;">Chưa có tài khoản nào trong cơ sở dữ liệu.</td></tr>';
      } else {
        users.innerHTML = accounts.map(a => {
          const p = byAccount.get(a.id) || {};
          const isVerifiedSeller = ['VERIFIED', 'APPROVED'].includes(p.kycStatus);
          const roleClass = a.role === 'ADMIN' ? 'admin' : (isVerifiedSeller ? 'seller' : 'buyer');
          const roleLabel = a.role === 'ADMIN' ? 'Quản trị viên' : (isVerifiedSeller ? 'Người bán' : 'Người mua');
          const createdDate = a.createdAt ? new Date(a.createdAt).toLocaleDateString('vi-VN') : '—';
          return `
            <tr>
              <td><input type="checkbox" value="${workflowEscape(a.id)}"></td>
              <td>
                <strong>${workflowEscape(p.fullName || a.email)}</strong>
                <div style="font-size:12px;color:var(--text-muted);">${workflowEscape(a.email)} · ${workflowEscape(a.phone || a.phoneNumber || '')}</div>
              </td>
              <td><span class="role-badge ${roleClass}">${roleLabel}</span></td>
              <td>${createdDate}</td>
              <td>
                <span class="status-pill ${a.status === 'ACTIVE' ? 'success' : 'warning'}">
                  ${workflowEscape(workflowStatus(a.status))}
                </span>
              </td>
              <td>
                <a href="user-profile.html?id=${encodeURIComponent(p.id || a.id)}" class="btn-row-action">Xem hồ sơ</a>
              </td>
            </tr>
          `;
        }).join('');
      }
    }

    // 4. Render Bảng Yêu cầu cấp quyền Người bán (KYC)
    if (kyc) {
      if (requests.length === 0) {
        kyc.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:24px;">Chưa có yêu cầu cấp quyền người bán nào.</td></tr>';
      } else {
        kyc.innerHTML = requests.map(r => {
          const p = byProfile.get(r.profileId) || {};
          const createdDate = r.createdAt ? new Date(r.createdAt).toLocaleString('vi-VN') : '—';
          const isPending = r.status === 'PENDING';
          return `
            <tr>
              <td>
                <strong>${workflowEscape(p.fullName || 'Người dùng')}</strong>
                <div style="font-size:12px;color:var(--text-muted);">${workflowEscape(p.email || '')}</div>
              </td>
              <td>
                <span class="mono-code">${workflowEscape(r.id)}</span>
                <div style="font-size:12px;color:var(--text-muted);">${createdDate}</div>
              </td>
              <td><span class="file-tag">CCCD (${workflowEscape(r.idCardNumber || 'Đã nộp')})</span></td>
              <td>
                <span class="status-pill ${isPending ? 'warning' : (r.status === 'APPROVED' ? 'success' : 'danger')}">
                  ${workflowEscape(workflowStatus(r.status))}
                </span>
              </td>
              <td style="text-align:right">
                <a class="btn-review-now" href="admin-kyc-detail.html?id=${encodeURIComponent(r.id)}">
                  ${isPending ? 'Xem chi tiết & Duyệt' : 'Xem chi tiết'}
                </a>
              </td>
            </tr>
          `;
        }).join('');
      }
    }
  } catch (error) {
    if (users) users.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#ef4444;padding:24px;">Lỗi tải dữ liệu tài khoản: ${workflowEscape(error.message)}</td></tr>`;
    if (kyc) kyc.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#ef4444;padding:24px;">Lỗi tải hồ sơ KYC: ${workflowEscape(error.message)}</td></tr>`;
  }
}

// ========================================================
// 5. Load Chi tiết Hồ Sơ Xác Minh KYC (admin-kyc-detail.html)
// ========================================================
async function loadKycDetail() {
  const cccdDisplay = document.getElementById('cccdDisplay');
  const applicantCard = document.querySelector('.kyc-user-card');
  if (!cccdDisplay && !applicantCard) return;

  const id = new URLSearchParams(location.search).get('id');
  if (!id) {
    LVFeedback.notify('Không tìm thấy mã hồ sơ KYC trên thanh địa chỉ.', 'error');
    return;
  }

  try {
    const request = await workflowRequest('profile', 'verifications/' + encodeURIComponent(id));
    const profile = await workflowRequest('profile', 'profiles/' + encodeURIComponent(request.profileId));

    // Cập nhật thẻ người nộp
    if (applicantCard) {
      const nameEl = applicantCard.querySelector('h3');
      if (nameEl) nameEl.textContent = profile.fullName || 'Người nộp';
      const metaSpan = applicantCard.querySelector('.kyc-user-left span');
      if (metaSpan) metaSpan.textContent = `${profile.email || ''} · SĐT: ${profile.phone || profile.phoneNumber || 'Chưa cung cấp'}`;

      const avatarEl = applicantCard.querySelector('.kyc-big-avatar');
      if (avatarEl) {
        const initials = (profile.fullName || 'U').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
        avatarEl.textContent = initials;
      }

      const metaValues = applicantCard.querySelectorAll('.meta-item-value');
      if (metaValues.length >= 3) {
        metaValues[0].textContent = request.id;
        metaValues[1].textContent = request.createdAt ? new Date(request.createdAt).toLocaleString('vi-VN') : '—';
        metaValues[2].textContent = request.idCardNumber || 'Chưa có số';
      }
    }

    if (cccdDisplay) {
      cccdDisplay.textContent = request.idCardNumber || '0000 0000 0000';
    }

    // Cập nhật trạng thái badge
    const statusPill = document.querySelector('.dashboard-header-row .status-pill');
    if (statusPill) {
      statusPill.className = `status-pill ${request.status === 'PENDING' ? 'warning' : (request.status === 'APPROVED' ? 'success' : 'danger')}`;
      statusPill.innerHTML = `<span class="dot ${request.status === 'PENDING' ? 'yellow' : (request.status === 'APPROVED' ? 'green' : 'red')}"></span> ${workflowStatus(request.status)}`;
    }

    // Nếu đã duyệt hoặc từ chối, ẩn hoặc vô hiệu hóa các nút quyết định
    const decisionPanel = document.querySelector('.decision-panel');
    if (decisionPanel && request.status !== 'PENDING') {
      const actionDiv = decisionPanel.querySelector('div:last-child');
      if (actionDiv) {
        actionDiv.innerHTML = `<span style="font-weight:600; color:${request.status === 'APPROVED' ? '#059669' : '#dc2626'}; font-size:14px;">Hồ sơ này đã được ${workflowStatus(request.status)}</span>`;
      }
    }
  } catch (error) {
    console.warn('Lỗi tải chi tiết hồ sơ KYC:', error);
  }
}

// ========================================================
// 6. Load Lịch Sử Xét Duyệt (admin-history.html)
// ========================================================
async function loadAdminHistory() {
  const tbody = document.querySelector('.admin-data-table tbody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;">Đang tải lịch sử xét duyệt từ máy chủ…</td></tr>';

  try {
    const [verificationsRes, profilesRes] = await Promise.allSettled([
      workflowRequest('profile', 'verifications'),
      workflowRequest('profile', 'profiles')
    ]);

    if (verificationsRes.status !== 'fulfilled' || profilesRes.status !== 'fulfilled') {
      throw new Error('Không tải được dữ liệu lịch sử. Vui lòng tải lại trang.');
    }
    const verifications = Array.isArray(verificationsRes.value) ? verificationsRes.value : [];
    const profiles = profilesRes.status === 'fulfilled' ? (Array.isArray(profilesRes.value) ? profilesRes.value : []) : [];
    const profileMap = new Map(profiles.map(p => [p.id, p]));

    const historyList = verifications.filter(v => v.status === 'APPROVED' || v.status === 'REJECTED');

    if (historyList.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;">Chưa có lịch sử xét duyệt nào trên hệ thống.</td></tr>';
      return;
    }

    tbody.innerHTML = historyList.map(item => {
      const p = profileMap.get(item.profileId) || {};
      const isApproved = item.status === 'APPROVED';
      const statusBadge = isApproved
        ? '<span class="status-pill success"><span class="dot green"></span> Đã chấp thuận</span>'
        : '<span class="status-pill warning" style="color: #b91c1c; background: #fee2e2;"><span class="dot" style="background:#ef4444;"></span> Đã từ chối</span>';
      
      const initials = (p.fullName || 'U').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
      const updatedDate = item.updatedAt ? new Date(item.updatedAt).toLocaleString('vi-VN') : (item.createdAt ? new Date(item.createdAt).toLocaleString('vi-VN') : '—');

      return `
        <tr>
          <td>
            <div class="table-user-cell">
              <div class="table-avatar">${initials}</div>
              <div>
                <div class="table-username">${workflowEscape(p.fullName || 'Người dùng')}</div>
                <div class="table-useremail">${workflowEscape(p.email || '—')}</div>
              </div>
            </div>
          </td>
          <td><a href="admin-kyc-detail.html?id=${encodeURIComponent(item.id)}" class="mono-code">${workflowEscape(item.id)}</a></td>
          <td>${updatedDate}</td>
          <td>Quản trị viên</td>
          <td>${statusBadge}</td>
          <td>${workflowEscape(item.adminFeedback || (isApproved ? 'Hồ sơ đầy đủ, hợp lệ' : 'Không có ghi chú'))}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#ef4444;padding:24px;">Lỗi tải lịch sử: ${workflowEscape(err.message)}</td></tr>`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('usersTable') || document.getElementById('kycSection')) {
    loadAdminAccounts();
  }
  if (document.querySelector('.kyc-detail-container')) {
    loadKycDetail();
  }
  if (document.querySelector('.admin-data-table') && window.location.pathname.includes('history')) {
    loadAdminHistory();
  }
});
