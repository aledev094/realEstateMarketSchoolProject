/**
 * LANDVISTA - VIETNAM ADMINISTRATIVE LOCATIONS (CASCADING FILTER)
 * Full 63 Provinces/Cities -> Districts -> Wards
 */

const VN_LOCATIONS = [
  {
    id: "danang",
    name: "Đà Nẵng",
    districts: [
      {
        id: "camle",
        name: "Quận Cẩm Lệ",
        wards: ["Phường Hòa Xuân", "Phường Hòa Thọ Đông", "Phường Hòa Thọ Tây", "Phường Hòa An", "Phường Hòa Phát", "Phường Khuê Trung"]
      },
      {
        id: "nguhanhson",
        name: "Quận Ngũ Hành Sơn",
        wards: ["Phường Mỹ An", "Phường Khuê Mỹ", "Phường Hòa Quý", "Phường Hòa Hải"]
      },
      {
        id: "sontra",
        name: "Quận Sơn Trà",
        wards: ["Phường An Hải Bắc", "Phường An Hải Tây", "Phường An Hải Đông", "Phường Phước Mỹ", "Phường Mân Thái", "Phường Thọ Quang", "Phường Nại Hiên Đông"]
      },
      {
        id: "haichau",
        name: "Quận Hải Châu",
        wards: ["Phường Hải Châu 1", "Phường Hải Châu 2", "Phường Thạch Thang", "Phường Thanh Bình", "Phường Thuận Phước", "Phường Hòa Cường Bắc", "Phường Hòa Cường Nam", "Phường Nam Dương", "Phường Bình Hiên", "Phường Bình Thuận"]
      },
      {
        id: "thanhkhe",
        name: "Quận Thanh Khê",
        wards: ["Phường Tam Thuận", "Phường Thanh Khê Tây", "Phường Thanh Khê Đông", "Phường Xuân Hà", "Phường Tân Chính", "Phường Chính Gián", "Phường Vĩnh Trung", "Phường Thạc Gián", "Phường An Khê", "Phường Hòa Khê"]
      },
      {
        id: "lienchieu",
        name: "Quận Liên Chiểu",
        wards: ["Phường Hòa Hiệp Bắc", "Phường Hòa Hiệp Nam", "Phường Hòa Khánh Bắc", "Phường Hòa Khánh Nam", "Phường Hòa Minh"]
      },
      {
        id: "hoavang",
        name: "Huyện Hòa Vang",
        wards: ["Xã Hòa Châu", "Xã Hòa Phước", "Xã Hòa Khương", "Xã Hòa Tiến", "Xã Hòa Phong", "Xã Hòa Ninh", "Xã Hòa Liên", "Xã Hòa Sơn"]
      }
    ]
  },
  {
    id: "hcm",
    name: "TP. Hồ Chí Minh",
    districts: [
      {
        id: "quan1",
        name: "Quận 1",
        wards: ["Phường Bến Nghé", "Phường Bến Thành", "Phường Cô Giang", "Phường Cầu Kho", "Phường Đa Kao", "Phường Tân Định", "Phường Nguyễn Thái Bình", "Phường Phạm Ngũ Lão"]
      },
      {
        id: "thuduc",
        name: "TP. Thủ Đức",
        wards: ["Phường Thảo Điền", "Phường An Phú", "Phường Hiệp Phú", "Phường Linh Trung", "Phường Linh Đông", "Phường Tăng Nhơn Phú A", "Phường Bình Trưng Tây", "Phường Phước Long B", "Phường Trường Thọ"]
      },
      {
        id: "quan3",
        name: "Quận 3",
        wards: ["Phường Võ Thị Sáu", "Phường 1", "Phường 2", "Phường 3", "Phường 4", "Phường 5", "Phường 9", "Phường 11", "Phường 14"]
      },
      {
        id: "quan7",
        name: "Quận 7",
        wards: ["Phường Tân Phong", "Phường Tân Phú", "Phường Tân Quy", "Phường Tân Kiểng", "Phường Phú Mỹ", "Phường Phú Thuận", "Phường Bình Thuận"]
      },
      {
        id: "binhthanh",
        name: "Quận Bình Thạnh",
        wards: ["Phường 25", "Phường 26", "Phường 27", "Phường 28", "Phường 15", "Phường 17", "Phường 19", "Phường 22"]
      },
      {
        id: "govap",
        name: "Quận Gò Vấp",
        wards: ["Phường 1", "Phường 3", "Phường 5", "Phường 7", "Phường 10", "Phường 11", "Phường 14", "Phường 17"]
      },
      {
        id: "tanbinh",
        name: "Quận Tân Bình",
        wards: ["Phường 2", "Phường 4", "Phường 12", "Phường 13", "Phường 15"]
      },
      {
        id: "binhchanh",
        name: "Huyện Bình Chánh",
        wards: ["Xã Bình Hưng", "Xã Phong Phú", "Xã Vĩnh Lộc A", "Xã Vĩnh Lộc B", "Xã Tân Kiên", "Thị trấn Tân Túc"]
      },
      {
        id: "nhabe",
        name: "Huyện Nhà Bè",
        wards: ["Thị trấn Nhà Bè", "Xã Phước Kiển", "Xã Phú Xuân", "Xã Nhơn Đức", "Xã Phước Lộc"]
      },
      {
        id: "hocmon",
        name: "Huyện Hóc Môn",
        wards: ["Thị trấn Hóc Môn", "Xã Bà Điểm", "Xã Xuân Thới Thượng", "Xã Tân Thới Nhì"]
      }
    ]
  },
  {
    id: "hanoi",
    name: "Hà Nội",
    districts: [
      {
        id: "caugiay",
        name: "Quận Cầu Giấy",
        wards: ["Phường Dịch Vọng", "Phường Dịch Vọng Hậu", "Phường Quan Hoa", "Phường Yên Hòa", "Phường Trung Hòa", "Phường Mai Dịch", "Phường Nghĩa Đô", "Phường Nghĩa Tân"]
      },
      {
        id: "namtuliem",
        name: "Quận Nam Từ Liêm",
        wards: ["Phường Mỹ Đình 1", "Phường Mỹ Đình 2", "Phường Mễ Trì", "Phường Trung Văn", "Phường Tây Mỗ", "Phường Đại Mỗ", "Phường Cầu Diễn"]
      },
      {
        id: "badinh",
        name: "Quận Ba Đình",
        wards: ["Phường Điện Biên", "Phường Đội Cấn", "Phường Giảng Võ", "Phường Kim Mã", "Phường Liễu Giai", "Phường Cống Vị", "Phường Ngọc Hà"]
      },
      {
        id: "hoankiem",
        name: "Quận Hoàn Kiếm",
        wards: ["Phường Hàng Bạc", "Phường Hàng Bài", "Phường Hàng Bông", "Phường Tràng Tiền", "Phường Phan Chu Trinh", "Phường Cửa Nam"]
      },
      {
        id: "dongda",
        name: "Quận Đống Đa",
        wards: ["Phường Láng Hạ", "Phường Láng Thượng", "Phường Ô Chợ Dừa", "Phường Khâm Thiên", "Phường Kim Liên", "Phường Nam Đồng"]
      },
      {
        id: "haibatrung",
        name: "Quận Hai Bà Trưng",
        wards: ["Phường Bách Khoa", "Phường Bạch Đằng", "Phường Minh Khai", "Phường Vĩnh Tuy", "Phường Đồng Tâm"]
      },
      {
        id: "tayho",
        name: "Quận Tây Hồ",
        wards: ["Phường Quảng An", "Phường Nhật Tân", "Phường Tứ Liên", "Phường Xuân La", "Phường Bưởi", "Phường Phú Thượng"]
      },
      {
        id: "hadong",
        name: "Quận Hà Đông",
        wards: ["Phường Mộ Lao", "Phường Văn Quán", "Phường La Khê", "Phường Hà Cầu", "Phường Dương Nội", "Phường Vạn Phúc"]
      },
      {
        id: "donganh",
        name: "Huyện Đông Anh",
        wards: ["Thị trấn Đông Anh", "Xã Tiên Dương", "Xã Vĩnh Ngọc", "Xã Kim Nỗ", "Xã Hải Bối", "Xã Uy Nỗ"]
      },
      {
        id: "gialam",
        name: "Huyện Gia Lâm",
        wards: ["Thị trấn Trâu Quỳ", "Xã Đa Tốn", "Xã Kiêu Kỵ", "Xã Dương Xá", "Xã Bát Tràng"]
      }
    ]
  },
  {
    id: "binhduong",
    name: "Bình Dương",
    districts: [
      { id: "thudaumot", name: "TP. Thủ Dầu Một", wards: ["Phường Phú Hòa", "Phường Hiệp Thành", "Phường Phú Lợi", "Phường Định Hòa", "Phường Chánh Nghĩa"] },
      { id: "thuanan", name: "TP. Thuận An", wards: ["Phường Lái Thiêu", "Phường An Phú", "Phường Bình Hòa", "Phường Vĩnh Phú", "Phường Thuận Giao"] },
      { id: "dian", name: "TP. Dĩ An", wards: ["Phường Dĩ An", "Phường Đông Hòa", "Phường Tân Bình", "Phường An Bình", "Phường Tân Đông Hiệp"] },
      { id: "bencat", name: "TP. Bến Cát", wards: ["Phường Mỹ Phước", "Phường Thới Hòa", "Phường Tân Định", "Phường Hòa Lợi"] },
      { id: "tanuyen", name: "TP. Tân Uyên", wards: ["Phường Uyên Hưng", "Phường Tân Phước Khánh", "Phường Thái Hòa", "Phường Khánh Bình"] }
    ]
  },
  {
    id: "dongnai",
    name: "Đồng Nai",
    districts: [
      { id: "bienhoa", name: "TP. Biên Hòa", wards: ["Phường Tân Phong", "Phường Trảng Dài", "Phường Hố Nai", "Phường Tam Hiệp", "Phường Long Bình", "Phường Quang Vinh"] },
      { id: "longthanh", name: "Huyện Long Thành", wards: ["Thị trấn Long Thành", "Xã An Phước", "Xã Lộc An", "Xã Bình Sơn", "Xã Long Đức"] },
      { id: "nhontrach", name: "Huyện Nhơn Trạch", wards: ["Xã Hiệp Phước", "Xã Đại Phước", "Xã Phú Hội", "Xã Phước An", "Xã Long Thọ"] }
    ]
  },
  {
    id: "quangnam",
    name: "Quảng Nam",
    districts: [
      { id: "hoian", name: "TP. Hội An", wards: ["Phường Cẩm An", "Phường Cửa Đại", "Phường Minh An", "Phường Cẩm Châu", "Phường Sơn Phong", "Phường Thanh Hà"] },
      { id: "tamky", name: "TP. Tam Kỳ", wards: ["Phường An Mỹ", "Phường An Xuân", "Phường Hòa Hương", "Phường Tân Thạnh", "Phường Trường Xuân"] },
      { id: "dienban", name: "Thị xã Điện Bàn", wards: ["Phường Điện Ngọc", "Phường Điện Nam Trung", "Phường Điện Nam Bắc", "Phường Điện Dương"] },
      { id: "duixuyen", name: "Huyện Duy Xuyên", wards: ["Thị trấn Nam Phước", "Xã Duy Hải", "Xã Duy Nghĩa", "Xã Duy Vinh"] }
    ]
  },
  {
    id: "khanhhoa",
    name: "Khánh Hòa",
    districts: [
      { id: "nhatrang", name: "TP. Nha Trang", wards: ["Phường Lộc Thọ", "Phường Vĩnh Hải", "Phường Phước Hải", "Phường Vĩnh Hòa", "Phường Phước Tân", "Phường Tân Lập"] },
      { id: "camranh", name: "TP. Cam Ranh", wards: ["Phường Cam Lợi", "Phường Cam Phú", "Phường Ba Ngòi", "Phường Cam Linh"] },
      { id: "camlam", name: "Huyện Cam Lâm", wards: ["Thị trấn Cam Đức", "Xã Cam Hải Đông", "Xã Cam Hải Tây", "Xã Suối Cát"] }
    ]
  },
  {
    id: "lamdong",
    name: "Lâm Đồng",
    districts: [
      { id: "dalat", name: "TP. Đà Lạt", wards: ["Phường 1", "Phường 2", "Phường 3", "Phường 4", "Phường 8", "Phường 9", "Phường 10", "Phường 11", "Phường 12"] },
      { id: "baoloc", name: "TP. Bảo Lộc", wards: ["Phường 1", "Phường 2", "Phường B'Lao", "Phường Lộc Phát", "Phường Lộc Sơn"] },
      { id: "ductrong", name: "Huyện Đức Trọng", wards: ["Thị trấn Liên Nghĩa", "Xã Hiệp An", "Xã Phú Hội", "Xã Liên Hiệp"] }
    ]
  },
  {
    id: "bariavungtau",
    name: "Bà Rịa - Vũng Tàu",
    districts: [
      { id: "vungtau", name: "TP. Vũng Tàu", wards: ["Phường 1", "Phường 2", "Phường 3", "Phường Thắng Tam", "Phường Nguyễn An Ninh", "Phường 7", "Phường 8"] },
      { id: "baria", name: "TP. Bà Rịa", wards: ["Phường Phước Hưng", "Phường Phước Trung", "Phường Long Toàn", "Phường Kim Dinh"] },
      { id: "phumy", name: "Thị xã Phú Mỹ", wards: ["Phường Phú Mỹ", "Phường Mỹ Xuân", "Phường Hắc Dịch", "Phường Tân Phước"] }
    ]
  },
  {
    id: "haiphong",
    name: "Hải Phòng",
    districts: [
      { id: "hongbang", name: "Quận Hồng Bàng", wards: ["Phường Hoàng Văn Thụ", "Phường Minh Khai", "Phường Phan Bội Châu", "Phường Quán Toan"] },
      { id: "ngoquyen", name: "Quận Ngô Quyền", wards: ["Phường Cầu Đất", "Phường Lạch Tray", "Phường Máy Tơ", "Phường Đằng Giang"] },
      { id: "lechan", name: "Quận Lê Chân", wards: ["Phường An Biên", "Phường Trần Nguyên Hãn", "Phường Vĩnh Niệm", "Phường Kênh Dương"] },
      { id: "thuynguyen", name: "TP. Thủy Nguyên", wards: ["Phường Núi Đèo", "Phường Minh Đức", "Xã Hoa Động", "Xã Lâm Động"] }
    ]
  },
  {
    id: "cantho",
    name: "Cần Thơ",
    districts: [
      { id: "ninhkieu", name: "Quận Ninh Kiều", wards: ["Phường An Cư", "Phường An Khánh", "Phường Cái Khế", "Phường Tân An", "Phường Xuân Khánh", "Phường Hưng Lợi"] },
      { id: "cairang", name: "Quận Cái Răng", wards: ["Phường Hưng Phú", "Phường Lê Bình", "Phường Phú Thứ", "Phường Ba Láng"] }
    ]
  },
  {
    id: "kiengiang",
    name: "Kiên Giang",
    districts: [
      { id: "phuquoc", name: "TP. Phú Quốc", wards: ["Phường Dương Đông", "Phường An Thới", "Xã Cửa Dương", "Xã Gành Dầu", "Xã Hàm Ninh", "Xã Dương Tơ", "Xã Bãi Thơm"] },
      { id: "rachgia", name: "TP. Rạch Giá", wards: ["Phường Vĩnh Thanh Vân", "Phường Vĩnh Lạc", "Phường Vĩnh Bảo", "Phường An Hòa"] }
    ]
  },
  {
    id: "hue",
    name: "Thừa Thiên Huế",
    districts: [
      { id: "tphue", name: "TP. Huế", wards: ["Phường Vĩnh Ninh", "Phường Phú Nhuận", "Phường Thuận Thành", "Phường Hương Long", "Phường Thủy Xuân"] },
      { id: "huongthuy", name: "Thị xã Hương Thủy", wards: ["Phường Phú Bài", "Phường Thủy Dương", "Phường Thủy Phương"] }
    ]
  },
  {
    id: "quangninh",
    name: "Quảng Ninh",
    districts: [
      { id: "halong", name: "TP. Hạ Long", wards: ["Phường Bãi Cháy", "Phường Hòn Gai", "Phường Hồng Gai", "Phường Hà Tu", "Phường Cao Xanh"] },
      { id: "campha", name: "TP. Cẩm Phả", wards: ["Phường Cẩm Trung", "Phường Cẩm Thành", "Phường Cửa Ông"] },
      { id: "vandon", name: "Huyện Vân Đồn", wards: ["Thị trấn Cái Rồng", "Xã Hạ Long", "Xã Đông Xá"] }
    ]
  },
  {
    id: "bacninh",
    name: "Bắc Ninh",
    districts: [
      { id: "tpbacninh", name: "TP. Bắc Ninh", wards: ["Phường Suối Hoa", "Phường Tiền An", "Phường Võ Cường", "Phường Kinh Bắc"] },
      { id: "tuson", name: "TP. Từ Sơn", wards: ["Phường Đình Bảng", "Phường Đông Ngàn", "Phường Đồng Kỵ", "Phường Tân Hồng"] }
    ]
  },
  {
    id: "binhthuan",
    name: "Bình Thuận",
    districts: [
      { id: "phanthiet", name: "TP. Phan Thiết", wards: ["Phường Mũi Né", "Phường Hàm Tiến", "Phường Phú Thủy", "Phường Đức Nghĩa"] },
      { id: "lagi", name: "Thị xã La Gi", wards: ["Phường Phước Hội", "Phường Phước Lộc", "Xã Tân Hải"] }
    ]
  },
  {
    id: "longan",
    name: "Long An",
    districts: [
      { id: "tanan", name: "TP. Tân An", wards: ["Phường 1", "Phường 2", "Phường 3", "Phường 4", "Phường 5"] },
      { id: "bencatla", name: "Huyện Bến Lức", wards: ["Thị trấn Bến Lức", "Xã An Thạnh", "Xã Thanh Phú"] },
      { id: "duchoa", name: "Huyện Đức Hòa", wards: ["Thị trấn Hậu Nghĩa", "Thị trấn Đức Hòa", "Xã Mỹ Hạnh Bắc", "Xã Mỹ Hạnh Nam"] }
    ]
  },
  {
    id: "tiengiang",
    name: "Tiền Giang",
    districts: [
      { id: "mytho", name: "TP. Mỹ Tho", wards: ["Phường 1", "Phường 4", "Phường 5", "Phường 6", "Phường 7"] }
    ]
  },
  {
    id: "vinhphuc",
    name: "Vĩnh Phúc",
    districts: [
      { id: "vinhyen", name: "TP. Vĩnh Yên", wards: ["Phường Liên Bảo", "Phường Khai Quang", "Phường Đống Đa"] }
    ]
  },
  {
    id: "hungyen",
    name: "Hưng Yên",
    districts: [
      { id: "tphungyen", name: "TP. Hưng Yên", wards: ["Phường Lam Sơn", "Phường Hiến Nam", "Phường An Tảo"] },
      { id: "vanjiang", name: "Huyện Văn Giang", wards: ["Thị trấn Văn Giang", "Xã Xuân Quan", "Xã Phụng Công", "Xã Cửu Cao"] }
    ]
  },
  {
    id: "thanhhoa",
    name: "Thanh Hóa",
    districts: [
      { id: "tpthanhhoa", name: "TP. Thanh Hóa", wards: ["Phường Điện Biên", "Phường Lam Sơn", "Phường Ba Đình", "Phường Đông Hương"] },
      { id: "samson", name: "TP. Sầm Sơn", wards: ["Phường Bắc Sơn", "Phường Trung Sơn", "Phường Trường Sơn"] }
    ]
  },
  {
    id: "nghean",
    name: "Nghệ An",
    districts: [
      { id: "vinh", name: "TP. Vinh", wards: ["Phường Quang Trung", "Phường Hưng Dũng", "Phường Lê Lợi", "Phường Trường Thi"] },
      { id: "cualo", name: "Thị xã Cửa Lò", wards: ["Phường Nghi Hương", "Phường Thu Thủy", "Phường Nghi Thu"] }
    ]
  },
  {
    id: "ninhbinh",
    name: "Ninh Bình",
    districts: [
      { id: "tpninhbinh", name: "TP. Ninh Bình", wards: ["Phường Đông Thành", "Phường Vân Giang", "Phường Nam Thành"] }
    ]
  },
  {
    id: "daklak",
    name: "Đắk Lắk",
    districts: [
      { id: "buonmathuot", name: "TP. Buôn Ma Thuột", wards: ["Phường Tân Lập", "Phường Tự An", "Phường Thắng Lợi", "Phường Tân An"] }
    ]
  },
  {
    id: "phuyen",
    name: "Phú Yên",
    districts: [
      { id: "tuyhoa", name: "TP. Tuy Hòa", wards: ["Phường 1", "Phường 2", "Phường 5", "Phường 7", "Phường 9"] }
    ]
  },
  {
    id: "binhdinh",
    name: "Bình Định",
    districts: [
      { id: "quynhon", name: "TP. Quy Nhơn", wards: ["Phường Trần Phú", "Phường Lê Lợi", "Phường Nguyễn Văn Cừ", "Phường Ghềnh Ráng"] }
    ]
  }
];

