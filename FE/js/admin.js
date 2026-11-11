/**
 * LANDVISTA - ADMIN DASHBOARD SCRIPT
 * Handles:
 * - Admin authentication guard (strictly role === 'ADMIN')
 * - Search & Filter for Users table
 * - Property Listings moderation (Approve / Reject / Hide / Restore)
 * - KYC quick approval actions
 */

document.addEventListener('DOMContentLoaded', () => {
  const user = (typeof getAuthUser === 'function' ? getAuthUser() : null) || JSON.parse(localStorage.getItem('landvista_currentUser') || '{}');
  if (!user || user.role !== 'ADMIN') {
    alert('Truy cập bị từ chối! Bạn cần đăng nhập với tài khoản Quản trị viên (Admin) để vào trang này.');
    window.location.href = 'login.html?redirect=admin.html';
    return;
  }

  // Update topbar Admin info
  const nameEl = document.querySelector('.admin-user-name');
  const emailEl = document.querySelector('.admin-user-email');
  if (nameEl && user.name) nameEl.textContent = user.name;
  if (emailEl && user.email) emailEl.textContent = user.email;

  // Restore any approved/hidden state from localStorage if exists
  initListingStateFromStorage();
  initKycStateFromStorage();
});

// Search in Users table
function filterUsersTable(query) {
  const table = document.getElementById('usersTable');
  if (!table) return;
  const q = (query || '').toLowerCase().trim();
  const rows = table.querySelectorAll('tbody tr');

  rows.forEach(row => {
    const text = row.textContent.toLowerCase();
    row.style.display = text.includes(q) ? '' : 'none';
  });
}

// Filter users by role
function filterUsersRole(role) {
  const table = document.getElementById('usersTable');
  if (!table) return;
  const rows = table.querySelectorAll('tbody tr');

  rows.forEach(row => {
    if (role === 'all') {
      row.style.display = '';
    } else if (role === 'seller') {
      row.style.display = row.querySelector('.role-badge.seller') ? '' : 'none';
    } else if (role === 'user') {
      row.style.display = row.querySelector('.role-badge.buyer') ? '' : 'none';
    }
  });
}

// -------------------------------------------------------------
// LISTING MODERATION FUNCTIONS (Kiểm soát bài viết bán đất)
// -------------------------------------------------------------

async function approvePropertyListing(propId) {
  try {
    if (typeof apiApproveProperty === 'function') {
      await apiApproveProperty(propId);
    }
  } catch (e) {
    console.warn('API call error:', e);
  }

  const statusEl = document.getElementById(`status-${propId}`);
  const btnApprove = document.getElementById(`btn-approve-${propId}`);
  const btnReject = document.getElementById(`btn-reject-${propId}`);

  if (statusEl) {
    statusEl.className = 'status-pill success';
    statusEl.innerHTML = '<span class="dot green"></span> Đã duyệt';
  }

  if (btnApprove) btnApprove.style.display = 'none';
  if (btnReject) {
    btnReject.textContent = 'Gỡ tin';
    btnReject.style.background = '#f1f5f9';
    btnReject.style.color = '#475569';
    btnReject.style.border = '1px solid #cbd5e1';
    btnReject.onclick = () => toggleListingStatus(propId);
  }

  localStorage.setItem(`admin_prop_status_${propId}`, 'APPROVED');
  alert('Đã phê duyệt bài đăng bán đất thành công! Tin đã được cập nhật trạng thái trong hệ thống.');
}

async function rejectPropertyListing(propId) {
  const reason = prompt('Nhập lý do từ chối bài đăng:', 'Thông tin sổ đỏ hoặc hình ảnh không rõ ràng');
  if (!reason) return;

  try {
    if (typeof apiChangePropertyStatus === 'function') {
      await apiChangePropertyStatus(propId, 'HIDDEN');
    }
  } catch (e) {
    console.warn('API call error:', e);
  }

  const statusEl = document.getElementById(`status-${propId}`);
  const btnApprove = document.getElementById(`btn-approve-${propId}`);
  const btnReject = document.getElementById(`btn-reject-${propId}`);

  if (statusEl) {
    statusEl.className = 'status-pill danger';
    statusEl.innerHTML = '<span class="dot red"></span> Bị từ chối';
  }

  if (btnApprove) btnApprove.style.display = 'inline-block';
  if (btnReject) btnReject.style.display = 'none';

  localStorage.setItem(`admin_prop_status_${propId}`, 'REJECTED');
  alert(`Đã từ chối bài đăng với lý do: "${reason}". Đã cập nhật trạng thái trong hệ thống.`);
}

