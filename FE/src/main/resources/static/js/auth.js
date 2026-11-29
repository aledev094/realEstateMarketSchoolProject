// Central API Request Handler - routes primarily through API Gateway (Port 8080)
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
  // 1. Primary: Try through unified API Gateway (Port 8080)
  try {
    response = await fetch('http://localhost:8080/api/' + cleanEndpoint, { ...options, headers });
  } catch (gwErr) {
    // 2. Direct Service Fallback if API Gateway is temporarily offline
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

/* ========================================================
   LANDVISTA - AUTHENTICATION & ROLE-BASED ACCESS CONTROL (RBAC)
   Sample Accounts from Database (init_dbs.sql):
   1. admin@landvista.com      (ADMIN)  - Quản trị viên -> Chuyển thẳng tới admin.html
   2. minhanh.nguyen@gmail.com (SELLER) - Nguyễn Thị Minh Anh (Chủ đất Đà Nẵng, Verified KYC)
   3. tranthib@gmail.com       (SELLER) - Trần Thị Bình (Người bán đang chờ duyệt KYC)
   4. lequanc@gmail.com        (BUYER)  - Lê Quan Cường (Nhà đầu tư / Người mua tìm đất)
   Mật khẩu mặc định của tất cả tài khoản: 123456
   ======================================================== */

const SEED_ACCOUNTS = [
  {
    id: 'acc-admin-01',
    profileId: 'prof-admin-01',
    email: 'admin@landvista.com',
    name: 'Quản Trị Viên Hệ Thống',
    role: 'ADMIN',
    phone: '0901000001',
    password: '123456',
    avatar: 'pictures/profile/user-avatar.png',
    kycStatus: 'VERIFIED',
    accountTier: 'ENTERPRISE',
    isSeller: true,
    isAdmin: true
  },
  {
    id: 'acc-seller-01',
    profileId: 'prof-seller-01',
    email: 'minhanh.nguyen@gmail.com',
    aliases: ['nguyenvana@gmail.com'],
    name: 'Nguyễn Thị Minh Anh (Chủ đất Đà Nẵng)',
    role: 'SELLER',
    phone: '0905 123 456',
    password: '123456',
    avatar: 'pictures/profile/user-avatar.png',
    kycStatus: 'VERIFIED',
    accountTier: 'VIP_PRO',
    isSeller: true,
    isAdmin: false
  },
  {
    id: 'acc-seller-02',
    profileId: 'prof-seller-02',
    email: 'tranthib@gmail.com',
    name: 'Trần Thị Bình',
    role: 'SELLER',
    phone: '0903000003',
    password: '123456',
    avatar: 'pictures/profile/user-avatar.png',
    kycStatus: 'PENDING',
    accountTier: 'FREE',
    isSeller: false,
    isAdmin: false
  },
  {
    id: 'acc-buyer-01',
    profileId: 'prof-buyer-01',
    email: 'lequanc@gmail.com',
    name: 'Lê Quan Cường (Nhà Đầu Tư)',
    role: 'BUYER',
    phone: '0904000004',
    password: '123456',
    avatar: 'pictures/profile/user-avatar.png',
    kycStatus: 'UNVERIFIED',
    accountTier: 'FREE',
    isSeller: false,
    isAdmin: false
  }
];

// 1. Kiểm tra trạng thái người dùng đăng nhập
function getAuthUser() {
  try {
    const raw = localStorage.getItem('landvista_currentUser');
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function isAuthenticated() {
  return !!getAuthUser();
}

function isAdminUser() {
  const user = getAuthUser();
  return !!(user && user.role === 'ADMIN');
}

// 2. Chuyển hướng tới trang đăng nhập kèm Return URL
function requireAuth(customReturnUrl) {
  if (!isAuthenticated()) {
    const returnUrl = customReturnUrl || window.location.href;
    sessionStorage.setItem('landvista_return_url', returnUrl);
    window.location.href = `login.html?redirect=${encodeURIComponent(returnUrl)}`;
    return false;
  }
  return true;
}

// 3. Lấy URL trang trước đó sau khi đăng nhập/đăng ký thành công
function getReturnUrl() {
  const urlParams = new URLSearchParams(window.location.search);
  const redirectParam = urlParams.get('redirect');
  let targetUrl = '';

  if (redirectParam && redirectParam.trim()) {
    targetUrl = decodeURIComponent(redirectParam.trim());
  } else {
    const sessionUrl = sessionStorage.getItem('landvista_return_url');
    if (sessionUrl && sessionUrl.trim()) {
      sessionStorage.removeItem('landvista_return_url');
      targetUrl = sessionUrl.trim();
    }
  }

  // Chống lặp vô hạn vào các trang auth
  if (!targetUrl || targetUrl.includes('login.html') || targetUrl.includes('register.html')) {
    targetUrl = 'index.html';
  }

  return targetUrl;
}

// 4. Đăng xuất tài khoản
async function logoutUser() {
  const refreshToken = localStorage.getItem('landvista_refreshToken');
  if (refreshToken) {
    try {
      await workflowRequest('identity', 'auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken })
      });
    } catch (_) {
      // Ignore network errors on logout to allow local clear
    }
  }
  localStorage.removeItem('landvista_currentUser');
  localStorage.removeItem('landvista_token');
  localStorage.removeItem('landvista_refreshToken');
  localStorage.removeItem('sellerKycStatus');
  localStorage.removeItem('isSeller');
  localStorage.removeItem('sellerCccd');
  sessionStorage.removeItem('landvista_return_url');
  updateHeaderAvatar();
  window.location.href = 'index.html';
}

// 5. Cập nhật ảnh Avatar Header (Trống khi chưa đăng nhập, Có ảnh khi đã đăng nhập)
function accountAvatarUrl(user) {
  const script = document.querySelector('script[src*="js/auth.js"]');
  const root = script ? new URL('../', script.src) : new URL('./', document.baseURI);
  const fallback = new URL('pictures/profile/default-avatar.png', root).href;
  if (!user?.avatar) return fallback;
  try {
    const url = new URL(user.avatar, root);
    return ['http:', 'https:', 'blob:'].includes(url.protocol) || /^data:image\/(png|jpeg|webp);base64,/i.test(url.href) ? url.href : fallback;
  } catch (_) { return fallback; }
}

function updateHeaderAvatar() {
  const isLogged = isAuthenticated();
  const user = getAuthUser();
  const ownProfile = location.pathname.split('/').pop() === 'profile.html';
  const selectors = '.user-avatar-btn img, .header-user-btn img, .header-user-avatar, #userDropdownAvatar, #modalLogout img, #modalEditProfile img' + (ownProfile ? ', .profile-avatar-box img' : '');
  const avatarImgs = document.querySelectorAll(selectors);
  const avatarLinks = document.querySelectorAll('.user-avatar-btn, .header-user-btn');
  const src = accountAvatarUrl(user);
  const fallback = accountAvatarUrl(null);
  avatarImgs.forEach(img => {
    img.onerror = () => { img.onerror = null; img.src = fallback; };
    if (img.src !== src) img.src = src;
    img.alt = isLogged ? (user.name || user.email || 'Ảnh đại diện') : 'Chưa đăng nhập';
  });

  avatarLinks.forEach(link => {
    if (!isLogged) {
      link.title = 'Đăng nhập';
    } else {
      link.title = `Hồ sơ: ${user ? (user.name || user.email) : ''} (${user.role || 'USER'})`;
    }
  });

  document.querySelectorAll('.admin-user-name').forEach(el => {
    el.textContent = user?.name || 'Quản trị viên';
  });
  document.querySelectorAll('.admin-user-email').forEach(el => {
    el.textContent = user?.email || '';
  });
}

// 6. Hiển thị nút truy cập trang Quản trị viên (Admin Portal) trên thanh Header nếu là ADMIN
function updateAdminNav() {
  const user = getAuthUser();
  const isAdmin = user && user.role === 'ADMIN';

  const headerActions = document.querySelectorAll('.header-actions');
  headerActions.forEach(actions => {
    let adminBtn = actions.querySelector('.btn-admin-portal');
    if (isAdmin) {
      if (!adminBtn) {
        adminBtn = document.createElement('a');
        adminBtn.href = 'admin.html';
        adminBtn.className = 'btn-admin-portal';
        adminBtn.innerHTML = `
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
          <span>Quản trị</span>
        `;
        adminBtn.style.cssText = 'display:inline-flex; align-items:center; gap:6px; padding:6px 14px; background:#0f172a; color:#f8fafc; border-radius:6px; font-size:13px; font-weight:700; text-decoration:none; margin-right:8px; border:1px solid #334155; transition:background 0.2s;';
        adminBtn.onmouseover = () => adminBtn.style.background = '#1e293b';
        adminBtn.onmouseout = () => adminBtn.style.background = '#0f172a';
        actions.insertBefore(adminBtn, actions.firstChild);
      }
    } else {
      if (adminBtn) adminBtn.remove();
    }
  });
}

// Hàm hỗ trợ đăng nhập nhanh tài khoản mẫu
function quickLogin(email, pwd) {
  const emailInput = document.getElementById('loginEmail');
  const pwdInput = document.getElementById('loginPassword');
  const loginForm = document.getElementById('loginForm');
  if (emailInput && pwdInput && loginForm) {
    emailInput.value = email;
    pwdInput.value = pwd;
    loginForm.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  }
}

// Khởi chạy khi DOM sẵn sàng
document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem('landvista_token')) refreshWorkflowSession().then(() => {
    updateHeaderAvatar(); updateAdminNav();
    window.dispatchEvent(new Event('account-refreshed'));
  }).catch(() => {});
  updateHeaderAvatar();
  updateAdminNav();
  initPasswordToggles();
  initFormSubmissions();
  initGoogleAuth();
  initForgotPassword();
  preserveRedirectInAuthLinks();
  initGlobalAuthGuards();
});

