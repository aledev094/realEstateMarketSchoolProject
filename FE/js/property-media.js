/* Durable media for the static demo; server listings use their shared media URLs. */
window.PropertyMedia = (() => {
  const MAX_FILES = 8;
  const MAX_BYTES = 10 * 1024 * 1024;
  const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const urls = new Set();
  let database;

  function openDatabase() {
    if (!database) database = new Promise((resolve, reject) => {
      const request = indexedDB.open('landvista-media', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('files', { keyPath: 'id' });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('Không thể mở kho lưu tệp trên trình duyệt.'));
      request.onblocked = () => reject(new Error('Hãy đóng các tab LandVista cũ và thử lại.'));
    });
    return database;
  }

  async function validate(file, kind) {
    const allowed = kind === 'image' ? IMAGE_TYPES : [...IMAGE_TYPES, 'application/pdf'];
    if (!allowed.includes(file.type)) throw new Error(`${file.name}: chỉ hỗ trợ ${kind === 'image' ? 'JPG, PNG, WEBP' : 'PDF, JPG, PNG, WEBP'}.`);
    if (!file.size || file.size > MAX_BYTES) throw new Error(`${file.name}: tệp phải có dung lượng từ 1 byte đến 10 MB.`);
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const signature = String.fromCharCode(...bytes);
    const valid = file.type === 'application/pdf' ? signature.startsWith('%PDF-')
      : file.type === 'image/jpeg' ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      : file.type === 'image/png' ? bytes[0] === 137 && signature.slice(1, 8) === 'PNG\r\n\x1a\n'
      : signature.startsWith('RIFF') && signature.slice(8, 12) === 'WEBP';
    if (!valid) throw new Error(`${file.name}: nội dung tệp không đúng định dạng.`);
  }

  function objectUrl(blob) {
    const url = URL.createObjectURL(blob);
    urls.add(url);
    return url;
  }

  function release(url) {
    if (urls.delete(url)) URL.revokeObjectURL(url);
  }

  function thumbnail(file) {
    return new Promise((resolve, reject) => {
      const url = objectUrl(file);
      const image = new Image();
      image.onload = () => {
        try {
          const scale = Math.min(1, 360 / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        } catch (error) { reject(error); }
        finally { release(url); }
      };
      image.onerror = () => { release(url); reject(new Error(`${file.name}: không đọc được ảnh.`)); };
      image.src = url;
    });
  }

  async function save(files) {
    const db = await openDatabase();
    const records = files.map(file => ({ id: crypto.randomUUID(), blob: file }));
    await new Promise((resolve, reject) => {
      const tx = db.transaction('files', 'readwrite');
      records.forEach(record => tx.objectStore('files').add(record));
      tx.oncomplete = resolve;
      tx.onabort = tx.onerror = () => reject(new Error('Không đủ bộ nhớ để lưu tệp. Hãy giảm dung lượng hoặc số lượng tệp và thử lại.'));
    });
    return records.map(({id}) => id);
  }

  async function remove(ids) {
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const tx = db.transaction('files', 'readwrite');
      ids.forEach(id => tx.objectStore('files').delete(id));
      tx.oncomplete = resolve;
      tx.onabort = tx.onerror = () => reject(tx.error);
    });
  }

  async function get(id) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const request = db.transaction('files').objectStore('files').get(id);
      request.onsuccess = () => resolve(request.result?.blob || null);
      request.onerror = () => reject(request.error);
    });
  }

  function safeUrl(value) {
    if (!value || typeof value !== 'string' || value.startsWith('blob:')) return '';
    if (/^data:image\/(jpeg|png|webp);base64,/i.test(value)) return value;
    try {
      const url = new URL(value, document.baseURI);
      return ['http:', 'https:', 'file:'].includes(url.protocol) ? url.href : '';
    } catch (_) { return ''; }
  }

  async function resolve(item) {
    if (item.mediaId) {
      const blob = await get(item.mediaId);
      if (blob) return objectUrl(blob);
      return '';
    }
    return safeUrl(item.imageUrl || item.documentUrl || item.url);
  }

  async function documentBlob(item) {
    if (item.mediaId) {
      const blob = await get(item.mediaId);
      if (!blob) throw new Error('Tệp không còn trong kho lưu của trình duyệt này.');
      return blob;
    }
    const url = safeUrl(item.documentUrl || item.url);
    if (!url) throw new Error('Tài liệu chưa có tệp đính kèm.');
    const response = await fetch(url);
    if (!response.ok) throw new Error('Không tải được tài liệu. Vui lòng thử lại.');
    return new Blob([await response.arrayBuffer()], { type: item.contentType });
  }

  function sizeLabel(bytes) {
    return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toLocaleString('vi-VN', {maximumFractionDigits:1})} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  function download(blob, name) {
    const url = objectUrl(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name || 'tai-lieu';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => release(url), 60000);
  }

  window.addEventListener('pagehide', () => { urls.forEach(url => URL.revokeObjectURL(url)); urls.clear(); });
  return { MAX_FILES, MAX_BYTES, IMAGE_TYPES, validate, objectUrl, release, thumbnail, save, remove, get, safeUrl, resolve, documentBlob, sizeLabel, download };
})();
