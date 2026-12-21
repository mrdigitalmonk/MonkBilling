'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inr=n=>'₹'+Number(n||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const jget=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const jset=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
function words(n){const a=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'],b=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
const f=x=>x<20?a[x]:b[Math.floor(x/10)]+(x%10?' '+a[x%10]:'');const g=x=>x<100?f(x):a[Math.floor(x/100)]+' Hundred'+(x%100?' '+f(x%100):'');
n=Math.round(n);if(!n)return'Zero Rupees Only';let s='';const cr=Math.floor(n/1e7),lk=Math.floor(n%1e7/1e5),th=Math.floor(n%1e5/1e3),r=n%1e3;
if(cr)s+=g(cr)+' Crore ';if(lk)s+=f(lk)+' Lakh ';if(th)s+=f(th)+' Thousand ';if(r)s+=g(r);return s.trim()+' Rupees Only';}
async function hashPw(pw){try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('monkbills:'+pw));
return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return'x'+pw.length}}

/* ---------- data model: users[email]={name,pass,verified,shops:[],bills:[]} ---------- */
const DB='monkbills-db-v2',SESSION='monkbills-session';
const db=()=>jget(DB,{users:{}});
const saveDb=d=>jset(DB,d);
const me=()=>localStorage.getItem(SESSION)||'';
const myData=()=>{const d=db();return d.users[me()]||null};
function updateMe(fn){const d=db(),u=d.users[me()];if(!u)return;fn(u);saveDb(d);}

/* ---------- date & time auto ---------- */
function nowParts(){const d=new Date();
const date=d.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
const time=d.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true});
return{date,time,full:date+' · '+time};}
function tickClock(){const p=nowParts();$('liveClock').textContent='🕐 '+p.full;
if(!frozenStamp)$('billDateTime').value=p.full;}
let frozenStamp=null;
setInterval(()=>{tickClock();if(!frozenStamp)render();},1000);

/* ---------- pages / tabs ---------- */
function goto(page){document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+page));
document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
window.scrollTo({top:0,behavior:'smooth'});}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>goto(b.dataset.page));
document.querySelectorAll('[data-goto]').forEach(b=>b.onclick=()=>goto(b.dataset.goto));

/* ---------- auth UI ---------- */
let authMode='signin',pendingSignup=null;
function openAuth(mode){authMode=mode;$('authModal').hidden=false;$('otpForm').hidden=true;$('authForm').hidden=false;
$('authMsg').textContent='';$('aName').parentElement.style.display=mode==='signup'?'block':'none';
$('authTitle').textContent=mode==='signup'?'Create Free Account':'Welcome Back';
$('authSubmit').textContent=mode==='signup'?'Send OTP to Email':'Sign In';
$('authSwitch').innerHTML=mode==='signup'?'Already have an account? <button class="linklike" id="swMode">Sign In</button>'
:'New here? <button class="linklike" id="swMode">Create free account</button>';
$('swMode').onclick=()=>openAuth(mode==='signup'?'signin':'signup');}
function closeAuth(){$('authModal').hidden=true;pendingSignup=null;}
$('openSignin').onclick=()=>openAuth('signin');
$('openSignup').onclick=()=>openAuth('signup');
document.querySelectorAll('[data-auth]').forEach(b=>b.onclick=()=>openAuth(b.dataset.auth));
$('authClose').onclick=closeAuth;
$('authModal').addEventListener('click',e=>{if(e.target.id==='authModal')closeAuth();});
function authUI(){const u=me(),d=myData();
$('authActions').hidden=!!u;$('userActions').hidden=!u;
if(u)$('userChip').textContent='👤 '+((d&&d.name)||u);
$('profileGate').hidden=!!u;$('profileBody').hidden=!u;
renderShops();renderShopSelect();renderHistory();refreshBillNo();render();}
$('logoutBtn').onclick=()=>{localStorage.removeItem(SESSION);authUI();goto('billing');};

