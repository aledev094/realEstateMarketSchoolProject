/**
 * LANDVISTA - CENTRAL API CONNECTOR & DATA ADAPTER
 * Connects Frontend directly to Spring Boot Backend via API Gateway & Microservices
 */

const _lvCfg = window.LANDVISTA_CONFIG || {
  isLocal: true,
  gatewayOrigin: 'http://localhost:8080',
  gatewayApi: 'http://localhost:8080/api',
  directPorts: {
    auth: 8081, identity: 8081,
    profile: 8082, profiles: 8082, verifications: 8082, 'saved-properties': 8082, reviews: 8082, uploads: 8082, reports: 8082,
    property: 8083, properties: 8083,
    demand: 8084, demands: 8084,
    booking: 8085, bookings: 8085, 'booking-notifications': 8085,
    payment: 8086, payments: 8086,
    notification: 8087, notifications: 8087
  }
};

const API_CONFIG = {
  GATEWAY_URL: _lvCfg.gatewayApi,
  DIRECT_PORTS: Object.fromEntries(
    Object.entries(_lvCfg.directPorts).map(([k, port]) => [k, `http://localhost:${port}/api`])
  )
};

/**
 * Smart fetcher with automatic Gateway -> Direct Service fallback (ONLY on network errors, never duplicating 4xx/5xx mutations)
 */
