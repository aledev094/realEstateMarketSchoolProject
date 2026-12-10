/**
 * LANDVISTA - SEARCH & FILTERS
 * Handles filtering property listings dynamically from real Database API (XSS-safe + full filters)
 */

let allSearchListings = [];
let currentFilteredListings = [];

function normalizePropertyTypeKey(rawType) {
  const t = String(rawType || '').toLowerCase().trim();
  if (t.includes('dự án') || t === 'dat-nen-du-an') return 'dat-nen-du-an';
  if (t.includes('nông nghiệp') || t === 'dat-nong-nghiep') return 'dat-nong-nghiep';
  if (t.includes('rừng') || t === 'dat-rung-san-xuat') return 'dat-rung-san-xuat';
  if (t.includes('villa') || t.includes('biệt thự')) return 'villa';
  if (t.includes('chung cư') || t === 'chung-cu') return 'chung-cu';
  if (t.includes('đất') && t.includes('nhà')) return 'nha';
  if (t.includes('nhà') || t === 'nha') return 'nha';
  if (t.includes('thổ cư') || t.includes('đất') || t === 'dat-tho-cu') return 'dat-tho-cu';
  return 'khac';
}

function renderSearchResults(items) {
  const grid = document.getElementById('searchResultsGrid');
  const countText = document.getElementById('resultsCountText');
  const esc = typeof window.lvEscapeHtml === 'function' ? window.lvEscapeHtml : (v => String(v ?? ''));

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

  grid.innerHTML = items.map(item => {
    const safeThumb = esc(item.thumb);
    const safeTitle = esc(item.title);
    const safeBadge = esc(item.badge);
    const safePrice = esc(item.price);
    const safeLoc = esc([item.street, item.ward, item.district, item.city].filter(Boolean).join(', ') || item.locationStr || 'Việt Nam');
    const isVip = item.priorityUntil && new Date(item.priorityUntil) > new Date();
    return `
    <div class="saved-card" data-owner-profile="${esc(item.profileId || '')}" data-owner-account="${esc(item.sellerAccountId || '')}">
      <div class="saved-card-thumb-wrap">
        <img src="${safeThumb}" alt="${safeTitle}" class="saved-card-thumb" onerror="this.src='pictures/properties/property-1.png'">
        <span class="saved-card-badge">${safeBadge}${isVip ? ' · VIP' : ''}</span>
      </div>
      <div class="saved-card-body">
        <div class="saved-card-price">${safePrice}</div>
        <h3 class="saved-card-title"><a href="property-detail.html?id=${encodeURIComponent(item.id)}" style="color:inherit;text-decoration:none;">${safeTitle}</a></h3>
        <div class="saved-card-location">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
          ${safeLoc}
        </div>
        <div class="saved-card-specs">
          ${item.area ? Number(item.area) + ' m² • ' : ''}${safeBadge} • ${item.status === 'AVAILABLE' ? '<span style="color:#10b981">Đang mở bán</span>' : 'Đã bán'}
        </div>
        <div class="saved-card-actions">
          <a href="property-detail.html?id=${encodeURIComponent(item.id)}" class="btn-card-detail">
            Xem chi tiết
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
          </a>
        </div>
      </div>
    </div>`;
  }).join('');
  if (typeof hydrateListingOwners === 'function') hydrateListingOwners(grid);
}

function handleResultSort(sortVal) {
  const sorted = [...currentFilteredListings];
  if (sortVal === 'price-asc') sorted.sort((a, b) => a.priceNum - b.priceNum);
  else if (sortVal === 'price-desc') sorted.sort((a, b) => b.priceNum - a.priceNum);
  else if (sortVal === 'newest') sorted.sort((a, b) => String(b.createdAt || b.id).localeCompare(String(a.createdAt || a.id)));
  renderSearchResults(sorted);
}

