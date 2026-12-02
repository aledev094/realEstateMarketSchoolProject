/* Server-backed, account-scoped booking and system notifications. */
const accountNoticeState = { key: '', items: [], unread: 0, error: '', inflight: null, last: 0 };
const accountBookingMutations = new Set();

function hasNotificationBell() {
  return document.querySelectorAll('#btnNotificationBell,.btn-header-icon[title="Thông báo"],#btnNotification').length > 0;
}

function accountNoticeKey() {
  return (getAuthUser()?.id || '') + ':' + (localStorage.getItem('landvista_token') || '');
}

function resolveNoticeDestination(notice) {
  if (notice.source === 'booking') {
    return { text: 'Xem cuộc hẹn', href: 'profile.html?bookingId=' + encodeURIComponent(notice.relatedId || '') + '#appointments' };
  }
  const type = String(notice.type || notice.notificationType || '').toUpperCase();
  if (type === 'PROPERTY' && notice.relatedId) {
    return { text: 'Xem bài đăng', href: 'property-detail.html?id=' + encodeURIComponent(notice.relatedId) };
  }
  if ((type === 'DEMAND' || type === 'DEMAND_PROPOSAL') && notice.relatedId) {
    return { text: 'Xem tin tìm đất', href: 'demand-detail.html?id=' + encodeURIComponent(notice.relatedId) };
  }
  if (type.includes('VIP') || type.includes('PAYMENT') || type.includes('TOPUP')) {
    return { text: 'Xem gói & ví', href: 'upgrade-account.html' };
  }
  return { text: 'Xem hồ sơ', href: 'profile.html' };
}

// Compatibility with notifications saved before the Vietnamese formatting update.
function lvNoticeTitle(notice) {
  return ({'Nap tien thanh cong':'Nạp tiền thành công','Nang cap VIP thanh cong':'Nâng cấp VIP thành công'})[notice.title] || notice.title || 'Thông báo hệ thống';
}
function lvNoticeMessage(notice) {
  let message = String(notice.message || '');
  message = message.replace(/\b(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?\b/g,
    (_, year, month, day, hour, minute) => `${hour}:${minute} ngày ${day}/${month}/${year}`);
  message = message.replace(/^Vi demo da duoc cong (\d+(?:\.\d+)?) VND$/, (_, amount) =>
    'Ví thử nghiệm đã được cộng ' + Number(amount).toLocaleString('vi-VN', {maximumFractionDigits: 0}) + ' VNĐ.');
  if (message === 'Tai khoan da duoc nang cap VIP (demo)') message = 'Tài khoản đã được nâng cấp VIP (demo).';
  if (message === 'Goi VIP demo da duoc kich hoat') message = 'Gói VIP demo đã được kích hoạt.';
  return message;
}

function paintAccountNotifications() {
  const state = accountNoticeState, container = document.getElementById('notifListContainer');
  document.querySelectorAll('#btnNotificationBell,.btn-header-icon[title="Thông báo"],#btnNotification').forEach(bell => {
    // Remove legacy static badge if present so only one badge renders
    const legacy = bell.querySelector('#notifBadge');
    if (legacy) legacy.remove();
    let badge = bell.querySelector('.header-notif-badge');
    if (state.unread > 0) {
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'header-notif-badge';
        bell.append(badge);
      }
      badge.textContent = state.unread > 99 ? '99+' : state.unread;
      badge.style.cssText = 'position:absolute;top:0;right:0;min-width:16px;height:16px;padding:0 3px;background:#ef4444;color:white;border-radius:10px;font-size:10px;line-height:16px;text-align:center';
      bell.style.position = 'relative';
    } else {
      badge?.remove();
    }
  });

  if (!container) return;
  container.replaceChildren();
  if (state.error) {
    const p = document.createElement('p');
    p.textContent = state.error;
    p.style = 'padding:16px;color:#b91c1c;font-size:12px';
    container.append(p);
  }
  if (!state.items.length && !state.error) {
    const p = document.createElement('p');
    p.textContent = getAuthUser() ? 'Chưa có thông báo.' : 'Đăng nhập để xem thông báo.';
    p.style = 'padding:18px;color:#64748b;font-size:13px';
    container.append(p);
  }
  for (const notice of state.items) {
    const card = document.createElement('div');
    card.className = 'notif-item';
    card.style = 'padding:14px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;line-height:1.5;background:' + (notice.read ? '#fff' : '#f0fdf4');
    const title = document.createElement('strong');
    title.textContent = lvNoticeTitle(notice);
    const message = document.createElement('p');
    message.textContent = lvNoticeMessage(notice);
    message.style = 'margin:6px 0;color:#475569';
    const date = document.createElement('small');
    date.textContent = notice.createdAt ? new Date(notice.createdAt).toLocaleString('vi-VN') : '';
    date.style = 'color:#94a3b8';
    card.append(title, message, date);

    const actions = document.createElement('div');
    actions.style = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center';
    const dest = resolveNoticeDestination(notice);
    const link = document.createElement('a');
    link.textContent = dest.text;
    link.href = dest.href;
    link.style = 'color:#059669;font-weight:600';
    link.addEventListener('click', () => markAccountNoticeRead(notice));
    actions.append(link);

    if (notice.source === 'booking' && notice.canRespond) {
      for (const [status, label] of [['CONFIRMED', 'Chấp nhận'], ['REJECTED', 'Từ chối']]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.disabled = accountBookingMutations.has(notice.relatedId);
        button.style = 'border:1px solid #cbd5e1;border-radius:6px;padding:5px 10px;cursor:pointer;background:' + (status === 'CONFIRMED' ? '#059669;color:white' : '#fff;color:#475569');
        button.onclick = async () => {
          if (await updateAccountBooking(notice.relatedId, status)) await markAccountNoticeRead(notice);
        };
        actions.append(button);
      }
    } else if (notice.bookingStatus) {
      const status = document.createElement('span');
      status.textContent = ({ PENDING: 'Chờ phản hồi', CONFIRMED: 'Đã chấp nhận', ACCEPTED: 'Đã chấp nhận', REJECTED: 'Đã từ chối', CANCELLED: 'Đã hủy', COMPLETED: 'Đã hoàn thành' })[notice.bookingStatus] || notice.bookingStatus;
      actions.append(status);
    }
    if (!notice.read) {
      const read = document.createElement('button');
      read.textContent = 'Đánh dấu đã đọc';
      read.type = 'button';
      read.style = 'border:0;background:transparent;color:#64748b;font-size:11px;cursor:pointer';
      read.onclick = () => markAccountNoticeRead(notice);
      actions.append(read);
    }
    card.append(actions);
    container.append(card);
  }
}

