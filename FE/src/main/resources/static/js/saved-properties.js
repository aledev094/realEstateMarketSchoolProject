/**
 * LANDVISTA - SAVED PROPERTIES (BÀI ĐĂNG ĐÃ THÍCH)
 * Handles card rendering, sorting, and remove-from-favorites
 */

const sampleSavedListings = [
  {
    id: 1,
    badge: 'Mới đăng',
    thumb: 'pictures/profile/fav-lumiere.png',
    price: '6,8 tỷ',
    priceNum: 6800,
    areaNum: 76,
    title: 'Căn hộ Lumière Riverside 2PN, view Landmark 81',
    location: 'Thảo Điền, TP. Thủ Đức',
    specs: '2 phòng ngủ • 76 m² • Tầng cao'
  },
  {
    id: 2,
    badge: 'Hot',
    thumb: 'pictures/profile/fav-origami.png',
    price: '15,2 tỷ',
    priceNum: 15200,
    areaNum: 144,
    title: 'Biệt thự song lập The Origami — Vinhomes Grand Park',
    location: 'Long Thạnh Mỹ, TP. Thủ Đức',
    specs: '4 phòng ngủ • 144 m² • Có sân vườn'
  },
  {
    id: 3,
    badge: 'Đất thổ cư',
    thumb: 'pictures/profile/fav-villa.png',
    price: '4,35 tỷ',
    priceNum: 4350,
    areaNum: 100,
    title: 'Đất nền thổ cư ven sông Cẩm Lệ, sổ đỏ trao tay',
    location: 'Hòa Xuân, Cẩm Lệ, Đà Nẵng',
    specs: 'Mặt tiền 5m • 100 m² • Hướng Đông Nam'
  },
  {
    id: 4,
    badge: 'Mới đăng',
    thumb: 'pictures/properties/property-1.png',
    price: '3,45 tỷ đồng',
    priceNum: 3450,
    areaNum: 150,
    title: 'Lô đất thổ cư vuông vắn, đường ô tô tránh nhau',
    location: 'Ngũ Hành Sơn, Đà Nẵng',
    specs: 'Mặt tiền 6m • 150 m² • Sổ hồng riêng'
  },
  {
    id: 5,
    badge: 'Đất thổ cư',
    thumb: 'pictures/properties/property-2.png',
    price: '5,6 tỷ',
    priceNum: 5600,
    areaNum: 120,
    title: 'Đất nền khu đô thị sinh thái Hòa Xuân, đối diện công viên',
    location: 'Hòa Xuân, Đà Nẵng',
    specs: 'Mặt tiền 5m • 120 m² • Đường 7.5m'
  },
  {
    id: 6,
    badge: 'Chính chủ',
    thumb: 'pictures/properties/property-3.png',
    price: '2,9 tỷ',
    priceNum: 2900,
    areaNum: 85,
    title: 'Đất thổ cư kiệt ô tô đường Điện Biên Phủ, Thanh Khê',
    location: 'Thanh Khê, Đà Nẵng',
    specs: 'Mặt tiền 4.5m • 85 m² • Gần chợ'
  },
  {
    id: 7,
    badge: 'Mới đăng',
    thumb: 'pictures/properties/property-4.png',
    price: '4,2 tỷ',
    priceNum: 4200,
    areaNum: 105,
    title: 'Đất mặt tiền đường 10.5m Nguyễn Phước Lan kéo dài',
    location: 'Cẩm Lệ, Đà Nẵng',
    specs: 'Mặt tiền 5m • 105 m² • Hướng Nam'
  },
  {
    id: 8,
    badge: 'Hot',
    thumb: 'pictures/properties/property-5.png',
    price: '8,5 tỷ',
    priceNum: 8500,
    areaNum: 200,
    title: 'Biệt thự mini sân vườn view sông Hàn cực đẹp',
    location: 'Sơn Trà, Đà Nẵng',
    specs: '3 phòng ngủ • 200 m² • Đầy đủ nội thất'
  },
  {
    id: 9,
    badge: 'Đất thổ cư',
    thumb: 'pictures/properties/property-6.png',
    price: '1,95 tỷ',
    priceNum: 1950,
    areaNum: 75,
    title: 'Đất phân lô Liên Chiểu gần các trường đại học lớn',
    location: 'Liên Chiểu, Đà Nẵng',
    specs: 'Mặt tiền 4m • 75 m² • Tiềm năng cho thuê'
  },
  {
    id: 10,
    badge: 'Đất dự án',
    thumb: 'pictures/profile/sale-lakeview.png',
    price: '8,9 tỷ',
    priceNum: 8900,
    areaNum: 110,
    title: 'Nhà phố thương mại Lakeview City trục chính 20m',
    location: 'An Phú, TP. Thủ Đức',
    specs: '4 tầng • 110 m² • Đang có hợp đồng thuê'
  },
  {
    id: 11,
    badge: 'Cao cấp',
    thumb: 'pictures/profile/sale-metropole.png',
    price: '19,5 tỷ',
    priceNum: 19500,
    areaNum: 130,
    title: 'The Metropole Thủ Thiêm — 3PN view sông Sài Gòn trực diện',
    location: 'Thủ Thiêm, TP. Thủ Đức',
    specs: '3 phòng ngủ • 130 m² • Nội thất Ý'
  },
  {
    id: 12,
    badge: 'Mới đăng',
    thumb: 'pictures/profile/fav-villa.png',
    price: '3,8 tỷ',
    priceNum: 3800,
    areaNum: 95,
    title: 'Lô góc 2 mặt tiền khu tái định cư Bá Tùng mở rộng',
    location: 'Hòa Quý, Ngũ Hành Sơn, Đà Nẵng',
    specs: 'Mặt tiền 7.5m • 95 m² • Hướng Đông & Bắc'
  }
];