async function sendOtpEmail(email,otp){
  const r=await fetch('https://formsubmit.co/ajax/'+encodeURIComponent(email),{method:'POST',
  headers:{'Content-Type':'application/json',Accept:'application/json'},
  body:JSON.stringify({name:'MonkBills',email,message:'Your MonkBills sign-up OTP is: '+otp+'\nIt is valid for 10 minutes. Do not share it with anyone.',
  _subject:'MonkBills OTP: '+otp,_template:'box'})});
  let j=null;try{j=await r.json()}catch(e){}
  if(!r.ok||(j&&String(j.success)==='false'))throw new Error((j&&j.message)||'Email delivery failed');
  return j;}
async function startOtp(name,email,pass){
  const otp=String(Math.floor(100000+Math.random()*900000));
  pendingSignup={name,email,passHash:await hashPw(pass),otpHash:await hashPw(otp),exp:Date.now()+10*60*1000};
  $('authForm').hidden=true;$('otpForm').hidden=false;$('otpEmail').textContent=email;
  $('otpFallback').hidden=true;$('authMsg').textContent='Sending OTP to your email…';
  try{await sendOtpEmail(email,otp);
    $('authMsg').textContent='OTP sent. If this is your first time, also check for an activation email from the email service, open it once, then tap Resend OTP.';}
  catch(e){$('authMsg').textContent='OTP email could not be delivered right now. Check the email address and tap Resend OTP.';
    $('otpFallback').hidden=false;}}
$('authSubmit').onclick=async()=>{
  const email=$('aEmail').value.trim().toLowerCase(),pass=$('aPass').value,name=$('aName').value.trim();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){$('authMsg').textContent='Enter a valid email address.';return}
  if(pass.length<4){$('authMsg').textContent='Password must be at least 4 characters.';return}
  const d=db();
  if(authMode==='signin'){
    const u=d.users[email];
    if(!u||u.pass!==await hashPw(pass)){$('authMsg').textContent='Wrong email or password. New here? Create a free account.';return}
    localStorage.setItem(SESSION,email);closeAuth();authUI();return;}
  if(!name){$('authMsg').textContent='Enter your full name.';return}
  if(d.users[email]){$('authMsg').textContent='Account already exists with this email. Please sign in.';return}
  $('authSubmit').disabled=true;await startOtp(name,email,pass);$('authSubmit').disabled=false;};
function finishSignup(verified){
  const d=db();d.users[pendingSignup.email]={name:pendingSignup.name,pass:pendingSignup.passHash,
  verified:!!verified,shops:[],bills:[],createdAt:Date.now()};
  saveDb(d);localStorage.setItem(SESSION,pendingSignup.email);closeAuth();authUI();goto('profile');
  $('shopMsg').textContent='Account created. Add your shop once — after that billing only needs customer details.';}
$('otpVerify').onclick=async()=>{
  if(!pendingSignup)return;
  if(Date.now()>pendingSignup.exp){$('authMsg').textContent='OTP expired. Tap Resend OTP.';return}
  if(await hashPw($('otpCode').value.trim())!==pendingSignup.otpHash){
    $('authMsg').textContent='Wrong OTP. Check your email and try again.';return}
  finishSignup(true);};
$('otpResend').onclick=async()=>{if(!pendingSignup)return;
  const otp=String(Math.floor(100000+Math.random()*900000));
  pendingSignup.otpHash=await hashPw(otp);pendingSignup.exp=Date.now()+10*60*1000;
  $('authMsg').textContent='Resending OTP…';
  try{await sendOtpEmail(pendingSignup.email,otp);$('authMsg').textContent='New OTP sent to your email.';}
  catch(e){$('authMsg').textContent='OTP email could not be delivered. Check the address and try again.';
    $('otpFallback').hidden=false;}};
$('otpSkip').onclick=()=>{if(pendingSignup)finishSignup(false);};