async function refreshAccountNotifications(force = false) {
  if (!hasNotificationBell()) return;
  const key = accountNoticeKey(), signed = !!getAuthUser()?.id && !!localStorage.getItem('landvista_token');
  if (!signed) {
    Object.assign(accountNoticeState, { key, items: [], unread: 0, error: '', last: 0 });
    paintAccountNotifications();
    return;
  }
  if (accountNoticeState.key !== key) {
    Object.assign(accountNoticeState, { key, items: [], unread: 0, error: '', last: 0 });
    paintAccountNotifications();
  }
  if (accountNoticeState.inflight?.key === key) return accountNoticeState.inflight.promise;
  if (!force && Date.now() - accountNoticeState.last < 3000) {
    paintAccountNotifications();
    return;
  }
  const promise = (async () => {
    const results = await Promise.allSettled([
      workflowRequest('booking', 'booking-notifications?page=0&size=30'),
      workflowRequest('booking', 'booking-notifications/unread-count'),
      workflowRequest('notification', 'notifications?page=0&size=30'),
      workflowRequest('notification', 'notifications/unread-count')
    ]);
    if (accountNoticeKey() !== key) return;
    const items = [];
    if (results[0].status === 'fulfilled' && Array.isArray(results[0].value?.content)) {
      items.push(...results[0].value.content.map(n => ({ ...n, source: 'booking' })));
    }
    if (results[2].status === 'fulfilled' && Array.isArray(results[2].value?.content)) {
      items.push(...results[2].value.content.map(n => ({ ...n, source: 'system' })));
    }
    items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    accountNoticeState.items = items;
    accountNoticeState.unread =
      (results[1].status === 'fulfilled' ? (results[1].value?.count || 0) : 0) +
      (results[3].status === 'fulfilled' ? (results[3].value?.unreadCount || 0) : 0);
    accountNoticeState.error =
      (results[0].status === 'rejected' && results[2].status === 'rejected')
        ? 'Không tải được thông báo. Vui lòng thử lại.'
        : results.some(r => r.status === 'rejected')
          ? 'Một phần thông báo chưa tải được. Hệ thống sẽ thử lại.' : '';
    accountNoticeState.last = Date.now();
    paintAccountNotifications();
  })();
  accountNoticeState.inflight = { key, promise };
  try { await promise; } finally { if (accountNoticeState.inflight?.promise === promise) accountNoticeState.inflight = null; }
}

