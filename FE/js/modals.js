/**
 * LANDVISTA - REUSABLE POPUPS & MODALS SYSTEM
 * Dynamically injects and manages all Figma modal dialogs
 */

const modalsHTML = `
  <!-- ================= 1. MODAL ĐẶT LỊCH XEM BĐS (#737:69) ================= -->
  <div id="modalSchedule" class="lv-modal-backdrop" onclick="handleBackdropClick(event, 'modalSchedule')">
    <div class="lv-modal-card">
      <div class="lv-modal-header">
        <div>
          <h2 class="lv-modal-title">Đặt lịch xem bất động sản</h2>
          <p class="lv-modal-sub">Chọn thời gian và địa điểm phù hợp để gặp chủ bài hoặc môi giới.</p>
        </div>
        <button type="button" class="lv-modal-close-btn" onclick="closeModal('modalSchedule')">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>
      <form onsubmit="handleScheduleSubmit(event)" class="lv-modal-body">
        <div class="form-grid-2" style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
          <div class="modal-form-group">
            <label class="modal-label">Ngày gặp mặt</label>
            <input type="date" class="modal-input" required>
          </div>
          <div class="modal-form-group">
            <label class="modal-label">Giờ hẹn</label>
            <input type="time" class="modal-input" required>
          </div>
        </div>
        <div class="modal-form-group">
          <label class="modal-label">Địa điểm hẹn gặp</label>
          <input type="text" class="modal-input" placeholder="Ví dụ: Tại vị trí lô đất (Hòa Xuân) hoặc quán cà phê gần đó" required>
        </div>
        <div class="modal-form-group">
          <label class="modal-label">Số điện thoại liên hệ của bạn</label>
          <input type="tel" class="modal-input" placeholder="0905 xxx xxx" required>
        </div>
        <div class="modal-form-group">
          <label class="modal-label">Ghi chú cho người bán</label>
          <textarea class="modal-textarea" placeholder="Nêu rõ nội dung bạn quan tâm (xem sổ đỏ thực tế, khảo sát vị trí...)"></textarea>
        </div>
        <div class="lv-modal-footer" style="padding: 16px 0 0; margin-top: 8px;">
          <button type="button" class="btn-modal-cancel" onclick="closeModal('modalSchedule')">Hủy bỏ</button>
          <button type="submit" class="btn-modal-primary">Xác nhận đặt lịch</button>
        </div>
      </form>
    </div>
  </div>

  <!-- ================= 2. MODAL SỬA HỒ SƠ (#744:7 & #750:251) ================= -->
  <div id="modalEditProfile" class="lv-modal-backdrop" onclick="handleBackdropClick(event, 'modalEditProfile')">
    <div class="lv-modal-card">
      <div class="lv-modal-header">
        <div>
          <h2 class="lv-modal-title">Sửa hồ sơ</h2>
          <p class="lv-modal-sub">Cập nhật tên tài khoản và thông tin đại diện của bạn.</p>
        </div>
        <button type="button" class="lv-modal-close-btn" onclick="closeModal('modalEditProfile')">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>
      <form onsubmit="handleEditProfileSubmit(event)" class="lv-modal-body">
        <div style="display: flex; align-items: center; gap: 18px; padding-bottom: 12px; border-bottom: 1px solid #f1f5f9;">
          <img id="editProfileAvatarPreview" src="pictures/profile/user-avatar.png" alt="Avatar" style="width: 64px; height: 64px; border-radius: 50%; object-fit: cover; border: 2px solid #10b981;">
          <div>
            <div style="font-size: 14px; font-weight: 600; margin-bottom: 4px;">Ảnh đại diện</div>
            <input type="file" id="editProfileAvatarFile" accept="image/*" style="display:none;" onchange="if(this.files&&this.files[0]){const p=document.getElementById('editProfileAvatarPreview');if(p)p.src=URL.createObjectURL(this.files[0]);}">
            <button type="button" class="btn-modal-cancel" style="padding: 6px 14px; font-size: 12.5px;" onclick="document.getElementById('editProfileAvatarFile')?.click()">Thay ảnh</button>
          </div>
        </div>
        <div class="modal-form-group" style="margin-top: 14px;">
          <label class="modal-label">Họ và tên</label>
          <input type="text" class="modal-input" id="editProfileName" value="Nguyễn Minh Anh" required>
        </div>
        <div class="modal-form-group">
          <label class="modal-label">Email tài khoản</label>
          <input type="email" class="modal-input" id="editProfileEmail" value="minhanh.nguyen@gmail.com" required>
        </div>
        <div class="modal-form-group">
          <label class="modal-label">Số điện thoại</label>
          <input type="tel" class="modal-input" id="editProfilePhone" value="0901 234 567" required>
        </div>
        <div class="modal-form-group">
          <label class="modal-label">Giới thiệu bản thân (Bio)</label>
          <textarea class="modal-textarea" id="editProfileBio">Chuyên tư vấn và môi giới bất động sản khu vực Hòa Xuân, Ngũ Hành Sơn, Đà Nẵng.</textarea>
        </div>
        <div class="lv-modal-footer" style="padding: 16px 0 0;">
          <button type="button" class="btn-modal-cancel" onclick="closeModal('modalEditProfile')">Hủy</button>
          <button type="submit" class="btn-modal-primary">Lưu thay đổi</button>
        </div>
      </form>
    </div>
  </div>

  <!-- ================= 3. MODAL TẠO ĐÁNH GIÁ (#752:6) ================= -->
  <div id="modalCreateReview" class="lv-modal-backdrop" onclick="handleBackdropClick(event, 'modalCreateReview')">
    <div class="lv-modal-card">
      <div class="lv-modal-header">
        <div>
          <h2 class="lv-modal-title">Đánh giá của bạn</h2>
          <p class="lv-modal-sub">Chia sẻ cảm nhận về mức độ hài lòng khi làm việc cùng người bán này.</p>
        </div>
        <button type="button" class="lv-modal-close-btn" onclick="closeModal('modalCreateReview')">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>
      <form onsubmit="handleCreateReviewSubmit(event)" class="lv-modal-body">
        <div class="modal-form-group" style="text-align: center;">
          <label class="modal-label">Mức độ hài lòng</label>
          <div class="star-rating-box" id="starRatingContainer">
            <button type="button" class="star-btn" data-val="1" onclick="setRating(1)"><svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg></button>
            <button type="button" class="star-btn" data-val="2" onclick="setRating(2)"><svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg></button>
            <button type="button" class="star-btn" data-val="3" onclick="setRating(3)"><svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg></button>
            <button type="button" class="star-btn" data-val="4" onclick="setRating(4)"><svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg></button>
            <button type="button" class="star-btn active" data-val="5" onclick="setRating(5)"><svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg></button>
          </div>
        </div>
        <div class="modal-form-group">
          <label class="modal-label">Nhận xét chi tiết</label>
          <textarea class="modal-textarea" placeholder="Chia sẻ thêm về tính chuyên nghiệp, độ chính xác thông tin pháp lý, thái độ tư vấn..." required></textarea>
        </div>
        <div class="lv-modal-footer" style="padding: 16px 0 0;">
          <button type="button" class="btn-modal-cancel" onclick="closeModal('modalCreateReview')">Hủy</button>
          <button type="submit" class="btn-modal-primary">Gửi đánh giá</button>
        </div>
      </form>
    </div>
  </div>

  <!-- ================= 4. MODAL PHẢN HỒI ĐÁNH GIÁ (#742:11) ================= -->
  <div id="modalReplyReview" class="lv-modal-backdrop" onclick="handleBackdropClick(event, 'modalReplyReview')">
    <div class="lv-modal-card">
      <div class="lv-modal-header">
        <div>
          <h2 class="lv-modal-title">Phản hồi đánh giá</h2>
          <p class="lv-modal-sub">Gửi câu trả lời lịch sự tới đánh giá của khách hàng.</p>
        </div>
        <button type="button" class="lv-modal-close-btn" onclick="closeModal('modalReplyReview')">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>
      <form onsubmit="handleReplyReviewSubmit(event)" class="lv-modal-body">
        <div style="background: #f8fafc; border-left: 3px solid #10b981; padding: 12px 16px; border-radius: 6px; font-size: 13px; color: #475569; font-style: italic;" id="quotedReviewText">
          "Thái độ ổn, làm việc nhanh chóng. Tuy nhiên chưa tới đúng lịch hẹn"
        </div>
        <div class="modal-form-group">
          <label class="modal-label">Nội dung phản hồi của bạn</label>
          <textarea class="modal-textarea" placeholder="Cảm ơn bạn đã đóng góp ý kiến. Chúng tôi sẽ rút kinh nghiệm..." required></textarea>
        </div>
        <div class="lv-modal-footer" style="padding: 16px 0 0;">
          <button type="button" class="btn-modal-cancel" onclick="closeModal('modalReplyReview')">Hủy</button>
          <button type="submit" class="btn-modal-primary">Gửi phản hồi</button>
        </div>
      </form>
    </div>
  </div>

  <!-- ================= 5. DIALOG CẢNH BÁO ĐÁNH GIÁ (#752:61) ================= -->
  <div id="modalReviewWarning" class="lv-modal-backdrop" onclick="handleBackdropClick(event, 'modalReviewWarning')">
    <div class="lv-modal-card" style="max-width: 440px; text-align: center;">
      <div class="lv-modal-body" style="padding: 32px 28px 20px;">
        <div class="alert-icon-wrap amber">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
        </div>
        <h3 style="margin: 0 0 10px; font-size: 18px; font-weight: 700; color: #0f172a;">Chưa đủ điều kiện đánh giá</h3>
        <p class="alert-dialog-text">Bạn cần có ít nhất một lần xác nhận gặp mặt để có thể đánh giá người dùng này!</p>
      </div>
      <div class="lv-modal-footer" style="justify-content: center; padding: 16px 28px 24px; border: none;">
        <button type="button" class="btn-modal-primary" style="padding: 10px 32px;" onclick="closeModal('modalReviewWarning')">Đã hiểu</button>
      </div>
    </div>
  </div>

  <!-- ================= 6. DIALOG XÁC NHẬN XÓA BÀI ĐĂNG (#757:342) ================= -->
  <div id="modalDeleteListing" class="lv-modal-backdrop" onclick="handleBackdropClick(event, 'modalDeleteListing')">
    <div class="lv-modal-card" style="max-width: 440px; text-align: center;">
      <div class="lv-modal-body" style="padding: 32px 28px 20px;">
        <div class="alert-icon-wrap red">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 6h18"></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
        </div>
        <h3 style="margin: 0 0 10px; font-size: 18px; font-weight: 700; color: #0f172a;">Cảnh báo xóa bài đăng</h3>
        <p class="alert-dialog-text">Bài đăng sẽ bị xóa vĩnh viễn và không thể khôi phục! Bạn có chắc chắn muốn xóa?</p>
      </div>
      <div class="lv-modal-footer" style="justify-content: center; padding: 16px 28px 24px; border: none; gap: 14px;">
        <button type="button" class="btn-modal-cancel" onclick="closeModal('modalDeleteListing')">Hủy bỏ</button>
        <button type="button" class="btn-modal-danger" onclick="confirmDeleteListing()">Xác nhận xóa</button>
      </div>
    </div>
  </div>

  <!-- ================= 7. DIALOG XÁC NHẬN ĐĂNG XUẤT (#750:197) ================= -->
  <div id="modalLogout" class="lv-modal-backdrop" onclick="handleBackdropClick(event, 'modalLogout')">
    <div class="lv-modal-card" style="max-width: 460px;">
      <div class="lv-modal-header">
        <h2 class="lv-modal-title">Xác nhận đăng xuất</h2>
        <button type="button" class="lv-modal-close-btn" onclick="closeModal('modalLogout')">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>
      <div class="lv-modal-body">
        <div style="display: flex; align-items: center; gap: 14px; padding: 12px 16px; background: #f8fafc; border-radius: 10px; border: 1px solid #e2e8f0; margin-bottom: 12px;">
          <img src="pictures/profile/user-avatar.png" alt="Avatar" style="width: 44px; height: 44px; border-radius: 50%; object-fit: cover;">
          <div>
            <div style="font-size: 14px; font-weight: 600; color: #0f172a;" id="logoutModalUserName">Người dùng LandVista</div>
            <div style="font-size: 12.5px; color: #64748b;" id="logoutModalUserEmail">user@landvista.com</div>
          </div>
        </div>
        <p id="logoutModalMessage" style="margin: 0; font-size: 14px; color: #475569; line-height: 1.5;">Bạn đang ở trong trang hồ sơ cá nhân. Bạn muốn đổi tài khoản hay đăng xuất hoàn toàn khỏi thiết bị này?</p>
      </div>
      <div class="lv-modal-footer" style="display:flex; justify-content:flex-end; gap:10px;">
        <button type="button" class="btn-modal-cancel" onclick="closeModal('modalLogout')">Ở lại</button>
        <button type="button" class="btn-modal-cancel" style="background:#f1f5f9; color:#0f172a; font-weight:600;" onclick="switchAccount()">Đổi tài khoản</button>
        <button type="button" class="btn-modal-danger" onclick="confirmLogout()">Đăng xuất</button>
      </div>
    </div>
  </div>

  <!-- ================= 8. POPUP CHUÔNG THÔNG BÁO THỜI GIAN THỰC (#726:305) ================= -->
  <div id="notifDropdownPopup" class="notif-dropdown-card">
    <div class="notif-arrow"></div>
    <div class="notif-head" style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #f1f5f9; padding-bottom:8px;">
      <h4 style="margin:0; font-size:15px; font-weight:700;">Thông báo hệ thống</h4>
      <button type="button" onclick="markAllNotificationsAsRead()" style="background:none; border:none; color:#10b981; font-size:12px; font-weight:600; cursor:pointer;">Đã đọc tất cả</button>
    </div>
    <div id="notifListContainer" style="max-height: 320px; overflow-y: auto;">
      <!-- Dynamically generated notifications -->
    </div>
    <div style="padding: 8px 16px; text-align: center; background: #f8fafc; border-top: 1px solid #f1f5f9;">
      <a href="profile.html" style="font-size: 12px; color: #10b981; font-weight: 600; text-decoration: none;">Xem tất cả lịch hẹn & thông báo trong hồ sơ &rarr;</a>
    </div>
    <div class="notif-dropdown-footer" style="padding: 10px 14px; background: #fff; border-top: 1px solid #e2e8f0; display: flex; flex-direction: column; gap: 6px;">


    </div>
  </div>

  <!-- ================= 9. MODAL XEM CHI TIẾT LỊCH HẸN ================= -->
  <div id="modalAppointmentDetail" class="lv-modal-backdrop" onclick="handleBackdropClick(event, 'modalAppointmentDetail')">
    <div class="lv-modal-card" style="max-width: 520px;">
      <div class="lv-modal-header">
        <div>
          <h2 class="lv-modal-title">Chi tiết lịch hẹn</h2>
          <p class="lv-modal-sub">Thông tin địa điểm khảo sát và trao đổi bất động sản.</p>
        </div>
        <button type="button" class="lv-modal-close-btn" onclick="closeModal('modalAppointmentDetail')">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>
      <div class="lv-modal-body" style="padding: 20px 28px;">
        <div style="background:#f8fafc; border-radius:12px; padding:16px; border:1px solid #e2e8f0; margin-bottom:16px;">
          <div style="font-size:12px; font-weight:700; color:#10b981; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:4px;" id="appDetailStatusBadge">SẮP DIỄN RA</div>
          <h3 style="margin:0 0 8px; font-size:16px; font-weight:700; color:#0f172a;" id="appDetailPropertyName">Xem căn hộ The River Thủ Thiêm</h3>
          <div style="font-size:13.5px; color:#475569;" id="appDetailPartner">Với: <strong>Chị Mai Phương</strong> • Môi giới xác thực</div>
        </div>
        <div style="display:flex; flex-direction:column; gap:12px; font-size:13.5px; color:#334155;">
          <div style="display:flex; align-items:center; gap:10px;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span id="appDetailTime">Thời gian: <strong>09:30 – 10:30 · Ngày 03/10/2026</strong></span>
          </div>
          <div style="display:flex; align-items:flex-start; gap:10px;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2" style="margin-top:2px;"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
            <span id="appDetailLocation">Địa điểm: <strong>Cổng dự án Block B2, Khu đô thị Thủ Thiêm, TP. Thủ Đức</strong></span>
          </div>
          <div style="display:flex; align-items:center; gap:10px;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
            <span id="appDetailPhone">Số điện thoại liên hệ: <strong>0902 888 999</strong></span>
          </div>
          <div style="background:#fff7ed; border-left:3px solid #f97316; padding:10px 14px; border-radius:6px; font-size:13px; color:#9a3412;" id="appDetailNote">
            Ghi chú: Khách cần khảo sát thực tế vị trí và kiểm tra sổ hồng gốc.
          </div>
        </div>
      </div>
      <div class="lv-modal-footer">
        <button type="button" class="btn-modal-cancel" onclick="closeModal('modalAppointmentDetail')">Đóng</button>
        <button type="button" class="btn-modal-primary" onclick="LVFeedback.notify('Nhắc hẹn hiện là thao tác minh họa, chưa xác nhận gửi thông báo từ máy chủ.', 'info'); closeModal('modalAppointmentDetail')">Nhắc nhở cuộc hẹn</button>
      </div>
    </div>
  </div>

  <!-- ================= 10. POPUP MENU TÀI KHOẢN NGƯỜI DÙNG (FIGMA STYLE) ================= -->
  <div id="userDropdownPopup" class="user-dropdown-card">
    <div class="user-dropdown-header">
      <img id="userDropdownAvatar" src="pictures/profile/user-avatar.png" alt="Avatar" class="user-dropdown-avatar">
      <div class="user-dropdown-meta">
        <div id="userDropdownName" class="user-dropdown-name">Quản Trị Viên Hệ Thống</div>
        <div id="userDropdownEmail" class="user-dropdown-email">admin@landvista.com</div>
        <span id="userDropdownRole" class="user-dropdown-role-badge">👑 Quản trị viên</span>
      </div>
    </div>
    <div class="user-dropdown-divider"></div>
    <div class="user-dropdown-menu">
      <a href="index.html" class="user-dropdown-item">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
        <span>Trang chủ LandVista</span>
      </a>
      <a href="profile.html" id="userDropdownProfileLink" class="user-dropdown-item">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
        <span>Hồ sơ của tôi</span>
      </a>
      <a href="upgrade-account.html" id="userDropdownWalletLink" class="user-dropdown-item" style="display:none;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M16 12h5"/><circle cx="16" cy="12" r="1"/></svg>
        <span>Ví &amp; Nâng cấp tài khoản</span>
      </a>
      <a href="admin.html" id="userDropdownAdminLink" class="user-dropdown-item">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
        <span>Không gian quản trị</span>
      </a>
    </div>
    <div class="user-dropdown-divider"></div>
    <div class="user-dropdown-footer">
      <button type="button" class="user-dropdown-logout-btn" onclick="openLogoutModal()">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
          <polyline points="16 17 21 12 16 7"></polyline>
          <line x1="21" y1="12" x2="9" y2="12"></line>
        </svg>
        <span>Đăng xuất</span>
      </button>
    </div>
  </div>
`;

