/**
 * LANDVISTA - SEARCH & FILTERS
 * Handles filtering property listings dynamically
 */

const propertyListingsData = [
  {
    id: 'prop-01',
    title: 'Bán nhà phố 3 tầng mặt tiền đường Đỗ Xuân Hợp, Thủ Đức',
    type: 'nha',
    city: 'hcm',
    district: 'thuduc',
    price: '8,5 tỷ đồng',
    priceNum: 8.5,
    area: 110,
    bedrooms: 4,
    direction: 'southeast',
    thumb: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800',
    badge: 'Nhà phố'
  },
  {
    id: 'prop-02',
    title: 'Lô đất thổ cư vuông vức gần KCN Cao, tiện xây trọ',
    type: 'dat-tho-cu',
    city: 'hcm',
    district: 'thuduc',
    price: '3,2 tỷ đồng',
    priceNum: 3.2,
    area: 85,
    bedrooms: 0,
    direction: 'east',
    thumb: 'https://images.unsplash.com/photo-1613977257363-707ba9348227?w=800',
    badge: 'Đất thổ cư'
  },
  {
    id: 'prop-03',
    title: 'Biệt thự sân vườn view sông Thảo Điền cực đẳng cấp',
    type: 'villa',
    city: 'hcm',
    district: 'thuduc',
    price: '45 tỷ đồng',
    priceNum: 45.0,
    area: 420,
    bedrooms: 5,
    direction: 'south',
    thumb: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800',
    badge: 'Biệt thự'
  },
  {
    id: 'prop-04',
    title: 'Nhà cấp 4 có gác lửng giá rẻ đường Nguyễn Duy Trinh',
    type: 'nha',
    city: 'hcm',
    district: 'thuduc',
    price: '2,65 tỷ đồng',
    priceNum: 2.65,
    area: 60,
    bedrooms: 2,
    direction: 'north',
    thumb: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800',
    badge: 'Đã bán'
  }
];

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
    <div class="saved-card">
      <div class="saved-card-thumb-wrap">
        <img src="${item.thumb}" alt="${item.title}" class="saved-card-thumb" onerror="this.src='pictures/properties/property-1.png'">
        <span class="saved-card-badge">${item.badge}</span>
      </div>
      <div class="saved-card-body">
        <div class="saved-card-price">${item.price}</div>
        <h3 class="saved-card-title">${item.title}</h3>
        <div class="saved-card-location">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
          ${item.district ? item.district + ', ' : ''}${item.city === 'danang' ? 'Đà Nẵng' : item.city}
        </div>
        <div class="saved-card-specs">
          ${item.bedrooms ? item.bedrooms + ' PN • ' : ''}${item.area} m² • ${item.badge}
        </div>
        <div class="saved-card-actions">
          <a href="property-detail.html" class="btn-card-detail">
            Xem chi tiết
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
          </a>
        </div>
      </div>
    </div>
  `).join('');
}

let allSearchListings = [...propertyListingsData];

function handleResultSort(sortVal) {
  const sorted = [...allSearchListings];
  if (sortVal === 'price-asc') sorted.sort((a, b) => a.priceNum - b.priceNum);
  else if (sortVal === 'price-desc') sorted.sort((a, b) => b.priceNum - a.priceNum);
  else if (sortVal === 'newest') sorted.sort((a, b) => b.id - a.id);
  renderSearchResults(sorted);
}

document.addEventListener('DOMContentLoaded', async () => {
  // Load real properties from Database if available
  if (typeof apiGetProperties === 'function') {
    try {
      const data = await apiGetProperties(0, 50);
      if (data && data.content && data.content.length > 0) {
        const realItems = data.content.map(p => ({
          id: p.id,
          title: p.title,
          type: (p.propertyType || '').toLowerCase().includes('đất') ? 'dat-tho-cu' : 'nha',
          city: p.city,
          district: p.district,
          price: typeof formatPriceVND === 'function' ? formatPriceVND(p.price) : p.price,
          priceNum: Number(p.price) / 1000000000,
          area: p.area || 100,
          bedrooms: p.bedrooms || 0,
          direction: p.direction || 'southeast',
          thumb: (p.images && p.images.length > 0) ? p.images[0].imageUrl : 'pictures/properties/property-1.png',
          badge: p.propertyType || 'BĐS'
        }));
        allSearchListings = [...realItems, ...propertyListingsData];
      }
    } catch (e) {
      console.warn('API get properties error:', e);
    }
  }

  renderSearchResults(allSearchListings);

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
        if (keyword && !item.title.toLowerCase().includes(keyword)) return false;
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