/* ---------- shops (My Profile, max 2 free) ---------- */
let editingShop=-1;
function shopPrefix(s){return(s.prefix||(s.name||'MB').replace(/[^A-Za-z]/g,'').slice(0,3)||'MB').toUpperCase();}
function renderShops(){const d=myData();if(!d)return;
$('shopCount').textContent=d.shops.length+' / 2 shops (free plan)';
$('shopList').innerHTML=d.shops.length?d.shops.map((s,i)=>`<div class="shop-card">
<div><strong>${esc(s.name)}</strong><div class="meta">${esc(s.phone||'')}${s.gstin?' · GSTIN '+esc(s.gstin):''}<br>
${esc(s.addr||'')}<br>Bill series: ${esc(shopPrefix(s))}-${s.counter||1001} onwards</div></div>
<div class="mini-btns"><button class="mini-edit" data-edit="${i}">Edit</button>
<button class="mini-del" data-del="${i}">Delete</button></div></div>`).join('')
:'<p class="hint">No shop saved yet. Add your first shop below.</p>';
document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const s=myData().shops[+b.dataset.edit];
editingShop=+b.dataset.edit;$('sName').value=s.name;$('sPhone').value=s.phone||'';$('sGstin').value=s.gstin||'';
$('sAddr').value=s.addr||'';$('sUpi').value=s.upi||'';$('sPrefix').value=s.prefix||'';
$('shopFormTitle').textContent='✏️ Edit Shop';$('saveShopBtn').textContent='Update Shop';$('cancelShopBtn').hidden=false;});
document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(!confirm('Delete this shop? Saved bills will stay.'))return;
updateMe(u=>u.shops.splice(+b.dataset.del,1));editingShop=-1;authUI();});}
function clearShopForm(){['sName','sPhone','sGstin','sAddr','sUpi','sPrefix'].forEach(id=>$(id).value='');
editingShop=-1;$('shopFormTitle').textContent='➕ Add Shop';$('saveShopBtn').textContent='Save Shop';$('cancelShopBtn').hidden=true;}
$('cancelShopBtn').onclick=clearShopForm;
$('saveShopBtn').onclick=()=>{const d=myData();if(!d){openAuth('signup');return}
const s={name:$('sName').value.trim(),phone:$('sPhone').value.trim(),gstin:$('sGstin').value.trim(),
addr:$('sAddr').value.trim(),upi:$('sUpi').value.trim(),
prefix:$('sPrefix').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6)};
if(!s.name){$('shopMsg').textContent='Enter shop name.';return}
if(editingShop<0&&d.shops.length>=2){$('shopMsg').textContent='Free plan allows up to 2 shops. See Plans for more shops.';return}
updateMe(u=>{if(editingShop>=0){s.counter=u.shops[editingShop].counter||1001;u.shops[editingShop]=s;}
else{s.counter=1001;u.shops.push(s);}});
clearShopForm();authUI();$('shopMsg').textContent='Shop saved. It will appear in Billing automatically.';};