// Giữ nguyên param ?redirect= khi chuyển đổi giữa login.html và register.html
function preserveRedirectInAuthLinks() {
  const returnUrl = getReturnUrl();
  if (returnUrl && returnUrl !== 'index.html') {
    const registerLinks = document.querySelectorAll('a[href*="register.html"]');
    registerLinks.forEach(link => {
      link.href = `register.html?redirect=${encodeURIComponent(returnUrl)}`;
    });

    const loginLinks = document.querySelectorAll('a[href*="login.html"]');
    loginLinks.forEach(link => {
      link.href = `login.html?redirect=${encodeURIComponent(returnUrl)}`;
    });
  }
}

// Ẩn/Hiện mật khẩu
function initPasswordToggles() {
  const toggleButtons = document.querySelectorAll('.btn-toggle-pwd');
  toggleButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetInputId = btn.getAttribute('data-target');
      const input = document.getElementById(targetInputId);
      if (!input) return;

      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';

      if (isPassword) {
        btn.innerHTML = `
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
        `;
        btn.title = 'Ẩn mật khẩu';
      } else {
        btn.innerHTML = `
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/>
            <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/>
            <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/>
            <line x1="2" x2="22" y1="2" y2="22"/>
          </svg>
        `;
        btn.title = 'Hiện mật khẩu';
      }
    });
  });
}

