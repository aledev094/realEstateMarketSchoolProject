// Main JavaScript for LandVista Marketplace
document.addEventListener('DOMContentLoaded', function () {
  console.log('LandVista Marketplace Frontend initialized.');
  loadRealPropertiesFromBackend();
  loadMarketplaceStatistics();

  // 1. Navigation / Logo Click -> Always ensure at home
  const logoElements = document.querySelectorAll('.logo-group, .btn-home');
  logoElements.forEach(el => {
    el.addEventListener('click', function (e) {
      console.log('Navigating to LandVista Marketplace Home');
    });
  });

  // 3. Category Filter Dropdown (Tất cả bài đăng / Bài đăng bán / Bài đăng tìm mua)
  const categorySelect = document.getElementById('propertyCategorySelect');
  if (categorySelect) {
    categorySelect.addEventListener('change', function () {
      const cat = this.value;
      const allCards = document.querySelectorAll('.properties-grid article');
      allCards.forEach(card => {
        const cardCat = card.getAttribute('data-category');
        if (cat === 'all' || cardCat === cat) {
          card.style.display = 'flex';
        } else {
          card.style.display = 'none';
        }
      });
    });
  }

  // 3b. Property Type Pills Interaction (Đồng bộ với Dropdown)
  const pills = document.querySelectorAll('.type-pill');
  const searchTypeSelect = document.getElementById('searchType');

  pills.forEach(pill => {
    pill.addEventListener('click', function () {
      pills.forEach(p => p.classList.remove('active'));
      this.classList.add('active');
      const selectedType = this.getAttribute('data-type');
      if (searchTypeSelect) {
        searchTypeSelect.value = selectedType;
      }
    });
  });

  if (searchTypeSelect) {
    searchTypeSelect.addEventListener('change', function () {
      const val = this.value;
      pills.forEach(p => {
        if (p.getAttribute('data-type') === val) {
          p.classList.add('active');
        } else {
          p.classList.remove('active');
        }
      });
    });
  }

  // 4. Search Filter Action -> Chuyển hướng sang search.html với các tham số tìm kiếm
  const searchForm = document.getElementById('searchPropertiesForm');
  if (searchForm) {
    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const location = document.getElementById('searchLocation')?.value?.trim() || '';
      const type = document.getElementById('searchType')?.value || 'all';
      const price = document.getElementById('searchPrice')?.value || 'all';

      const params = new URLSearchParams();
      if (location) params.append('location', location);
      if (type && type !== 'all') params.append('type', type);
      if (price && price !== 'all') params.append('price', price);

      window.location.href = `search.html?${params.toString()}`;
    });
  }

  // 5. Header quick search -> Chuyển hướng sang search.html khi ấn Enter
  const headerSearch = document.getElementById('headerSearchInput');
  if (headerSearch) {
    headerSearch.addEventListener('keyup', function (e) {
      if (e.key === 'Enter') {
        const query = this.value.trim();
        if (query) {
          window.location.href = `search.html?keyword=${encodeURIComponent(query)}`;
        }
      }
    });
  }

  // 7. Request Property action (Đăng yêu cầu tìm đất - mọi user đều có quyền)
  const demandBtn = document.getElementById('btnPostDemand');
  if (demandBtn) {
    demandBtn.addEventListener('click', function (e) {
      e.preventDefault();
      if (typeof requireAuth === 'function') {
        if (!requireAuth('index.html')) return;
      } else {
        const user = localStorage.getItem('landvista_currentUser');
        if (!user) {
          window.location.href = 'login.html?redirect=index.html';
          return;
        }
      }
      window.location.href = 'post-demand.html';
    });
  }

  // 8. User Avatar / Header Button handler
  const avatarBtns = document.querySelectorAll('.header-user-btn, .user-avatar-btn');
  avatarBtns.forEach(btn => {
    btn.addEventListener('click', function (e) {
      const isLogged = typeof isAuthenticated === 'function' ? isAuthenticated() : !!localStorage.getItem('landvista_currentUser');
      if (!isLogged) {
        e.preventDefault();
        if (typeof requireAuth === 'function') {
          requireAuth('index.html');
        } else {
          window.location.href = 'login.html?redirect=index.html';
        }
      }
    });
  });
});

