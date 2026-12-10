(function(){'use strict';
let picker=null, detailMap=null;
const valid=(a,b)=>a!==null&&b!==null&&a!==''&&b!==''&&Number.isFinite(Number(a))&&Number.isFinite(Number(b))&&Math.abs(Number(a))<=90&&Math.abs(Number(b))<=180;
const coord=(a,b)=>({latitude:Number(Number(a).toFixed(7)),longitude:Number(Number(b).toFixed(7))});
const google=(a,b)=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(a+','+b);
function makeMap(element,point,zoom=15){
  if(!window.L){element.hidden=true;return null;}
  element.hidden=false;
  const map=L.map(element).setView([point.latitude,point.longitude],zoom);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
  setTimeout(()=>map.invalidateSize(),100);return map;
}
function address(){return ['propStreet','propWard','propDistrict','propCity'].map(id=>{const e=document.getElementById(id);return e?.tagName==='SELECT'?(e.value?e.selectedOptions[0]?.textContent.trim():''):e?.value.trim();}).filter(Boolean).join(', ');}
// LandVista: conservative address matching. No external API calls in these helpers.
function lvText(v){return String(v??'').normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9/]+/g,' ').trim();}
function lvUnit(v){return lvText(v).replace(/^(thanh pho|tp|tinh|quan|huyen|thi xa|phuong|xa|thi tran|dac khu|district|ward|city|province)\s+/,'').replace(/\s+(province|city|district|ward)$/,'').trim();}
function lvCity(v){const k=lvUnit(v);return ['hcm','tphcm','sai gon','saigon','ho chi minh'].includes(k)?'ho chi minh':k;}
function lvStreet(v){return lvText(v).replace(/^(duong|pho|street|road)\s+/,'').replace(/\s+(street|road|boulevard)$/,'').trim();}
function lvParts(v){const raw=String(v??'').trim();const m=raw.match(/^(\d+[a-z]?(?:\s*\/\s*\d+[a-z]?)*)(?:\s+|$)(.*)$/i);return {number:m?m[1].replace(/\s/g,'').toLowerCase():'',street:lvStreet(m?m[2]:raw)};}
function lvContext(){const name=id=>{const e=document.getElementById(id);return e?.value?e.selectedOptions?.[0]?.textContent.trim()||'':'';};const street=document.getElementById('propStreet')?.value.trim()||'';return {street,city:name('propCity'),district:name('propDistrict'),ward:name('propWard')};}
function lvLocalities(c){const district=lvUnit(c.district),ward=lvUnit(c.ward);const shortWard=district&&ward.endsWith(' '+district)?ward.slice(0,-district.length-1):ward;return {city:lvCity(c.city),district,ward,shortWard};}
function lvGeoParts(r){return String(r.label||'').split(',').map(s=>s.trim()).filter(Boolean);}
function lvLocalMatch(r,c){const loc=lvLocalities(c),parts=lvGeoParts(r);const fields=[...parts,r.city,r.state,r.district].filter(Boolean);return fields.some(s=>lvCity(s)===loc.city)&&fields.some(s=>[loc.ward,loc.shortWard,loc.district].filter(Boolean).includes(lvUnit(s)));}
function lvRowQuality(r,c){const wanted=lvParts(c.street);if(!wanted.street||!lvLocalMatch(r,c))return 0;const pieces=lvGeoParts(r);let road=lvStreet(r.street),number=String(r.housenumber||'').replace(/\s/g,'').toLowerCase();if(!road){const first=lvParts(pieces[0]||'');road=first.street;number=first.number;if(first.number&&!road)road=lvStreet(pieces[1]||'');}
 if(road!==wanted.street){return pieces.some(p=>lvStreet(p)===wanted.street||lvParts(p).street===wanted.street)?1:0;}
 return wanted.number&&number===wanted.number?2:1;}
