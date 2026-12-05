/**
 * LANDVISTA - POST PROPERTY INTERACTION SCRIPT
 * Handles:
 * - Real file upload from computer (click & drag-and-drop)
 * - Image preview thumbnails with delete [x] button and "Ảnh chính" cover badge
 * - Maximum 8 photos enforcement
 * - Price calculation display (VNĐ / m²)
 * - Form submission validation
 */

document.addEventListener('DOMContentLoaded', () => {
  initPhotoUploader();
  initDocumentUploader();
  initPriceCalculation();
  initPostFormSubmit();
});

// Stored photos list (Array of { file, url })
let selectedPhotos = [];
let selectedDocuments = [];
let mediaQueue = Promise.resolve();
const MAX_PHOTOS = 8;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

function initPhotoUploader() {
  const dropzone = document.getElementById('photoDropzone');
  const fileInput = document.getElementById('propImageInput');
  const previewGrid = document.getElementById('imagePreviewGrid');
  const counterText = document.getElementById('photoCounterText');

  if (!dropzone || !fileInput) return;

  // 1. Click to trigger file input
  dropzone.addEventListener('click', (e) => {
    // Avoid triggering when user clicks on a child button if any
    if (selectedPhotos.length >= MAX_PHOTOS) {
      LVFeedback.notify(`Bạn đã chọn tối đa ${MAX_PHOTOS} ảnh. Vui lòng xóa bớt ảnh nếu muốn chọn ảnh khác.`, 'warning');
      return;
    }
    fileInput.click();
  });

  dropzone.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
  });

  // 2. File input change event
  fileInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []);
    queueFiles(files, 'image');
    fileInput.value = ''; // Reset input to allow selecting the same file again if removed
  });

  // 3. Drag and Drop events
  ['dragenter', 'dragover'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.remove('dragover');
    });
  });

  dropzone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = Array.from(dt.files || []);
    queueFiles(files, 'image');
  });
}

function setUploadMessage(message) {
  const status = document.getElementById('mediaUploadStatus');
  if (status) { status.textContent = message; status.hidden = !message; }
}

function queueFiles(files, kind) {
  mediaQueue = mediaQueue.then(() => handleNewFiles(files, kind)).catch(error => setUploadMessage(error.message));
  return mediaQueue;
}

async function handleNewFiles(files, kind = 'image') {
  const target = kind === 'image' ? selectedPhotos : selectedDocuments;
  const errors = [];
  for (const file of files || []) {
    if (target.length >= MAX_PHOTOS) { errors.push('Chỉ được chọn tối đa 8 ảnh và 8 tài liệu.'); break; }
    if (target.some(item => item.file.name === file.name && item.file.size === file.size && item.file.lastModified === file.lastModified)) continue;
    try {
      await PropertyMedia.validate(file, kind);
      const thumb = kind === 'image' ? await PropertyMedia.thumbnail(file) : null;
      target.push({ file, url: PropertyMedia.objectUrl(file), thumbnail: thumb });
    } catch (error) { errors.push(error.message); }
  }
  renderPhotoPreviews();
  renderDocumentPreviews();
  setUploadMessage(errors.join(' '));
}

function initDocumentUploader() {
  const input = document.getElementById('propDocumentInput');
  const zone = document.getElementById('documentDropzone');
  if (!input || !zone) return;
  zone.addEventListener('click', () => input.click());
  zone.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
  });
  input.addEventListener('change', () => { queueFiles(Array.from(input.files || []), 'document'); input.value = ''; });
  ['dragenter','dragover','dragleave','drop'].forEach(type => zone.addEventListener(type, e => {
    e.preventDefault(); e.stopPropagation();
    zone.classList.toggle('dragover', type === 'dragenter' || type === 'dragover');
    if (type === 'drop') queueFiles(Array.from(e.dataTransfer.files || []), 'document');
  }));
}

function renderDocumentPreviews() {
  const list = document.getElementById('documentPreviewList');
  if (!list) return;
  list.replaceChildren();
  document.getElementById('documentCounterText').textContent = selectedDocuments.length + '/8 tài liệu';
  selectedDocuments.forEach((item, index) => {
    const row = document.createElement('div'); row.className = 'upload-document-row';
    const info = document.createElement('span');
    info.textContent = item.file.name + ' · ' + PropertyMedia.sizeLabel(item.file.size);
    const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = 'Xóa';
    remove.setAttribute('aria-label', 'Xóa tài liệu ' + item.file.name);
    remove.addEventListener('click', () => { PropertyMedia.release(item.url); selectedDocuments.splice(index, 1); renderDocumentPreviews(); });
    row.append(info, remove); list.append(row);
  });
}

function removePhoto(index) {
  if (index >= 0 && index < selectedPhotos.length) {
    // Revoke object URL to prevent memory leaks
    PropertyMedia.release(selectedPhotos[index].url);
    selectedPhotos.splice(index, 1);
    renderPhotoPreviews();
  }
}