// ========================================================
// 9. Load Real Properties & Demands from Database
// ========================================================
async function loadRealPropertiesFromBackend() {
  const grid = document.querySelector('.properties-grid');
  if (!grid) return;
  grid.innerHTML = `
    <div class="loading-spinner-box" style="grid-column: 1 / -1; text-align: center; padding: 48px 0;">
      <div class="spinner" style="margin: 0 auto 16px;"></div>
      <p style="color: var(--text-muted, #64748b); font-size: 15px;">Đang tải bài đăng từ hệ thống…</p>
    </div>
  `;

  // Fetch from unified API Gateway (Port 8080)
  const results = await Promise.allSettled([
    workflowRequest('property', 'properties/filter?status=AVAILABLE&page=0&size=30'),
    workflowRequest('demand', 'demands?status=ACTIVE&page=0&size=30')
  ]);

  const sales = results[0].status === 'fulfilled' ? (results[0].value?.content || results[0].value || []) : [];
  const demands = results[1].status === 'fulfilled' ? (results[1].value?.content || results[1].value || []) : [];

  const blocks = [];
  const maxItems = Math.max(sales.length, demands.length);
  for (let index = 0; index < maxItems; index++) {
    if (sales[index]) blocks.push(renderSaleCardHtml(sales[index]));
    if (demands[index]) blocks.push(renderDemandCardHtml(demands[index]));
  }

  if (blocks.length > 0) {
    grid.innerHTML = blocks.join('');
  } else {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 48px; background: #fff; border-radius: 12px; border: 1px dashed #cbd5e1;">
        <h3 style="margin: 0 0 8px; font-size: 17px; color: #0f172a;">${results.some(r => r.status === 'rejected') ? 'Không kết nối được máy chủ' : 'Chưa có bài đăng nào'}</h3>
        <p style="margin: 0; font-size: 13.5px; color: #64748b;">${results.some(r => r.status === 'rejected') ? 'Vui lòng kiểm tra lại dịch vụ Backend.' : 'Hãy là người đầu tiên đăng tin trên sàn LandVista!'}</p>
      </div>
    `;
  }

  hydrateListingOwners(grid);

  // Wire up Favorite Save/Unsave via API
  grid.querySelectorAll('.card-fav-btn').forEach(button => {
    button.addEventListener('click', async (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (typeof requireAuth === 'function' && !requireAuth(location.href)) return;

      const card = button.closest('.property-card');
      const propId = card?.getAttribute('data-id');
      const isSaved = button.classList.contains('active');

      button.classList.toggle('active');
      const icon = button.querySelector('svg');
      if (icon) {
        icon.setAttribute('fill', !isSaved ? '#ef4444' : 'none');
        icon.setAttribute('stroke', !isSaved ? '#ef4444' : 'currentColor');
      }

      if (propId && typeof apiSaveProperty === 'function') {
        try {
          if (!isSaved) {
            await apiSaveProperty(propId);
          } else {
            await apiDeleteSavedProperty(propId);
          }
        } catch (e) {
          console.warn('Lỗi cập nhật bài đăng yêu thích:', e);
        }
      }
    });
  });

  const select = document.getElementById('propertyCategorySelect');
  if (select) {
    const category = new URLSearchParams(location.search).get('category');
    if (['all', 'sale', 'demand'].includes(category)) {
      select.value = category;
      select.dispatchEvent(new Event('change'));
    }
  }
}

// ========================================================
// 10. Load Real Marketplace Statistics for Hero Section
// ========================================================
async function loadMarketplaceStatistics() {
  const statListings = document.getElementById('statActiveListings');
  const statAgents = document.getElementById('statTrustedAgents');

  try {
    const [propsRes, profilesRes] = await Promise.allSettled([
      workflowRequest('property', 'properties?page=0&size=1'),
      workflowRequest('profile', 'profiles')
    ]);

    if (statListings && propsRes.status === 'fulfilled') {
      const totalProps = propsRes.value?.totalElements || (Array.isArray(propsRes.value) ? propsRes.value.length : 0);
      statListings.textContent = totalProps > 0 ? `${totalProps}+ tin` : 'Đang mở bán';
    }

    if (statAgents && profilesRes.status === 'fulfilled') {
      const profiles = Array.isArray(profilesRes.value) ? profilesRes.value : [];
      const verifiedSellers = profiles.filter(p => ['VERIFIED', 'APPROVED'].includes(p.kycStatus)).length;
      statAgents.textContent = verifiedSellers > 0 ? `${verifiedSellers}+ đối tác` : 'Đã xác thực';
    }
  } catch (err) {
    // Keep default display
  }
}

function formatPropertyTypeBadge(type) {
  if (!type) return 'ĐẤT THỔ CƯ';
  const t = String(type).toLowerCase().trim();
  if (t === 'dat-tho-cu' || t === 'đất thổ cư') return 'ĐẤT THỔ CƯ';
  if (t === 'dat-nong-nghiep' || t === 'đất nông nghiệp') return 'ĐẤT NÔNG NGHIỆP';
  if (t === 'dat-rung-san-xuat' || t === 'đất rừng sản xuất') return 'ĐẤT RỪNG SX';
  if (t === 'nha' || t === 'nhà' || t === 'nha pho') return 'NHÀ PHỐ';
  if (t === 'villa' || t === 'biệt thự') return 'BIỆT THỰ / VILLA';
  if (t === 'chung-cu' || t === 'chung cư') return 'CHUNG CƯ';
  return String(type).toUpperCase();
}

function renderSaleCardHtml(p) {
  const thumb = (p.images && p.images.length > 0) ? p.images[0].imageUrl : 'pictures/properties/property-1.png';
  const formattedPrice = typeof formatPriceVND === 'function' ? formatPriceVND(p.price) : p.price;
  const locationStr = [p.street, p.ward, p.district, p.city].filter(Boolean).join(', ');

  return `
    <article class="property-card" data-category="sale" data-id="${listingText(p.id)}" data-owner-profile="${listingText(p.profileId)}" data-owner-account="${listingText(p.sellerAccountId)}">
      <div class="card-image-box">
        <img src="${thumb}" alt="${p.title}" loading="lazy" onerror="this.src='pictures/properties/property-1.png'">
        <span class="card-badge">${formatPropertyTypeBadge(p.propertyType)}</span>
        <button class="card-fav-btn" aria-label="Add to favorites">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
      </div>
      <div class="card-body">
        <div class="card-price">${formattedPrice}</div>
        <h3 class="card-title"><a href="property-detail.html?id=${encodeURIComponent(p.id)}">${p.title}</a></h3>
        <div class="card-location">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
          ${locationStr}
        </div>
        <div class="card-specs">
          <div class="spec-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.3 15.3l-6.6-6.6a2 2 0 0 0-2.8 0L2.7 17.9a2 2 0 0 0 0 2.8l1.4 1.4a2 2 0 0 0 2.8 0l9.2-9.2"/></svg>
            ${p.area || 0} m²
          </div>
          <div class="spec-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 8 22 12 18 16"/><polyline points="6 8 2 12 6 16"/><line x1="2" y1="12" x2="22" y2="12"/></svg>
            MT: ${p.frontageWidth || 0}m
          </div>
          <div class="spec-item">
            <span style="font-weight:600; color:#10b981;">${p.status === 'AVAILABLE' ? 'Đang mở bán' : 'Đã bán'}</span>
          </div>
        </div>
        <div class="card-footer">
          <a href="property-detail.html?id=${encodeURIComponent(p.id)}" class="btn-view-details">
            Xem chi tiết
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </a>
        </div>
      </div>
    </article>
  `;
}

function renderDemandCardHtml(d) {
  const href = 'demand-detail.html?id=' + encodeURIComponent(d.id);
  return `
    <article class="property-card" data-category="demand" data-id="${listingText(d.id)}" data-owner-profile="${listingText(d.profileId)}" data-owner-account="${listingText(d.posterAccountId)}">
      <a class="card-image-box demand-header-box" href="${href}">
        <span class="card-badge demand">CẦN MUA</span>
        <div class="card-badge-center">${listingText(d.desiredPropertyType || 'Bất động sản')}</div>
      </a>
      <div class="card-body">
        <div class="card-price" style="font-size:17px">Tài chính: ${listingText(demandBudgetText(d))}</div>
        <h3 class="card-title"><a href="${href}">${listingText(d.title)}</a></h3>
        <div class="card-location">${listingText([d.desiredWard, d.desiredDistrict, d.desiredCity].filter(Boolean).join(', '))}</div>
        <div class="card-specs">
          <div class="spec-item">${listingText(demandAreaText(d))}</div>
          <div class="spec-item">Đang tìm mua</div>
        </div>
        <div class="card-footer">
          <a class="btn-view-details" href="${href}">Xem chi tiết →</a>
        </div>
      </div>
    </article>
  `;
}