function lvAreaRank(r,c){const loc=lvLocalities(c),parts=lvGeoParts(r),first=lvUnit(parts[0]);if(!first||![...parts,r.city,r.state].filter(Boolean).some(s=>lvCity(s)===loc.city))return 0;if([loc.ward,loc.shortWard].filter(Boolean).includes(first))return 3;if(first===loc.district)return 2;if(lvCity(parts[0])===loc.city)return 1;return 0;}
function lvRankSuggestions(rows,c){
 const wanted=lvParts(c.street),ranked=[],seen=new Set();
 for(const r of rows){
   if(!r||!valid(r.latitude,r.longitude))continue;
   const quality=lvRowQuality(r,c),area=lvAreaRank(r,c);
   let rank=quality===2?5:quality===1?4:area>0?(area===3?2:1):0;
   // Allow partial street matches for search-as-you-type, but require locality.
   if(!rank&&wanted.street.length>=3&&lvLocalMatch(r,c)){
     const names=[r.street,...lvGeoParts(r)].filter(Boolean).map(x=>lvParts(x).street);
     if(names.some(n=>n.startsWith(wanted.street)&&n.length>=wanted.street.length))rank=3;
   }
   if(rank)ranked.push({...r,lvRank:rank});
 }
 return ranked.sort((a,b)=>b.lvRank-a.lvRank).filter(r=>{
   const k=Number(r.latitude).toFixed(6)+','+Number(r.longitude).toFixed(6);
   if(seen.has(k))return false;seen.add(k);return true;
 }).slice(0,8);
}