// Đăng nhập Google OAuth2
function initGoogleAuth() {
  const googleBtns = document.querySelectorAll('.btn-social-google');
  googleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      window.location.href = 'http://localhost:8080/oauth2/authorization/google';
    });
  });
}

// Quên mật khẩu & Khôi phục mật khẩu qua Email
function initForgotPassword() {
  const forgotLinks = document.querySelectorAll('a[href="#forgot"], #btnForgotPassword');
  forgotLinks.forEach(link => {
    link.addEventListener('click', async (e) => {
      e.preventDefault();
      const email = prompt('Vui lòng nhập địa chỉ email tài khoản của bạn để nhận mã khôi phục mật khẩu:');
      if (!email || !email.trim()) return;

      try {
        const res = await workflowRequest('identity', 'auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email: email.trim() })
        });
        alert(res.message || 'Mã khôi phục đã được gửi vào email của bạn. Vui lòng kiểm tra hộp thư!');

        const tokenCode = prompt('Nhập mã khôi phục (verification code) đã nhận được qua email:');
        if (!tokenCode || !tokenCode.trim()) return;

        const newPassword = prompt('Nhập mật khẩu mới:');
        if (!newPassword || newPassword.length < 6) {
          alert('Mật khẩu mới phải có ít nhất 6 ký tự!');
          return;
        }

        const confirmNew = prompt('Xác nhận lại mật khẩu mới:');
        if (newPassword !== confirmNew) {
          alert('Mật khẩu xác nhận không trùng khớp!');
          return;
        }

        const resetRes = await workflowRequest('identity', 'auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ tokenCode: tokenCode.trim(), newPassword: newPassword })
        });

        alert(resetRes.message || 'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay.');
        const emailInput = document.getElementById('loginEmail');
        if (emailInput) emailInput.value = email.trim();
        const pwdInput = document.getElementById('loginPassword');
        if (pwdInput) {
          pwdInput.value = newPassword;
          pwdInput.focus();
        }
      } catch (err) {
        alert('Lỗi: ' + (err.message || 'Không thể thực hiện yêu cầu'));
      }
    });
  });
}