function normalizeSearchText(value) {
    return String(value ?? '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9]/g, '');
}

function matchesSearchLocation(value, selectId, ...fields) {
    if (!value || value === 'all') return true;

    const select = document.getElementById(selectId);
    const option = Array.from(select?.options || []).find(
        o => normalizeSearchText(o.value) === normalizeSearchText(value)
    );

    const terms = [value, option?.textContent]
        .map(v => normalizeSearchText(v)
            .replace(/^(thanhpho|tinh|tp|quan|huyen|thixa)/, ''))
        .filter(Boolean);

    return fields.some(field =>
        terms.some(term =>
            normalizeSearchText(field).includes(term)
        )
    );
}

function applySearchFilters(overrides = {}) {
  const keyword = (overrides.keyword ?? (document.getElementById('searchKeyword')?.value || '')).toLowerCase().trim();
  const city = (overrides.city ?? (document.getElementById('filterCity')?.value || '')).toLowerCase().trim();
  const district = (overrides.district ?? (document.getElementById('filterDistrict')?.value || '')).toLowerCase().trim();
  const direction = (overrides.direction ?? (document.getElementById('filterDirection')?.value || '')).toLowerCase().trim();
  const minP = overrides.minPrice !== undefined ? overrides.minPrice : (parseFloat(document.getElementById('minPrice')?.value) || 0);
  const maxP = overrides.maxPrice !== undefined ? overrides.maxPrice : (parseFloat(document.getElementById('maxPrice')?.value) || Infinity);
  const minA = parseFloat(document.getElementById('minArea')?.value) || 0;
  const maxA = parseFloat(document.getElementById('maxArea')?.value) || Infinity;
  const minBedrooms = Number(document.querySelector('input[name="bedrooms"]:checked')?.value || 0);
  const minBathrooms = Number(document.querySelector('input[name="bathrooms"]:checked')?.value || 0);
  const checkedTypes = overrides.types !== undefined
    ? overrides.types
    : Array.from(document.querySelectorAll('input[name="propType"]:checked')).map(el => el.value);

  currentFilteredListings = allSearchListings.filter(item => {
    if (keyword && !item.title.toLowerCase().includes(keyword) && !item.locationStr.toLowerCase().includes(keyword)) return false;
    if (!matchesSearchLocation(city, 'filterCity', item.city, item.locationStr)) return false;
    if (!matchesSearchLocation(district, 'filterDistrict', item.district, item.locationStr)) return false;
    if (direction && direction !== 'all' && !(item.direction || '').toLowerCase().includes(direction)) return false;
    if (checkedTypes.length > 0 && !checkedTypes.includes(item.type)) return false;
    if (item.priceNum < minP || item.priceNum > maxP) return false;
    if (item.area < minA || item.area > maxA) return false;
    if (minBedrooms && (item.bedrooms == null || item.bedrooms < minBedrooms)) return false;
    if (minBathrooms && (item.bathrooms == null || item.bathrooms < minBathrooms)) return false;
    return true;
  });

  renderSearchResults(currentFilteredListings);
}

document.addEventListener('DOMContentLoaded', async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const paramKeyword = urlParams.get('keyword') || '';
  const paramLocation = urlParams.get('location') || urlParams.get('city') || '';
  const paramType = urlParams.get('type') || urlParams.get('propertyType') || '';
  const paramPrice = urlParams.get('price') || '';
  const paramMinPrice = urlParams.get('minPrice');
  const paramMaxPrice = urlParams.get('maxPrice');

  const keywordInput = document.getElementById('searchKeyword');
  if (keywordInput && paramKeyword) keywordInput.value = paramKeyword;

  try {
    const query = new URLSearchParams({ status: 'AVAILABLE', page: '0', size: '100' });
    if (urlParams.get('city')) query.set('city', urlParams.get('city'));
    const data = await workflowRequest('property', 'properties/filter?' + query.toString());
    const rawList = data?.content || (Array.isArray(data) ? data : []);
    allSearchListings = rawList.map(p => ({
      id: p.id,
      profileId: p.profileId,
      sellerAccountId: p.sellerAccountId,
      title: p.title || '',
      type: normalizePropertyTypeKey(p.propertyType),
      propertyType: p.propertyType,
      city: p.city || '',
      district: p.district || '',
      ward: p.ward || '',
      street: p.street || '',
      locationStr: [p.street, p.ward, p.district, p.city].filter(Boolean).join(', '),
      price: typeof formatPriceVND === 'function' ? formatPriceVND(Number(p.price || 0) * (p.pricingMethod === 'PER_SQM' ? Number(p.area || 0) : 1)) : p.price,
      priceNum: Number(p.price || 0) * (p.pricingMethod === 'PER_SQM' ? Number(p.area || 0) : 1) / 1000000000,
      bedrooms: p.bedrooms,
      bathrooms: p.bathrooms,
      area: Number(p.area || 0),
      direction: p.direction || '',
      status: p.status,
      priorityUntil: p.priorityUntil,
      createdAt: p.createdAt,
      thumb: (p.images && p.images.length > 0) ? p.images[0].imageUrl : 'pictures/properties/property-1.png',
      badge: p.propertyType || 'BĐS'
    }));
  } catch (e) {
    console.warn('Không tải được bài đăng từ Backend:', e);
    allSearchListings = [];
  }

  let minP = 0, maxP = Infinity;
  if (paramMinPrice != null) minP = Number(paramMinPrice) / 1e9;
  if (paramMaxPrice != null) maxP = Number(paramMaxPrice) / 1e9;
  if (paramPrice && paramPrice !== 'all') {
    if (paramPrice === 'under-1b') { minP = 0; maxP = 1.0; }
    else if (paramPrice === '1b-2b') { minP = 1.0; maxP = 2.0; }
    else if (paramPrice === '2b-3.5b') { minP = 2.0; maxP = 3.5; }
    else if (paramPrice === '3.5b-5b') { minP = 3.5; maxP = 5.0; }
    else if (paramPrice === 'over-5b') { minP = 5.0; maxP = Infinity; }
  }

  const initialTypes = (paramType && paramType !== 'all') ? [normalizePropertyTypeKey(paramType)] : [];
  document.querySelectorAll('input[name="propType"]').forEach(el => {
    el.checked = initialTypes.includes(el.value);
  });

  const minPriceEl = document.getElementById('minPrice');
  const maxPriceEl = document.getElementById('maxPrice');
  if (minPriceEl) minPriceEl.value = minP > 0 ? String(minP) : '';
  if (maxPriceEl) maxPriceEl.value = Number.isFinite(maxP) ? String(maxP) : '';

  const citySelect = document.getElementById('filterCity');
  const districtSelect = document.getElementById('filterDistrict');
  let matchedCityVal = '';
  let effectiveKeyword = paramKeyword;
  if (paramLocation && citySelect) {
    const normLoc = normalizeSearchText(paramLocation).replace(/^(thanhpho|tinh|tp)/, '');
    const matchedOpt = Array.from(citySelect.options).find(o => {
      if (!o.value) return false;
      const optVal = normalizeSearchText(o.value);
      const optText = normalizeSearchText(o.textContent).replace(/^(thanhpho|tinh|tp)/, '');
      return optVal === normLoc || optText === normLoc || (normLoc.length >= 2 && optText.includes(normLoc));
    });
    if (matchedOpt) {
      matchedCityVal = matchedOpt.value;
      citySelect.value = matchedCityVal;
      citySelect.dispatchEvent(new Event('change'));
    } else if (!effectiveKeyword) {
      effectiveKeyword = paramLocation;
      if (keywordInput) keywordInput.value = effectiveKeyword;
    }
  } else if (citySelect) {
    citySelect.value = '';
    if (districtSelect) districtSelect.value = '';
  }

  applySearchFilters({ keyword: effectiveKeyword, city: matchedCityVal, minPrice: minP, maxPrice: maxP, types: initialTypes });

  const form = document.getElementById('advancedSearchForm');
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      applySearchFilters();
    });
    form.addEventListener('reset', () => {
      setTimeout(() => {
        document.querySelectorAll('input[name="propType"]').forEach(el => {
          el.checked = false;
        });
        if (citySelect) {
          citySelect.value = '';
          citySelect.dispatchEvent(new Event('change'));
        }
        applySearchFilters();
      }, 50);
    });
  }
});
