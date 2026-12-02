/* LandVista: shared, non-native feedback. No API or database writes. */
(function () {
  'use strict';
  if (window.LVFeedback) return;
  let queue = Promise.resolve();
  const themes = {
    success: ['Thành công', '✓'],
    error: ['Không thể thực hiện', '!'],
    warning: ['Cần lưu ý', '!'],
    info: ['Thông báo', 'i']
  };
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = String(text ?? '');
    return node;
  }
  function present(options) {
    return new Promise(resolve => {
      const opts = options || {};
      const mode = opts.mode || 'notice';
      const theme = themes[opts.type] ? opts.type : 'info';
      const previousFocus = document.activeElement;
      const dialog = el('dialog', 'lv-feedback lv-feedback--' + theme);
      dialog.setAttribute('aria-labelledby', 'lv-feedback-title');
      dialog.setAttribute('aria-describedby', 'lv-feedback-message');
      const icon = el('div', 'lv-feedback-icon', themes[theme][1]);
      icon.setAttribute('aria-hidden', 'true');
      const title = el('h2', 'lv-feedback-title', opts.title || themes[theme][0]);
      title.id = 'lv-feedback-title';
      const message = el('p', 'lv-feedback-message', opts.message || '');
      message.id = 'lv-feedback-message';
      dialog.append(icon, title, message);
      if (Array.isArray(opts.rows) && opts.rows.length) {
        const details = el('dl', 'lv-feedback-details');
        for (const [label, value, tone] of opts.rows) {
          const row = el('div', 'lv-feedback-row');
          row.append(el('dt', '', label), el('dd', tone === 'warning' ? 'lv-feedback-pending' : '', value));
          details.append(row);
        }
        dialog.append(details);
      }
      let field;
      if (mode === 'prompt' || mode === 'decision-reason') {
        const label = el('label', 'lv-feedback-label', opts.fieldLabel || 'Nội dung');
        field = el(opts.multiline ? 'textarea' : 'input', 'lv-feedback-field');
        if (!opts.multiline) field.type = 'text';
        field.id = 'lv-feedback-input';
        label.htmlFor = field.id;
        field.value = String(opts.defaultValue ?? '');
        field.placeholder = opts.placeholder || '';
        if (opts.readonly) field.readOnly = true;
        dialog.append(label, field);
      }
      if (opts.hint) dialog.append(el('p', 'lv-feedback-hint', opts.hint));
      const actions = el('div', 'lv-feedback-actions');
      let back;
      if (mode !== 'notice') {
        back = el('button', 'lv-feedback-back', opts.cancelLabel || 'Quay lại');
        back.type = 'button';
        back.addEventListener('click', () => dialog.close('cancel'));
        actions.append(back);
      }
      const ok = el('button', 'lv-feedback-ok', opts.okLabel || (mode === 'notice' ? 'Đã hiểu' : 'Xác nhận'));
      ok.type = 'button';
      ok.addEventListener('click', () => dialog.close('confirm'));
      actions.append(ok);
      dialog.append(actions);
      dialog.addEventListener('cancel', event => {
        event.preventDefault();
        dialog.close('cancel');
      });
      if (field && !opts.multiline) field.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.isComposing) {
          event.preventDefault();
          dialog.close('confirm');
        }
      });
      dialog.addEventListener('close', () => {
        const accepted = dialog.returnValue === 'confirm';
        const value = field ? field.value : '';
        dialog.remove();
        if (previousFocus && previousFocus.isConnected && !previousFocus.disabled) {
          try { previousFocus.focus({preventScroll:true}); } catch (_) {}
        }
        resolve(mode === 'notice' ? undefined : mode === 'confirm' ? accepted : accepted ? value : null);
      }, {once: true});
      document.body.append(dialog);
      try {
        dialog.showModal();
        // For destructive actions the safe choice receives focus.
        (field || back || ok).focus({preventScroll:true});
        if (field && !opts.multiline) field.select();
      } catch (err) {
        dialog.remove();
        console.error('LandVista feedback:', err);
        resolve(mode === 'notice' ? undefined : mode === 'confirm' ? false : null);
      }
    });
  }
  function show(opts) {
    const result = queue.then(() => present(opts));
    queue = result.catch(err => console.error('LandVista feedback:', err));
    return result;
  }
  function notify(message, type = 'info', title) {
    return show({message, type, title, mode:'notice'});
  }
  function ask(message, opts = {}) {
    return show({type:'warning', title:'Xác nhận thao tác', ...opts, message, mode:'confirm'});
  }
  function input(message, defaultValue = '', opts = {}) {
    return show({type:'info', title:'Nhập thông tin', ...opts, message, defaultValue, mode:'prompt'});
  }
  function share(message, url) {
    return input(message, url, {title:'Chia sẻ liên kết', fieldLabel:'Đường dẫn', readonly:true, okLabel:'Đóng', cancelLabel:'Quay lại'});
  }
  function bookingSuccess({recipient, date, time, purpose}) {
    const formatted = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.split('-').reverse().join('/') : date;
    return show({type:'success', title:'Gửi yêu cầu thành công!', message:'Yêu cầu gặp mặt đã được hệ thống tiếp nhận.', rows:[
      ['Người nhận',recipient],['Thời gian',`${time} – ${formatted}`],['Mục đích',purpose],['Trạng thái','Chờ phản hồi','warning']
    ], hint:'Theo dõi phản hồi tại Hồ sơ → Cuộc hẹn.'});
  }
  function bookingError(error) {
    return notify(/400|bad request/i.test(String(error)) ? 'Vui lòng kiểm tra ngày hẹn và thông tin đã nhập.' : 'Vui lòng kiểm tra mục Cuộc hẹn trước khi thử lại.\n' + String(error || ''), 'error', 'Chưa gửi được yêu cầu');
  }
  async function bookingDecision(status) {
    if (status === 'REJECTED') {
      const feedback = await show({type:'warning', title:'Từ chối cuộc hẹn?', message:'Bạn có thể cung cấp lý do để người gửi yêu cầu hiểu rõ hơn.', mode:'decision-reason', fieldLabel:'Lý do từ chối (không bắt buộc)', multiline:true, okLabel:'Xác nhận từ chối', destructive:true});
      return feedback === null ? null : {feedback:feedback.trim()};
    }
    const accept = status === 'CONFIRMED';
    const result = await ask(accept ? 'Bạn đồng ý với yêu cầu gặp mặt này?' : 'Bạn có chắc chắn muốn hủy yêu cầu gặp mặt này?', {title:accept ? 'Chấp nhận cuộc hẹn?' : 'Hủy cuộc hẹn?', type:accept ? 'success' : 'error', okLabel:accept ? 'Chấp nhận' : 'Xác nhận hủy'});
    return result ? {feedback:''} : null;
  }
  window.LVFeedback = Object.freeze({notify, ask, input, share, bookingSuccess, bookingError, bookingDecision});
})();
