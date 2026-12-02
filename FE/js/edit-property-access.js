document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('editPropertyForm');
  const status = document.getElementById('editPropertyAccessStatus');
  const propertyId = new URLSearchParams(window.location.search).get('id');
  let revision = 0;
  let loaded = false;
  let saving = false;
  let authorizedToken = null;
  let inFlight = null;
  let inFlightToken = null;

  function checkAccess() {
    const requestToken = localStorage.getItem('landvista_token');
    if (inFlight && inFlightToken === requestToken) return inFlight;
    inFlightToken = requestToken;
    const task = verifyAccess(requestToken);
    inFlight = task;
    task.finally(() => {
      if (inFlight === task) { inFlight = null; inFlightToken = null; }
    });
    return task;
  }

  async function verifyAccess(requestToken) {
    const currentRevision = ++revision;
    // Do not collapse an already-authorized form just because the tab regains focus.
    // A changed session must still hide the editor while authorization is checked.
    if (!loaded || form.hidden || authorizedToken !== requestToken || !requestToken) {
      form.hidden = true;
      status.hidden = false;
      status.textContent = 'Đang kiểm tra quyền chỉnh sửa…';
    }
    try {
      if (!propertyId) throw new Error('Thiếu mã bài đăng cần chỉnh sửa.');
      const property = await workflowRequest('property', 'properties/' + encodeURIComponent(propertyId));
      const allowed = await canEditProperty(property);
      if (currentRevision !== revision || localStorage.getItem('landvista_token') !== requestToken) return false;
      if (!allowed) throw new Error('Chỉ chủ bài đăng mới có quyền chỉnh sửa bài này.');
      if (!loaded) {
        document.getElementById('editTitle').value = property.title || '';
        document.getElementById('editDescription').value = property.description || '';
        const rawPrice = Number(property.price || 0);
        const unitSel = form.querySelector('select');
        if (rawPrice > 0 && rawPrice < 1000000000) {
          document.getElementById('editPrice').value = rawPrice / 1000000;
          if (unitSel) unitSel.value = 'million';
        } else {
          document.getElementById('editPrice').value = rawPrice / 1000000000;
          if (unitSel) unitSel.value = 'billion';
        }
        const lockedValues = [property.propertyType, property.pricingMethod,
          property.area, property.frontageWidth, property.direction,
          property.city, property.district, property.ward, property.street];
        form.querySelectorAll('input[disabled]').forEach((input, index) => {
          input.value = lockedValues[index] ?? 'Chưa có thông tin';
        });
        document.querySelectorAll('a[href="property-detail.html"]').forEach(link => {
          link.href = 'property-detail.html?id=' + encodeURIComponent(propertyId);
        });
        // Thay nút xóa giả bằng thao tác trạng thái thật (SOLD / HIDDEN)
        const dangerBtn = form.querySelector('button[onclick*="openDeleteListingModal"], .btn-danger, .btn-delete-listing');
        if (dangerBtn && !dangerBtn.dataset.realWired) {
          dangerBtn.dataset.realWired = 'true';
          dangerBtn.removeAttribute('onclick');
          dangerBtn.textContent = property.status === 'SOLD' ? 'Ẩn bài đăng' : 'Đánh dấu Đã bán';
          dangerBtn.addEventListener('click', async e => {
            e.preventDefault();
            const nextStatus = property.status === 'SOLD' ? 'HIDDEN' : 'SOLD';
            const label = nextStatus === 'SOLD' ? 'Đánh dấu bài đăng này là ĐÃ BÁN?' : 'Ẩn bài đăng này khỏi sàn giao dịch?';
            if (!await LVFeedback.ask(label)) return;
            dangerBtn.disabled = true;
            try {
              await workflowRequest('property', `properties/${encodeURIComponent(propertyId)}/status?status=${nextStatus}`, { method: 'PATCH' });
              await LVFeedback.notify('Cập nhật trạng thái bài đăng thành công!', 'success');
              window.location.href = 'profile.html#sales';
            } catch (err) {
              LVFeedback.notify('Không thể đổi trạng thái: ' + err.message, 'error');
              dangerBtn.disabled = false;
            }
          });
        }
        window.LVMaps?.attachLegacyPicker(property, propertyId);
        loaded = true;
      }
      authorizedToken = requestToken;
      status.hidden = true;
      form.hidden = false;
      return true;
    } catch (error) {
      if (currentRevision !== revision || localStorage.getItem('landvista_token') !== requestToken) return false;
      authorizedToken = null;
      form.hidden = true;
      status.hidden = false;
      status.textContent = error.message || 'Không thể kiểm tra quyền chỉnh sửa. Vui lòng thử lại.';
      return false;
    }
  }

  // Also guard an already open editor after logout or switching accounts.
  form.addEventListener('submit', async event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (saving) return;
    saving = true;
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      if (!await checkAccess()) return;
      const price = Number(document.getElementById('editPrice').value) *
        (form.querySelector('select').value === 'billion' ? 1000000000 : 1000000);
      if (!Number.isFinite(price) || price <= 0) throw new Error('Vui lòng nhập mức giá lớn hơn 0.');
      await workflowRequest('property', 'properties/' + encodeURIComponent(propertyId), {
        method: 'PUT',
        body: JSON.stringify({
          title: document.getElementById('editTitle').value.trim(),
          description: document.getElementById('editDescription').value.trim(), price
        })
      });
      window.location.href = 'property-detail.html?id=' + encodeURIComponent(propertyId);
    } catch (error) {
      status.hidden = false;
      status.textContent = error.message || 'Chưa lưu được thay đổi. Vui lòng thử lại.';
    } finally {
      saving = false;
      submit.disabled = false;
    }
  }, true);
  form.onsubmit = null;
  window.addEventListener('account-refreshed', checkAccess);
  window.addEventListener('storage', event => {
    if (!event.key || ['landvista_token', 'landvista_currentUser'].includes(event.key)) checkAccess();
  });
  window.addEventListener('focus', checkAccess);
  checkAccess();
});
