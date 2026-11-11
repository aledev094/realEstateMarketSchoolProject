/**
 * LANDVISTA - POST DEMAND INTERACTION SCRIPT
 * Handles publishing property search requests (CẦN MUA)
 */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('postDemandForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('demandTitle')?.value.trim();
    const typeEl = document.querySelector('input[name="demandPropertyType"]:checked');
    const propertyType = typeEl?.nextElementSibling?.textContent.trim() || 'Đất thổ cư';
    const budgetRaw = parseFloat(document.getElementById('demandBudget')?.value) || 0;
    const budgetUnit = document.querySelector('#demandBudget + select')?.value || 'billion';
    const maxPrice = budgetUnit === 'billion' ? budgetRaw * 1000000000 : budgetRaw * 1000000;
    const minPrice = maxPrice * 0.7;

    const areaInputs = document.querySelectorAll('.form-section-block:nth-child(2) input[type="number"]');
    const minArea = parseFloat(areaInputs[1]?.value) || 70;
    const maxArea = parseFloat(areaInputs[2]?.value) || 120;

    const city = document.getElementById('demandCity')?.selectedOptions[0]?.text || 'Đà Nẵng';
    const district = document.getElementById('demandDistrict')?.selectedOptions[0]?.text || 'Quận Cẩm Lệ';
    const description = document.getElementById('demandDescription')?.value.trim() || '';

    let user = {};
    try {
      user = (typeof getAuthUser === 'function' ? getAuthUser() : null) || JSON.parse(localStorage.getItem('landvista_currentUser') || '{}');
    } catch (err) {}

    const newDemand = {
      id: 'demand-custom-' + Date.now(),
      title: title,
      desiredPropertyType: propertyType,
      minPrice: minPrice,
      maxPrice: maxPrice,
      minArea: minArea,
      maxArea: maxArea,
      desiredCity: city,
      desiredDistrict: district,
      description: description,
      status: 'ACTIVE',
      buyerName: user.name || 'Người dùng',
      buyerEmail: user.email || 'user@landvista.com',
      createdAt: new Date().toISOString()
    };

    let customDemands = [];
    try {
      customDemands = JSON.parse(localStorage.getItem('landvista_custom_demands') || '[]');
    } catch (err) {
      customDemands = [];
    }
    customDemands.unshift(newDemand);
    localStorage.setItem('landvista_custom_demands', JSON.stringify(customDemands));

    const priceText = typeof formatPriceVND === 'function' ? formatPriceVND(maxPrice) : (budgetRaw + ' ' + (budgetUnit === 'billion' ? 'tỷ' : 'triệu'));
    alert(
      '🎉 ĐĂNG BÀI TÌM MUA ĐẤT THÀNH CÔNG!\n\n' +
      `• Tiêu đề: ${title}\n` +
      `• Tài chính: ${priceText}\n` +
      `• Khu vực: ${district}, ${city}\n\n` +
      'Yêu cầu tìm kiếm của bạn đã được xuất bản và hiển thị ngay trên Trang chủ mục "Bài đăng tìm mua" (CẦN MUA)!'
    );
    window.location.href = 'index.html';
  });
});
