/* ========================================================
   LANDVISTA - GLOBAL ENVIRONMENT & SECURITY CONFIG
   Auto-detects localhost vs Vercel/Production deployment
   ======================================================== */
(function initLandVistaConfig() {
  const isLocalHost = ['localhost', '127.0.0.1', ''].includes(window.location.hostname)
    || window.location.protocol === 'file:';
  const metaBase = document.querySelector('meta[name="landvista-api-base"]')?.getAttribute('content')?.trim();
  const storedBase = localStorage.getItem('landvista_api_base')?.trim();

  // Replace with your deployed HTTPS API Gateway domain (or set <meta name="landvista-api-base" content="https://...">)
  const PROD_API_BASE = '';

  const gatewayOrigin = (storedBase || metaBase || (isLocalHost ? 'http://localhost:8080' : (PROD_API_BASE || window.location.origin))).replace(/\/+$/, '');
  if (!isLocalHost && !storedBase && !metaBase && !PROD_API_BASE) {
    console.warn('[LandVista] PROD_API_BASE chưa được cấu hình; đang tạm dùng same-origin:', gatewayOrigin);
  }

  window.LANDVISTA_CONFIG = {
    isLocal: isLocalHost,
    gatewayOrigin,
    gatewayApi: gatewayOrigin + '/api',
    oauth2GoogleUrl: ['localhost', '127.0.0.1'].includes(window.location.hostname)
    ? 'http://localhost:8081/oauth2/authorization/google'
    : gatewayOrigin + '/oauth2/authorization/google',
    directPorts: {
      identity: 8081, auth: 8081,
      profile: 8082, profiles: 8082, verifications: 8082, 'saved-properties': 8082, reviews: 8082, uploads: 8082, reports: 8082,
      property: 8083, properties: 8083,
      demand: 8084, demands: 8084,
      booking: 8085, bookings: 8085, 'booking-notifications': 8085,
      payment: 8086, payments: 8086,
      notification: 8087, notifications: 8087
    }
  };

  window.lvEscapeHtml = function (value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  };

  window.lvResolveApiUrl = function (path) {
    if (!path) return '';
    if (/^https?:\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:')) return path;
    if (path.startsWith('/api/')) return window.LANDVISTA_CONFIG.gatewayOrigin + path;
    return path;
  };

  window.lvFetchAuthorizedBlobUrl = async function (path, service = 'profile') {
    const clean = String(path || '').trim();
    if (!clean) return null;
    if (!clean.startsWith('/api/')) return clean;
    const token = localStorage.getItem('landvista_token');
    const headers = token ? { Authorization: 'Bearer ' + token } : {};
    const urls = [window.LANDVISTA_CONFIG.gatewayOrigin + clean];
    const port = window.LANDVISTA_CONFIG.directPorts[service];
    if (window.LANDVISTA_CONFIG.isLocal && port) {
      urls.push(`http://localhost:${port}${clean}`);
    }
    for (const url of urls) {
      try {
        const res = await fetch(url, { headers });
        if (res.ok) return URL.createObjectURL(await res.blob());
      } catch (_) {}
    }
    return null;
  };
})();