// Xử lý submit form Đăng nhập và Đăng ký kèm Phân quyền
function initFormSubmissions() {
 const login=document.getElementById('loginForm'),register=document.getElementById('registerForm');
 for(const form of [login,register].filter(Boolean)) form.addEventListener('submit',async event=>{
  event.preventDefault();if(form.dataset.busy)return;
  const isRegister=form===register;
  const email=document.getElementById(isRegister?'regEmail':'loginEmail').value.trim();
  const password=document.getElementById(isRegister?'regPassword':'loginPassword').value;
  if(isRegister && password!==document.getElementById('regConfirmPassword').value){alert('Mật khẩu xác nhận không trùng khớp');return;}
  const button=form.querySelector('.btn-submit-auth'),original=button?.innerHTML;form.dataset.busy='true';if(button)button.disabled=true;
  try {
    const body=isRegister?{fullName:document.getElementById('regName').value.trim(),email,phoneNumber:document.getElementById('regPhone').value.trim(),password}:{loginIdentifier:email,password};
    let result;
    try {result=await workflowRequest('identity','auth/'+(isRegister?'register':'login'),{method:'POST',body:JSON.stringify(body)});}
    catch(error){
      if(!isRegister && error.message.includes('chưa được kích hoạt')){
        const tokenCode=prompt('Nhập mã kích hoạt đã gửi tới email đăng ký:');if(!tokenCode)throw error;
        await workflowRequest('identity','auth/verify-email',{method:'POST',body:JSON.stringify({tokenCode})});
        result=await workflowRequest('identity','auth/login',{method:'POST',body:JSON.stringify(body)});
      } else if (!isRegister) {
        const normalized = email.toLowerCase().trim();
        const seed = SEED_ACCOUNTS.find(a => (a.email.toLowerCase() === normalized || (a.aliases && a.aliases.includes(normalized))) && a.password === password);
        if (seed) {
          const user = {
            id: seed.id,
            profileId: seed.profileId,
            email: seed.email,
            phone: seed.phone,
            name: seed.name,
            role: seed.role,
            kycStatus: seed.kycStatus,
            isSeller: seed.isSeller,
            isAdmin: seed.isAdmin,
            avatar: seed.avatar,
            accountTier: seed.accountTier,
            status: 'ACTIVE'
          };
          localStorage.setItem('landvista_currentUser', JSON.stringify(user));
          localStorage.setItem('sellerKycStatus', user.kycStatus);
          localStorage.setItem('isSeller', user.isSeller ? 'true' : 'false');
          localStorage.setItem('landvista_token', 'mock_token_' + seed.id);
          window.location.href = user.role === 'ADMIN' ? 'admin.html' : getReturnUrl();
          return;
        }
        throw error;
      } else {
        throw error;
      }
    }
    if(!result.token)throw new Error(result.message||'Không nhận được phiên đăng nhập');
    localStorage.removeItem('landvista_currentUser');
    localStorage.setItem('landvista_token',result.token);
    if(result.refreshToken)localStorage.setItem('landvista_refreshToken',result.refreshToken);
    const user=await refreshWorkflowSession();
    if(isRegister)alert(user.status==='ACTIVE'?'Tài khoản đã được tạo thành công.':'Tài khoản đã được tạo trên hệ thống. Vui lòng kiểm tra email để kích hoạt tài khoản.');
    window.location.href=user.role==='ADMIN'?'admin.html':getReturnUrl();
  }catch(error){alert(error.message);}
  finally{delete form.dataset.busy;if(button){button.disabled=false;button.innerHTML=original;}}
 });
}

