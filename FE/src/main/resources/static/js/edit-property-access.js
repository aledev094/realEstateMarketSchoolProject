document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('editPropertyForm');
  const status = document.getElementById('editPropertyAccessStatus');
  const propertyId = new URLSearchParams(window.location.search).get('id');
  let revision = 0;
  let loaded = false;
  let saving = false;

  async function checkAccess() {
    const currentRevision = ++revision;
    form.hidden = true;
    status.hidden = false;
    status.textContent = 'Đang kiểm tra quyền chỉnh sửa…';
    try {
      if (!propertyId) throw new Error('Thiếu mã bài đăng cần chỉnh sửa.');
      const property = await workflowRequest('property', 'properties/' + encodeURIComponent(propertyId));
      const allowed = await canEditProperty(property);
      if (currentRevision !== revision) return;
      if (!allowed) throw new Error('Chỉ chủ bài đăng mới có quyền chỉnh sửa bài này.');
      if (!loaded) {
        document.getElementById('editTitle').value = property.title || '';
        document.getElementById('editDescription').value = property.description || '';
        document.getElementById('editPrice').value = Number(property.price || 0) / 1000000000;
        form.querySelector('select').value = 'billion';
        const lockedValues = [property.propertyType, property.pricingMethod,
          property.area, property.frontageWidth, property.direction,
          property.city, property.district, property.ward, property.street];
        form.querySelectorAll('input[disabled]').forEach((input, index) => {
          input.value = lockedValues[index] ?? 'Chưa có thông tin';
        });
        document.querySelectorAll('a[href="property-detail.html"]').forEach(link => {
          link.href = 'property-detail.html?id=' + encodeURIComponent(propertyId);
        });
        loaded = true;
      }
      status.hidden = true;
      form.hidden = false;
      return true;
    } catch (error) {
      if (currentRevision !== revision) return;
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
