/**
 * LANDVISTA - SAVED PROPERTIES (BÀI ĐĂNG ĐÃ THÍCH)
 * Connected to Real Backend Microservices via API Gateway
 */

let savedItems = [];

function renderSavedCards(items) {
  const container = document.getElementById('savedCardsGrid');
  const badge = document.getElementById('savedCountBadge');
  const statusText = document.getElementById('savedStatusText');

  if (!container) return;

  if (badge) badge.textContent = `${items.length} bài`;
  if (statusText) {
    statusText.textContent = items.length > 0 
      ? `Hiển thị 1–${items.length} trong ${items.length} bài đăng đã thích` 
      : 'Không có bài đăng nào trong danh sách thích';
  }

  if (items.length === 0) {
    container.innerHTML = `
      <div class="saved-empty-state" style="grid-column: 1 / -1; text-align: center; padding: 60px 20px;">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.5" style="margin-bottom: 16px;">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
        </svg>
        <h3 style="font-size: 18px; color: #1e293b; margin-bottom: 8px;">Bạn chưa có bài đăng nào trong danh sách thích</h3>
        <p style="color: #64748b; font-size: 14px; margin-bottom: 24px;">Khám phá hàng nghìn bất động sản chất lượng trên sàn và nhấn biểu tượng trái tim để lưu lại.</p>
        <a href="search.html" class="btn-explore" style="display: inline-flex; align-items: center; gap: 8px; background: #059669; color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: 500;">Khám phá bất động sản ngay</a>
      </div>
    `;
    return;
  }

  const esc = typeof window.lvEscapeHtml === 'function' ? window.lvEscapeHtml : (v => String(v ?? ''));
  container.innerHTML = items.map(item => `
    <div class="saved-card" id="saved-card-${esc(item.id)}">
      <div class="saved-card-thumb-wrap">
        <img src="${esc(item.thumb)}" alt="${esc(item.title)}" class="saved-card-thumb" onerror="this.src='pictures/properties/property-1.png'">
        <span class="saved-card-badge">${esc(item.badge)}</span>
        <button type="button" class="btn-card-heart active" data-unsave-prop="${esc(item.propertyId)}" data-unsave-id="${esc(item.id)}" title="Bỏ thích">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
      </div>
      <div class="saved-card-body">
        <div class="saved-card-price">${esc(item.price)}</div>
        <h3 class="saved-card-title">${esc(item.title)}</h3>
        <div class="saved-card-location">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
          ${esc(item.location)}
        </div>
        <div class="saved-card-specs">${esc(item.specs)}</div>
        <div class="saved-card-actions">
          <a href="property-detail.html?id=${encodeURIComponent(item.propertyId)}" class="btn-card-detail">
            Xem chi tiết
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </a>
          <button type="button" class="btn-card-unfavorite" data-unsave-prop="${esc(item.propertyId)}" data-unsave-id="${esc(item.id)}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
            Bỏ thích
          </button>
        </div>
      </div>
    </div>
  `).join('');
  container.querySelectorAll('[data-unsave-prop]').forEach(btn => {
    btn.addEventListener('click', () => removeSavedItem(btn.dataset.unsaveProp, btn.dataset.unsaveId));
  });
}

async function removeSavedItem(propertyId, cardId) {
  const card = document.getElementById(`saved-card-${cardId}`);
  if (card) {
    card.classList.add('removing');
  }

  try {
    const user = typeof getAuthUser === 'function' ? getAuthUser() : null;
    const profileId = user?.profileId;

    if (typeof apiDeleteSavedProperty === 'function' && profileId) {
      await apiDeleteSavedProperty(propertyId, profileId);
    }
  } catch (err) {
    console.error('Lỗi khi xóa bài đã thích:', err);
  }

  savedItems = savedItems.filter(item => item.propertyId !== propertyId && item.id !== cardId);
  renderSavedCards(savedItems);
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
    sorted.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }
  renderSavedCards(sorted);
}

document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('savedCardsGrid');
  if (container) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px;">
        <div class="spinner" style="display:inline-block; width: 32px; height: 32px; border: 3px solid #e2e8f0; border-top-color: #059669; border-radius: 50%; animation: spin 0.8s linear infinite;"></div>
        <p style="color: #64748b; margin-top: 12px;">Đang tải danh sách bài đăng đã lưu...</p>
      </div>
    `;
  }

  let user = null;
  try {
    user = (typeof getAuthUser === 'function' ? getAuthUser() : null) || JSON.parse(localStorage.getItem('landvista_currentUser') || '{}');
  } catch (e) {}

  if (!user || (!user.id && !user.accountId && !user.profileId)) {
    renderSavedCards([]);
    return;
  }

  try {
    const profileId = user.profileId || user.id;
    let savedList = [];
    if (typeof apiGetSavedProperties === 'function') {
      savedList = await apiGetSavedProperties(profileId);
    }

    if (!Array.isArray(savedList) || savedList.length === 0) {
      savedItems = [];
      renderSavedCards(savedItems);
      return;
    }

    // Fetch details for each saved property
    const propertyDetailPromises = savedList.map(async (saved) => {
      try {
        const prop = await apiGetPropertyDetail(saved.propertyId);
        if (!prop || !prop.id) return null;

        const thumb = (prop.images && prop.images.length > 0)
          ? prop.images[0].imageUrl
          : 'pictures/properties/property-1.png';

        const locationStr = [prop.street, prop.ward, prop.district, prop.city]
          .filter(Boolean)
          .join(', ') || 'Đà Nẵng';

        return {
          id: saved.id || prop.id,
          propertyId: prop.id,
          badge: prop.propertyType || 'Bán đất',
          thumb: thumb,
          price: typeof formatPriceVND === 'function' ? formatPriceVND(prop.price) : `${prop.price} đ`,
          priceNum: Number(prop.price) || 0,
          areaNum: Number(prop.area) || 0,
          title: prop.title,
          location: locationStr,
          specs: `${prop.area || 0} m² • MT ${prop.frontageWidth || 0}m • ${prop.status === 'AVAILABLE' ? 'Đang mở bán' : 'Đã bán'}`,
          createdAt: saved.createdAt ? new Date(saved.createdAt).getTime() : 0
        };
      } catch (err) {
        console.warn(`Không thể lấy chi tiết bài đăng ${saved.propertyId}:`, err);
        return null;
      }
    });

    const results = await Promise.all(propertyDetailPromises);
    savedItems = results.filter(Boolean);
    renderSavedCards(savedItems);
  } catch (err) {
    console.error('Lỗi khi tải danh sách bài đã lưu:', err);
    renderSavedCards([]);
  }
});