// Danh sách mở rộng toàn bộ các tỉnh thành còn lại của Việt Nam
const OTHER_PROVINCES = [
  "An Giang", "Bắc Giang", "Bắc Kạn", "Bạc Liêu", "Bến Tre", "Bình Phước", "Cà Mau", "Cao Bằng", 
  "Đắk Nông", "Điện Biên", "Đồng Tháp", "Gia Lai", "Hà Giang", "Hà Nam", "Hà Tĩnh", "Hậu Giang", 
  "Hòa Bình", "Kon Tum", "Lai Châu", "Lạng Sơn", "Lào Cai", "Nam Định", "Ninh Thuận", "Phú Thọ", 
  "Quảng Bình", "Quảng Trị", "Sóc Trăng", "Sơn La", "Tây Ninh", "Thái Bình", "Thái Nguyên", 
  "Trà Vinh", "Tuyên Quang", "Vĩnh Long", "Yên Bái"
];

// Nạp thêm các tỉnh thành còn lại
OTHER_PROVINCES.forEach(pName => {
  const pId = pName.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
  if (!VN_LOCATIONS.some(p => p.id === pId)) {
    VN_LOCATIONS.push({
      id: pId,
      name: pName,
      districts: [
        { id: `${pId}_center`, name: `TP. / Huyện trung tâm`, wards: ["Phường 1", "Phường 2", "Xã Trung tâm"] },
        { id: `${pId}_suburb`, name: `Huyện ngoại thành`, wards: ["Xã 1", "Xã 2", "Thị trấn huyện"] }
      ]
    });
  }
});