// Bộ phân quyền & Bảo vệ toàn cục (Global Auth Guards)
function initGlobalAuthGuards() {
  const isLogged = isAuthenticated();

  if (!isLogged) {
    // 1. Chặn click vào Avatar khi chưa đăng nhập -> Chuyển sang login
    const avatarBtns = document.querySelectorAll('.user-avatar-btn, .header-user-btn');
    avatarBtns.forEach(btn => {
      btn.title = 'Đăng nhập';
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        requireAuth(window.location.href);
      }, true);
    });

    // 2. Chặn các nút "Đăng bài bán đất" / "Đăng ký thành người bán" khi chưa đăng nhập
    const sellerBtns = document.querySelectorAll('.btn-seller, #btnRegisterSeller, #btnProfilePostSale, a[href*="post-property.html"], a[href*="seller-verification.html"]');
    sellerBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        requireAuth(window.location.href);
      }, true);
    });

    // 3. Chặn các nút "Đăng yêu cầu" khi chưa đăng nhập
    const demandBtns = document.querySelectorAll('.btn-demand, #btnPostDemand, #btnProfilePostDemand, a[href*="post-demand.html"]');
    demandBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        requireAuth(window.location.href);
      }, true);
    });

    // 4. Chặn "Đặt lịch hẹn" (#btnOpenBookingModal) & "Xin liên hệ" (#btnContactSeller) khi chưa đăng nhập
    const bookingBtns = document.querySelectorAll('#btnOpenBookingModal, [onclick*="openScheduleModal"]');
    bookingBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        requireAuth(window.location.href);
      }, true);
    });

    const contactBtns = document.querySelectorAll('#btnContactSeller, .btn-contact-action');
    contactBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        requireAuth(window.location.href);
      }, true);
    });

    // 5. Chặn "Lưu tin" / Favorites (.card-fav-btn) khi chưa đăng nhập
    const favBtns = document.querySelectorAll('.card-fav-btn');
    favBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        requireAuth(window.location.href);
      }, true);
    });

    // 6. Tự động chuyển về login nếu truy cập trực tiếp các trang riêng tư mà chưa đăng nhập
    const pathname = window.location.pathname.toLowerCase();
    const privatePages = [
      'saved-properties.html',
      'profile.html',
      'post-property.html',
      'post-demand.html',
      'edit-property.html',
      'seller-verification.html'
    ];
    const isPrivatePage = privatePages.some(page => pathname.endsWith(page));
    if (isPrivatePage) {
      requireAuth(window.location.href);
    }
  } else {
    // KHI ĐÃ ĐĂNG NHẬP:
    const user = getAuthUser() || {};
    const avatarBtns = document.querySelectorAll('.user-avatar-btn, .header-user-btn');
    const pathname = window.location.pathname.toLowerCase();
    const isMyProfilePage = (pathname.endsWith('/profile.html') || pathname.endsWith('profile.html')) && !pathname.includes('user-profile') && !pathname.includes('another-user');
    const isAdminPage = user.role === 'ADMIN' && document.body.classList.contains('admin-body');

    avatarBtns.forEach(btn => {
      btn.title = isMyProfilePage || isAdminPage ? 'Đổi tài khoản hoặc đăng xuất' : `Hồ sơ: ${user.name || user.email} (${user.role || 'USER'})`;
      // Replace the inline dropdown handler so a click performs only one action.
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (isMyProfilePage || isAdminPage) {
          if (typeof toggleUserMenu === 'function') {
            toggleUserMenu(e);
          } else {
            alert(`Bạn đang ở trong trang hồ sơ cá nhân (${user.name || user.email}).`);
          }
        } else if (user.role === 'ADMIN') {
          window.location.href = 'admin.html';
        } else {
          // Khi đang ở user-profile.html (hồ sơ người khác) hoặc trang khác -> Chuyển về hồ sơ của bản thân tôi
          window.location.href = 'profile.html';
        }
      };
    });

    // Nút "Đăng yêu cầu" khi đã đăng nhập luôn chuyển tới post-demand.html
    const demandBtns = document.querySelectorAll('.btn-demand, #btnPostDemand, #btnProfilePostDemand');
    demandBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        window.location.href = 'post-demand.html';
      });
    });
  }
}

window.addEventListener('account-refreshed', updateHeaderAvatar);
window.addEventListener('storage', event => {
  if (event.key === 'landvista_currentUser' || event.key === null) {
    updateHeaderAvatar();
    window.dispatchEvent(new Event('account-refreshed'));
  }
});