function escapeUploadText(text) {
  return String(text).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

function renderPhotoPreviews() {
  const previewGrid = document.getElementById('imagePreviewGrid');
  const counterText = document.getElementById('photoCounterText');
  const dropzoneTitle = document.querySelector('#photoDropzone .upload-title');

  if (!previewGrid) return;

  // Update counter
  if (counterText) {
    if (selectedPhotos.length > 0) {
      counterText.style.display = 'inline-block';
      counterText.textContent = `${selectedPhotos.length}/${MAX_PHOTOS} ảnh đã chọn`;
    } else {
      counterText.style.display = 'none';
    }
  }

  // Update dropzone title text
  if (dropzoneTitle) {
    if (selectedPhotos.length >= MAX_PHOTOS) {
      dropzoneTitle.textContent = `Đã chọn đủ ${MAX_PHOTOS}/${MAX_PHOTOS} ảnh (Bấm vào ảnh dưới để xóa bớt)`;
    } else if (selectedPhotos.length > 0) {
      dropzoneTitle.textContent = `Bấm hoặc kéo thả để tải thêm ảnh (${selectedPhotos.length}/${MAX_PHOTOS})`;
    } else {
      dropzoneTitle.textContent = 'Kéo thả ảnh vào đây, hoặc bấm để duyệt tệp từ thiết bị';
    }
  }

  // Render cards
  if (selectedPhotos.length === 0) {
    previewGrid.innerHTML = '';
    return;
  }

  previewGrid.innerHTML = selectedPhotos.map((item, idx) => `
    <div class="preview-thumb-card" title="${escapeUploadText(item.file.name)}">
      <img src="${item.url}" alt="Ảnh ${idx + 1}">
      ${idx === 0 ? '<span class="cover-badge">Ảnh chính</span>' : ''}
      <button type="button" class="btn-remove-thumb" onclick="removePhoto(${idx})" title="Xóa ảnh này">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>
  `).join('');
}

// Interactive Price / Area calculation
function initPriceCalculation() {
  const update = () => {
    const price = Number(document.getElementById('propPrice')?.value || 0);
    const area = Number(document.getElementById('propArea')?.value || 0);
    const perSqm = document.querySelector('input[name="pricingType"]:checked')?.value === 'sqm';
    document.getElementById('propPrice').placeholder = perSqm ? 'Nhập giá mỗi m²' : 'Nhập tổng giá bán';
    const preview = document.getElementById('salePricePreview');
    if (preview) preview.textContent = price > 0 && (!perSqm || area > 0) ? 'Tổng giá bán: ' + (price * (perSqm ? area : 1)).toLocaleString('vi-VN') + ' VNĐ' : '';
  };
  document.getElementById('postPropertyForm')?.addEventListener('input', update);
  update();
}

// Form submission validation
function initPostFormSubmit() {
  const form = document.getElementById('postPropertyForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.dataset.submitting || form.dataset.saved) return;
    form.dataset.submitting = 'true';
    await mediaQueue;
    delete form.dataset.submitting;

    const title = document.getElementById('propTitle')?.value.trim();
    const propTypeEl = document.querySelector('input[name="propertyType"]:checked');
    const propertyType = propTypeEl?.nextElementSibling?.textContent.trim() || 'Đất thổ cư';
    const pricingType = document.querySelector('input[name="pricingType"]:checked')?.value || 'total';
    const priceRaw = parseFloat(document.getElementById('propPrice')?.value) || 0;

    const price = priceRaw;
    const area = Number(document.getElementById('propArea')?.value);
    const frontageWidth = Number(document.getElementById('propWidth')?.value);
    const bedrooms = Number(document.getElementById('propBedrooms')?.value);
    const bathrooms = Number(document.getElementById('propBathrooms')?.value);
    const priceType = document.querySelector('input[name="priceType"]:checked')?.value;
    if (![bedrooms,bathrooms].every(n => Number.isInteger(n) && n >= 0 && n <= 1000) || !['FIXED','NEGOTIABLE'].includes(priceType)) { setUploadMessage('Số phòng phải là số nguyên từ 0 đến 1000. Vui lòng chọn hình thức giá.'); return; }
    const direction = document.getElementById('propDirection')?.value || '';
    const city = document.getElementById('propCity')?.selectedOptions[0]?.text || 'Đà Nẵng';
    const district = document.getElementById('propDistrict')?.selectedOptions[0]?.text || 'Quận Cẩm Lệ';
    const ward = document.getElementById('propWard')?.selectedOptions[0]?.text || 'Phường Hòa Xuân';
    const street = document.getElementById('propStreet')?.value.trim() || '';
    const description = document.getElementById('propDescription')?.value.trim() || '';
    const pin = window.LVMaps?.confirmedPin();
    if (!pin) { setUploadMessage('Vui lòng xác nhận vị trí bất động sản trên bản đồ.'); document.getElementById('lvMapPicker')?.scrollIntoView({block:'center'}); return; }
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(Number(document.getElementById('propArea')?.value)) || Number(document.getElementById('propArea')?.value) <= 0) { setUploadMessage('Giá và diện tích phải lớn hơn 0.'); return; }

    let user = {};
    try {
      user = (typeof getAuthUser === 'function' ? getAuthUser() : null) || JSON.parse(localStorage.getItem('landvista_currentUser') || '{}');
    } catch (err) {}

    if (!user.id || !(user.role === 'ADMIN' || ['VERIFIED', 'APPROVED'].includes(user.kycStatus))) {
      setUploadMessage('Bạn cần đăng nhập bằng tài khoản đã được duyệt quyền người bán.');
      return;
    }
    const submissionPhotos = [...selectedPhotos];
    const submissionDocuments = [...selectedDocuments];
    setUploadMessage('');
    const submitBtn = form.querySelector('.btn-form-submit');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="spin">
          <circle cx="12" cy="12" r="10" stroke-opacity="0.25"></circle>
          <path d="M12 2a10 10 0 0 1 10 10"></path>
        </svg>
        Đang xử lý đăng bài...
      `;
    }

    form.dataset.submitting = 'true';
    let storedMediaIds = [];
    let saved = false;
    let newProperty;
    try {
      // 1. Tạo đối tượng bài đăng mới
      newProperty = {
        id: 'prop-custom-' + Date.now(),
        title: title,
        propertyType: propertyType,
        pricingMethod: pricingType === 'total' ? 'TOTAL' : 'PER_SQM',
        price: price,
        priceType: priceType,
        bedrooms: bedrooms,
        bathrooms: bathrooms,
        area: area,
        frontageWidth: frontageWidth,
        direction: direction,
        city: city,
        district: district,
        ward: ward,
        street: street,
        latitude: pin.latitude, longitude: pin.longitude,
        description: description,
        status: 'PENDING', // Đang chờ Admin duyệt
        isVerifiedByAdmin: false,
        images: [],
        documents: [],
        profileId: user.profileId,
        sellerAccountId: user.id,
        sellerName: user.name || '',
        sellerEmail: user.email || '',
        createdAt: new Date().toISOString()
      };

      const serverProperty = await apiCreateProperty(newProperty, submissionPhotos.map(p => p.file), submissionDocuments.map(p => p.file), user.id);
      if (!serverProperty?.id) throw new Error('Máy chủ chưa xác nhận lưu bài đăng. Kiểm tra hồ sơ trước khi thử lại.');
      Object.assign(newProperty, serverProperty, { storage: 'server' });
      saved = true;

      // 2. Lưu vào danh sách custom properties
      let customProps = [];
      try {
        customProps = JSON.parse(localStorage.getItem('landvista_custom_properties') || '[]');
      } catch (err) {
        customProps = [];
      }
      customProps.unshift(newProperty);
      localStorage.setItem('landvista_custom_properties', JSON.stringify(customProps));
      saved = true;

      // 3. Gửi thông báo tới tài khoản Admin
      let notifs = [];
      try {
        notifs = JSON.parse(localStorage.getItem('landvista_notifications') || '[]');
      } catch (err) {
        notifs = [];
      }
      const priceText = typeof formatPriceVND === 'function' ? formatPriceVND(price) : (priceRaw.toLocaleString('vi-VN') + ' VNĐ');
      notifs.unshift({
        id: 'notif_prop_pending_' + Date.now(),
        type: 'PROPERTY_PENDING',
        title: 'Yêu cầu duyệt bài đăng bán mới',
        message: `Người bán ${newProperty.sellerName} vừa tạo bài đăng "${title}" (${priceText}). Đang chờ Admin xét duyệt.`,
        time: 'Vừa xong',
        timestamp: Date.now(),
        unread: true,
        propId: newProperty.id
      });
      localStorage.setItem('landvista_notifications', JSON.stringify(notifs));

      showPostSuccess(newProperty);

    } catch (error) {
      if (!saved && storedMediaIds.length) await PropertyMedia.remove(storedMediaIds).catch(() => {});
      if (saved) { showPostSuccess(newProperty); return; }
      setUploadMessage(error.message || 'Không lưu được bài đăng. Các tệp đã chọn vẫn được giữ lại, vui lòng thử lại.');
      document.getElementById('mediaUploadStatus')?.scrollIntoView({block:'center'});
    } finally {
      delete form.dataset.submitting;
      if (saved) form.dataset.saved = 'true';
      if (submitBtn) { submitBtn.disabled = saved; submitBtn.textContent = saved ? 'Đã lưu bài đăng' : 'Đăng bài bán ngay'; }
    }
  });
}

function showPostSuccess(property) {
  const dialog = document.getElementById('postSuccessDialog');
  dialog.querySelector('[data-post-result]').textContent = property.storage === 'server'
    ? 'Bài đăng và tệp đính kèm đã được lưu. Sau khi được duyệt, mọi người có thể xem ảnh và tài liệu của bạn.'
    : 'Bài đăng và tệp đính kèm đã lưu trên trình duyệt này. Máy chủ hiện chưa kết nối, nên thiết bị khác chưa xem được bài đăng.';
  dialog.querySelector('[data-view-property]').href = 'property-detail.html?id=' + encodeURIComponent(property.id);
  dialog.showModal();
}