// Initialize modals on load
document.addEventListener('DOMContentLoaded', () => {
  let container = document.getElementById('modalContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'modalContainer';
    document.body.appendChild(container);
  }
  container.innerHTML = modalsHTML;
  if (typeof updateHeaderAvatar === 'function') updateHeaderAvatar();

  initDefaultNotifications();
  syncHeaderGlobalUI();
});

// Seed default notifications if none exist
function initDefaultNotifications() {
  const current = localStorage.getItem('landvista_notifications');
  if (!current) {
    const defaults = [
      {
        id: 'notif_welcome',
        type: 'SYSTEM',
        title: 'Chào mừng bạn đến với LandVista',
        message: 'Khám phá hàng nghìn cơ hội bất động sản minh bạch và kết nối nhanh chóng.',
        time: 'Hôm nay',
        unread: false
      }
    ];
    localStorage.setItem('landvista_notifications', JSON.stringify(defaults));
  }
}

// Modal Open / Close Functions
function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('active');
}

function handleBackdropClick(e, id) {
  if (e.target && e.target.id === id) {
    closeModal(id);
  }
}

// Global modal triggers
function openPostPropertyModal() {
  const kyc = localStorage.getItem('sellerKycStatus') || (localStorage.getItem('isSeller') === 'true' ? 'APPROVED' : 'NONE');
  if (kyc === 'APPROVED' || kyc === 'VERIFIED') {
    window.location.href = 'post-property.html';
  } else if (kyc === 'PENDING') {
    LVFeedback.notify('Hồ sơ xác thực người bán của bạn đang được Ban quản trị (Admin) xét duyệt. Bạn sẽ có thể đăng bài ngay khi có thông báo được phê duyệt!', 'warning');
  } else {
    sessionStorage.setItem('landvista_return_url', window.location.href);
    window.location.href = 'seller-verification.html';
  }
}

