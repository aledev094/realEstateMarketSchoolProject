/* ========================================================
   LANDVISTA - SELLER VERIFICATION SCRIPT
   ======================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initImageUploads();
  initExistingStatus();
  initFormSubmission();
});

function initExistingStatus() {
  const currentStatus = localStorage.getItem('sellerKycStatus');
  const savedCccd = null;
  if (savedCccd) {
    const cccdInput = document.getElementById('cccdNumberInput');
    if (cccdInput) cccdInput.value = savedCccd;
  }

  const badge = document.querySelector('.verify-badge');
  const hintText = document.getElementById('conditionHintText');
  const btnSubmit = document.getElementById('btnSubmitVerification');

  if (currentStatus === 'PENDING') {
    if (badge) {
      badge.innerText = 'Trạng thái: Đang chờ duyệt';
      badge.style.background = '#FEF3C7';
      badge.style.color = '#B45309';
      badge.style.borderColor = '#F59E0B';
    }
    if (hintText) {
      hintText.innerText = 'Hồ sơ đã gửi và đang chờ Admin duyệt. Bạn có thể gửi lại ảnh nếu cần cập nhật.';
      hintText.style.color = '#D97706';
    }
  } else if (currentStatus === 'APPROVED' || currentStatus === 'VERIFIED') {
    if (badge) {
      badge.innerText = 'Trạng thái: Đã duyệt người bán ✓';
      badge.style.background = '#DCFCE7';
      badge.style.color = '#15803D';
      badge.style.borderColor = '#86EFAC';
    }
    if (hintText) {
      hintText.innerText = 'Tài khoản của bạn đã có quyền đăng bài bán đất trên LandVista.';
      hintText.style.color = '#15803D';
    }
    if (btnSubmit) {
      const span = btnSubmit.querySelector('span');
      if (span) span.innerText = 'Cập nhật lại hồ sơ';
    }
  }
}

let uploadedState = {
  face: null,
  front: null,
  back: null
};

function initImageUploads() {
  // 1. Face photo
  setupUploadZone('faceUploadZone', 'faceFileInput', 'facePreviewImg', 'facePlaceholder', (file) => {
    uploadedState.face = file;
    checkSubmitEligibility();
  });

  // 2. Front CCCD
  setupUploadZone('frontUploadZone', 'frontFileInput', 'frontPreviewImg', 'frontPlaceholder', (file) => {
    uploadedState.front = file;
    updateProgressUI();
    checkSubmitEligibility();
  });

  // 3. Back CCCD
  setupUploadZone('backUploadZone', 'backFileInput', 'backPreviewImg', 'backPlaceholder', (file) => {
    uploadedState.back = file;
    updateProgressUI();
    checkSubmitEligibility();
  });

  // Trigger buttons
  document.getElementById('btnUploadFace')?.addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('faceFileInput').click();
  });

  document.getElementById('btnUploadFront')?.addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('frontFileInput').click();
  });

  document.getElementById('btnUploadBack')?.addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('backFileInput').click();
  });

  // Camera buttons (simulated prompt / open file chooser)
  document.querySelectorAll('.btn-camera-trigger').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const targetInput = btn.getAttribute('data-input');
      if (targetInput) {
        document.getElementById(targetInput)?.click();
      }
    });
  });
}

function setupUploadZone(zoneId, inputId, previewId, placeholderId, onFileSelected) {
  const zone = document.getElementById(zoneId);
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);
  const placeholder = document.getElementById(placeholderId);

  if (!zone || !input) return;

  zone.addEventListener('click', () => input.click());

  // Drag and drop
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.style.borderColor = 'var(--primary-color)';
    zone.style.background = 'var(--primary-light)';
  });

  zone.addEventListener('dragleave', () => {
    zone.style.borderColor = '#CBD5E1';
    zone.style.background = '#fff';
  });

  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.style.borderColor = '#CBD5E1';
    zone.style.background = '#fff';

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  });

  input.addEventListener('change', () => {
    if (input.files && input.files[0]) {
      handleFile(input.files[0]);
    }
  });

  function handleFile(file) {
    if (!file.type.startsWith('image/')) {
      alert('Vui lòng chỉ chọn tệp hình ảnh (JPG, PNG, WebP)!');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      preview.src = e.target.result;
      preview.style.display = 'block';
      if (placeholder) placeholder.style.display = 'none';
      if (onFileSelected) onFileSelected(file);
    };
    reader.readAsDataURL(file);
  }
}

function updateProgressUI() {
  let count = 0;
  if (uploadedState.front) count++;
  if (uploadedState.back) count++;

  const progressText = document.getElementById('uploadProgressText');
  if (progressText) {
    progressText.innerText = `${count}/2 ảnh đã tải`;
    if (count === 2) {
      progressText.style.color = 'var(--primary-color)';
    } else {
      progressText.style.color = 'var(--text-muted)';
    }
  }
}

function checkSubmitEligibility() {
  const btnSubmit = document.getElementById('btnSubmitVerification');
  const hintText = document.getElementById('conditionHintText');
  const cccdInput = document.getElementById('cccdNumberInput');

  const hasBothSides = Boolean(uploadedState.face && uploadedState.front && uploadedState.back);

  if (hasBothSides) {
    btnSubmit.disabled = false;
    btnSubmit.classList.add('ready');
    if (hintText) {
      hintText.innerText = 'Đã sẵn sàng gửi hồ sơ xác thực người bán.';
      hintText.style.color = 'var(--primary-color)';
    }
  } else {
    btnSubmit.disabled = true;
    btnSubmit.classList.remove('ready');
    if (hintText) {
      hintText.innerText = 'Cần ảnh chân dung và đủ ảnh hai mặt để gửi xác thực.';
      hintText.style.color = 'var(--text-muted)';
    }
  }
}


function initFormSubmission() {
 const form=document.getElementById('sellerVerificationForm');
 form?.addEventListener('submit',async event=>{
  event.preventDefault();if(form.dataset.busy)return;
  const number=document.getElementById('cccdNumberInput').value.trim();
  if(!/^[0-9]{12}$/.test(number)||!uploadedState.face||!uploadedState.front||!uploadedState.back){alert('Cần số CCCD 12 chữ số, ảnh chân dung và ảnh đầy đủ hai mặt.');return;}
  const button=document.getElementById('btnSubmitVerification');form.dataset.busy='true';button.disabled=true;
  try{
   const user=await refreshWorkflowSession();
   const upload=async file=>{const body=new FormData();body.append('file',file);return workflowRequest('profile','uploads/image',{method:'POST',body});};
   const front=await upload(uploadedState.front),back=await upload(uploadedState.back),selfie=uploadedState.face?await upload(uploadedState.face):null;
   await workflowRequest('profile','verifications',{method:'POST',body:JSON.stringify({profileId:user.profileId,idCardNumber:number,idCardFrontUrl:front,idCardBackUrl:back,selfieUrl:selfie})});
   await refreshWorkflowSession();initExistingStatus();alert('Hồ sơ đã được lưu và gửi đến admin để xét duyệt.');
  }catch(error){alert(error.message);}finally{delete form.dataset.busy;button.disabled=false;}
 });
}
window.addEventListener('account-refreshed',initExistingStatus);

async function loadSubmittedVerification() {
 const user=typeof getAuthUser==='function'?getAuthUser():null;if(!user?.profileId)return;
 try{
  const request=await workflowRequest('profile','verifications/profile/'+encodeURIComponent(user.profileId));
  const input=document.getElementById('cccdNumberInput');if(input)input.value=request.idCardNumber;
  const hint=document.getElementById('conditionHintText');
  if(request.status==='REJECTED'&&hint)hint.textContent='Hồ sơ bị từ chối: '+(request.adminFeedback||'Vui lòng bổ sung hồ sơ.');
  if(['PENDING','APPROVED'].includes(request.status)){
   const button=document.getElementById('btnSubmitVerification');if(button){button.disabled=true;button.textContent=request.status==='PENDING'?'Hồ sơ đang chờ xét duyệt':'Đã được cấp quyền người bán';}
  }
 }catch(error){/* No submission exists for a new account. */}
}
window.addEventListener('account-refreshed',loadSubmittedVerification);