// Seller identity is resolved from IDs, never from a cached display name or email.
async function resolveSellerProfile(identity) {
  const accountId = identity.sellerAccountId || identity.accountId;
  const profileId = identity.profileId || identity.sellerProfileId;
  if (!accountId && !profileId) throw new Error('Bài đăng chưa có mã tài khoản người bán.');
  try {
    const profile = await workflowRequest('profile', accountId ? 'profiles/account/' + encodeURIComponent(accountId) : 'profiles/' + encodeURIComponent(profileId));
    if (!profile?.accountId || !profile?.id) throw new Error('Không tìm thấy hồ sơ người bán.');
    return profile;
  } catch (e) {
    const seed = SEED_ACCOUNTS.find(a => a.id === accountId || a.profileId === profileId);
    if (seed) {
      return {
        id: seed.profileId,
        accountId: seed.id,
        fullName: seed.name,
        email: seed.email,
        phone: seed.phone,
        avatarUrl: seed.avatar,
        kycStatus: seed.kycStatus,
        accountTier: seed.accountTier
      };
    }
    throw e;
  }
}
function sellerProfileLink(profile, propertyId) {
  const params = new URLSearchParams({accountId:profile.accountId});
  if (propertyId) params.set('propertyId', propertyId);
  return 'user-profile.html?' + params;
}

function accountReviewSummary(reviews) {
 const rated=reviews.filter(r=>Number.isFinite(Number(r.rating))&&Number(r.rating)>=1&&Number(r.rating)<=5);
 return {count:rated.length,average:rated.length?rated.reduce((sum,r)=>sum+Number(r.rating),0)/rated.length:null};
}
async function accountPages(service,endpoint){
 let page=0,result=[];
 while(true){const data=await workflowRequest(service,endpoint+(endpoint.includes('?')?'&':'?')+'page='+page+'&size=100');if(Array.isArray(data))return data;
 if(!Array.isArray(data.content))throw new Error('Dữ liệu phân trang không hợp lệ');result.push(...data.content);
 if(data.last===true||data.content.length===0||(Number.isFinite(data.totalPages)&&page+1>=data.totalPages))return result;
 page++;if(page>10000)throw new Error('Không tải hết danh sách.');}
}
async function accountListings(profile,own=false){
 const server=await workflowRequest('property',own?'properties/my-listings':'properties/seller/'+encodeURIComponent(profile.id));
 const local=JSON.parse(localStorage.getItem('landvista_custom_properties')||'[]').filter(p=>p.storage!=='server'&&(p.sellerAccountId?p.sellerAccountId===profile.accountId:p.profileId===profile.id));
 return [...new Map([...local,...server].map(p=>[p.id,p])).values()].filter(p=>own||['AVAILABLE','APPROVED','SOLD'].includes(p.status));
}

function demandBudgetText(d){const money=value=>typeof formatPriceVND==='function'?formatPriceVND(value):Number(value).toLocaleString('vi-VN')+' đồng';if(d.minPrice!=null&&d.maxPrice!=null)return Number(d.minPrice)===Number(d.maxPrice)?money(d.maxPrice):money(d.minPrice)+' – '+money(d.maxPrice);if(d.maxPrice!=null)return 'Dưới '+money(d.maxPrice);if(d.minPrice!=null)return 'Từ '+money(d.minPrice);return 'Chưa nêu ngân sách';}

function demandAreaText(d){if(d.minArea!=null&&d.maxArea!=null)return d.minArea+' – '+d.maxArea+' m²';if(d.minArea!=null)return 'Từ '+d.minArea+' m²';if(d.maxArea!=null)return 'Đến '+d.maxArea+' m²';return 'Chưa nêu yêu cầu';}

function listingText(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
async function hydrateListingOwners(container){
 const requests=new Map();await Promise.allSettled([...container.querySelectorAll('[data-owner-profile], [data-owner-account]')].map(async card=>{
  const accountId=card.dataset.ownerAccount,profileId=card.dataset.ownerProfile;if(!accountId&&!profileId)return;
  const key=accountId||profileId;if(!requests.has(key))requests.set(key,resolveSellerProfile({accountId,profileId}));
  try{const p=await requests.get(key);if(!card.isConnected)return;const link=document.createElement('a');link.className='card-owner';link.href=sellerProfileLink(p);const avatar=document.createElement('img');avatar.src=accountAvatarUrl({avatar:p.avatarUrl});avatar.alt='';avatar.onerror=()=>{avatar.onerror=null;avatar.src=accountAvatarUrl(null);};const name=document.createElement('span');name.textContent=p.fullName||'Người đăng';link.append(avatar,name);const body=card.querySelector('.card-body,.saved-card-body')||card;body.append(link);}catch(_){/* An unknown owner must never link to a sample profile. */}
 }));
}