function openPostDemandModal() {
  window.location.href = 'post-demand.html';
}

function openScheduleModal() {
  openModal('modalSchedule');
}

function openEditProfileModal() {
  let user = {};
  try {
    user = (typeof getAuthUser === 'function' ? getAuthUser() : null) || JSON.parse(localStorage.getItem('landvista_currentUser') || '{}');
  } catch (e) {
    user = {};
  }
  const nameEl = document.getElementById('editProfileName');
  const emailEl = document.getElementById('editProfileEmail');
  const phoneEl = document.getElementById('editProfilePhone');
  if (nameEl && user.name) nameEl.value = user.name;
  if (emailEl && user.email) emailEl.value = user.email;
  if (phoneEl && user.phone) phoneEl.value = user.phone;
  openModal('modalEditProfile');
}

function openCreateReviewModal() {
  openModal('modalCreateReview');
}

function openReplyReviewModal(quote) {
  if (quote) {
    const qEl = document.getElementById('quotedReviewText');
    if (qEl) qEl.textContent = `"${quote}"`;
  }
  openModal('modalReplyReview');
}

function openReviewWarningModal() {
  openModal('modalReviewWarning');
}

async function simulateAcceptContactAndReview() {
  localStorage.setItem('contact_accepted_another_user', 'true');
  localStorage.setItem('has_accepted_appointment', 'true');
  closeModal('modalReviewWarning');
  await LVFeedback.notify('Đã mở giao diện đánh giá mẫu.', 'info');
  openModal('modalCreateReview');
}

