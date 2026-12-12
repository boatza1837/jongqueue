export async function bookingForm({$,app,api,esc,date,pair,line,modal,msg,watch,initialCatalog,showReceipt}){
document.body.classList.add('booking-page');
let lang=localStorage.getItem('ozzi-lang')==='en'?'en':'th';const langButton=document.createElement('button');langButton.id='lang';langButton.type='button';document.querySelector('nav').prepend(langButton);langButton.onclick=()=>{lang=lang==='th'?'en':'th';localStorage.setItem('ozzi-lang',lang);if(catalog)draw()};
const tr=(th,en)=>lang==='en'?en:th;
const v={customerType:'new',service:0,staff:0,day:'',time:'',name:'',phone:'',note:''};
let catalog,version=0,signature='',slots=[],emptyReason='',slotCache=new Map(),booking=false,pending,loadingSlots=false;
const words={'จองคิวตัดผม':'Book a haircut','คุณเป็นลูกค้าแบบไหน?':'What type of customer are you?','ลูกค้าใหม่':'New customer','ลูกค้าเก่า':'Returning customer','ระบบจัดช่างที่ว่างให้โดยอัตโนมัติ':'We will assign an available barber','เลือกช่างประจำได้':'Choose your regular barber','บริการ':'Service','เลือกช่างประจำ':'Choose a barber','วันที่ต้องการจอง':'Booking date','เลือกเวลา':'Choose a time','ข้อมูลผู้จอง':'Your details','ชื่อผู้จอง':'Your name','เบอร์โทรศัพท์ 10 หลัก':'10-digit phone number','หมายเหตุ (ถ้ามี)':'Notes (optional)','ตรวจสอบการจอง':'Review booking','ยืนยันการจอง':'Confirm booking','ร้านปิด':'Shop closed','ไม่มีเวลาว่างในวันที่เลือก':'No available times on this date','กรุณาเลือกวันที่ก่อน':'Select a date first','กรุณาเลือกบริการก่อน':'Select a service first','กำลังตรวจสอบเวลาว่าง…':'Checking available times…','ตรวจสอบรายละเอียด':'Review booking','ช่าง':'Barber','ระบบจัดช่างที่ว่างให้':'Automatically assigned','วันและเวลา':'Date and time','ราคา':'Price','ผู้จอง':'Name','เบอร์โทร':'Phone','หมายเหตุ':'Notes','ที่อยู่':'Address','โทรศัพท์':'Phone','กรุณาเลือกช่างก่อน':'Select a barber first','กำลังตรวจสอบเวลาว่าง...':'Checking available times...','วันนี้':'Today','พรุ่งนี้':'Tomorrow','มะรืน':'Day after tomorrow','สาขาเคหะ':'Kheha branch','ข้อมูลที่ต้องกรอก':'Required fields','กรอกชื่อของคุณ':'Enter your name','รายละเอียดเพิ่มเติม':'Additional details','นาที':'min','ยังไม่มีบริการเปิดรับจอง':'No services available','ยังไม่มีช่างเปิดรับบริการนี้':'No barber available','กรุณาเลือกประเภทลูกค้าก่อน':'Select a customer type first','กรุณาเลือกช่างประจำก่อน':'Select a barber first','ไม่มีรอบว่างในวันที่เลือก':'No available times on this date'};
const translateText=root=>{if(lang!=='en')return;const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);while(walker.nextNode()){const node=walker.currentNode,key=node.nodeValue.trim();if(words[key])node.nodeValue=node.nodeValue.replace(key,words[key]);else if(words[key.split(' ')[0]])node.nodeValue=node.nodeValue.replace(key.split(' ')[0],words[key.split(' ')[0]])}};
const bookingDate=day=>lang==='en'?new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'Asia/Bangkok'}).format(new Date(day+'T12:00:00+07:00')):date(day);
const mark='<span class="required" aria-hidden="true">*</span>';
const heading=(_n,title)=>`<h2 class="field-heading">${title} ${mark}</h2>`;
const card=(k,value,label,sub='')=>`<label class="pick"><input required type="radio" data-k="${k}" data-v="${esc(value)}" name="${k}" ${v[k]===value?'checked':''}><span><b>${esc(label)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span></label>`;
const chip=(k,val,label)=>`<button data-k="${k}" data-v="${esc(val)}" type="button" aria-pressed="${v[k]===val}" class="slot ${v[k]===val?'chosen':''}">${esc(label)}</button>`;
const service=()=>catalog.services.find(s=>s.id===v.service),staff=()=>catalog.staff.find(h=>h.id===v.staff);
function draw(){
const c=catalog.settings,englishBranch=c.branch==='กังสดาล สาขา 3'?'Kangsadan Branch 3':c.branch;
document.title=c.name+' | '+tr('จองคิว '+c.branch,englishBranch+' Booking');
document.documentElement.lang=lang;langButton.dataset.lang=lang;langButton.innerHTML='<span>TH</span><span>EN</span>';langButton.setAttribute('aria-label',lang==='th'?'Switch to English':'เปลี่ยนเป็นภาษาไทย');document.querySelector('.brand').innerHTML='<span class="brand-wordmark">OZZI</span>';
document.querySelector('footer').innerHTML=esc(c.name)+' · '+esc(lang==='en'?englishBranch.toUpperCase():c.branch);

app.innerHTML=`<article class="reserve-card" id="reserve"><div class="reserve-title"><div class="hero-wordmark"><b>OZZI</b><span>BARBER</span></div><h1>${tr('จองคิว '+esc(c.branch),'Book at '+esc(englishBranch))}</h1><p>${tr(c.weekly?'เวลาทำการ':'เปิดทุกวัน',c.weekly?'Opening hours':'Open daily')} ${esc(catalog.hours.join('–'))} ${lang==='th'?'น.':''}</p></div><form id="bookingForm" class="reserve-fields">${c.announcement?`<p class="hint">${esc(c.announcement)}</p>`:''}<div class="contact-fields"><label>${tr('ชื่อผู้จอง','Your name')} ${mark}<input id="name" required maxlength="100" autocomplete="name" placeholder="${tr('กรอกชื่อของคุณ','Enter your name')}" value="${esc(v.name)}"></label><label>${tr('เบอร์โทรศัพท์ 10 หลัก','10-digit phone number')} ${mark}<input id="phone" type="tel" required pattern="0[0-9]{9}" maxlength="10" inputmode="numeric" autocomplete="tel" placeholder="${tr('เช่น 0812345678','e.g. 0812345678')}" value="${esc(v.phone)}"></label></div><section class="service-fields"><h2 class="step" id="serviceTitle"><span>2</span>${tr('บริการ','Service')}</h2><p class="service-guide">${tr('เลือกบริการที่ต้องการ 1 รายการ','Choose one service')}</p><div id="service" class="picks" role="radiogroup" aria-labelledby="serviceTitle">${catalog.services.map(x=>card('service',x.id,lang==='en'?({'ตัดผมชาย':'Men’s haircut','ตัดผมและกันเครา':'Haircut and beard trim','กันเครา':'Beard trim'}[x.name]||x.name):x.name)).join('')||esc(tr('ยังไม่มีบริการเปิดรับจอง','No services available'))}</div><small id="servicePrice" aria-live="polite"></small></section><section class="date-fields">${heading(2,'วันที่ต้องการจอง')}<div class="chips">${catalog.dates.map((d,i)=>chip('day',d,(['วันนี้','พรุ่งนี้','มะรืน'][i]||'')+' '+bookingDate(d))).join('')}</div><h3 class="slot-heading">เลือกเวลา ${mark}<small>${tr('แสดงเฉพาะเวลาที่ยังว่าง','Available times only')}</small></h3><div id="slots" class="chips"></div></section><section class="note-fields"><label>${tr('หมายเหตุ (ถ้ามี)','Notes (optional)')}<textarea id="note" maxlength="500" placeholder="${tr('รายละเอียดเพิ่มเติม','Additional details')}">${esc(v.note)}</textarea></label></section><small class="required-note">${mark} ${tr('ข้อมูลที่ต้องกรอก','Required fields')}</small><button class="primary wide" id="review" type="submit">${tr('ตรวจสอบการจอง','Review booking')}</button><div class="shop-info">${esc(lang==='en'&&c.policy==='กรุณาติดต่อร้านเพื่อเลื่อนหรือยกเลิกคิว'?'Please contact the shop to reschedule or cancel.':c.policy)} ${line(c)}${c.address?pair('ที่อยู่',c.address):''}${c.phone?pair('โทรศัพท์',c.phone):''}</div></form></article>`;
for(const k of ['name','phone','note'])$('#'+k).oninput=e=>v[k]=e.target.value;
function price(){
 const s=service();
 $('#servicePrice').textContent=s?'฿'+s.price+' · '+s.duration+' '+tr('นาที','min'):'';
}
price();
$('#service').onchange=e=>{v.service=Number(e.target.dataset.v);v.staff=0;v.time='';slots=[];price();times()};
app.querySelectorAll('button[data-k]').forEach(b=>b.onclick=()=>choose(b));$('#bookingForm').onsubmit=review;translateText(app);translateText(document.querySelector('.brand'));translateText(document.querySelector('footer'));if(lang==='en')for(const el of app.querySelectorAll('[placeholder]')){const word=words[el.placeholder];if(word)el.placeholder=word}drawSlots();
}
function drawSlots(loading=loadingSlots){let hint='';if(!v.service)hint='กรุณาเลือกบริการก่อน';else if(!v.day)hint='กรุณาเลือกวันที่ก่อน';else if(loading)hint='กำลังตรวจสอบเวลาว่าง…';else if(!slots.length)hint=emptyReason||'ไม่มีรอบว่างในวันที่เลือก';$('#slots').innerHTML=hint?`<div class="empty-time ${hint==='ร้านปิด'?'closed-time':''}">${esc(hint)}</div>`:slots.map(t=>chip('time',t.time,t.time)).join('');translateText($('#slots'));$('#slots').querySelectorAll('button').forEach(b=>b.onclick=()=>choose(b))}
async function times(background=false){const n=++version;pending?.abort();loadingSlots=false;emptyReason="";if(!v.service||!v.day){slots=[];v.time='';drawSlots();return}const params={service:v.service,day:v.day,auto:1};
try{
 const key=JSON.stringify(params),cached=slotCache.get(key);
 let result;
 if(cached&&Date.now()-cached.at<12000)result=cached.value;
 else{
  pending=new AbortController();
  if(!background){loadingSlots=true;drawSlots()}
  result=await api('slots?'+new URLSearchParams(params),undefined,pending.signal);
  if(n!==version)return;
  slotCache.set(key,{value:result,at:Date.now()});
 }
 loadingSlots=false;
 if(background&&JSON.stringify(slots)===JSON.stringify(result)&&slots.length)return;
 slots=result.filter(t=>!t.reason);emptyReason=result.find(t=>t.reason==='ร้านปิด')?.reason||result.find(t=>t.reason==='ปิดรับจอง')?.reason||result.find(t=>t.reason)?.reason||'';if(!slots.some(t=>t.time===v.time))v.time='';drawSlots()}catch(e){if(n===version){loadingSlots=false;slots=[];v.time='';emptyReason=e.message;drawSlots()}}}
