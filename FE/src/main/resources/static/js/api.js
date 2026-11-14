/**
 * LANDVISTA - CENTRAL API CONNECTOR & DATA ADAPTER
 * Connects Frontend directly to Spring Boot Backend (API Gateway & Microservices)
 */

const API_CONFIG = {
  GATEWAY_URL: 'http://localhost:8080/api',
  DIRECT_PORTS: {
    auth: 'http://localhost:8081/api',
    profile: 'http://localhost:8082/api',
    profiles: 'http://localhost:8082/api',
    property: 'http://localhost:8083/api',
    properties: 'http://localhost:8083/api',
    demand: 'http://localhost:8084/api',
    demands: 'http://localhost:8084/api',
    booking: 'http://localhost:8085/api',
    bookings: 'http://localhost:8085/api'
  }
};

/**
 * Smart fetcher with automatic Gateway -> Direct Service fallback
 */
async function apiFetch(domain, endpoint, options = {}) {
  const token = localStorage.getItem('landvista_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const reqOptions = {
    ...options,
    headers
  };

  // 1. Try through API Gateway (Port 8080) with 800ms fast-timeout
  try {
    const gatewayUrl = `${API_CONFIG.GATEWAY_URL}/${domain}${endpoint}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 800);
    const res = await fetch(gatewayUrl, { ...reqOptions, signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    // Gateway is offline or timed out, fallback to direct service port
  }

  // 2. Direct Service Fallback (e.g. Property Service on 8083)
  const directBase = API_CONFIG.DIRECT_PORTS[domain];
  if (directBase) {
    try {
      const directUrl = `${directBase}/${domain}${endpoint}`;
      const res = await fetch(directUrl, reqOptions);
      if (res.ok) {
        return await res.json();
      }
    } catch (err) {
      console.warn(`[API] Failed to fetch from direct service ${directBase}/${domain}${endpoint}:`, err);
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

/** Publish once: an upload must not inherit the read API's short timeout/retry. */
async function apiCreateProperty(property, images, documents, accountId) {
  const base = API_CONFIG.DIRECT_PORTS.properties + '/properties';
  const probe = new AbortController();
  const timer = setTimeout(() => probe.abort(), 2000);
  try {
    const response = await fetch(base + '?page=0&size=1', { signal: probe.signal });
    if (!response.ok) throw new Error('Máy chủ chưa sẵn sàng nhận bài đăng. Vui lòng thử lại.');
  } catch (error) {
    if (error.name === 'AbortError' || error instanceof TypeError) return null;
    throw error;
  } finally { clearTimeout(timer); }

  const form = new FormData();
  ['title','propertyType','pricingMethod','price','priceType','area','frontageWidth','direction','city','district','ward','street','description'].forEach(key => {
    if (property[key] != null) form.append(key, property[key]);
  });
  images.forEach(file => form.append('images', file, file.name));
  documents.forEach(file => form.append('documents', file, file.name));
  const token = localStorage.getItem('landvista_token');
  let response;
  try {
    response = await fetch(base, {
      method: 'POST',
      headers: { 'X-Account-Id': accountId, ...(token ? {Authorization: `Bearer ${token}`} : {}) },
      body: form
    });
  } catch (_) {
    throw new Error('Mất kết nối khi gửi bài. Hãy kiểm tra hồ sơ trước khi thử lại để tránh đăng trùng.');
  }
  if (!response.ok) throw new Error((await response.text()) || 'Không thể lưu bài đăng và tệp đính kèm.');
  return await response.json();
}

/**
 * DATABASE SEED ACCOUNTS MAPPING (Synchronized with MySQL Docker Database)
 */
const DATABASE_ACCOUNTS = {
  'admin@landvista.com': {
    id: 'acc-admin-01',
    profileId: 'prof-admin-01',
    email: 'admin@landvista.com',
    name: 'Quản Trị Viên Hệ Thống',
    phone: '0901 000 001',
    role: 'ADMIN',
    status: 'ACTIVE',
    kycStatus: 'VERIFIED',
    accountTier: 'ENTERPRISE',
    avatar: 'pictures/profile/user-avatar.png',
    redirectUrl: 'admin.html'
  },
  'minhanh.nguyen@gmail.com': {
    id: 'acc-seller-01',
    profileId: 'prof-seller-01',
    email: 'minhanh.nguyen@gmail.com',
    name: 'Nguyễn Thị Minh Anh (Chủ đất Đà Nẵng)',
    phone: '0905 123 456',
    role: 'SELLER',
    status: 'ACTIVE',
    kycStatus: 'APPROVED',
    accountTier: 'VIP_PRO',
    avatar: 'pictures/profile/user-avatar.png',
    redirectUrl: 'profile.html'
  },
  'nguyenvana@gmail.com': {
    id: 'acc-seller-01',
    profileId: 'prof-seller-01',
    email: 'minhanh.nguyen@gmail.com',
    name: 'Nguyễn Thị Minh Anh (Chủ đất Đà Nẵng)',
    phone: '0905 123 456',
    role: 'SELLER',
    status: 'ACTIVE',
    kycStatus: 'APPROVED',
    accountTier: 'VIP_PRO',
    avatar: 'pictures/profile/user-avatar.png',
    redirectUrl: 'profile.html'
  },
  'tranthib@gmail.com': {
    id: 'acc-seller-02',
    profileId: 'prof-seller-02',
    email: 'tranthib@gmail.com',
    name: 'Trần Thị Bình',
    phone: '0903 000 003',
    role: 'SELLER',
    status: 'ACTIVE',
    kycStatus: 'PENDING',
    accountTier: 'FREE',
    avatar: 'pictures/profile/user-avatar.png',
    redirectUrl: 'profile.html'
  },
  'lequanc@gmail.com': {
    id: 'acc-buyer-01',
    profileId: 'prof-buyer-01',
    email: 'lequanc@gmail.com',
    name: 'Lê Quan Cường (Nhà Đầu Tư)',
    phone: '0904 000 004',
    role: 'BUYER',
    status: 'ACTIVE',
    kycStatus: 'UNVERIFIED',
    accountTier: 'FREE',
    avatar: 'pictures/profile/user-avatar.png',
    redirectUrl: 'profile.html'
  }
};

/**
 * Smart Login API
 */
async function apiLogin(email,password) { return workflowRequest('identity','auth/login',{method:'POST',body:JSON.stringify({loginIdentifier:email,password})}); }

/**
 * API: Filter properties with criteria
 */
async function apiFilterProperties(params = {}) {
  const query = new URLSearchParams(params).toString();
  return await apiFetch('properties', `/filter?${query}`);
}

/**
 * API: Profile Service Operations
 */
async function apiGetProfile(accountId) {
  return await apiFetch('profiles', `/${accountId}`);
}

async function apiUpdateProfile(accountId, profileData) {
  return await apiFetch('profiles', `/${accountId}`, {
    method: 'PUT',
    body: JSON.stringify(profileData)
  });
}

async function apiSubmitKyc(formData) {
  return await apiFetch('profiles', '/seller-verification', {
    method: 'POST',
    body: JSON.stringify(formData)
  });
}

async function apiGetSavedProperties() {
  return await apiFetch('profiles', '/saved-properties');
}

async function apiSaveProperty(propertyId) {
  return await apiFetch('profiles', '/saved-properties', {
    method: 'POST',
    body: JSON.stringify({ propertyId })
  });
}

async function apiDeleteSavedProperty(propertyId) {
  return await apiFetch('profiles', `/saved-properties/${propertyId}`, {
    method: 'DELETE'
  });
}

/**
 * API: Demand Service Operations
 */
async function apiGetDemands(params = {}, size = 10) {
 const options=typeof params==='number'?{page:params,size}:params;
 return workflowRequest('demand','demands?'+new URLSearchParams(options));
}
async function apiCreateDemand(data) { return workflowRequest('demand','demands',{method:'POST',body:JSON.stringify(data)}); }

async function apiSubmitProposal(demandId, proposalData) {
  return await apiFetch('demands', `/${demandId}/proposals`, {
    method: 'POST',
    body: JSON.stringify(proposalData)
  });
}

/**
 * API: Booking Service Operations
 */
async function apiCreateBooking(bookingData) {
  return await apiFetch('bookings', '', {
    method: 'POST',
    body: JSON.stringify(bookingData)
  });
}

async function apiGetMyBookings() {
  return await apiFetch('bookings', '/my');
}

async function apiUpdateBookingStatus(bookingId, status) {
  return await apiFetch('bookings', `/${bookingId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  });
}

/**
 * API: Property Moderation Operations
 */
async function apiApproveProperty(propertyId) {
  return await apiFetch('properties', `/${propertyId}/approve`, {
    method: 'PATCH'
  });
}

async function apiChangePropertyStatus(propertyId, status) {
  return await apiFetch('properties', `/${propertyId}/status?status=${status}`, {
    method: 'PATCH'
  });
}


// Moderation writes are sent once; errors must not become local successes.
async function apiModerateProperty(id, status) {
 const token=localStorage.getItem('landvista_token');
 const response=await fetch(API_CONFIG.DIRECT_PORTS.properties + '/properties/' + encodeURIComponent(id) + '/moderation?status=' + encodeURIComponent(status), {
   method:'PATCH', headers:token ? {Authorization:'Bearer ' + token} : {}
 });
 if (!response.ok) throw new Error((await response.text()) || 'Không cập nhật được trạng thái trên máy chủ.');
 return response.json();
}