async function apiFetch(domain, endpoint, options = {}) {
  const token = localStorage.getItem('landvista_token');
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const reqOptions = { ...options, headers };
  const cleanEndpoint = String(endpoint || '').startsWith('/') ? endpoint : (endpoint ? '/' + endpoint : '');

  // 1. Primary: Try through unified API Gateway
  try {
    const gatewayUrl = `${API_CONFIG.GATEWAY_URL}/${domain}${cleanEndpoint}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(gatewayUrl, { ...reqOptions, signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const text = await res.text();
      try { return JSON.parse(text); } catch (_) { return text; }
    }
    // Gateway responded with an HTTP error (4xx/5xx): do NOT retry directly to avoid duplicate mutations
    const errText = await res.text().catch(() => '');
    console.warn(`[API] ${reqOptions.method || 'GET'} ${gatewayUrl} failed (${res.status}):`, errText);
    if (options.throwOnError) {
      throw new Error(errText || `HTTP ${res.status}`);
    }
    return null;
  } catch (err) {
    // A failed response does not prove that the write never reached the server.
    if (!['GET','HEAD','OPTIONS'].includes(String(options.method || 'GET').toUpperCase())) throw new Error('Chưa nhận được xác nhận. Hãy kiểm tra dữ liệu đã lưu trước khi gửi lại.');
    // Read-only fallback is safe.
  }

  // 2. Direct Service Fallback (local dev only)
  const directBase = _lvCfg.isLocal ? API_CONFIG.DIRECT_PORTS[domain] : null;
  if (directBase) {
    try {
      const directUrl = `${directBase}/${domain}${cleanEndpoint}`;
      const res = await fetch(directUrl, reqOptions);
      if (res.ok) {
        const text = await res.text();
        try { return JSON.parse(text); } catch (_) { return text; }
      }
    } catch (err) {
      console.warn(`[API] Failed to fetch from direct service ${directBase}/${domain}${cleanEndpoint}:`, err);
    }
  }

  return null;
}

/**
 * Format currency to Vietnamese standard (Tỷ / Triệu)
 */
function formatPriceVND(amount) {
  if (amount === null || amount === undefined || amount === '') return 'Thỏa thuận';
  const num = Number(amount);
  if (!Number.isFinite(num)) return 'Thỏa thuận';
  if (num >= 1000000000) return `${(num / 1000000000).toLocaleString('vi-VN', {maximumFractionDigits: 9})} tỷ đồng`;
  if (num >= 1000000) return `${(num / 1000000).toLocaleString('vi-VN', {maximumFractionDigits: 6})} triệu đồng`;
  return `${num.toLocaleString('vi-VN', {maximumFractionDigits: 2})} đ`;
}

/**
 * API: Get real properties list from Database
 */
async function apiGetProperties(page = 0, size = 10) {
  return await apiFetch('properties', `?page=${page}&size=${size}`);
}

/**
 * API: Get property detail by UUID
 */
async function apiGetPropertyDetail(id) {
  return await apiFetch('properties', `/${id}`);
}

/**
 * API: Filter properties with criteria
 */
async function apiFilterProperties(params = {}) {
  const query = new URLSearchParams(params).toString();
  return await apiFetch('properties', `/filter?${query}`);
}

/**
 * API: Create property listing with multipart upload
 */
async function apiCreateProperty(property, images, documents, accountId) {
  const form = new FormData();
  ['title','propertyType','pricingMethod','price','priceType','area','frontageWidth','direction','city','district','ward','street','description','latitude','longitude','bedrooms','bathrooms'].forEach(key => {
    if (property[key] != null) form.append(key, property[key]);
  });
  (images || []).forEach(file => form.append('images', file, file.name));
  (documents || []).forEach(file => form.append('documents', file, file.name));
  
  const token = localStorage.getItem('landvista_token');
  const headers = {
    'X-Account-Id': accountId,
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };

  let response;
  try {
    response = await fetch(`${API_CONFIG.GATEWAY_URL}/properties`, {
      method: 'POST',
      headers,
      body: form
    });
  } catch (_) {
    throw new Error('Chưa nhận được xác nhận từ máy chủ. Kiểm tra bài đăng trong hồ sơ trước khi thử lại.');
  }
  if (!response.ok) throw new Error((await response.text()) || 'Không thể lưu bài đăng và tệp đính kèm.');
  return await response.json();
}

/**
 * API: Profile Service Operations
 */
async function apiGetProfile(accountId) {
  return await apiFetch('profiles', `/account/${encodeURIComponent(accountId)}`);
}

async function apiGetProfileById(profileId) {
  return await apiFetch('profiles', `/public/${encodeURIComponent(profileId)}`);
}

async function apiUpdateProfile(accountId, profileData) {
  return await apiFetch('profiles', `/account/${encodeURIComponent(accountId)}`, {
    method: 'PUT',
    body: JSON.stringify(profileData)
  });
}

async function apiSubmitKyc(formData) {
  return await apiFetch('verifications', '', {
    method: 'POST',
    body: JSON.stringify(formData)
  });
}

async function apiGetSavedProperties(profileId) {
  if (!profileId) {
    const user = typeof getAuthUser === 'function' ? getAuthUser() : null;
    profileId = user?.profileId;
  }
  if (!profileId) return [];
  const res = await apiFetch('saved-properties', `/profile/${encodeURIComponent(profileId)}`);
  return res || [];
}

async function apiSaveProperty(propertyId, profileId) {
  if (!profileId) {
    const user = typeof getAuthUser === 'function' ? getAuthUser() : null;
    profileId = user?.profileId;
  }
  if (!profileId) return null;
  return await apiFetch('saved-properties', '', {
    method: 'POST',
    body: JSON.stringify({ profileId, propertyId })
  });
}

async function apiDeleteSavedProperty(propertyId, profileId) {
  if (!profileId) {
    const user = typeof getAuthUser === 'function' ? getAuthUser() : null;
    profileId = user?.profileId;
  }
  if (!profileId) return null;
  return await apiFetch('saved-properties', `?profileId=${encodeURIComponent(profileId)}&propertyId=${encodeURIComponent(propertyId)}`, {
    method: 'DELETE'
  });
}

/**
 * API: Demand Service Operations
 */
async function apiGetDemands(params = {}, size = 10) {
  const options = typeof params === 'number' ? { page: params, size } : params;
  const query = new URLSearchParams(options).toString();
  return await apiFetch('demands', query ? `?${query}` : '');
}

async function apiCreateDemand(data) {
  return await apiFetch('demands', '', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

async function apiSubmitProposal(demandId, proposalData) {
  return await apiFetch('demands', `/${demandId}/proposals`, {
    method: 'POST',
    body: JSON.stringify(proposalData)
  });
}

/**
 * API: Booking Service Operations
 */
async function apiCreateBooking(bookingData, accountId, profileId) {
  const headers = {};
  if (accountId) headers['X-Account-Id'] = accountId;
  const query = profileId ? `?profileId=${encodeURIComponent(profileId)}` : '';
  return await apiFetch('bookings', query, {
    method: 'POST',
    headers,
    body: JSON.stringify(bookingData)
  });
}

async function apiGetMyBookings(accountId, profileId, role = null, status = null) {
  const params = new URLSearchParams();
  if (profileId) params.append('profileId', profileId);
  if (role) params.append('role', role);
  if (status) params.append('status', status);
  const headers = accountId ? { 'X-Account-Id': accountId } : {};
  return await apiFetch('bookings', `/my-bookings?${params.toString()}`, { headers });
}

async function apiUpdateBookingStatus(bookingId, status, accountId, profileId) {
  const headers = accountId ? { 'X-Account-Id': accountId } : {};
  const query = profileId ? `?profileId=${encodeURIComponent(profileId)}` : '';
  return await apiFetch('bookings', `/${bookingId}/status${query}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status })
  });
}

/**
 * API: Property Moderation Operations (Admin)
 */
async function apiApproveProperty(propertyId) {
  return await apiFetch('properties', `/${propertyId}/approve`, {
    method: 'PATCH'
  });
}

async function apiModerateProperty(id, status, reason = '') {
  return await workflowRequest('property', `properties/${encodeURIComponent(id)}/moderation?status=${encodeURIComponent(status)}`, {
    method: 'PATCH',
    body: JSON.stringify({ reason: reason || '' })
  });
}

async function apiChangePropertyStatus(propertyId, status) {
  return await workflowRequest('property', `properties/${encodeURIComponent(propertyId)}/status?status=${encodeURIComponent(status)}`, {
    method: 'PATCH'
  });
}