let listingToDelete = null;
function openDeleteListingModal(id) {
  listingToDelete = id;
  openModal('modalDeleteListing');
}

async function confirmDeleteListing() {
  closeModal('modalDeleteListing');
  await LVFeedback.notify('Đã đóng giao diện xóa bài đăng mẫu. Chưa xác nhận xóa dữ liệu từ máy chủ.', 'info');
  window.location.href = 'index.html';
}

function openLogoutModal() {
  let user = {};
  try {
    user = (typeof getAuthUser === 'function' ? getAuthUser() : null) || JSON.parse(localStorage.getItem('landvista_currentUser') || '{}');
  } catch (e) {
    user = {};
  }
  const uName = document.getElementById('logoutModalUserName');
  const uEmail = document.getElementById('logoutModalUserEmail');
  const uAvatar = document.querySelector('#modalLogout img');
  const message = document.getElementById('logoutModalMessage');
  if (uName) uName.textContent = user.name || 'Người dùng LandVista';
  if (uEmail) uEmail.textContent = user.email || 'user@landvista.com';
  if (uAvatar) {
    uAvatar.src = accountAvatarUrl(user);
    uAvatar.alt = user.name || 'Ảnh đại diện';
  }
  if (message) {
    const pageName = document.body.classList.contains('admin-body') ? 'quản trị viên' : 'hồ sơ cá nhân';
    message.textContent = `Bạn đang ở trong trang ${pageName}. Bạn muốn đổi tài khoản hay đăng xuất hoàn toàn khỏi thiết bị này?`;
  }
  const dropdown = document.getElementById('userDropdownPopup');
  if (dropdown) dropdown.classList.remove('active');
  openModal('modalLogout');
}

