document.addEventListener('DOMContentLoaded', () => {
  const root = document.querySelector('.kyc-detail-container');
  const id = new URLSearchParams(location.search).get('id');
  const escape = typeof window.lvEscapeHtml === 'function'
    ? window.lvEscapeHtml
    : (value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  let request = null, busy = false;

  async function load() {
    root.textContent = 'Đang tải hồ sơ xác minh…';
    try {
      if (!id) throw Error('Thiếu mã hồ sơ.');
      const account = await workflowRequest('identity', 'auth/session');
      if (account.role !== 'ADMIN') throw Error('Cần đăng nhập quản trị viên.');
      request = await workflowRequest('profile', 'verifications/' + encodeURIComponent(id));
      const profile = await workflowRequest('profile', 'profiles/' + encodeURIComponent(request.profileId));

      const breadcrumbCurrent = document.querySelector('.admin-breadcrumbs .current, .breadcrumb-current, .topbar-breadcrumb .current');
      if (breadcrumbCurrent) breadcrumbCurrent.textContent = 'Chi tiết hồ sơ ' + request.id;

      root.innerHTML = `
        <a class="adm-btn" href="admin.html#kycSection">‹ Về danh sách hồ sơ</a>
        <section class="adm-panel">
          <div class="adm-panel-header">
            <div>
              <h2>${escape(profile.fullName || profile.email)}</h2>
              <p>${escape(profile.email)} · ${escape(profile.phone || '')}</p>
            </div>
          </div>
          <div style="padding:0 24px 24px">
            <p>Mã hồ sơ: ${escape(request.id)}</p>
            <p>Ngày gửi: ${escape(request.createdAt ? new Date(request.createdAt).toLocaleString('vi-VN') : '—')}</p>
            <p>CCCD: ${escape(request.idCardNumber || 'Chưa có số')}</p>
            <p>Trạng thái: ${escape(({ PENDING: 'Chờ duyệt', APPROVED: 'Đã duyệt', REJECTED: 'Bị từ chối' })[request.status] || request.status)}</p>
            <p>${escape(request.adminFeedback || '')}</p>
            <div class="cccd-cards-grid" id="realKycImages" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin:16px 0;"></div>
            <p class="adm-notice">Chỉ đối chiếu giấy tờ khi xét duyệt. Không tải xuống hoặc chia sẻ thông tin cá nhân.</p>
            <div id="realKycActions" class="adm-actions"></div>
            <p id="kycDecisionError" role="alert"></p>
          </div>
        </section>`;

      const imgSpecs = [
        ['Mặt trước CCCD', request.idCardFrontUrl],
        ['Mặt sau CCCD', request.idCardBackUrl],
        ['Ảnh chân dung (Selfie)', request.selfieUrl]
      ];
      const imgGrid = root.querySelector('#realKycImages');
      for (const [label, rawUrl] of imgSpecs) {
        const box = document.createElement('div');
        const title = document.createElement('h3');
        title.textContent = label;
        title.style.cssText = 'font-size:14px;margin:0 0 8px;color:#0f172a;';
        box.append(title);
        imgGrid.append(box);

        if (!rawUrl) {
          box.append(document.createTextNode('Hồ sơ chưa có ảnh này.'));
          continue;
        }
        const placeholder = document.createElement('p');
        placeholder.textContent = 'Đang tải ảnh bảo mật...';
        placeholder.style.cssText = 'font-size:12px;color:#64748b;';
        box.append(placeholder);

        const resolvedUrl = await (typeof window.lvFetchAuthorizedBlobUrl === 'function'
          ? window.lvFetchAuthorizedBlobUrl(rawUrl, 'profile')
          : Promise.resolve(rawUrl));

        placeholder.remove();
        if (resolvedUrl) {
          const image = document.createElement('img');
          image.src = resolvedUrl;
          image.alt = label;
          image.style = 'width:100%;max-height:360px;object-fit:contain;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;';
          image.onerror = () => image.replaceWith(document.createTextNode('Không tải được ảnh hồ sơ.'));
          box.append(image);
        } else {
          box.append(document.createTextNode('Không tải được ảnh hồ sơ.'));
        }
      }

      if (request.status === 'PENDING') {
        for (const [status, label] of [['REJECTED', 'Từ chối'], ['APPROVED', 'Chấp thuận']]) {
          const button = document.createElement('button');
          button.className = 'adm-btn';
          button.textContent = label;
          button.onclick = () => review(status);
          root.querySelector('#realKycActions').append(button);
        }
      }
    } catch (e) {
      root.textContent = 'Không tải được hồ sơ: ' + e.message;
    }
  }

  async function review(status) {
    if (busy || request?.status !== 'PENDING') return;
    const reviewedId=request.id,tokenBefore=localStorage.getItem('landvista_token');
    const feedback = status === 'REJECTED' ? await LVFeedback.input('Nhập lý do từ chối hồ sơ:') : '';
    if (status === 'REJECTED' && !feedback?.trim()) return;
    if (status === 'APPROVED' && !await LVFeedback.ask('Chấp thuận hồ sơ và cấp quyền người bán cho tài khoản này?')) return;
    if(busy||request?.id!==reviewedId||request.status!=='PENDING'||localStorage.getItem('landvista_token')!==tokenBefore)return;
    busy = true;
    root.querySelectorAll('#realKycActions button').forEach(b => b.disabled = true);
    try {
      request = await workflowRequest('profile', 'verifications/' + encodeURIComponent(id) + '/review', {
        method: 'PUT',
        body: JSON.stringify({ status, adminFeedback: feedback?.trim() || '' })
      });
      await load();
    } catch (e) {
      root.querySelector('#kycDecisionError').textContent = 'Chưa lưu được quyết định: ' + e.message;
      root.querySelectorAll('#realKycActions button').forEach(b => b.disabled = false);
    } finally {
      busy = false;
    }
  }

  load();
});