/* ---------- billing ---------- */
function currentShop(){const d=myData(),v=$('shopSelect').value;
if(d&&v!==''&&v!=='temp'&&d.shops[+v])return{...d.shops[+v],index:+v};
return{name:$('tShopName').value.trim(),phone:$('tShopPhone').value.trim(),gstin:$('tShopGstin').value.trim(),
addr:$('tShopAddr').value.trim(),upi:$('tUpiId').value.trim(),prefix:'MB',counter:jget('monkbills-guest-counter',1001),index:-1};}
function renderShopSelect(){const d=myData(),sel=$('shopSelect'),prev=sel.value;
let opts='';
if(d&&d.shops.length)opts+=d.shops.map((s,i)=>`<option value="${i}">🏪 ${esc(s.name)}</option>`).join('');
opts+='<option value="temp">✏️ Temporary shop (type manually)</option>';
sel.innerHTML=opts;
if([...sel.options].some(o=>o.value===prev))sel.value=prev;
$('tempShop').style.display=sel.value==='temp'?'block':'none';}
$('shopSelect').addEventListener('change',()=>{renderShopSelect();refreshBillNo();render();});
function refreshBillNo(){const s=currentShop();$('billNo').value=shopPrefix(s)+'-'+(s.counter||1001);}
function addItem(data={}){const el=$('itemTpl').content.cloneNode(true).querySelector('.item');
el.querySelector('.i-name').value=data.name||'';el.querySelector('.i-qty').value=data.qty??1;
el.querySelector('.i-rate').value=data.rate??'';el.querySelector('.i-gst').value=data.gst??18;
el.querySelector('.i-del').onclick=()=>{el.remove();render();};
el.addEventListener('input',render);$('items').appendChild(el);}
function collect(){const items=[...document.querySelectorAll('.item')].map(el=>({
name:el.querySelector('.i-name').value,qty:+el.querySelector('.i-qty').value||0,
rate:+el.querySelector('.i-rate').value||0,gst:+el.querySelector('.i-gst').value||0}));
return{shop:currentShop(),items,custName:$('custName').value,custPhone:$('custPhone').value,
custAddr:$('custAddr').value,billNo:$('billNo').value,stamp:frozenStamp||nowParts().full,
taxType:$('taxType').value,discount:+$('discount').value||0,paid:+$('paid').value||0,notes:$('notes').value};}
function totals(o){let sub=0,tax=0;const rows=o.items.map(i=>{const amt=i.qty*i.rate,
t=o.taxType==='none'?0:amt*i.gst/100;sub+=amt;tax+=t;return{...i,amt};});
const disc=Math.min(o.discount,sub+tax),grand=sub+tax-disc;
return{rows,sub,tax,disc,grand,paid:o.paid,due:grand-o.paid};}
function render(){const o=collect(),t=totals(o),s=o.shop;
$('bill').innerHTML=`<div class="invoice-box">
<div class="inv-head"><div><div class="shop">${esc(s.name)||'Your Shop'}</div>
<div class="shop-sub">${esc(s.addr).replace(/\n/g,'<br>')}${s.phone?'<br>Phone: '+esc(s.phone):''}${s.gstin?'<br>GSTIN: '+esc(s.gstin):''}</div></div>
<div><div class="inv-badge">TAX INVOICE</div>
<div class="inv-meta">Bill No: <strong>${esc(o.billNo)}</strong><br>${esc(o.stamp)}</div></div></div>
<div class="inv-body">
<div class="inv-billed"><div class="lbl">BILLED TO</div><div class="cust">${esc(o.custName)||'Customer'}</div>
${o.custPhone?esc(o.custPhone)+'<br>':''}${esc(o.custAddr).replace(/\n/g,'<br>')}</div>
<table><colgroup><col style="width:38%"><col style="width:12%"><col style="width:19%"><col style="width:12%"><col style="width:19%"></colgroup>
<tr class="heading"><td>Item</td><td>Qty</td><td>Rate</td><td>GST%</td><td class="right">Amount</td></tr>
${t.rows.map(r=>`<tr class="item"><td><strong>${esc(r.name)||'Item'}</strong></td><td>${r.qty}</td>
<td>${inr(r.rate)}</td><td>${o.taxType==='none'?0:r.gst}%</td><td class="right amt">${inr(r.amt)}</td></tr>`).join('')}
</table>
<div class="inv-totals"><table>
<tr><td>Subtotal</td><td class="right">${inr(t.sub)}</td></tr>
${o.taxType==='none'?'':o.taxType==='inter'
?`<tr><td>IGST</td><td class="right">${inr(t.tax)}</td></tr>`
:`<tr><td>CGST</td><td class="right">${inr(t.tax/2)}</td></tr><tr><td>SGST</td><td class="right">${inr(t.tax/2)}</td></tr>`}
${t.disc?`<tr><td>Discount</td><td class="right">−${inr(t.disc)}</td></tr>`:''}
<tr class="grand"><td>Grand Total</td><td class="right">${inr(t.grand)}</td></tr>
<tr><td>Paid</td><td class="right">${inr(t.paid)}</td></tr>
<tr class="due"><td>Balance Due</td><td class="right">${inr(t.due)}</td></tr>
</table></div>
<p class="words">Amount in words: ${words(t.grand)}</p>
<div class="inv-foot">
${s.upi?`<div class="qr"><div id="qr"></div><p>Scan to pay ${inr(t.due>0?t.due:t.grand)}<br>UPI: ${esc(s.upi)}</p></div>`:'<div></div>'}
<div class="inv-sign">For <strong>${esc(s.name)||'Shop'}</strong><div class="line"></div>Authorised Signatory</div>
</div>
${o.notes?`<p>${esc(o.notes).replace(/\n/g,'<br>')}</p>`:''}
<div class="inv-thanks">Thank you for your business!</div>
</div></div>`;
if(s.upi&&window.QRCode){const amt=(t.due>0?t.due:t.grand).toFixed(2);
new QRCode($('qr'),{text:`upi://pay?pa=${encodeURIComponent(s.upi)}&pn=${encodeURIComponent(s.name||'Shop')}&am=${amt}&cu=INR`,width:124,height:124});}}
['tShopName','tShopPhone','tShopGstin','tShopAddr','tUpiId','custName','custPhone','custAddr','taxType','discount','paid','notes']
.forEach(id=>$(id).addEventListener('input',render));
$('addItem').onclick=()=>{addItem();render();};
function resetCustomer(){$('custName').value='';$('custPhone').value='';$('custAddr').value='';
$('discount').value=0;$('paid').value=0;$('notes').value='';$('items').innerHTML='';addItem();
frozenStamp=null;refreshBillNo();tickClock();render();}
$('newBtn').onclick=()=>{resetCustomer();$('billMsg').textContent='New bill ready. Bill number and date & time are automatic.';};
$('saveBtn').onclick=()=>{
  const d=myData();
  if(!d){$('billMsg').textContent='Please sign up / sign in to save bills (100 bills free). Your preview still works without login.';
    openAuth('signup');return}
  if(d.bills.length>=100){$('billMsg').textContent='Free plan limit reached: 100 bills saved. See Plans for unlimited bills.';return}
  frozenStamp=nowParts().full;$('billDateTime').value=frozenStamp;
  const o=collect(),t=totals(o);
  updateMe(u=>{u.bills.push({data:o,grand:t.grand,savedAt:Date.now()});
    if(o.shop.index>=0&&u.shops[o.shop.index])u.shops[o.shop.index].counter=(u.shops[o.shop.index].counter||1001)+1;});
  renderHistory();
  $('billMsg').textContent='Bill '+o.billNo+' saved at '+frozenStamp+'. Next bill number is ready.';
  resetCustomer();};