function switchAccount() {
  closeModal('modalLogout');
  if (typeof logoutUser === 'function') {
    logoutUser();
  } else {
    localStorage.removeItem('landvista_currentUser');
    sessionStorage.removeItem('landvista_return_url');
  }
  window.location.href = 'login.html';
}

function confirmLogout() {
  closeModal('modalLogout');
  if (typeof logoutUser === 'function') {
    logoutUser();
  } else {
    localStorage.removeItem('landvista_currentUser');
    sessionStorage.removeItem('landvista_return_url');
    window.location.href = 'index.html';
  }
}

// Appointment detail viewer
function openAppointmentDetail(type) {
  const title = document.getElementById('appDetailPropertyName');
  const partner = document.getElementById('appDetailPartner');
  const time = document.getElementById('appDetailTime');
  const location = document.getElementById('appDetailLocation');
  const note = document.getElementById('appDetailNote');
  const badge = document.getElementById('appDetailStatusBadge');

  if (type === 2) {
    if (badge) badge.textContent = 'ĐÃ XÁC NHẬN';
    if (title) title.textContent = 'Xem căn Villa ven sông';
    if (partner) partner.innerHTML = 'Với: <strong>Anh Đức Long</strong> • Chủ nhà';
    if (time) time.innerHTML = 'Thời gian: <strong>15:00 – 15:45 · Ngày 06/10/2026</strong>';
    if (location) location.innerHTML = 'Hình thức: <strong>Trực tuyến qua Google Meet</strong>';
    if (note) note.textContent = 'Ghi chú: Trao đổi sơ bộ bản vẽ kiến trúc và điều khoản cọc.';
  } else {
    if (badge) badge.textContent = 'SẮP DIỄN RA';
    if (title) title.textContent = 'Xem căn hộ The River Thủ Thiêm';
    if (partner) partner.innerHTML = 'Với: <strong>Chị Mai Phương</strong> • Môi giới xác thực';
    if (time) time.innerHTML = 'Thời gian: <strong>09:30 – 10:30 · Ngày 03/10/2026</strong>';
    if (location) location.innerHTML = 'Địa điểm: <strong>Cổng dự án Block B2, KĐT Thủ Thiêm, TP. Thủ Đức</strong>';
    if (note) note.textContent = 'Ghi chú: Khách cần khảo sát thực tế vị trí và kiểm tra sổ hồng gốc.';
  }

  openModal('modalAppointmentDetail');
}

