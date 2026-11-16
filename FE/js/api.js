/**
 * LANDVISTA - CENTRAL API CONNECTOR & DATA ADAPTER
 * Connects Frontend directly to Spring Boot Backend via API Gateway & Microservices
 */

const API_CONFIG = {
  GATEWAY_URL: 'http://localhost:8080/api',
  DIRECT_PORTS: {
    auth: 'http://localhost:8081/api',
    identity: 'http://localhost:8081/api',
    profile: 'http://localhost:8082/api',
    profiles: 'http://localhost:8082/api',
    verifications: 'http://localhost:8082/api',
    'saved-properties': 'http://localhost:8082/api',
    reviews: 'http://localhost:8082/api',
    uploads: 'http://localhost:8082/api',
    property: 'http://localhost:8083/api',
    properties: 'http://localhost:8083/api',
    demand: 'http://localhost:8084/api',
    demands: 'http://localhost:8084/api',
    booking: 'http://localhost:8085/api',
    bookings: 'http://localhost:8085/api',
    payment: 'http://localhost:8086/api',
    payments: 'http://localhost:8086/api',
    notification: 'http://localhost:8087/api',
    notifications: 'http://localhost:8087/api'
  }
};

/**
 * Smart fetcher with automatic Gateway -> Direct Service fallback
 */
async function apiFetch(domain, endpoint, options = {}) {
  const token = localStorage.getItem('landvista_token');
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const reqOptions = {
    ...options,
    headers
  };

  const cleanEndpoint = String(endpoint || '').startsWith('/') ? endpoint : (endpoint ? '/' + endpoint : '');

  // 1. Primary: Try through unified API Gateway (Port 8080)
  try {
    const gatewayUrl = `${API_CONFIG.GATEWAY_URL}/${domain}${cleanEndpoint}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(gatewayUrl, { ...reqOptions, signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const text = await res.text();
      try { return JSON.parse(text); } catch (_) { return text; }
    }
  } catch (err) {
    // Gateway is offline or timed out, fallback to direct service port
  }

  // 2. Direct Service Fallback (e.g. Property Service on 8083, Profile on 8082)
  const directBase = API_CONFIG.DIRECT_PORTS[domain];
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
  if (!amount && amount !== 0) return 'Thỏa thuận';
  const num = Number(amount);
  if (num >= 1000000000) {
    const billions = num / 1000000000;
    return `${billions % 1 === 0 ? billions : billions.toFixed(1).replace('.', ',')} tỷ đồng`;
  }
  if (num >= 1000000) {
    const millions = num / 1000000;
    return `${millions % 1 === 0 ? millions : millions.toFixed(0)} triệu đồng`;
  }
  return `${num.toLocaleString('vi-VN')} đ`;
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
  ['title','propertyType','pricingMethod','price','priceType','area','frontageWidth','direction','city','district','ward','street','description'].forEach(key => {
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
    response = await fetch('http://localhost:8080/api/properties', {
      method: 'POST',
      headers,
      body: form
    });
  } catch (_) {
    // Fallback to direct property service
    response = await fetch('http://localhost:8083/api/properties', {
      method: 'POST',
      headers,
      body: form
    });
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
  return await apiFetch('profiles', `/${encodeURIComponent(profileId)}`);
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

async function apiModerateProperty(id, status) {
  const token = localStorage.getItem('landvista_token');
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  let res;
  try {
    res = await fetch(`http://localhost:8080/api/properties/${encodeURIComponent(id)}/moderation?status=${encodeURIComponent(status)}`, {
      method: 'PATCH',
      headers
    });
  } catch (_) {
    res = await fetch(`http://localhost:8083/api/properties/${encodeURIComponent(id)}/moderation?status=${encodeURIComponent(status)}`, {
      method: 'PATCH',
      headers
    });
  }
  if (!res.ok) throw new Error((await res.text()) || 'Không cập nhật được trạng thái trên máy chủ.');
  return res.json();
}

async function apiChangePropertyStatus(propertyId, status, accountId) {
  const token = localStorage.getItem('landvista_token');
  const headers = {
    ...(accountId ? { 'X-Account-Id': accountId } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
  return await apiFetch('properties', `/${propertyId}/status?status=${status}`, {
    method: 'PATCH',
    headers
  });
}
