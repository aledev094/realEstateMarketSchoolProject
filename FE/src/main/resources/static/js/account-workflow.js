// Real account and seller verification requests. Routes through API Gateway (Port 8080).
async function workflowRequest(service, endpoint, options = {}) {
  const token = localStorage.getItem('landvista_token');
  const headers = {
    ...(token ? { Authorization: 'Bearer ' + token } : {}),
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...options.headers
  };
  
  const cleanEndpoint = String(endpoint || '').replace(/^\/+/, '');
  const servicePorts = {
    identity: 8081,
    profile: 8082,
    property: 8083,
    demand: 8084,
    booking: 8085,
    payment: 8086,
    notification: 8087
  };

  let response;
  try {
    response = await fetch('http://localhost:8080/api/' + cleanEndpoint, { ...options, headers });
  } catch (gwErr) {
    const directPort = servicePorts[service] || 8080;
    try {
      response = await fetch(`http://localhost:${directPort}/api/${cleanEndpoint}`, { ...options, headers });
    } catch (_) {
      throw new Error('Không kết nối được máy chủ. Vui lòng kiểm tra lại dịch vụ.');
    }
  }

  const text = await response.text();
  let data;
  try { data = JSON.parse(text); } catch (_) { data = text; }
  if (!response.ok) throw new Error(data?.message || data?.error || text || 'Yêu cầu thất bại');
  return data;
}

function saveWorkflowSession(account, profile) {
  const seller = ['VERIFIED', 'APPROVED'].includes(profile.kycStatus);
  const user = {
    id: account.id,
    profileId: profile.id,
    email: account.email,
    phone: account.phone || account.phoneNumber,
    name: profile.fullName || account.email,
    role: account.role === 'ADMIN' ? 'ADMIN' : (seller ? 'SELLER' : 'BUYER'),
    kycStatus: profile.kycStatus || 'UNVERIFIED',
    isSeller: seller,
    isAdmin: account.role === 'ADMIN',
    avatar: profile.avatarUrl || 'pictures/profile/user-avatar.png',
    accountTier: profile.accountTier || 'FREE',
    status: account.status
  };
  localStorage.setItem('landvista_currentUser', JSON.stringify(user));
  localStorage.setItem('sellerKycStatus', user.kycStatus);
  localStorage.setItem('isSeller', seller ? 'true' : 'false');
  return user;
}

async function refreshWorkflowSession() {
  const token = localStorage.getItem('landvista_token');
  if (!token) return null;
  const account = await workflowRequest('identity', 'auth/session');
  const profile = await workflowRequest('profile', 'profiles/account/' + encodeURIComponent(account.id));
  return saveWorkflowSession(account, profile);
}