// User Avatar Dropdown Menu logic (Figma Style)
function toggleUserMenu(event) {
  if (event) {
    event.stopPropagation();
    event.preventDefault();
  }

  // Nếu chưa đăng nhập, chuyển tới trang đăng nhập
  const isLogged = typeof isAuthenticated === 'function' ? isAuthenticated() : !!localStorage.getItem('landvista_currentUser');
  if (!isLogged) {
    if (typeof requireAuth === 'function') {
      requireAuth();
    } else {
      window.location.href = 'login.html';
    }
    return;
  }

  const dropdown = document.getElementById('userDropdownPopup');
  if (!dropdown) return;

  const notif = document.getElementById('notifDropdownPopup');
  if (notif) notif.classList.remove('active');

  const willOpen = !dropdown.classList.contains('active');
  dropdown.classList.toggle('active');

  if (willOpen) {
    let user = {};
    try {
      user = (typeof getAuthUser === 'function' ? getAuthUser() : null) || JSON.parse(localStorage.getItem('landvista_currentUser') || '{}');
    } catch (e) {
      user = {};
    }

    const uAvatar = document.getElementById('userDropdownAvatar');
    const uName = document.getElementById('userDropdownName');
    const uEmail = document.getElementById('userDropdownEmail');
    const uRole = document.getElementById('userDropdownRole');
    const adminLink = document.getElementById('userDropdownAdminLink');

    if (uAvatar) {
      uAvatar.src = accountAvatarUrl(user);
    }
    if (uName) {
      uName.textContent = user.name || (user.email ? user.email.split('@')[0] : 'Quản trị viên');
    }
    if (uEmail) {
      uEmail.textContent = user.email || 'admin@landvista.com';
    }

    if (uRole) {
      if (user.role === 'ADMIN') {
        uRole.textContent = '👑 Quản trị viên';
        uRole.style.background = '#fef3c7';
        uRole.style.color = '#92400e';
        uRole.style.borderColor = '#fde68a';
      } else if (user.role === 'SELLER') {
        uRole.textContent = '🏡 Người bán đã duyệt';
        uRole.style.background = '#ecfdf5';
        uRole.style.color = '#059669';
        uRole.style.borderColor = '#a7f3d0';
      } else {
        uRole.textContent = '👤 Khách hàng';
        uRole.style.background = '#eff6ff';
        uRole.style.color = '#2563eb';
        uRole.style.borderColor = '#bfdbfe';
      }
    }

    if (adminLink) {
      adminLink.style.display = (user.role === 'ADMIN') ? 'flex' : 'none';
    }
    const walletLink = document.getElementById('userDropdownWalletLink');
    if (walletLink) walletLink.style.display = user.role === 'ADMIN' ? 'none' : 'flex';

    // Neo vị trí dropdown vào avatar button
    const triggerBtn = (event && event.currentTarget && event.currentTarget.getBoundingClientRect)
      ? event.currentTarget
      : document.querySelector('.header-user-btn, .user-avatar-btn, #btnAdminUserMenu');

    if (triggerBtn) {
      const rect = triggerBtn.getBoundingClientRect();
      dropdown.style.position = 'fixed';
      dropdown.style.top = `${rect.bottom + 8}px`;
      const rightOffset = window.innerWidth - rect.right;
      dropdown.style.right = `${Math.max(16, rightOffset)}px`;
      dropdown.style.left = 'auto';
    }
  }
}

// Notification Popup logic
function toggleNotificationPopup(event) {
  if (event) {
    event.stopPropagation();
    event.preventDefault();
  }
  const notif = document.getElementById('notifDropdownPopup');
  if (notif) {
    const willOpen = !notif.classList.contains('active');
    notif.classList.toggle('active');
    if (willOpen) {
      // Tự động neo vị trí fixed theo đúng tọa độ nút chuông trên màn hình
      const bell = (event?.currentTarget && event.currentTarget.getBoundingClientRect) 
        ? event.currentTarget 
        : document.querySelector('#btnNotificationBell, .btn-header-icon[title="Thông báo"], #btnNotification');
      if (bell) {
        const rect = bell.getBoundingClientRect();
        notif.style.position = 'fixed';
        notif.style.top = `${rect.bottom + 10}px`;
        const rightOffset = window.innerWidth - rect.right - 14;
        notif.style.right = `${Math.max(16, rightOffset)}px`;
      }
      renderNotificationsList();
    }
  }
}