function choose(b){
 const k=b.dataset.k;
 if(v[k]===b.dataset.v&&k==='time')return;
 v[k]=b.dataset.v;
 for(const btn of app.querySelectorAll('[data-k="'+k+'"]')){
  const selected=btn===b;
  btn.classList.toggle('chosen',selected);
  btn.setAttribute('aria-pressed',String(selected));
 }
 if(k==='day'){v.time='';slots=[];times()}
}
function review(e){e.preventDefault();if(!v.name.trim()){msg('กรุณากรอกชื่อผู้จอง');$('#name').focus();return}if(!v.day||!v.time){msg('กรุณาเลือกวันที่และเวลาว่าง');$('#slots').scrollIntoView({block:'center'});return}
const s=service(),confirmed={...v};modal('<h2>ตรวจสอบรายละเอียด</h2>'+pair('บริการ',s.name)+pair('ช่าง','ระบบจัดช่างที่ว่างให้')+pair('วันและเวลา',bookingDate(v.day)+' · '+v.time)+pair('ราคา','฿'+s.price)+pair('ผู้จอง',v.name)+pair('เบอร์โทร',v.phone)+(v.note?pair('หมายเหตุ',v.note):'')+'<button id="confirm" class="primary wide">ยืนยันการจอง</button>');translateText($('#dialogBody'));
$('#confirm').onclick=async e=>{if(booking)return;booking=true;e.target.disabled=true;e.target.textContent=tr('กำลังบันทึกคิว…','Saving booking…');e.target.setAttribute('aria-busy','true');try{const r=await api('book',confirmed);if(!r.receipt)return location.assign('/success#'+r.token);await showReceipt(r,catalog)}catch(err){booking=false;$('#dialog').close();msg(err.message);slotCache.clear();await times()}}}
async function refresh(first){if(booking)return;const c=first||await api('catalog'),sig=JSON.stringify([c.settings,c.hours,c.dates,c.staff,c.services,c.online]);if(booking)return;catalog=c;if(signature!==sig){signature=sig;slotCache.clear();v.customerType='new';if(!c.dates.includes(v.day))v.day='';if(!service())v.service=0;if(!staff()||!service()?.staff.includes(v.staff))v.staff=0;draw();await times()}else if(v.day&&v.service&&!loadingSlots&&!booking&&!$('#dialog').open)await times(true)}
await refresh(initialCatalog);watch(refresh)
}