$('pdfBtn').onclick=()=>{frozenStamp=nowParts().full;$('billDateTime').value=frozenStamp;render();window.print();};
$('waBtn').onclick=()=>{const o=collect(),t=totals(o);
const msg=`Namaste ${o.custName||''}, your bill ${o.billNo} from ${o.shop.name||'Shop'} (${o.stamp}) total is ${inr(t.grand)}. Balance due: ${inr(t.due)}.${o.shop.upi?' UPI: '+o.shop.upi:''}`;
const ph=(o.custPhone||'').replace(/\D/g,'');
window.open(`https://wa.me/${ph.length===10?'91'+ph:ph}?text=${encodeURIComponent(msg)}`,'_blank');};

/* ---------- search old bills ---------- */
function renderHistory(){const d=myData();
if(!d){$('historyMsg').textContent='Sign in to see your saved bills. Free plan: 100 bills.';
$('billHistory').innerHTML='';return}
const q=($('billSearch').value||'').trim().toLowerCase();
const list=d.bills.filter(b=>!q||b.data.billNo.toLowerCase().includes(q)
||(b.data.custName||'').toLowerCase().includes(q)||(b.data.custPhone||'').includes(q)).slice().reverse();
$('historyMsg').textContent='Saved bills: '+d.bills.length+' / 100 (free plan).';
$('billHistory').innerHTML=list.length?list.map(b=>`<div class="hist-item">
<div><strong>${esc(b.data.billNo)}</strong> · ${esc(b.data.custName||'Customer')}
<div class="meta">${esc(b.data.shop.name||'')} · ${esc(b.data.stamp||'')} · ${inr(b.grand)}</div></div>
<div class="mini-btns"><button class="mini-open" data-open="${esc(b.data.billNo)}">Open</button></div></div>`).join('')
:'<p class="hint">No bills found. Save a bill from the Billing page first.</p>';
document.querySelectorAll('[data-open]').forEach(btn=>btn.onclick=()=>{
const b=myData().bills.find(x=>x.data.billNo===btn.dataset.open);if(!b)return;const o=b.data;
if(o.shop.index>=0&&myData().shops[o.shop.index])$('shopSelect').value=String(o.shop.index);
else{$('shopSelect').value='temp';$('tShopName').value=o.shop.name||'';$('tShopPhone').value=o.shop.phone||'';
$('tShopGstin').value=o.shop.gstin||'';$('tShopAddr').value=o.shop.addr||'';$('tUpiId').value=o.shop.upi||'';}
renderShopSelect();
$('custName').value=o.custName||'';$('custPhone').value=o.custPhone||'';$('custAddr').value=o.custAddr||'';
$('taxType').value=o.taxType;$('discount').value=o.discount;$('paid').value=o.paid;$('notes').value=o.notes||'';
$('billNo').value=o.billNo;frozenStamp=o.stamp;$('billDateTime').value=o.stamp;
$('items').innerHTML='';(o.items.length?o.items:[{}]).forEach(addItem);render();goto('billing');
$('billMsg').textContent='Opened saved bill '+o.billNo+'. Tap New Bill for a fresh bill.';});}
$('billSearch').addEventListener('input',renderHistory);