async function toggleListingStatus(propId) {
  const statusEl = document.getElementById(`status-${propId}`);
  const btnToggle = document.getElementById(`btn-toggle-${propId}`) || document.getElementById(`btn-reject-${propId}`);

  const currentStatus = localStorage.getItem(`admin_prop_status_${propId}`) || 'APPROVED';

  if (currentStatus === 'APPROVED') {
    if (confirm('Bạn có chắc chắn muốn tạm gỡ bài đăng này khỏi sàn giao dịch?')) {
      try {
        if (typeof apiChangePropertyStatus === 'function') {
          await apiChangePropertyStatus(propId, 'HIDDEN');
        }
      } catch (e) {}

      if (statusEl) {
        statusEl.className = 'status-pill danger';
        statusEl.innerHTML = '<span class="dot red"></span> Đã gỡ';
      }
      if (btnToggle) {
        btnToggle.textContent = 'Khôi phục';
        btnToggle.style.background = '#10b981';
        btnToggle.style.color = '#ffffff';
        btnToggle.style.border = 'none';
      }
      localStorage.setItem(`admin_prop_status_${propId}`, 'HIDDEN');
      alert('Đã tạm gỡ bài đăng khỏi sàn giao dịch thành công.');
    }
  } else {
    try {
      if (typeof apiChangePropertyStatus === 'function') {
        await apiChangePropertyStatus(propId, 'AVAILABLE');
      }
    } catch (e) {}

    if (statusEl) {
      statusEl.className = 'status-pill success';
      statusEl.innerHTML = '<span class="dot green"></span> Đã duyệt';
    }
    if (btnToggle) {
      btnToggle.textContent = 'Gỡ tin';
      btnToggle.style.background = '#f1f5f9';
      btnToggle.style.color = '#475569';
      btnToggle.style.border = '1px solid #cbd5e1';
    }
    localStorage.setItem(`admin_prop_status_${propId}`, 'APPROVED');
    alert('Đã khôi phục bài đăng bán đất thành công.');
  }
}

