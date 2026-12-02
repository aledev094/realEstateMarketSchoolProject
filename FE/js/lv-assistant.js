(function () {
  'use strict';
  function init() {
    if (document.getElementById('lvAiOpen')) return;
    const open = document.createElement('button');
    open.id = 'lvAiOpen'; open.type = 'button'; open.textContent = '✦ LandVista AI';
    const dialog = document.createElement('dialog');
    dialog.id = 'lvAiDialog'; dialog.setAttribute('aria-labelledby', 'lvAiTitle');
    dialog.innerHTML = '<header class="lv-ai-header"><div><h2 id="lvAiTitle">LandVista AI</h2><small>Trợ lý bất động sản chuyên biệt</small></div><div class="lv-ai-actions"><button type="button" class="lv-ai-reset">Cuộc trò chuyện mới</button><button type="button" class="lv-ai-close" aria-label="Đóng trợ lý">×</button></div></header><div class="lv-ai-body" role="log" aria-live="polite"></div><div class="lv-ai-quick"><button type="button">Tìm đất tại Đà Nẵng</button><button type="button">Cách đăng tin bán?</button><button type="button">Các gói VIP khác nhau thế nào?</button></div><form class="lv-ai-form" novalidate><input maxlength="700" placeholder="Hỏi về LandVista…" aria-label="Câu hỏi" autocomplete="off"><button type="submit">Gửi</button></form><div class="lv-ai-note">AI có thể nhầm. Kiểm tra bài đăng và giấy tờ trực tiếp. Không nhập mật khẩu, CCCD hoặc thông tin riêng tư.</div>';
    document.body.append(open, dialog);
    const body = dialog.querySelector('.lv-ai-body'), form = dialog.querySelector('form'), input = form.querySelector('input'), send = form.querySelector('button');
    const greeting = 'Xin chào! Tôi có thể giúp bạn tìm bất động sản, hiểu thông tin bài đăng, cách đặt lịch, xác minh người bán và nâng cấp tài khoản.';
    let history = [], busy = false, revision = 0, owner = accountId();
    function accountId() {
      try { return localStorage.getItem('landvista_token') ? String(JSON.parse(localStorage.getItem('landvista_currentUser') || '{}').id || '') : ''; } catch (_) { return ''; }
    }
    function appendText(el, text) {
      // Render only paired bold markers, never parse arbitrary model HTML or URLs.
      const chunks = String(text || '').split(/(\*\*[^*\n]+\*\*)/g);
      for (const chunk of chunks) {
        if (chunk.startsWith('**') && chunk.endsWith('**') && chunk.length > 4) { const b = document.createElement('strong'); b.textContent = chunk.slice(2, -2); el.append(b); }
        else el.append(document.createTextNode(chunk));
      }
    }
    function message(text, user = false, links = [], mode = '') {
      const p = document.createElement('div'); p.className = 'lv-ai-msg' + (user ? ' user' : '');
      if (mode === 'FALLBACK') { const label = document.createElement('small'); label.className = 'lv-ai-status'; label.textContent = 'Chế độ hỗ trợ cơ bản'; p.append(label); }
      if (user) p.textContent = text; else appendText(p, text);
      const seen = new Set();
      for (const row of links) {
        if (typeof row?.id !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(row.id) || !row.title || seen.has(row.id)) continue;
        seen.add(row.id);
        const a = document.createElement('a'); a.href = 'property-detail.html?id=' + encodeURIComponent(row.id); a.textContent = 'Xem bài đăng: ' + row.title; p.append(a);
      }
      body.append(p); body.scrollTop = body.scrollHeight; return p;
    }
    function reset(text = greeting) { revision++; history = []; busy = false; send.disabled = false; input.value = ''; body.replaceChildren(); message(text); }
    function checkAccount() { const id = accountId(); if (id !== owner) { owner = id; reset('Phiên tài khoản đã thay đổi. Bạn có thể bắt đầu câu hỏi mới.'); } }
    function pageId() { if (!/(^|\/)property-detail\.html$/i.test(location.pathname)) return null; const id = new URLSearchParams(location.search).get('id'); return id && /^[A-Za-z0-9_-]{1,80}$/.test(id) ? id : null; }
    message(greeting);
    open.onclick = () => { checkAccount(); if (!dialog.open) dialog.showModal(); input.focus(); };
    dialog.querySelector('.lv-ai-close').onclick = () => dialog.close();
    dialog.querySelector('.lv-ai-reset').onclick = () => { reset(); input.focus(); };
    dialog.querySelectorAll('.lv-ai-quick button').forEach(b => b.onclick = () => { input.value = b.textContent; input.focus(); });
    form.onsubmit = async e => {
      e.preventDefault(); checkAccount(); if (busy) return;
      const q = input.value.trim(); if (!q) { input.focus(); return; }
      if (!owner) { message('Vui lòng đăng nhập để sử dụng trợ lý AI.'); return; }
      const session = owner, rev = revision;
      input.value = ''; message(q, true); const pending = message('Đang tìm thông tin và soạn câu trả lời…'); busy = true; send.disabled = true;
      try {
        const res = await workflowRequest('property', 'properties/assistant', { method: 'POST', body: JSON.stringify({ question: q, history, propertyId: pageId() }) });
        checkAccount(); if (rev !== revision || session !== owner) return;
        pending.remove();
        const answer = typeof res?.answer === 'string' ? res.answer : 'Chưa nhận được câu trả lời.';
        const links = Array.isArray(res?.listings) ? res.listings : [];
        message(answer, false, links, res?.mode);
        if (res?.mode === 'GEMINI' || res?.mode === 'FALLBACK') {
          history.push({ question: q, answer: answer.slice(0, 1800), listingIds: links.map(r => r?.id).filter(id => typeof id === 'string').slice(0, 5) });
          history = history.slice(-4);
        }
      } catch (_) {
        checkAccount(); if (rev === revision) pending.textContent = 'Chưa thể kết nối trợ lý. Kiểm tra kết nối hoặc đăng nhập lại, sau đó thử lại.';
      } finally { if (rev === revision) { busy = false; send.disabled = false; } }
    };
    window.addEventListener('storage', e => { if (e.key === 'landvista_currentUser' || e.key === 'landvista_token' || e.key === null) checkAccount(); });
    window.addEventListener('focus', checkAccount);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