function renderNotificationsList() {
  const container = document.getElementById('notifListContainer');
  if (!container) return;

  let notifications = [];
  try {
    notifications = JSON.parse(localStorage.getItem('landvista_notifications') || '[]');
  } catch (e) {
    notifications = [];
  }

  if (notifications.length === 0) {
    container.innerHTML = `
      <div style="padding: 24px 16px; text-align: center; color: #64748b; font-size: 13px;">
        Không có thông báo mới nào.
      </div>
    `;
    return;
  }

  const esc = typeof window.lvEscapeHtml === 'function'
    ? window.lvEscapeHtml
    : (v => String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])));

  container.innerHTML = notifications.map(n => {
    if (n.type === 'APPOINTMENT') {
      const initials = esc(n.senderInitials || 'HM');
      const safeId = esc(n.id || '');
      return `
        <div class="notif-appointment-card" style="padding: 14px 16px; border-bottom: 1px solid #e2e8f0; background: ${n.unread ? '#f0fdf4' : '#fff'};">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom: 8px;">
            <div style="display:flex; align-items:center; gap: 10px;">
              <div style="width: 36px; height: 36px; border-radius: 50%; background: #059669; color: #fff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                ${initials}
              </div>
              <div>
                <div style="font-size: 13px; font-weight: 700; color: #0f172a;">${esc(n.senderName || 'Người mua')}</div>
                <div style="font-size: 11px; color: #94a3b8;">${esc(n.time || 'Vừa xong')}</div>
              </div>
            </div>
            <span style="font-size: 11px; font-weight: 600; color: #059669; background: #ecfdf5; padding: 2px 8px; border-radius: 999px;">Lịch hẹn mới</span>
          </div>

          <div style="font-size: 12px; font-weight: 600; color: #334155; margin-bottom: 4px;">
            ${esc(n.subtitle || 'Người mua muốn hẹn lịch xem bất động sản')}
          </div>

          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; margin-bottom: 10px; font-size: 12px; color: #475569;">
            <div style="font-weight: 700; color: #0f172a; margin-bottom: 4px;">
              Xem ${esc(n.propertyTitle || 'bất động sản')}
            </div>
            <div style="display:flex; align-items:center; gap: 6px; color: #64748b;">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              <span>${esc(n.appointmentTime || 'Thời gian hẹn')}</span>
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center;">
            <button type="button" onclick="openAppointmentDetail(1)" style="background:none; border:none; color:#059669; font-size:12px; font-weight:600; cursor:pointer; padding:0;">
              Xem chi tiết
            </button>
            <div style="display:flex; gap: 8px;">
              ${n.status === 'CONFIRMED' ? `
                <span style="color:#059669; font-weight:700; font-size:12px;">✓ Đã chấp nhận</span>
              ` : n.status === 'REJECTED' ? `
                <span style="color:#ef4444; font-weight:600; font-size:12px;">✕ Đã từ chối</span>
              ` : `
                <button type="button" onclick="handleAcceptAppointmentFromNotif('${safeId}')" style="background:#059669; color:#fff; border:none; padding:5px 12px; border-radius:6px; font-size:12px; font-weight:600; cursor:pointer;">
                  Chấp nhận
                </button>
                <button type="button" onclick="handleRejectAppointmentFromNotif('${safeId}')" style="background:#f1f5f9; color:#64748b; border:1px solid #cbd5e1; padding:5px 12px; border-radius:6px; font-size:12px; font-weight:600; cursor:pointer;">
                  Từ chối
                </button>
              `}
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="notif-item ${n.unread ? 'unread' : ''}" style="padding: 12px 16px; border-bottom: 1px solid #f8fafc; display: flex; gap: 12px; align-items: flex-start; ${n.unread ? 'background: #f0fdf4;' : ''}">
        <div style="width: 32px; height: 32px; border-radius: 50%; background: ${n.type === 'KYC_APPROVED' ? '#10b981' : n.type === 'KYC_PENDING' ? '#f59e0b' : '#3b82f6'}; color: #fff; display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: 14px;">
          ${n.type === 'KYC_APPROVED' ? '✓' : n.type === 'KYC_PENDING' ? '⏳' : '🔔'}
        </div>
        <div class="notif-item-body" style="flex: 1;">
          <div class="notif-item-title" style="font-size: 13px; font-weight: 700; color: #0f172a; margin-bottom: 2px;">
            ${esc(n.title)}
          </div>
          <div class="notif-item-desc" style="font-size: 12px; color: #475569; line-height: 1.4;">
            ${esc(n.message || '')}
          </div>
          <div style="font-size: 11px; color: #94a3b8; margin-top: 4px;">
            ${esc(n.time || 'Vừa xong')}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function handleAcceptAppointmentFromNotif(notifId) {
  let list = [];
  try {
    list = JSON.parse(localStorage.getItem('landvista_notifications') || '[]');
  } catch (e) {
    list = [];
  }
  const notif = list.find(item => item.id === notifId);
  if (notif) {
    notif.status = 'CONFIRMED';
    notif.unread = false;
    localStorage.setItem('landvista_notifications', JSON.stringify(list));
    localStorage.setItem('has_accepted_appointment', 'true');
    localStorage.setItem('contact_accepted_another_user', 'true');
    LVFeedback.notify('Đã cập nhật trạng thái cuộc hẹn mẫu trên trình duyệt.', 'info');
    renderNotificationsList();
    syncHeaderGlobalUI();
  }
}

function handleRejectAppointmentFromNotif(notifId) {
  let list = [];
  try {
    list = JSON.parse(localStorage.getItem('landvista_notifications') || '[]');
  } catch (e) {
    list = [];
  }
  const notif = list.find(item => item.id === notifId);
  if (notif) {
    notif.status = 'REJECTED';
    notif.unread = false;
    localStorage.setItem('landvista_notifications', JSON.stringify(list));
    LVFeedback.notify('Đã từ chối cuộc hẹn mẫu trên trình duyệt.', 'info');
    renderNotificationsList();
    syncHeaderGlobalUI();
  }
}

function markAllNotificationsAsRead() {
  let notifications = [];
  try {
    notifications = JSON.parse(localStorage.getItem('landvista_notifications') || '[]');
  } catch (e) {
    notifications = [];
  }
  notifications = notifications.map(n => ({ ...n, unread: false }));
  localStorage.setItem('landvista_notifications', JSON.stringify(notifications));
  renderNotificationsList();
  syncHeaderGlobalUI();
}

document.addEventListener('click', (e) => {
  const notif = document.getElementById('notifDropdownPopup');
  const btn = document.querySelector('#btnNotificationBell, .btn-header-icon[title="Thông báo"], #btnNotification');
  if (notif && notif.classList.contains('active')) {
    if (!notif.contains(e.target) && (!btn || !btn.contains(e.target))) {
      notif.classList.remove('active');
    }
  }

  const userDropdown = document.getElementById('userDropdownPopup');
  const userBtn = e.target.closest('.header-user-btn, .user-avatar-btn, #btnAdminUserMenu');
  if (userDropdown && userDropdown.classList.contains('active')) {
    if (!userDropdown.contains(e.target) && !userBtn) {
      userDropdown.classList.remove('active');
    }
  }
});

// Global Header Synchronization for Seller Buttons & Notification Bell
function syncHeaderGlobalUI() {
  const isLogged = typeof isAuthenticated === 'function' ? isAuthenticated() : !!localStorage.getItem('landvista_currentUser');
  const kycStatus = localStorage.getItem('sellerKycStatus') || (localStorage.getItem('isSeller') === 'true' ? 'APPROVED' : 'NONE');

  // 1. Sync Seller Button (CHỈ áp dụng cho các nút trên Header)
  const sellerButtons = document.querySelectorAll('header .btn-seller, .header-actions .btn-seller, #btnRegisterSeller');
  sellerButtons.forEach(btn => {
    if (!isLogged) {
      btn.className = 'btn-seller';
      btn.innerHTML = 'Đăng ký thành người bán';
      btn.title = 'Đăng ký quyền người bán đất';
    } else {
      if (kycStatus === 'PENDING') {
        btn.className = 'btn-seller pending';
        btn.innerHTML = `
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
          <span>Đang chờ duyệt quyền</span>
        `;
        btn.title = 'Hồ sơ người bán đang chờ Ban quản trị xét duyệt';
        btn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          LVFeedback.notify('Hồ sơ xác thực người bán của bạn đang được Ban quản trị (Admin) xét duyệt trong 24h.\n\nVui lòng đợi thông báo qua chuông hệ thống trước khi bắt đầu đăng tin.', 'warning');
        };
      } else if (kycStatus === 'APPROVED' || kycStatus === 'VERIFIED') {
        btn.className = 'btn-seller verified';
        btn.innerHTML = `
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          <span>Đăng bài bán đất</span>
        `;
        btn.title = 'Tài khoản đã có quyền đăng tin bán đất';
        btn.onclick = (e) => {
          e.preventDefault();
          window.location.href = 'post-property.html';
        };
      } else {
        btn.className = 'btn-seller';
        btn.innerHTML = 'Đăng ký thành người bán';
        btn.title = 'Đăng ký thành người bán đất';
        btn.onclick = (e) => {
          e.preventDefault();
          sessionStorage.setItem('landvista_return_url', window.location.href);
          window.location.href = 'seller-verification.html';
        };
      }
    }
  });

  // Notification state is fetched for the authenticated account.
  document.querySelectorAll('#btnNotificationBell, .btn-header-icon[title="Thông báo"], #btnNotification').forEach(bell=>bell.onclick=toggleNotificationPopup);
  if(typeof refreshAccountNotifications==='function')refreshAccountNotifications();
}

// Star rating
let currentRating = 5;
function setRating(val) {
  currentRating = val;
  const stars = document.querySelectorAll('#starRatingContainer .star-btn');
  stars.forEach((s, idx) => {
    if (idx < val) s.classList.add('active');
    else s.classList.remove('active');
  });
}

function handleScheduleSubmit(e) {
  e.preventDefault();
  closeModal('modalSchedule');
  LVFeedback.notify('Đây là biểu mẫu đặt lịch mẫu, chưa xác nhận tạo cuộc hẹn trên máy chủ.', 'info');
}

async function handleEditProfileSubmit(e) {
  e.preventDefault();
  const fullName = document.getElementById('editProfileName')?.value.trim();
  const phone = document.getElementById('editProfilePhone')?.value.trim();
  const bio = document.getElementById('editProfileBio')?.value.trim();
  const user = typeof getAuthUser === 'function' ? getAuthUser() : null;
  if (!user || !user.id) {
    LVFeedback.notify('Vui lòng đăng nhập lại để cập nhật hồ sơ.', 'warning');
    return;
  }
  const btn = e.target?.querySelector('button[type="submit"]');
  if (btn) btn.disabled = true;
  try {
    const payload = {};
    if (fullName) payload.fullName = fullName;
    if (phone) payload.phone = phone;
    if (bio !== undefined) payload.bio = bio;

    const fileInput = document.getElementById('editProfileAvatarFile');
    if (fileInput && fileInput.files && fileInput.files[0]) {
      const fd = new FormData();
      fd.append('file', fileInput.files[0]);
      const up = await workflowRequest('profile', 'uploads/image', { method: 'POST', body: fd });
      const avatarUrl = typeof up === 'string' ? up : (up?.url || up?.imageUrl || '');
      if (avatarUrl) payload.avatarUrl = avatarUrl;
    }

    await workflowRequest('profile', 'profiles/account/' + encodeURIComponent(user.id), {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    if (typeof refreshWorkflowSession === 'function') await refreshWorkflowSession();
    window.dispatchEvent(new Event('account-refreshed'));
    closeModal('modalEditProfile');
    LVFeedback.notify('Cập nhật hồ sơ cá nhân thành công!', 'success');
  } catch (err) {
    LVFeedback.notify('Không thể cập nhật hồ sơ: ' + (err.message || 'Lỗi máy chủ'), 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

function handleCreateReviewSubmit(e) {
  e.preventDefault();
  closeModal('modalCreateReview');
  LVFeedback.notify('Đây là giao diện đánh giá mẫu, chưa xác nhận lưu trên máy chủ.', 'info');
}

function handleReplyReviewSubmit(e) {
  e.preventDefault();
  closeModal('modalReplyReview');
  LVFeedback.notify('Đây là phản hồi mẫu, chưa xác nhận lưu trên máy chủ.', 'info');
}

// ========================================================
// 10. MÔ PHỎNG ADMIN DUYỆT VÀ RESET TRẠNG THÁI
// ========================================================
function simulateAdminApproval() { LVFeedback.notify('Quyền người bán chỉ được cấp sau khi admin xét duyệt hồ sơ.', 'info'); }

function resetDemoState() {
  localStorage.removeItem('sellerKycStatus');
  localStorage.removeItem('isSeller');
  localStorage.removeItem('sellerCccd');
  localStorage.removeItem('sellerSubmittedAt');
  localStorage.removeItem('contact_requested_another_user');
  localStorage.removeItem('contact_accepted_another_user');
  localStorage.removeItem('has_accepted_appointment');
  localStorage.removeItem('landvista_appointments');

  const defaultNotif = [
    {
      id: 'welcome_1',
      type: 'INFO',
      title: 'Chào mừng bạn đến với LandVista!',
      message: 'Khám phá các bất động sản tiềm năng hoặc đăng ký xác thực để trở thành người bán.',
      time: 'Hôm nay',
      timestamp: Date.now(),
      unread: false
    }
  ];
  localStorage.setItem('landvista_notifications', JSON.stringify(defaultNotif));

  syncHeaderGlobalUI();
  renderNotificationsList();

  LVFeedback.notify('Đã đặt lại trạng thái demo trên trình duyệt; dữ liệu máy chủ không bị xóa.', 'info');
}


window.addEventListener('account-refreshed',syncHeaderGlobalUI);
