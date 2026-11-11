// Main JavaScript for LandVista Marketplace
document.addEventListener('DOMContentLoaded', function () {
  console.log('LandVista Marketplace Frontend initialized.');
  loadRealPropertiesFromBackend();

  // 1. Navigation / Logo Click -> Always ensure at home
  const logoElements = document.querySelectorAll('.logo-group, .btn-home');
  logoElements.forEach(el => {
    el.addEventListener('click', function (e) {
      console.log('Navigating to LandVista Marketplace Home');
    });
  });

  // 2. Favorite button toggle
  const favButtons = document.querySelectorAll('.card-fav-btn');
  favButtons.forEach(btn => {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      this.classList.toggle('active');
      const icon = this.querySelector('svg');
      if (this.classList.contains('active')) {
        icon.setAttribute('fill', '#ef4444');
        icon.setAttribute('stroke', '#ef4444');
      } else {
        icon.setAttribute('fill', 'none');
        icon.setAttribute('stroke', 'currentColor');
      }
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
      console.log('Selected Land/Property Type:', selectedType);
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

  // 4. Search Filter Action
  const searchForm = document.getElementById('searchPropertiesForm');
  if (searchForm) {
    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const location = document.getElementById('searchLocation').value;
      const type = document.getElementById('searchType').value;
      const price = document.getElementById('searchPrice').value;

      console.log('Searching properties:', { location, type, price });
      
      // Smooth scroll down to featured section
      const featured = document.getElementById('featured-section');
      if (featured) {
        featured.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  // 5. Header quick search
  const headerSearch = document.getElementById('headerSearchInput');
  if (headerSearch) {
    headerSearch.addEventListener('keyup', function (e) {
      if (e.key === 'Enter') {
        const query = this.value.trim().toLowerCase();
        console.log('Search query:', query);
        const cards = document.querySelectorAll('.property-card');
        cards.forEach(card => {
          const text = card.textContent.toLowerCase();
          if (text.includes(query) || query === '') {
            card.style.display = 'flex';
          } else {
            card.style.display = 'none';
          }
        });
      }
    });
  }

  // 7. Request Property action (Đăng yêu cầu tìm đất - mọi user đều có quyền)
  const demandBtn = document.getElementById('btnPostDemand');
  if (demandBtn) {
    demandBtn.addEventListener('click', function (e) {
      e.preventDefault();
      // Yêu cầu đăng nhập nếu chưa có tài khoản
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

  // 8. User Avatar click handler -> Chuyển sang login nếu chưa đăng nhập
  const avatarBtns = document.querySelectorAll('.user-avatar-btn');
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
// 9. Load Real Properties & Demands from Database & Storage
// ========================================================
async function loadRealPropertiesFromBackend() {
  const grid = document.querySelector('.properties-grid');
  if (!grid) return;

  try {
    let saleProps = [];
    let demandProps = [];

    // 1. Tải danh sách BĐS bán từ API hoặc seed data
    let apiData = null;
    if (typeof apiGetProperties === 'function') {
      try {
        apiData = await apiGetProperties(0, 20);
      } catch (e) {
        apiData = null;
      }
    }

    if (apiData && apiData.content && apiData.content.length > 0) {
      saleProps = apiData.content;
    } else {
      // Fallback danh sách BĐS thật từ Database MySQL
      saleProps = [
        {
          id: 'prop-01',
          title: 'Đất nền 150 m² tại Hòa Xuân, Cẩm Lệ, Đà Nẵng',
          price: 3450000000,
          area: 150,
          frontageWidth: 10.0,
          propertyType: 'ĐẤT THỔ CƯ',
          street: 'Đường Nguyễn Phước Lan',
          ward: 'Hòa Xuân',
          district: 'Cẩm Lệ',
          city: 'Đà Nẵng',
          status: 'AVAILABLE',
          images: [{ imageUrl: 'pictures/properties/property-1.png' }]
        },
        {
          id: 'prop-02',
          title: 'Lô đất góc 2 mặt tiền khu sinh thái Cẩm Lệ',
          price: 4200000000,
          area: 180,
          frontageWidth: 12.0,
          propertyType: 'ĐẤT THỔ CƯ',
          street: 'KĐT Sinh Thái Cẩm Lệ',
          ward: 'Hòa Xuân',
          district: 'Cẩm Lệ',
          city: 'Đà Nẵng',
          status: 'AVAILABLE',
          images: [{ imageUrl: 'pictures/properties/property-2.png' }]
        },
        {
          id: 'prop-03',
          title: 'Đất thổ cư Hòa Xuân gần sông Cẩm Lệ (100 m²)',
          price: 2150000000,
          area: 100,
          frontageWidth: 5.0,
          propertyType: 'ĐẤT THỔ CƯ',
          street: 'Đường Nguyễn Phước Lan',
          ward: 'Hòa Xuân',
          district: 'Cẩm Lệ',
          city: 'Đà Nẵng',
          status: 'SOLD',
          images: [{ imageUrl: 'pictures/properties/property-3.png' }]
        }
      ];
    }

    // Nạp thêm các bài đăng mới do người dùng tạo đã được Admin duyệt
    let customProps = [];
    try {
      customProps = JSON.parse(localStorage.getItem('landvista_custom_properties') || '[]');
    } catch (e) {
      customProps = [];
    }
    const approvedCustomProps = customProps.filter(p => p.status === 'AVAILABLE' || p.status === 'APPROVED');
    // Đưa bài mới duyệt lên đầu danh sách bán
    saleProps = [...approvedCustomProps, ...saleProps];

    // 2. Tải danh sách bài đăng tìm mua (Demands - CẦN MUA)
    let demandsData = null;
    if (typeof apiGetDemands === 'function') {
      try {
        demandsData = await apiGetDemands(0, 10);
      } catch (e) {
        demandsData = null;
      }
    }

    if (demandsData && demandsData.content && demandsData.content.length > 0) {
      demandProps = demandsData.content;
    } else {
      demandProps = [
        {
          id: 'demand-02',
          title: 'Cần tìm mua đất thổ cư tại Đà Nẵng tài chính dưới 2 tỷ',
          desiredPropertyType: 'ĐẤT THỔ CƯ',
          minPrice: 1500000000,
          maxPrice: 2000000000,
          minArea: 80,
          maxArea: 120,
          desiredCity: 'Đà Nẵng',
          desiredDistrict: 'Cẩm Lệ',
          buyerName: 'Lê Quan Cường'
        },
        {
          id: 'demand-01',
          title: 'Cần mua đất thổ cư tầm giá 3 - 3.5 tỷ tại Quận 9 cũ hoặc Thủ Đức',
          desiredPropertyType: 'ĐẤT THỔ CƯ',
          minPrice: 3000000000,
          maxPrice: 3500000000,
          minArea: 70,
          maxArea: 100,
          desiredCity: 'Hồ Chí Minh',
          desiredDistrict: 'Thành phố Thủ Đức',
          buyerName: 'Lê Quan Cường'
        }
      ];
    }

    // Nạp thêm yêu cầu tìm kiếm người dùng vừa đăng
    let customDemands = [];
    try {
      customDemands = JSON.parse(localStorage.getItem('landvista_custom_demands') || '[]');
    } catch (e) {
      customDemands = [];
    }
    demandProps = [...customDemands, ...demandProps];

    // 3. Render HTML kết hợp thẻ bán và thẻ tìm mua
    let html = '';

    // Thẻ Bán 1 & 2
    if (saleProps[0]) html += renderSaleCardHtml(saleProps[0]);
    if (saleProps[1]) html += renderSaleCardHtml(saleProps[1]);

    // Thẻ Tìm Mua (CẦN MUA)
    if (demandProps[0]) html += renderDemandCardHtml(demandProps[0]);

    // Thẻ Bán thứ 3 trở đi
    for (let i = 2; i < saleProps.length; i++) {
      html += renderSaleCardHtml(saleProps[i]);
    }

    // Các thẻ tìm mua còn lại
    for (let j = 1; j < demandProps.length; j++) {
      html += renderDemandCardHtml(demandProps[j]);
    }

    grid.innerHTML = html;

    // Gắn sự kiện yêu thích (Favorite)
    grid.querySelectorAll('.card-fav-btn').forEach(btn => {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        this.classList.toggle('active');
        const icon = this.querySelector('svg');
        if (this.classList.contains('active')) {
          icon.setAttribute('fill', '#ef4444');
          icon.setAttribute('stroke', '#ef4444');
        } else {
          icon.setAttribute('fill', 'none');
          icon.setAttribute('stroke', 'currentColor');
        }
      });
    });

    // Kích hoạt lại bộ lọc danh mục bài đăng
    const catSelect = document.getElementById('propertyCategorySelect');
    if (catSelect) {
      catSelect.dispatchEvent(new Event('change'));
    }
  } catch (err) {
    console.warn('Error loading real properties:', err);
  }
}

function formatPropertyTypeBadge(type) {
  if (!type) return 'ĐẤT THỔ CƯ';
  const t = String(type).toLowerCase().trim();
  if (t === 'dat-tho-cu' || t === 'đất thổ cư') return 'ĐẤT THỔ CƯ';
  if (t === 'dat-nong-nghiep' || t === 'đất nông nghiệp') return 'ĐẤT NÔNG NGHIỆP';
  if (t === 'dat-rung-san-xuat' || t === 'đất rừng sản xuất') return 'ĐẤT RỪNG SX';
  if (t === 'nha' || t === 'nhà') return 'NHÀ PHỐ';
  if (t === 'villa' || t === 'biệt thự') return 'BIỆT THỰ / VILLA';
  if (t === 'chung-cu' || t === 'chung cư') return 'CHUNG CƯ';
  return String(type).toUpperCase();
}

function renderSaleCardHtml(p) {
  const thumb = (p.images && p.images.length > 0) ? p.images[0].imageUrl : 'pictures/properties/property-1.png';
  const formattedPrice = typeof formatPriceVND === 'function' ? formatPriceVND(p.price) : p.price;
  const locationStr = [p.street, p.ward, p.district, p.city].filter(Boolean).join(', ');

  return `
    <article class="property-card" data-category="sale" data-id="${p.id}">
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
        <h3 class="card-title"><a href="property-detail.html?id=${p.id}">${p.title}</a></h3>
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
          <a href="property-detail.html?id=${p.id}" class="btn-view-details">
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
  const maxPriceText = typeof formatPriceVND === 'function' ? formatPriceVND(d.maxPrice) : d.maxPrice;
  const priceDisplay = d.minPrice ? `${typeof formatPriceVND === 'function' ? formatPriceVND(d.minPrice) : d.minPrice} – ${maxPriceText}` : `Dưới ${maxPriceText}`;

  return `
    <article class="property-card" data-category="demand" data-id="${d.id}">
      <div class="card-image-box demand-header-box">
        <span class="card-badge demand">CẦN MUA</span>
        <div class="card-badge-center">${d.desiredPropertyType || 'ĐẤT THỔ CƯ'}</div>
        <button class="card-fav-btn" aria-label="Add to favorites">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
      </div>
      <div class="card-body">
        <div class="card-price" style="font-size: 17px; line-height: 1.3;">Tài chính: ${priceDisplay}</div>
        <h3 class="card-title">${d.title}</h3>
        <div class="card-location">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
          ${[d.desiredDistrict, d.desiredCity].filter(Boolean).join(', ')}
        </div>
        <div class="card-specs">
          <div class="spec-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.3 15.3l-6.6-6.6a2 2 0 0 0-2.8 0L2.7 17.9a2 2 0 0 0 0 2.8l1.4 1.4a2 2 0 0 0 2.8 0l9.2-9.2"/></svg>
            ${d.minArea && d.maxArea ? `${d.minArea} – ${d.maxArea} m²` : (d.minArea || 80) + ' m²'}
          </div>
          <div class="spec-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            ${d.buyerName || 'Người mua'}
          </div>
          <div class="spec-item">
            <span style="font-weight: 600; color: #f59e0b;">Đang tìm mua</span>
          </div>
        </div>
        <div class="card-footer">
          <a href="search.html" class="btn-view-details">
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