function initListingStateFromStorage() {
  document.querySelectorAll('[data-custom-listing]').forEach(row => row.remove());
  ['prop01', 'prop02', 'prop03'].forEach(id => {
    const saved = localStorage.getItem(`admin_prop_status_${id}`);
    if (saved === 'APPROVED' && id === 'prop03') {
      const statusEl = document.getElementById(`status-${id}`);
      const btnApprove = document.getElementById(`btn-approve-${id}`);
      const btnReject = document.getElementById(`btn-reject-${id}`);
      if (statusEl) {
        statusEl.className = 'status-pill success';
        statusEl.innerHTML = '<span class="dot green"></span> Đã duyệt';
      }
      if (btnApprove) btnApprove.style.display = 'none';
      if (btnReject) {
        btnReject.textContent = 'Gỡ tin';
        btnReject.onclick = () => toggleListingStatus(id);
      }
    } else if (saved === 'REJECTED') {
 const el = document.getElementById('status-' + id);
 if (el) { el.className = 'status-pill danger'; el.innerHTML = '<span class="dot red"></span> Bị từ chối'; }
 const btn = document.getElementById('btn-reject-' + id); if (btn) btn.hidden = true;
 } else if (saved === 'HIDDEN') {
      const statusEl = document.getElementById(`status-${id}`);
      const btnToggle = document.getElementById(`btn-toggle-${id}`) || document.getElementById(`btn-reject-${id}`);
      if (statusEl) {
        statusEl.className = 'status-pill danger';
        statusEl.innerHTML = '<span class="dot red"></span> Đã gỡ';
      }
      if (btnToggle) {
        btnToggle.textContent = 'Khôi phục';
        btnToggle.style.background = '#10b981';
        btnToggle.style.color = '#ffffff';
        btnToggle.style.border = 'none';
      }
    }
  });

  // Render the actions from the persisted moderation state.
  const tbody = document.querySelector('#listingsTable tbody');
  let customProps = [];
  try {
    customProps = JSON.parse(localStorage.getItem('landvista_custom_properties') || '[]');
  } catch (e) {
    customProps = [];
  }

  // Cập nhật số lượng tin hiển thị
  const countPill = document.querySelector('.section-badge-title .status-pill.info');
  const pendingPill = document.querySelector('.section-title-wrap .status-pill.warning');
  if (countPill) countPill.textContent = `${386 + customProps.length} tin đăng`;
  const pendingCount = customProps.filter(p => p.status === 'PENDING').length;
  if (pendingPill) pendingPill.innerHTML = `<span class="dot yellow"></span> ${pendingCount} tin chờ duyệt`;

  if (tbody && customProps.length > 0) {
    customProps.forEach(p => {
      const isApproved = p.status === 'AVAILABLE' || p.status === 'APPROVED';
      const isRejected = p.status === 'REJECTED';
      const isHidden = p.status === 'HIDDEN';
      const isPending = p.status === 'PENDING';
      const priceFmt = typeof formatPriceVND === 'function' ? formatPriceVND(p.price) : p.price;
      const initials = (p.sellerName || 'VA').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

      const tr = document.createElement('tr');
      tr.id = `listing-row-${p.id}`;
      tr.dataset.customListing = "true";
      tr.style.backgroundColor = isRejected ? '#fff7f7' : isPending ? '#fffdf5' : 'transparent';
      tr.innerHTML = `
        <td>
          <div style="font-weight: 700; color: #0f172a; display: flex; align-items: center; gap: 6px;">
            ${p.title}
            ${isPending ? '<span style="background: #fef3c7; color: #b45309; font-size: 10.5px; font-weight: 700; padding: 2px 6px; border-radius: 4px; border: 1px solid #fde68a;">MỚI ĐĂNG</span>' : ''}
          </div>
          <div style="font-size: 12px; color: #64748b;">Mã tin: ${p.id.toUpperCase()} · ${p.street || ''}, ${p.ward || ''}</div>
        </td>
        <td>
          <div class="table-user-cell">
            <div class="table-avatar" style="background: #3b82f6;">${initials}</div>
            <div>
              <div class="table-username">${p.sellerName || 'Người bán'}</div>
              <div class="table-useremail">${p.sellerEmail || ''}</div>
            </div>
          </div>
        </td>
        <td>
          <div style="font-weight: 700; color: #10b981;">${priceFmt}</div>
          <div style="font-size: 12px; color: #64748b;">${p.area} m² · ${p.propertyType || 'BĐS'}</div>
        </td>
        <td><span class="file-tag">${p.legalStatus || 'Sổ hồng riêng'}</span></td>
        <td>
          <span class="status-pill ${isApproved ? 'success' : isRejected || isHidden ? 'danger' : 'warning'}" id="status-${p.id}">
            <span class="dot ${isApproved ? 'green' : isRejected || isHidden ? 'red' : 'yellow'}"></span>
            ${isApproved ? 'Đã duyệt' : isRejected ? 'Bị từ chối' : isHidden ? 'Đã gỡ' : isPending ? 'Chờ duyệt' : 'Đã bán'}
          </span>
        </td>
        <td style="text-align: right;">
          <div class="listing-moderation-actions">${listingActions(p)}</div>
        </td>
      `;
      tbody.insertBefore(tr, tbody.firstChild);
    });
  }
}