let savedItems = [...sampleSavedListings];

function renderSavedCards(items) {
  const container = document.getElementById('savedCardsGrid');
  const badge = document.getElementById('savedCountBadge');
  const statusText = document.getElementById('savedStatusText');

  if (!container) return;

  if (badge) badge.textContent = `${items.length} bài`;
  if (statusText) statusText.textContent = `Hiển thị 1–${items.length} trong ${items.length} bài đăng đã thích`;

  if (items.length === 0) {
    container.innerHTML = `
      <div class="saved-empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
        </svg>
        <h3>Bạn chưa có bài đăng nào trong danh sách thích</h3>
        <p>Khám phá hàng nghìn bất động sản chất lượng và nhấn biểu tượng trái tim để lưu lại.</p>
        <a href="search.html" class="btn-explore">Khám phá bất động sản ngay</a>
      </div>
    `;
    return;
  }

  container.innerHTML = items.map(item => `
    <div class="saved-card" id="saved-card-${item.id}">
      <div class="saved-card-thumb-wrap">
        <img src="${item.thumb}" alt="${item.title}" class="saved-card-thumb" onerror="this.src='pictures/properties/property-1.png'">
        <span class="saved-card-badge">${item.badge}</span>
        <button type="button" class="btn-card-heart" onclick="removeSavedItem(${item.id})" title="Bỏ thích">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
      </div>
      <div class="saved-card-body">
        <div class="saved-card-price">${item.price}</div>
        <h3 class="saved-card-title">${item.title}</h3>
        <div class="saved-card-location">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
          ${item.location}
        </div>
        <div class="saved-card-specs">${item.specs}</div>
        <div class="saved-card-actions">
          <a href="property-detail.html" class="btn-card-detail">
            Xem chi tiết
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </a>
          <button type="button" class="btn-card-unfavorite" onclick="removeSavedItem(${item.id})">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
            Bỏ thích
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

function removeSavedItem(id) {
  const card = document.getElementById(`saved-card-${id}`);
  if (card) {
    card.classList.add('removing');
    setTimeout(() => {
      savedItems = savedItems.filter(item => item.id !== id);
      renderSavedCards(savedItems);
    }, 250);
  }
}

function handleSortChange(sortVal) {
  const sorted = [...savedItems];
  if (sortVal === 'price-asc') {
    sorted.sort((a, b) => a.priceNum - b.priceNum);
  } else if (sortVal === 'price-desc') {
    sorted.sort((a, b) => b.priceNum - a.priceNum);
  } else if (sortVal === 'area-desc') {
    sorted.sort((a, b) => b.areaNum - a.areaNum);
  } else {
    // recent
    sorted.sort((a, b) => a.id - b.id);
  }
  renderSavedCards(sorted);
}

document.addEventListener('DOMContentLoaded', async () => {
  // If logged in as buyer or seller, load real database properties
  let user = {};
  try {
    user = (typeof getAuthUser === 'function' ? getAuthUser() : null) || JSON.parse(localStorage.getItem('landvista_currentUser') || '{}');
  } catch (e) {}

  if (typeof apiGetProperties === 'function') {
    try {
      const data = await apiGetProperties(0, 10);
      if (data && data.content && data.content.length > 0) {
        const dbItems = data.content.map((p, idx) => ({
          id: p.id,
          badge: p.propertyType || 'Mới đăng',
          thumb: (p.images && p.images.length > 0) ? p.images[0].imageUrl : 'pictures/properties/property-1.png',
          price: typeof formatPriceVND === 'function' ? formatPriceVND(p.price) : p.price,
          priceNum: Number(p.price) / 1000000,
          areaNum: p.area || 100,
          title: p.title,
          location: [p.street, p.ward, p.district, p.city].filter(Boolean).join(', '),
          specs: `${p.bedrooms || 0} phòng ngủ • ${p.area || 0} m² • ${p.status === 'AVAILABLE' ? 'Đang mở bán' : 'Đã bán'}`
        }));

        // If user is buyer (lequanc), they saved prop-01 and prop-02 in database
        if (user.role === 'BUYER') {
          savedItems = dbItems.slice(0, 2);
        } else {
          savedItems = dbItems.slice(0, 3);
        }
      }
    } catch (e) {
      console.warn('API get properties error:', e);
    }
  }

  renderSavedCards(savedItems);
});
