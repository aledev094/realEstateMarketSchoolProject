/**
 * LANDVISTA - SEARCH & FILTERS
 * Handles filtering property listings dynamically from real Database API
 */

function renderSearchResults(items) {
  const grid = document.getElementById('searchResultsGrid');
  const countText = document.getElementById('resultsCountText');

  if (!grid) return;

  if (countText) {
    countText.innerHTML = `Đang tìm thấy <strong>${items.length}</strong> bất động sản phù hợp`;
  }

  if (items.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 48px; background: #fff; border-radius: 12px; border: 1px dashed #cbd5e1;">
        <h3 style="margin: 0 0 8px; font-size: 17px; color: #0f172a;">Không tìm thấy bất động sản nào khớp bộ lọc</h3>
        <p style="margin: 0; font-size: 13.5px; color: #64748b;">Hãy thử nới lỏng mức giá hoặc chọn thêm các loại đất khác.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = items.map(item => `
    <div class="saved-card" data-owner-profile="${listingText(item.profileId || '')}" data-owner-account="${listingText(item.sellerAccountId || '')}">
      <div class="saved-card-thumb-wrap">
        <img src="${item.thumb}" alt="${item.title}" class="saved-card-thumb" onerror="this.src='pictures/properties/property-1.png'">
        <span class="saved-card-badge">${item.badge}</span>
      </div>
      <div class="saved-card-body">
        <div class="saved-card-price">${item.price}</div>
        <h3 class="saved-card-title"><a href="property-detail.html?id=${encodeURIComponent(item.id)}" style="color:inherit;text-decoration:none;">${item.title}</a></h3>
        <div class="saved-card-location">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
          ${[item.street, item.ward, item.district, item.city].filter(Boolean).join(', ') || item.locationStr || 'Việt Nam'}
        </div>
        <div class="saved-card-specs">
          ${item.area ? item.area + ' m² • ' : ''}${item.badge} • ${item.status === 'AVAILABLE' ? '<span style="color:#10b981">Đang mở bán</span>' : 'Đã bán'}
        </div>
        <div class="saved-card-actions">
          <a href="property-detail.html?id=${encodeURIComponent(item.id)}" class="btn-card-detail">
            Xem chi tiết
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
          </a>
        </div>
      </div>
    </div>
  `).join('');
  hydrateListingOwners(grid);
}

let allSearchListings = [];

function handleResultSort(sortVal) {
  const sorted = [...allSearchListings];
  if (sortVal === 'price-asc') sorted.sort((a, b) => a.priceNum - b.priceNum);
  else if (sortVal === 'price-desc') sorted.sort((a, b) => b.priceNum - a.priceNum);
  else if (sortVal === 'newest') sorted.sort((a, b) => String(b.id).localeCompare(String(a.id)));
  renderSearchResults(sorted);
}

document.addEventListener('DOMContentLoaded', async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const paramKeyword = urlParams.get('keyword') || '';
  const paramLocation = urlParams.get('location') || '';
  const paramType = urlParams.get('type') || '';
  const paramPrice = urlParams.get('price') || '';

  // Điền giá trị sẵn vào ô tìm kiếm nếu có
  const keywordInput = document.getElementById('searchKeyword');
  if (keywordInput && paramKeyword) keywordInput.value = paramKeyword;

  // Tải danh sách BĐS từ Database Backend
  try {
    const data = await workflowRequest('property', 'properties/filter?status=AVAILABLE&page=0&size=50');
    const rawList = data?.content || (Array.isArray(data) ? data : []);
    allSearchListings = rawList.map(p => ({
      id: p.id,
      profileId: p.profileId,
      sellerAccountId: p.sellerAccountId,
      title: p.title,
      type: (p.propertyType || '').toLowerCase().includes('đất') ? 'dat-tho-cu' : 'nha',
      propertyType: p.propertyType,
      city: p.city,
      district: p.district,
      ward: p.ward,
      street: p.street,
      locationStr: [p.street, p.ward, p.district, p.city].filter(Boolean).join(', '),
      price: typeof formatPriceVND === 'function' ? formatPriceVND(p.price) : p.price,
      priceNum: Number(p.price) / 1000000000,
      area: p.area || 100,
      direction: p.direction || 'Đông Nam',
      status: p.status,
      thumb: (p.images && p.images.length > 0) ? p.images[0].imageUrl : 'pictures/properties/property-1.png',
      badge: p.propertyType || 'BĐS'
    }));
  } catch (e) {
    console.warn('Không tải được bài đăng từ Backend:', e);
    allSearchListings = [];
  }

  // Lọc ban đầu nếu có URL query params
  let initialList = [...allSearchListings];
  if (paramKeyword) {
    const kw = paramKeyword.toLowerCase().trim();
    initialList = initialList.filter(item => 
      item.title.toLowerCase().includes(kw) || 
      (item.locationStr && item.locationStr.toLowerCase().includes(kw))
    );
  }
  if (paramLocation) {
    const loc = paramLocation.toLowerCase().trim();
    initialList = initialList.filter(item => 
      (item.locationStr && item.locationStr.toLowerCase().includes(loc)) ||
      (item.city && item.city.toLowerCase().includes(loc))
    );
  }
  if (paramPrice && paramPrice !== 'all') {
    if (paramPrice === 'under-1b') initialList = initialList.filter(item => item.priceNum < 1.0);
    else if (paramPrice === '1b-2b') initialList = initialList.filter(item => item.priceNum >= 1.0 && item.priceNum <= 2.0);
    else if (paramPrice === '2b-3.5b') initialList = initialList.filter(item => item.priceNum >= 2.0 && item.priceNum <= 3.5);
    else if (paramPrice === '3.5b-5b') initialList = initialList.filter(item => item.priceNum >= 3.5 && item.priceNum <= 5.0);
    else if (paramPrice === 'over-5b') initialList = initialList.filter(item => item.priceNum > 5.0);
  }

  renderSearchResults(initialList);

  // Form tìm kiếm nâng cao
  const form = document.getElementById('advancedSearchForm');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const keyword = (document.getElementById('searchKeyword')?.value || '').toLowerCase().trim();
      const minP = parseFloat(document.getElementById('minPrice')?.value) || 0;
      const maxP = parseFloat(document.getElementById('maxPrice')?.value) || Infinity;
      const minA = parseFloat(document.getElementById('minArea')?.value) || 0;
      const maxA = parseFloat(document.getElementById('maxArea')?.value) || Infinity;
      const checkedTypes = Array.from(document.querySelectorAll('input[name="propType"]:checked')).map(el => el.value);

      const filtered = allSearchListings.filter(item => {
        if (keyword && !item.title.toLowerCase().includes(keyword) && !item.locationStr.toLowerCase().includes(keyword)) return false;
        if (checkedTypes.length > 0 && !checkedTypes.includes(item.type)) return false;
        if (item.priceNum < minP || item.priceNum > maxP) return false;
        if (item.area < minA || item.area > maxA) return false;
        return true;
      });

      renderSearchResults(filtered);
    });

    form.addEventListener('reset', () => {
      setTimeout(() => renderSearchResults(allSearchListings), 50);
    });
  }
});