function listingActions(p) {
  const button = (label, fn, variant = 'secondary') => '<button type="button" class="btn-review-now moderation-' + variant + '" onclick="' + fn + '(\'' + p.id + '\')">' + label + '</button>';
  let actions = '';
  if (['AVAILABLE', 'APPROVED', 'HIDDEN'].includes(p.status)) {
    actions = button(p.status === 'HIDDEN' ? 'Khôi phục' : 'Gỡ tin', 'toggleCustomListingStatus');
  } else if (p.status === 'REJECTED') {
    actions = button('Xem lý do', 'showListingRejectionReason', 'reject') + button('Duyệt lại', 'approveCustomListing', 'approve');
  } else if (p.status === 'PENDING') {
    actions = button('Duyệt tin', 'approveCustomListing', 'approve') + button('Từ chối', 'rejectCustomListing', 'reject');
  }
  return actions + '<a class="btn-row-action" target="_blank" href="property-detail.html?id=' + encodeURIComponent(p.id) + '" style="margin-left: 6px;">Xem tin</a>';
}

function getListingRejectionReason(item) {
  if (item.rejectionReason) return item.rejectionReason;
  // Older listings stored their reason only inside the seller notification.
  const notifications = JSON.parse(localStorage.getItem('landvista_notifications') || '[]');
  const notification = notifications.find(n => n.type === 'PROPERTY_REJECTED' &&
    (n.propId === item.id || (n.message || '').includes('Bài đăng "' + item.title + '"')));
  if (notification?.reason) return notification.reason;
  const match = (notification?.message || '').match(/với lý do:\s*"([\s\S]*)"\.?$/);
  return match ? match[1] : 'Bài đăng cũ chưa lưu lý do từ chối.';
}

function showListingRejectionReason(id) {
  const item = JSON.parse(localStorage.getItem('landvista_custom_properties') || '[]').find(p => p.id === id);
  if (!item || item.status !== 'REJECTED') return;
  let dialog = document.getElementById('listingRejectionDialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'listingRejectionDialog';
    dialog.className = 'listing-rejection-dialog';
    dialog.setAttribute('aria-labelledby', 'listingRejectionTitle');
    dialog.innerHTML = '<h2 id="listingRejectionTitle">Lý do từ chối bài đăng</h2><p class="rejected-listing-title"></p><p class="rejected-listing-reason"></p><form method="dialog"><button class="btn-review-now" autofocus>Đóng</button></form>';
    document.body.append(dialog);
  }
  dialog.querySelector('.rejected-listing-title').textContent = item.title;
  dialog.querySelector('.rejected-listing-reason').textContent = getListingRejectionReason(item);
  if (!dialog.open) dialog.showModal();
}

window.addEventListener('storage', event => {
  if (event.key === 'landvista_custom_properties' || event.key === null) initListingStateFromStorage();
  if (event.key === 'sellerKycStatus' || event.key === null) initKycStateFromStorage();
});

function initKycStateFromStorage() {
  const kycStatus = localStorage.getItem('sellerKycStatus');
  const tbRow = document.querySelector('#kycSection tbody tr');
  const kycBadge = document.querySelector('#kycSection .section-badge-title .status-pill.warning');
  const metricVal = document.querySelector('.metric-card:nth-child(3) .metric-val');

  if (tbRow) {
    const statusTd = tbRow.children[3];
    const actionTd = tbRow.children[4];

    if (kycStatus === 'REJECTED') {
      if (statusTd) {
        statusTd.innerHTML = '<span class="status-pill danger"><span class="dot red"></span> Đã từ chối</span>';
      }
      if (actionTd) {
        const reason = localStorage.getItem('sellerKycReason') || 'Ảnh CCCD chưa đủ độ sắc nét';
        actionTd.innerHTML = `
          <button type="button" class="btn-review-now moderation-reject" style="background:#fee2e2; color:#b91c1c; border:1px solid #fca5a5;" onclick="alert('Lý do từ chối hồ sơ: ' + ${JSON.stringify(reason)})">Lý do từ chối</button>
          <a href="admin-kyc-detail.html" class="btn-row-action" style="margin-left: 6px;">Xem hồ sơ</a>
        `;
      }
      if (kycBadge) kycBadge.textContent = '2 hồ sơ chờ duyệt';
      if (metricVal) metricVal.textContent = '2';
    } else if (kycStatus === 'APPROVED') {
      if (statusTd) {
        statusTd.innerHTML = '<span class="status-pill success"><span class="dot green"></span> Đã duyệt</span>';
      }
      if (actionTd) {
        actionTd.innerHTML = `
          <button type="button" class="btn-review-now moderation-approve" style="background:#10b981; color:#ffffff; border:none; cursor:default;">Đã cấp quyền</button>
          <a href="admin-kyc-detail.html" class="btn-row-action" style="margin-left: 6px;">Xem hồ sơ</a>
        `;
      }
      if (kycBadge) kycBadge.textContent = '2 hồ sơ chờ duyệt';
      if (metricVal) metricVal.textContent = '2';
    }
  }
}

