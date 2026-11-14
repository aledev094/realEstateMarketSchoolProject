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
async function loadRealPropertiesFromBackend(){
 const grid=document.querySelector('.properties-grid');if(!grid)return;grid.textContent='Đang tải bài đăng…';
 const results=await Promise.allSettled([workflowRequest('property','properties/filter?status=AVAILABLE&page=0&size=30'),workflowRequest('demand','demands?status=ACTIVE&page=0&size=30')]);
 const serverSales=results[0].status==='fulfilled'?results[0].value.content||[]:[];
 const demands=results[1].status==='fulfilled'?results[1].value.content||[]:[];
 let local=[];try{local=JSON.parse(localStorage.getItem('landvista_custom_properties')||'[]').filter(p=>p.storage!=='server'&&['AVAILABLE','APPROVED'].includes(p.status));}catch(_){}
 const sales=[...new Map([...local,...serverSales].map(p=>[p.id,p])).values()];
 const blocks=[];for(let index=0;index<Math.max(sales.length,demands.length);index++){if(sales[index])blocks.push(renderSaleCardHtml(sales[index]));if(demands[index])blocks.push(renderDemandCardHtml(demands[index]));}
 grid.innerHTML=blocks.join('');if(!blocks.length)grid.textContent=results.some(r=>r.status==='rejected')?'Không tải được bài đăng. Vui lòng thử lại.':'Chưa có bài đăng.';
 let notice=document.getElementById('feedLoadNotice');if(!notice){notice=document.createElement('p');notice.id='feedLoadNotice';notice.setAttribute('role','status');grid.before(notice);}notice.textContent=results.some(r=>r.status==='rejected')?'Một phần bài đăng chưa tải được. Hãy thử tải lại trang.':'';
 hydrateListingOwners(grid);
 grid.querySelectorAll('.card-fav-btn').forEach(button=>button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();if(typeof requireAuth==='function'&&!requireAuth(location.href))return;button.classList.toggle('active');}));
 const select=document.getElementById('propertyCategorySelect');if(select){const category=new URLSearchParams(location.search).get('category');if(['all','sale','demand'].includes(category))select.value=category;select.dispatchEvent(new Event('change'));}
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

function renderDemandCardHtml(d){
 const href='demand-detail.html?id='+encodeURIComponent(d.id);
 return '<article class="property-card" data-category="demand" data-id="'+listingText(d.id)+'" data-owner-profile="'+listingText(d.profileId)+'" data-owner-account="'+listingText(d.posterAccountId)+'"><a class="card-image-box demand-header-box" href="'+href+'"><span class="card-badge demand">CẦN MUA</span><div class="card-badge-center">'+listingText(d.desiredPropertyType||'Bất động sản')+'</div></a><div class="card-body"><div class="card-price" style="font-size:17px">Tài chính: '+listingText(demandBudgetText(d))+'</div><h3 class="card-title"><a href="'+href+'">'+listingText(d.title)+'</a></h3><div class="card-location">'+listingText([d.desiredWard,d.desiredDistrict,d.desiredCity].filter(Boolean).join(', '))+'</div><div class="card-specs"><div class="spec-item">'+listingText(demandAreaText(d))+'</div><div class="spec-item">Đang tìm mua</div></div><div class="card-footer"><a class="btn-view-details" href="'+href+'">Xem chi tiết →</a></div></div></article>';
}