/* ---------- contact / plans forms ---------- */
async function sendToOwner(subject,fields){
  const em=atob('am1ycml0aWsqbW9ua2JpbGxzQGdtYWlsLmNvbQ==').replace('*','@');
  const r=await fetch('https://formsubmit.co/ajax/'+em,{method:'POST',
  headers:{'Content-Type':'application/json',Accept:'application/json'},
  body:JSON.stringify({...fields,_subject:subject})});
  if(!r.ok)throw new Error('send failed');}
async function contactSubmit(nameId,phoneId,msgId,outId,type){
  const name=$(nameId).value.trim(),phone=$(phoneId).value.trim(),msg=$(msgId).value.trim();
  if(!name||phone.replace(/\D/g,'').length<10){$(outId).textContent='Please enter your name and a valid 10-digit mobile number.';return}
  $(outId).textContent='Sending…';
  try{await sendToOwner('MonkBills — '+type+' (24 hour callback)',{name,phone,type,message:msg});}
  catch(e){const req=jget('monkbills-contact',[]);req.push({name,phone,type,msg,at:Date.now()});jset('monkbills-contact',req);}
  $(outId).textContent='Thank you, '+name+'! Your request is received. We will call you back within 24 hours.';}
$('planContactBtn').onclick=()=>contactSubmit('pName','pPhone','pMsg','planMsg','Customised / paid plan');
$('contactBtn').onclick=()=>contactSubmit('cName','cPhone','cMsg','contactMsg',$('cType').value);

/* ---------- code rain (subtle, portfolio feel) ---------- */
const c=$('rain'),x=c.getContext('2d');let cols=[];
function sizeRain(){c.width=innerWidth;c.height=innerHeight;
cols=Array(Math.floor(c.width/20)).fill(0).map(()=>Math.random()*c.height/20);}
sizeRain();addEventListener('resize',sizeRain);
const chars='{}<>/=;()[]01$#₹';
setInterval(()=>{x.fillStyle='rgba(5,3,15,.2)';x.fillRect(0,0,c.width,c.height);x.font='13px monospace';
cols.forEach((y,i)=>{x.fillStyle=i%7?'rgba(0,229,255,.8)':'rgba(212,175,55,.9)';
x.fillText(chars[Math.floor(Math.random()*chars.length)],i*20,y*20);
cols[i]=y*20>c.height&&Math.random()>.985?0:y+1;});},110);

/* ---------- init ---------- */
addItem();tickClock();authUI();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
