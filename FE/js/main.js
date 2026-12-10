// Main JavaScript for LandVista Marketplace
document.addEventListener('DOMContentLoaded', function () {
  console.log('LandVista Marketplace Frontend initialized.');
  initMarketplacePagination();
  loadRealPropertiesFromBackend();
  loadMarketplaceStatistics();

  // 1. Navigation / Logo Click -> Always ensure at home
  const logoElements = document.querySelectorAll('.logo-group, .btn-home');
  logoElements.forEach(el => {
    el.addEventListener('click', function (e) {
      console.log('Navigating to LandVista Marketplace Home');
    });
  });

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
const marketplacePagination = {
  pageSize: 6, page: 0, category: 'all', revision: 0,
  sources: {
    sale: {total: null, pages: new Map()},
    demand: {total: null, pages: new Map()}
  }
};

function initMarketplacePagination() {
  const select = document.getElementById('propertyCategorySelect');
  const category = new URLSearchParams(location.search).get('category');
  if (select) {
    if (['all', 'sale', 'demand'].includes(category)) select.value = category;
    marketplacePagination.category = select.value;
    select.addEventListener('change', () => {
      marketplacePagination.category = select.value;
      loadRealPropertiesFromBackend(0);
    });
  }
  document.getElementById('marketplacePreviousPage')?.addEventListener('click', () => {
    loadRealPropertiesFromBackend(marketplacePagination.page - 1, true);
  });
  document.getElementById('marketplaceNextPage')?.addEventListener('click', () => {
    loadRealPropertiesFromBackend(marketplacePagination.page + 1, true);
  });
}

// Read public sale listings through Spring for GraphQL; keep the existing UI and paging.
async function getMarketplaceSalePage(page, size) {
  const query = `query MarketplaceProperties($page: Int!, $size: Int!) {
    properties(page: $page, size: $size) {
      totalElements
      content {
        id profileId title propertyType pricingMethod price
        area frontageWidth city district ward street status priorityUntil
        thumbnailUrl
      }
    }
  }`;
  const result = await workflowRequest('property', 'properties/graphql', {
    method: 'POST',
    body: JSON.stringify({query, variables: {page, size}})
  });
  if (result?.errors?.length || !result?.data?.properties) {
    throw new Error('GraphQL property query failed');
  }
  return result.data.properties;
}

async function getMarketplaceSourcePage(kind, page) {
  const source = marketplacePagination.sources[kind];
  const size = marketplacePagination.pageSize;
  if (source.items) return source.items.slice(page * size, (page + 1) * size);
  if (!source.pages.has(page)) {
    const request = kind === 'sale'
      ? getMarketplaceSalePage(page, size)
      : workflowRequest('demand', `demands?status=ACTIVE&page=${page}&size=${size}`);
    const pending = request.then(data => {
      if (Array.isArray(data)) {
        source.items = data;
        source.total = data.length;
        return data.slice(page * size, (page + 1) * size);
      }
      if (!Array.isArray(data?.content) || !Number.isInteger(data.totalElements) || data.totalElements < 0) {
        throw new Error('Không tải được số lượng bài đăng. Vui lòng thử lại.');
      }
      source.total = data.totalElements;
      return data.content;
    }).catch(error => {
      source.pages.delete(page);
      throw error;
    });
    source.pages.set(page, pending);
  }
  return source.pages.get(page);
}

// Keep the existing sale/demand alternation, then continue with the remaining
// source. Map the six visible cards to API pages instead of downloading all rows.
function marketplacePageEntries(page, category) {
  const {sources, pageSize} = marketplacePagination;
  const sales = sources.sale.total || 0, demands = sources.demand.total || 0;
  const total = category === 'all' ? sales + demands : sources[category].total;
  const paired = Math.min(sales, demands);
  const entries = [];
  for (let index = page * pageSize; index < Math.min((page + 1) * pageSize, total); index++) {
    if (category !== 'all') entries.push({kind: category, index});
    else if (index < paired * 2) entries.push({kind: index % 2 === 0 ? 'sale' : 'demand', index: Math.floor(index / 2)});
    else entries.push({kind: sales > demands ? 'sale' : 'demand', index: index - paired});
  }
  return entries;
}

function updateMarketplacePager(page, totalPages, busy = false) {
  const previous = document.getElementById('marketplacePreviousPage');
  const next = document.getElementById('marketplaceNextPage');
  const status = document.getElementById('marketplacePageStatus');
  if (previous) previous.disabled = busy || page <= 0;
  if (next) next.disabled = busy || totalPages === 0 || page >= totalPages - 1;
  if (status) status.textContent = busy ? 'Đang tải…' : `${totalPages ? page + 1 : 0} / ${totalPages}`;
}

async function loadRealPropertiesFromBackend(requestedPage = 0, scrollToResults = false) {
  const grid = document.querySelector('.properties-grid');
  if (!grid) return;
  const state = marketplacePagination;
  const revision = ++state.revision;
  const category = state.category;
  grid.setAttribute('aria-busy', 'true');
  updateMarketplacePager(0, 0, true);
  grid.innerHTML = '<p class="marketplace-message" role="status">Đang tải bài đăng từ hệ thống…</p>';
  try {
    const kinds = category === 'all' ? ['sale', 'demand'] : [category];
    const metadata = await Promise.allSettled(kinds.map(kind =>
      state.sources[kind].total === null ? getMarketplaceSourcePage(kind, 0) : Promise.resolve()
    ));
    const failed = metadata.find(result => result.status === 'rejected');
    if (failed) throw failed.reason;
    if (revision !== state.revision) return;
    const total = kinds.reduce((sum, kind) => sum + state.sources[kind].total, 0);
    const totalPages = Math.ceil(total / state.pageSize);
    const page = Math.max(0, Math.min(requestedPage, totalPages - 1));
    const entries = marketplacePageEntries(page, category);
    const needed = new Map();
    entries.forEach(({kind, index}) => {
      const sourcePage = Math.floor(index / state.pageSize);
      needed.set(`${kind}:${sourcePage}`, {kind, sourcePage});
    });
    const pages = new Map(await Promise.all([...needed].map(async ([key, {kind, sourcePage}]) =>
      [key, await getMarketplaceSourcePage(kind, sourcePage)]
    )));
    if (revision !== state.revision) return;
    const cards = entries.map(({kind, index}) => {
      const row = pages.get(`${kind}:${Math.floor(index / state.pageSize)}`)[index % state.pageSize];
      if (!row) throw new Error('Danh sách bài đăng đã thay đổi. Vui lòng tải lại.');
      return kind === 'sale' ? renderSaleCardHtml(row) : renderDemandCardHtml(row);
    });
    state.page = page;
    grid.innerHTML = cards.length ? cards.join('') : '<p class="marketplace-message">Chưa có bài đăng nào trong mục này.</p>';
    hydrateListingOwners(grid);
    wireMarketplaceFavorites(grid);
    updateMarketplacePager(page, totalPages);
    if (scrollToResults) document.getElementById('featured-section')?.scrollIntoView({behavior: 'smooth', block: 'start'});
  } catch (error) {
    if (revision !== state.revision) return;
    grid.innerHTML = '<div class="marketplace-message" role="alert"><p>Chưa tải được danh sách bài đăng. Vui lòng thử lại.</p><button type="button" class="marketplace-page-button" id="retryMarketplacePage">Tải lại</button></div>';
    document.getElementById('retryMarketplacePage').addEventListener('click', () => {
      // Refresh totals and cached rows after a failed or outdated page.
      Object.values(state.sources).forEach(source => { source.total = null; source.items = null; source.pages.clear(); });
      loadRealPropertiesFromBackend(requestedPage);
    });
    updateMarketplacePager(0, 0, true);
    document.getElementById('marketplacePageStatus').textContent = '— / —';
    console.warn('Không tải được trang bài đăng:', error);
  } finally {
    if (revision === state.revision) grid.setAttribute('aria-busy', 'false');
  }
}

function wireMarketplaceFavorites(grid) {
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

}

// ========================================================
// 10. Load Real Marketplace Statistics for Hero Section
// ========================================================
async function getMarketplacePropertyCount() {
  const source = marketplacePagination.sources.sale;
  // Reuse the list request when the homepage is already loading sale cards.
  if (source.total !== null) return source.total;
  if (source.pages.has(0)) {
    await source.pages.get(0);
    return source.total;
  }
  const result = await workflowRequest('property', 'properties/graphql', {
    method: 'POST',
    body: JSON.stringify({query: 'query MarketplacePropertyCount { propertyCount }'})
  });
  if (result?.errors?.length || !Number.isInteger(result?.data?.propertyCount) || result.data.propertyCount < 0) {
    throw new Error('GraphQL property count failed');
  }
  return result.data.propertyCount;
}

async function loadMarketplaceStatistics() {
  const statListings = document.getElementById('statActiveListings');
  const statAgents = document.getElementById('statTrustedAgents');

  try {
    const [propsRes, statsRes] = await Promise.allSettled([
      getMarketplacePropertyCount(),
      workflowRequest('profile', 'profiles/stats')
    ]);

    if (statListings && propsRes.status === 'fulfilled') {
      const totalProps = propsRes.value;
      statListings.textContent = `${totalProps} tin`;
    }

    if (statAgents && statsRes.status === 'fulfilled') {
      const verifiedSellers = statsRes.value?.verifiedSellers || 0;
      statAgents.textContent = `${verifiedSellers} người`;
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
  const esc = typeof window.lvEscapeHtml === 'function' ? window.lvEscapeHtml : (v => String(v ?? ''));
  const thumb = esc(p.thumbnailUrl || 'pictures/properties/property-1.png');
  const totalPrice = Number(p.price || 0) * (p.pricingMethod === 'PER_SQM' ? Number(p.area || 0) : 1);
  const formattedPrice = esc(typeof formatPriceVND === 'function' ? formatPriceVND(totalPrice) : totalPrice);
  const locationStr = esc([p.street, p.ward, p.district, p.city].filter(Boolean).join(', '));
  const safeTitle = esc(p.title);
  const isVip = p.priorityUntil && new Date(p.priorityUntil) > new Date();

  return `
    <article class="property-card" data-category="sale" data-id="${listingText(p.id)}" data-owner-profile="${listingText(p.profileId)}" data-owner-account="${listingText(p.sellerAccountId)}">
      <div class="card-image-box">
        <img src="${thumb}" alt="${safeTitle}" loading="lazy" onerror="this.src='pictures/properties/property-1.png'">
        <span class="card-badge">${esc(formatPropertyTypeBadge(p.propertyType))}${isVip ? ' · VIP' : ''}</span>
        <button class="card-fav-btn" aria-label="Add to favorites">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
      </div>
      <div class="card-body">
        <div class="card-price">${formattedPrice}</div>
        <h3 class="card-title"><a href="property-detail.html?id=${encodeURIComponent(p.id)}">${safeTitle}</a></h3>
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