async function renderNotificationsList() { await refreshAccountNotifications(true); }

async function markAccountNoticeRead(notice) {
  try {
    await workflowRequest(
      notice.source === 'booking' ? 'booking' : 'notification',
      (notice.source === 'booking' ? 'booking-notifications/' : 'notifications/') + encodeURIComponent(notice.id) + '/read',
      { method: 'PATCH' }
    );
    await refreshAccountNotifications(true);
  } catch (e) {
    console.warn('Chưa đánh dấu đã đọc:', e.message);
  }
}

async function markAllNotificationsAsRead() {
  const results = await Promise.allSettled([
    workflowRequest('booking', 'booking-notifications/read-all', { method: 'PATCH' }),
    workflowRequest('notification', 'notifications/read-all', { method: 'PATCH' })
  ]);
  if (results[0].status === 'rejected' && results[1].status === 'rejected') {
    LVFeedback.notify('Chưa lưu được trạng thái đã đọc. Vui lòng thử lại.', 'error');
  }
  await refreshAccountNotifications(true);
}

let lvBookingDecisionPending = false;
async function updateAccountBooking(id, status) {
  if (accountBookingMutations.has(id)) return false;
  if (lvBookingDecisionPending) return false;
  const tokenBefore = localStorage.getItem('landvista_token');
  const userBefore = typeof getAuthUser === 'function' ? getAuthUser()?.id : null;
  let decision;
  lvBookingDecisionPending = true;
  try { decision = await LVFeedback.bookingDecision(status); }
  finally { lvBookingDecisionPending = false; }
  if (!decision || accountBookingMutations.has(id)) return false;
  if (tokenBefore !== localStorage.getItem('landvista_token') ||
      (typeof getAuthUser === 'function' && getAuthUser()?.id !== userBefore)) return false;
  const feedback = decision.feedback;
  accountBookingMutations.add(id);
  paintAccountNotifications();
  try {
    const updated = await workflowRequest('booking', 'bookings/' + encodeURIComponent(id) + '/status', {
      method: 'PATCH',
      body: JSON.stringify({ status, resultFeedback: feedback })
    });
    if (updated?.status !== status) throw Error('Máy chủ chưa xác nhận trạng thái.');
    localStorage.setItem('landvista_booking_update', Date.now().toString());
    window.dispatchEvent(new Event('booking-changed'));
    await refreshAccountNotifications(true);
    await LVFeedback.notify(status === 'CONFIRMED' ? 'Cuộc hẹn đã được chấp nhận.' : status === 'REJECTED' ? 'Cuộc hẹn đã được từ chối.' : 'Cuộc hẹn đã được hủy. Bạn vẫn có thể xem trong lịch sử.', 'success', 'Cập nhật cuộc hẹn thành công');
    return true;
  } catch (e) {
    LVFeedback.notify('Chưa cập nhật được cuộc hẹn: ' + e.message, 'error');
    window.dispatchEvent(new Event('booking-changed'));
    return false;
  } finally {
    accountBookingMutations.delete(id);
    paintAccountNotifications();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (!hasNotificationBell()) return;
  refreshAccountNotifications(true);
  window.setInterval(() => { if (!document.hidden) refreshAccountNotifications(false); }, 15000);
});
window.addEventListener('account-refreshed', () => refreshAccountNotifications(true));
window.addEventListener('booking-changed', () => refreshAccountNotifications(true));
window.addEventListener('storage', event => {
  if (!event.key || ['landvista_currentUser', 'landvista_token', 'landvista_booking_update'].includes(event.key)) {
    refreshAccountNotifications(true);
  }
});