function createPicker(anchor, getAddress, onSaved, existing){
 const postOnly=!onSaved&&Boolean(document.getElementById('propStreet'));
 const box=document.createElement('section');box.className='lv-map-panel';box.id='lvMapPicker';
 box.innerHTML='<h3>Vị trí trên bản đồ</h3><p class="lv-map-note">Tìm theo địa chỉ, chọn kết quả hoặc chạm/di chuyển ghim. Kiểm tra đúng vị trí trước khi xác nhận. Tọa độ được công khai cùng bài đăng.</p><label>Từ khóa tìm vị trí<input data-query type="text" maxlength="280" placeholder="Ví dụ: Nguyễn Phước Lan, Đà Nẵng" autocomplete="off"></label><p class="lv-map-note">Nhập địa chỉ công khai của bất động sản rồi nhấn Tìm vị trí. Hệ thống tra cứu Nominatim và thử Photon khi không có kết quả. Kết quả có thể chỉ gần đúng. Nhấn vào gợi ý bạn muốn, kể cả khi chỉ có một kết quả. Hệ thống không tự chọn. Khi chọn gợi ý, ô từ khóa và ghim sẽ đồng bộ; Google Maps mở theo tọa độ ghim. Địa chỉ bài đăng vẫn do bạn nhập. Không nhập địa chỉ riêng tư không định công khai.</p><div class="lv-map-actions"><button type="button" data-search>Tìm vị trí theo địa chỉ</button><button type="button" data-gps>Dùng vị trí hiện tại</button><a data-address-google target="_blank" rel="noopener noreferrer" hidden>Tra địa chỉ trên Google Maps</a></div><div class="lv-map-results" aria-live="polite"></div><div class="lv-map"></div><label>Dán tọa độ từ Google Maps (nếu cần)<input data-paste type="text" maxlength="100" placeholder="Vĩ độ, kinh độ" autocomplete="off"></label><div class="lv-map-actions"><button type="button" data-use-paste>Đặt ghim theo tọa độ</button></div><div class="lv-map-actions"><label>Vĩ độ<input data-lat type="number" step="any" min="-90" max="90" placeholder="Ví dụ: 16.012345"></label><label>Kinh độ<input data-lon type="number" step="any" min="-180" max="180" placeholder="Ví dụ: 108.212345"></label></div><div class="lv-map-actions"><button type="button" data-confirm>Xác nhận tọa độ</button><a data-google target="_blank" rel="noopener noreferrer" hidden>Kiểm tra trên Google Maps</a></div><p class="lv-map-note" data-status role="status">Chưa xác nhận vị trí.</p>';
 anchor.after(box);
 const lat=box.querySelector('[data-lat]'),lon=box.querySelector('[data-lon]'),status=box.querySelector('[data-status]'),results=box.querySelector('.lv-map-results'),search=box.querySelector('[data-search]'),confirm=box.querySelector('[data-confirm]'),link=box.querySelector('[data-google]');
 const map=makeMap(box.querySelector('.lv-map'),{latitude:16.0471,longitude:108.2062},6);let marker=null,confirmed=null,revision=0;const photonCache=new Map();let lastPhoton=0;
 const queryInput=box.querySelector('[data-query]'), addressLink=box.querySelector('[data-address-google]');
 function syncAddressLink(){
   const q=queryInput.value.trim();
   if(valid(lat.value,lon.value)){
     const p=coord(lat.value,lon.value),url=google(p.latitude,p.longitude);
     addressLink.href=url;addressLink.hidden=false;addressLink.textContent='Mở ghim trên Google Maps';
     link.href=url;link.hidden=false;
   }else{
     link.hidden=true;link.removeAttribute('href');
     addressLink.textContent='Tra địa chỉ trên Google Maps';addressLink.hidden=!q;
     if(q)addressLink.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q);
     else addressLink.removeAttribute('href');
   }
 }
 queryInput.value=getAddress()||'';syncAddressLink();
 queryInput.addEventListener('input',()=>{revision++;results.replaceChildren();clearPoint();status.textContent='Nhấn Tìm vị trí theo địa chỉ để tra cứu từ khóa mới.';if(postOnly)scheduleSuggestions();});
 queryInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(!search.disabled)search.click();}});
 const invalidate=()=>{confirmed=null;status.textContent='Vị trí hoặc địa chỉ đã đổi. Vui lòng xác nhận lại.';};
 function draw(p,center=true){if(!map)return;if(marker)marker.setLatLng([p.latitude,p.longitude]);else{marker=L.marker([p.latitude,p.longitude],{draggable:true}).addTo(map);marker.on('dragend',()=>{let a=marker.getLatLng();choose(coord(a.lat,a.lng),false);});}if(center){map.invalidateSize({pan:false});map.setView([p.latitude,p.longitude],17,{animate:false});}}
 function clearPoint(){
   lat.value='';lon.value='';confirmed=null;
   if(marker&&map){map.removeLayer(marker);marker=null;}
   syncAddressLink();
 }
 function coordinateText(p){return p.latitude+', '+p.longitude;}
 function choose(p,center=true,keepResults=false,label=''){
   revision++;if(!keepResults)results.replaceChildren();
   lat.value=p.latitude;lon.value=p.longitude;
   queryInput.value=postOnly?(getAddress()||coordinateText(p)):(String(label||'').trim()||coordinateText(p));
   invalidate();draw(p,center);syncAddressLink();
 }
 if(map)map.on('click',e=>choose(coord(e.latlng.lat,e.latlng.lng),false));else status.textContent='Bản đồ chưa tải được. Có thể nhập tọa độ thủ công.';
 [lat,lon].forEach(el=>el.addEventListener('input',()=>{
   revision++;results.replaceChildren();invalidate();
   if(valid(lat.value,lon.value)){
     const p=coord(lat.value,lon.value);queryInput.value=coordinateText(p);draw(p);
   }else{
     queryInput.value='';if(marker&&map){map.removeLayer(marker);marker=null;}
   }
   syncAddressLink();
 }));
 async function photon(q){
   const key=q.toLowerCase();if(photonCache.has(key))return photonCache.get(key);
   if(Date.now()-lastPhoton<1500)throw new Error('Vui lòng thử lại sau vài giây.');
   lastPhoton=Date.now();const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),8000);
   try{
     const url=new URL('https://photon.komoot.io/api/');url.search=new URLSearchParams({q,countrycode:'VN',limit:postOnly?'10':'5'}).toString();
     const res=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
     if(!res.ok)throw new Error('Photon '+res.status);
     const body=await res.json();if(!Array.isArray(body.features))throw new Error('Invalid Photon response');
     const rows=body.features.filter(f=>f?.geometry?.type==='Point'&&String(f.properties?.countrycode||'').toUpperCase()==='VN'&&valid(f.geometry.coordinates?.[1],f.geometry.coordinates?.[0])).map(f=>{
       const p=f.properties||{};return {latitude:f.geometry.coordinates[1],longitude:f.geometry.coordinates[0],label:[p.name,[p.housenumber,p.street].filter(Boolean).join(' '),p.district,p.city,p.state,p.country].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(', '),source:'Photon',street:p.street||'',housenumber:p.housenumber||'',city:p.city||'',district:p.district||'',state:p.state||''};
     });
     if(photonCache.size>=30)photonCache.delete(photonCache.keys().next().value);photonCache.set(key,rows);return rows;
   }finally{clearTimeout(timer);}
 }
 function renderRows(rows){
   const options=[];
   function select(option){
     const r=option.row;
     choose(coord(r.latitude,r.longitude),true,true,r.label);
     options.forEach(o=>{
       const selected=o===option;
       o.button.setAttribute('aria-pressed',String(selected));
       o.button.textContent=(selected?'✓ Đã chọn: ':'')+o.text;
       o.button.style.fontWeight=selected?'600':'';
     });
     status.textContent=postOnly&&r.lvRank&&r.lvRank<5?'Ghim tham khảo, chưa chắc đúng số nhà. Di chuyển ghim tới đúng vị trí trước khi xác nhận.':'Đã chọn địa chỉ gợi ý và đồng bộ ghim. Kiểm tra trước khi xác nhận tọa độ.';
   }
   rows.forEach(r=>{
     const button=document.createElement('button');button.type='button';
     const text=(postOnly&&r.lvRank?(r.lvRank===5?'Khớp số nhà và đường · ':r.lvRank>=3?'Gần đúng theo đường · ':'Khu vực tham khảo · '):'')+(r.label||'Vị trí '+r.latitude+', '+r.longitude)+' · '+(r.source||'Nominatim');
     button.textContent=text;button.setAttribute('aria-pressed','false');
     const option={row:r,button,text};options.push(option);
     button.onclick=()=>select(option);results.append(button);
   });
   status.textContent='Tìm thấy '+options.length+' gợi ý. Nhấn vào một kết quả bên dưới nút tìm kiếm để đặt ghim. Chưa chọn vị trí.';
 }
 // Post form only. Public Photon demo: low-volume, debounced suggestions.
 let suggestionTimer=null;
 const vietmapLink=document.createElement('a');
 if(postOnly){
   vietmapLink.href='https://tools.vietmap.vn/live/';
   vietmapLink.target='_blank';vietmapLink.rel='noopener noreferrer';
   vietmapLink.textContent='Tra trên VIETMAP';
   addressLink.after(vietmapLink);
 }
 function scheduleSuggestions(){
   if(!postOnly)return;
   clearTimeout(suggestionTimer);
   const c=lvContext(),p=lvParts(c.street);
   if(!c.city||!c.district||!c.ward||p.street.length<3)return;
   const rev=revision;
   suggestionTimer=setTimeout(function attempt(){
     if(rev!==revision)return;
     if(search.disabled){suggestionTimer=setTimeout(attempt,500);return;}
     searchPostedAddress(true);
   },1800);
 }
 async function searchPostedAddress(auto=false){
   clearTimeout(suggestionTimer);
   const c=lvContext(),p=lvParts(c.street);
   if(!c.city||!c.district||!c.ward){if(!auto)status.textContent='Chọn đủ tỉnh, quận/huyện và phường/xã trước khi tìm vị trí.';return;}
   if(!c.street){if(!auto)status.textContent='Nhập địa chỉ cụ thể ở phía trên trước khi tìm vị trí.';return;}
   if(search.disabled)return;
   const typed=queryInput.value.trim();
   if(typed.length>280){status.textContent='Địa chỉ tìm kiếm quá dài.';return;}
   const missingStreet=!p.street||!/[a-z]/.test(p.street);
   if(auto&&missingStreet)return;
   const rev=++revision;search.disabled=true;results.replaceChildren();clearPoint();
   const fresh=()=>rev===revision;
   let failed=false;
   const loc=lvLocalities(c);
   const areaQuery=[loc.shortWard||c.ward,c.district,c.city].filter(Boolean).join(', ');
   const streetQuery=typed&&typed!==getAddress()?typed:[c.street,c.district,c.city].filter(Boolean).join(', ');
   async function pho(q){
     const wait=Math.max(0,2000-(Date.now()-lastPhoton));if(wait)await new Promise(resolve=>setTimeout(resolve,wait));
     if(!fresh())return [];
     try{return await photon(q);}catch(e){failed=true;return [];}
   }
   async function nom(q){
     const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);
     try{const rows=await workflowRequest('property','properties/location/search?address='+encodeURIComponent(q+', Việt Nam'),{signal:controller.signal});if(!Array.isArray(rows))throw Error('Invalid response');return rows.filter(r=>r&&valid(r.latitude,r.longitude));}
     catch(e){failed=true;return [];}finally{clearTimeout(timer);}
   }
   function note(message){const n=document.createElement('p');n.className='lv-map-note';n.textContent=message;results.prepend(n);status.textContent=message;}
   try{
     status.textContent='Đang tìm gợi ý địa chỉ…';
     let rows=await pho(missingStreet?areaQuery:streetQuery);if(!fresh())return;
     let ranked=lvRankSuggestions(rows,c);
     // Nominatim only on a deliberate click, never on typing.
     if(!auto&&!ranked.some(r=>r.lvRank===5)){
       rows=rows.concat(await nom(missingStreet?areaQuery:streetQuery));if(!fresh())return;
       ranked=lvRankSuggestions(rows,c);
     }
     if(!auto&&!ranked.length&&!missingStreet){rows=rows.concat(await pho(areaQuery));if(!fresh())return;ranked=lvRankSuggestions(rows,c);}
     if(ranked.length){
       renderRows(ranked);
       const best=ranked[0];
       if(map){map.invalidateSize({pan:false});map.setView([Number(best.latitude),Number(best.longitude)],best.lvRank>=3?16:best.lvRank===2?15:12,{animate:false});}
       note((best.lvRank===5?'Có gợi ý khớp số nhà và đường. ':'Chỉ có gợi ý gần đúng; chưa xác định đúng số nhà. ')+ 'Chọn gợi ý, kiểm tra và điều chỉnh ghim trước khi xác nhận. Nếu cần địa chỉ chính xác, tra trên VIETMAP rồi dán tọa độ.');
       return;
     }
     note((missingStreet?'Cần bổ sung tên đường. ':failed?'Dịch vụ tra cứu đang bận hoặc mất kết nối. ':'Chưa có gợi ý phù hợp. ')+'Thử bổ sung tên đường hoặc tra trên VIETMAP, sao chép tọa độ rồi dán vào ô bên dưới.');
   }finally{search.disabled=false;}
 }
 search.onclick=async()=>{
   if(postOnly)return searchPostedAddress();
   const q=queryInput.value.trim().replace(/\s+/g,' ');
   if(q.length<5||q.length>280){status.textContent='Nhập từ khóa tìm vị trí dài 5–280 ký tự.';return;}
   const rev=++revision;search.disabled=true;results.replaceChildren();clearPoint();status.textContent='Đang tìm địa chỉ…';
   let failed=false;
   try{
     const query=/(?:việt nam|viet nam|vietnam)$/i.test(q)?q:q+', Việt Nam';
     let rows=[];
     try{const response=await workflowRequest('property','properties/location/search?address='+encodeURIComponent(query));if(!Array.isArray(response))throw new Error('Invalid response');rows=response.filter(r=>r&&valid(r.latitude,r.longitude));}catch(e){failed=true;}
     if(rev!==revision)return;
     if(!rows.length){status.textContent='Đang thử nguồn tra cứu dự phòng Photon…';try{rows=await photon(q);}catch(e){failed=true;}}
     if(rev!==revision)return;
     if(rows.length){renderRows(rows);return;}
     status.textContent=failed?'Chưa tra cứu được vị trí. Thử lại hoặc mở Google Maps, sao chép tọa độ và dán vào ô bên dưới.':'Không tìm thấy địa chỉ. Mở Google Maps, sao chép tọa độ và dán vào ô bên dưới, hoặc chọn ghim thủ công.';
   }finally{search.disabled=false;}
 };
 const pasted=box.querySelector('[data-paste]');
 box.querySelector('[data-use-paste]').onclick=()=>{
   const m=pasted.value.trim().match(/^([+-]?\d+(?:\.\d+)?)\s*[,;]\s*([+-]?\d+(?:\.\d+)?)$/);
   if(!m||!valid(m[1],m[2])){status.textContent='Tọa độ không hợp lệ. Dán hai số theo dạng vĩ độ, kinh độ.';return;}
   choose(coord(m[1],m[2]));status.textContent='Đã đặt ghim theo tọa độ. Hãy kiểm tra và xác nhận vị trí.';
 };
 box.querySelector('[data-gps]').onclick=()=>{if(!navigator.geolocation){status.textContent='Thiết bị không hỗ trợ định vị.';return;}const rev=++revision;status.textContent='Đang xin quyền vị trí…';navigator.geolocation.getCurrentPosition(pos=>{if(rev!==revision)return;choose(coord(pos.coords.latitude,pos.coords.longitude));status.textContent='Đã lấy vị trí thiết bị; hãy kiểm tra và xác nhận.';},()=>{if(rev===revision)status.textContent='Không lấy được vị trí. Bạn vẫn có thể chọn ghim.';},{timeout:10000,enableHighAccuracy:true});};
 confirm.onclick=async()=>{if(!valid(lat.value,lon.value)){status.textContent='Tọa độ không hợp lệ.';return;}const p=coord(lat.value,lon.value);draw(p);try{confirm.disabled=true;if(onSaved)await onSaved(p);confirmed={...p,address:getAddress()};status.textContent=onSaved?'Đã lưu tọa độ vào hệ thống.':'Đã xác nhận tọa độ. Bạn có thể đăng bài.';}catch(e){confirmed=null;status.textContent=e.message||'Chưa lưu được tọa độ.';}finally{confirm.disabled=false;}};
 if(existing&&valid(existing.latitude,existing.longitude))choose(coord(existing.latitude,existing.longitude),true,false,getAddress());
 return {get:()=>confirmed&&confirmed.address===getAddress()?{latitude:confirmed.latitude,longitude:confirmed.longitude}:null,invalidate:()=>{revision++;results.replaceChildren();queryInput.value=getAddress()||'';clearPoint();invalidate();if(postOnly)scheduleSuggestions();}};
}
function showProperty(data){const element=document.getElementById('lvPropertyMap'),status=document.getElementById('lvPropertyMapStatus'),link=document.getElementById('lvGoogleMap'),dir=document.getElementById('lvGoogleDirections');if(!element||!status)return;if(detailMap){detailMap.remove();detailMap=null;}
 const addr=[data.street,data.ward,data.district,data.city].filter(Boolean).join(', ');
 if(!valid(data.latitude,data.longitude)){element.hidden=true;status.textContent='Bài đăng này chưa có tọa độ được người bán xác nhận. '+addr;if(addr){link.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(addr);link.hidden=false;link.textContent='Tìm địa chỉ trên Google Maps (tham khảo)';}dir.hidden=true;return;}
 const p=coord(data.latitude,data.longitude);detailMap=makeMap(element,p,17);if(detailMap)L.marker([p.latitude,p.longitude]).addTo(detailMap);status.textContent='Tọa độ: '+p.latitude.toFixed(6)+', '+p.longitude.toFixed(6)+' · '+addr+' · Vị trí do người bán cung cấp.';link.textContent='Mở Google Maps';link.href=google(p.latitude,p.longitude);link.hidden=false;dir.href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(p.latitude+','+p.longitude);dir.hidden=false;}
function attachLegacyPicker(property,id){if(document.getElementById('lvMapPicker'))return;const form=document.getElementById('editPropertyForm');if(!form)return;const anchor=form.querySelector('#editDescription')?.parentElement||form.firstElementChild;if(!anchor)return;if(valid(property.latitude,property.longitude)){const p=document.createElement('p');p.className='lv-map-note';p.id='lvMapPicker';p.textContent='Tọa độ đã lưu: '+property.latitude+', '+property.longitude;anchor.after(p);return;}
 createPicker(anchor,()=>[property.street,property.ward,property.district,property.city].filter(Boolean).join(', '),async p=>{await workflowRequest('property','properties/'+encodeURIComponent(id),{method:'PUT',body:JSON.stringify(p)});},null);}
window.LVMaps={confirmedPin:()=>picker?.get(),showProperty,attachLegacyPicker};
function init(){const street=document.getElementById('propStreet');if(street){picker=createPicker(street.parentElement,address,null,null);['propStreet','propWard','propDistrict','propCity'].forEach(id=>document.getElementById(id)?.addEventListener(id==='propStreet'?'input':'change',()=>picker.invalidate()));}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
