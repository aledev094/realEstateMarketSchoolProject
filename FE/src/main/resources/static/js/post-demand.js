document.addEventListener('DOMContentLoaded',()=>{
 const form=document.getElementById('postDemandForm');if(!form)return;
 if(typeof setupLocationCascader==='function')setupLocationCascader('demandCity','demandDistrict','demandWard','','','',true);
 for(const [id,text] of [['demandCity','Chọn tỉnh/thành phố'],['demandDistrict','Chọn quận/huyện'],['demandWard','Chọn phường/xã']]){const option=document.getElementById(id).options[0];if(option)option.textContent=text;}
 document.getElementById('demandBudget').addEventListener('input',event=>{const digits=event.target.value.replace(/[^0-9]/g,'');event.target.value=digits?Number(digits).toLocaleString('vi-VN'):'';});
 form.addEventListener('submit',submitDemandForm);
});
function readDemandForm(){
 const text=id=>document.getElementById(id).value.trim();
 const optionalNumber=id=>text(id)===''?null:Number(text(id));
 const location=id=>document.getElementById(id).value?document.getElementById(id).selectedOptions[0].textContent.trim():null;
 return {title:text('demandTitle'),desiredPropertyType:document.querySelector('input[name="demandPropertyType"]:checked')?.value,purchasePurpose:text('demandPurpose'),purchaseTimeframe:text('demandTimeframe'),maxPrice:Number(text('demandBudget').replace(/[^0-9]/g,'')),minArea:optionalNumber('demandMinArea'),maxArea:optionalNumber('demandMaxArea'),legalRequirement:text('demandLegal')||null,minFrontage:optionalNumber('demandFrontage'),roadAccess:text('demandRoad')||null,desiredCity:location('demandCity'),desiredDistrict:location('demandDistrict'),desiredWard:location('demandWard'),locationNote:text('demandLocationNote')||null,description:text('demandDescription'),priorityCriteria:text('demandCriteria').split(/\r?\n/).map(line=>line.trim()).filter(Boolean).join('\n')||null};
}
async function submitDemandForm(event){
 event.preventDefault();const form=event.currentTarget;if(form.dataset.busy||form.dataset.saved)return;
 const error=document.getElementById('demandFormError'),button=document.getElementById('submitDemand');error.hidden=true;
 try{
  if(!form.reportValidity())return;
  const payload=readDemandForm();
  if(!payload.title||!payload.description||!payload.purchasePurpose||!payload.purchaseTimeframe||!payload.desiredCity)throw new Error('Vui lòng điền đầy đủ các trường bắt buộc.');
  if(!Number.isSafeInteger(payload.maxPrice)||payload.maxPrice<=0)throw new Error('Vui lòng nhập tài chính tối đa hợp lệ bằng VNĐ.');
  if(payload.minArea!=null&&payload.maxArea!=null&&payload.minArea>payload.maxArea)throw new Error('Diện tích tối đa phải lớn hơn hoặc bằng diện tích tối thiểu.');
  form.dataset.busy='true';button.disabled=true;button.textContent='Đang đăng yêu cầu…';
  await refreshWorkflowSession();
  const saved=await workflowRequest('demand','demands',{method:'POST',body:JSON.stringify(payload)});
  if(!saved?.id)throw new Error('Máy chủ chưa xác nhận bài đăng đã được lưu.');
  form.dataset.saved='true';
  window.location.href='demand-detail.html?id='+encodeURIComponent(saved.id);
 }catch(cause){error.textContent=cause.message.includes('Không kết nối')?'Chưa nhận được xác nhận từ máy chủ. Hãy kiểm tra hồ sơ của bạn trước khi gửi lại để tránh đăng trùng.':cause.message;error.hidden=false;error.focus();}
 finally{delete form.dataset.busy;button.disabled=!!form.dataset.saved;button.textContent=form.dataset.saved?'Đã lưu yêu cầu':'Đăng yêu cầu →';}
}