const moderationInFlight = new Set();
async function moderateCustomListing(id, status, reason = '') {
 if (moderationInFlight.has(id)) return;
 const read = () => JSON.parse(localStorage.getItem('landvista_custom_properties') || '[]');
 let properties = read();
 const item = properties.find(p => p.id === id);
 if (!item || item.status === status) return;
 const allowed = status === 'REJECTED' ? item.status === 'PENDING' : status === 'HIDDEN' ? ['AVAILABLE','APPROVED'].includes(item.status) : ['PENDING','HIDDEN'].includes(item.status);
 if (!allowed) return;
 moderationInFlight.add(id);
 try {
   if (item.storage === 'server') {
     const result = await apiModerateProperty(id, status);
     if (!result || result.status !== status) throw new Error('Máy chủ chưa cập nhật trạng thái. Vui lòng thử lại.');
   }
   properties = read();
   const current = properties.find(p => p.id === id);
   if (!current) return;
   Object.assign(current, {status, isVerifiedByAdmin:status === 'AVAILABLE', rejectionReason:reason});
   localStorage.setItem('landvista_custom_properties', JSON.stringify(properties));
   initListingStateFromStorage();
   if (status === 'REJECTED' || (status === 'AVAILABLE' && item.status === 'PENDING')) {
      let notifications = JSON.parse(localStorage.getItem('landvista_notifications') || '[]');
      notifications = notifications.filter(n => !(n.propId === id && (n.type === 'PROPERTY_REJECTED' || n.type === 'PROPERTY_APPROVED')));
      const notificationId = 'moderation_' + id + '_' + status;
      notifications.unshift({
        id: notificationId,
        propId: id,
        recipientEmail: item.sellerEmail,
        reason: status === 'REJECTED' ? reason : '',
        type: status === 'REJECTED' ? 'PROPERTY_REJECTED' : 'PROPERTY_APPROVED',
        title: status === 'REJECTED' ? 'Bài đăng bị từ chối' : 'Bài đăng đã được duyệt',
        message: 'Bài đăng "' + item.title + '" ' + (status === 'REJECTED' ? 'bị từ chối: ' + reason : 'đã được duyệt.'),
        time: 'Vừa xong',
        timestamp: Date.now(),
        unread: true
      });
      localStorage.setItem('landvista_notifications', JSON.stringify(notifications));
    }
  } catch(error) { alert(error.message || 'Không cập nhật được bài đăng.'); }
 finally { moderationInFlight.delete(id); }
}
function approveCustomListing(id) { return moderateCustomListing(id,'AVAILABLE'); }
function rejectCustomListing(id) {
 const item=JSON.parse(localStorage.getItem('landvista_custom_properties') || '[]').find(p=>p.id===id);
 if (!item || item.status !== 'PENDING' || moderationInFlight.has(id)) return;
 const reason=prompt('Nhập lý do từ chối bài đăng:');
 if (!reason || !reason.trim()) return;
 return moderateCustomListing(id,'REJECTED',reason.trim());
}
function toggleCustomListingStatus(id) {
 const item=JSON.parse(localStorage.getItem('landvista_custom_properties') || '[]').find(p=>p.id===id);
 if (!item) return;
 if (['AVAILABLE','APPROVED'].includes(item.status)) {
   if (confirm('Bạn có chắc chắn muốn tạm gỡ bài đăng này khỏi sàn?')) return moderateCustomListing(id,'HIDDEN');
 } else if(item.status==='HIDDEN') return moderateCustomListing(id,'AVAILABLE');
}