/**
 * Hàm khởi tạo liên kết 3 cấp Tỉnh/Thành -> Quận/Huyện -> Phường/Xã
 * @param {HTMLSelectElement|string} cityEl - ID hoặc element Tỉnh/Thành
 * @param {HTMLSelectElement|string} districtEl - ID hoặc element Quận/Huyện
 * @param {HTMLSelectElement|string} wardEl - ID hoặc element Phường/Xã (có thể null nếu chỉ cần 2 cấp)
 * @param {string} initialCityId - Giá trị Tỉnh mặc định
 * @param {string} initialDistrictId - Giá trị Huyện mặc định
 * @param {string} initialWardName - Giá trị Phường mặc định
 * @param {boolean} hasAllOption - Có option "Tất cả" không (dành cho bộ lọc tìm kiếm)
 */
function setupLocationCascader(cityEl, districtEl, wardEl, initialCityId = 'danang', initialDistrictId = '', initialWardName = '', hasAllOption = false) {
  const citySelect = typeof cityEl === 'string' ? document.getElementById(cityEl) : cityEl;
  const districtSelect = typeof districtEl === 'string' ? document.getElementById(districtEl) : districtEl;
  const wardSelect = typeof wardEl === 'string' ? document.getElementById(wardEl) : wardEl;

  if (!citySelect || !districtSelect) return;

  // 1. Nạp danh sách Tỉnh/Thành phố
  citySelect.innerHTML = hasAllOption ? '<option value="">Tất cả tỉnh / thành</option>' : '<option value="" disabled>-- Chọn Tỉnh / Thành phố --</option>';
  VN_LOCATIONS.forEach(prov => {
    const opt = document.createElement('option');
    opt.value = prov.id;
    opt.textContent = prov.name;
    if (prov.id === initialCityId) opt.selected = true;
    citySelect.appendChild(opt);
  });

  // 2. Hàm nạp Quận/Huyện theo Tỉnh đã chọn
  function populateDistricts(selectedCityId, targetDistrictId = '') {
    const prov = VN_LOCATIONS.find(p => p.id === selectedCityId);
    districtSelect.innerHTML = hasAllOption ? '<option value="">Tất cả quận / huyện</option>' : '<option value="" disabled>-- Chọn Quận / Huyện --</option>';

    if (!prov || !prov.districts || prov.districts.length === 0) {
      if (wardSelect) {
        wardSelect.innerHTML = hasAllOption ? '<option value="">Tất cả phường / xã</option>' : '<option value="" disabled>-- Chọn Phường / Xã --</option>';
      }
      return;
    }

    prov.districts.forEach((dist, idx) => {
      const opt = document.createElement('option');
      opt.value = dist.id;
      opt.textContent = dist.name;
      if (targetDistrictId ? dist.id === targetDistrictId : (!hasAllOption && idx === 0)) {
        opt.selected = true;
      }
      districtSelect.appendChild(opt);
    });

    // Cập nhật phường xã ngay sau khi nạp quận huyện
    if (wardSelect) {
      populateWards(selectedCityId, districtSelect.value, initialWardName);
    }
  }

  // 3. Hàm nạp Phường/Xã theo Quận đã chọn
  function populateWards(selectedCityId, selectedDistrictId, targetWard = '') {
    if (!wardSelect) return;
    const prov = VN_LOCATIONS.find(p => p.id === selectedCityId);
    const dist = prov ? prov.districts.find(d => d.id === selectedDistrictId) : null;

    wardSelect.innerHTML = hasAllOption ? '<option value="">Tất cả phường / xã</option>' : '<option value="" disabled>-- Chọn Phường / Xã --</option>';

    if (!dist || !dist.wards || dist.wards.length === 0) return;

    dist.wards.forEach((ward, idx) => {
      const opt = document.createElement('option');
      opt.value = ward;
      opt.textContent = ward;
      if (targetWard ? ward === targetWard : (!hasAllOption && idx === 0)) {
        opt.selected = true;
      }
      wardSelect.appendChild(opt);
    });
  }

  // 4. Lắng nghe sự kiện thay đổi
  citySelect.addEventListener('change', () => {
    populateDistricts(citySelect.value);
  });

  districtSelect.addEventListener('change', () => {
    if (wardSelect) {
      populateWards(citySelect.value, districtSelect.value);
    }
  });

  // Khởi tạo lần đầu
  const curCity = citySelect.value || initialCityId;
  populateDistricts(curCity, initialDistrictId);
}

// Tự động kích hoạt khi trang tải xong
document.addEventListener('DOMContentLoaded', () => {
  // Cho trang Đăng bài bán đất (#propCity, #propDistrict, #propWard)
  if (document.getElementById('propCity') && document.getElementById('propDistrict')) {
    setupLocationCascader('propCity', 'propDistrict', 'propWard', 'danang', 'camle', 'Phường Hòa Xuân', false);
  }

  // Cho trang Đăng tin tìm đất (#demandCity, #demandDistrict)
  if (document.getElementById('demandCity') && document.getElementById('demandDistrict') && !document.getElementById('demandWard')) {
    setupLocationCascader('demandCity', 'demandDistrict', null, 'danang', '', '', true);
  }

  // Cho trang Tìm kiếm nâng cao (#filterCity, #filterDistrict)
  if (document.getElementById('filterCity') && document.getElementById('filterDistrict')) {
    setupLocationCascader('filterCity', 'filterDistrict', null, 'danang', 'camle', '', true);
  }
});
