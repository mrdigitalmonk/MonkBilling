'use strict';
const $=id=>document.getElementById(id);
const fields=['shopName','shopPhone','shopGstin','shopAddr','upiId','custName','custPhone','custAddr','billNo','billDate','taxType','discount','paid','notes'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inr=n=>'₹'+Number(n||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
function words(n){const a=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'],b=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
const f=x=>x<20?a[x]:b[Math.floor(x/10)]+(x%10?' '+a[x%10]:'');const g=x=>x<100?f(x):a[Math.floor(x/100)]+' Hundred'+(x%100?' '+f(x%100):'');
n=Math.round(n);if(!n)return'Zero Rupees Only';let s='';const cr=Math.floor(n/1e7),lk=Math.floor(n%1e7/1e5),th=Math.floor(n%1e5/1e3),r=n%1e3;
if(cr)s+=g(cr)+' Crore ';if(lk)s+=f(lk)+' Lakh ';if(th)s+=f(th)+' Thousand ';if(r)s+=g(r);return s.trim()+' Rupees Only';}
function addItem(data={}){const t=$('itemTpl').content.cloneNode(true);const el=t.querySelector('.item');
el.querySelector('.i-name').value=data.name||'';el.querySelector('.i-qty').value=data.qty??1;el.querySelector('.i-rate').value=data.rate??'';el.querySelector('.i-gst').value=data.gst??18;
el.querySelector('.i-del').onclick=()=>{el.remove();render();};el.addEventListener('input',render);$('items').appendChild(el);}
function collect(){const items=[...document.querySelectorAll('.item')].map(el=>({name:el.querySelector('.i-name').value,qty:+el.querySelector('.i-qty').value||0,rate:+el.querySelector('.i-rate').value||0,gst:+el.querySelector('.i-gst').value||0}));
const o={items};fields.forEach(f=>o[f]=$(f).value);return o;}
function totals(o){let sub=0,tax=0;const rows=o.items.map(i=>{const amt=i.qty*i.rate,t=o.taxType==='none'?0:amt*i.gst/100;sub+=amt;tax+=t;return{...i,amt,tax:t};});
const disc=Math.min(+o.discount||0,sub+tax),grand=sub+tax-disc,paid=+o.paid||0;return{rows,sub,tax,disc,grand,paid,due:grand-paid};}
function render(){const o=collect(),t=totals(o);localStorage.setItem('monkbills-draft',JSON.stringify(o));
const taxRows=o.taxType==='none'?'':o.taxType==='inter'
?`<tr><td></td><td class="right">IGST: ${inr(t.tax)}</td></tr>`
:`<tr><td></td><td class="right">CGST: ${inr(t.tax/2)}<br>SGST: ${inr(t.tax/2)}</td></tr>`;
$('bill').innerHTML=`<div class="invoice-box"><table>
<tr><td><div class="shop">${esc(o.shopName)||'Your Shop'}</div>${esc(o.shopAddr).replace(/\n/g,'<br>')}${o.shopPhone?'<br>Phone: '+esc(o.shopPhone):''}${o.shopGstin?'<br>GSTIN: '+esc(o.shopGstin):''}</td>
<td class="right"><strong>TAX INVOICE</strong><br>Bill No: ${esc(o.billNo)}<br>Date: ${esc(o.billDate)}</td></tr>
<tr><td colspan="2"><strong>Billed To:</strong> ${esc(o.custName)||'Customer'}${o.custPhone?' · '+esc(o.custPhone):''}<br>${esc(o.custAddr).replace(/\n/g,'<br>')}</td></tr></table>
<table><tr class="heading"><td>Item</td><td>Qty</td><td>Rate</td><td>GST%</td><td class="right">Amount</td></tr>
${t.rows.map(r=>`<tr class="item"><td>${esc(r.name)||'Item'}</td><td>${r.qty}</td><td>${inr(r.rate)}</td><td>${o.taxType==='none'?0:r.gst}%</td><td class="right">${inr(r.amt)}</td></tr>`).join('')}
<tr><td colspan="4"></td><td class="right">Subtotal: ${inr(t.sub)}</td></tr>${taxRows.replace('<td></td>','<td colspan="4"></td>')}
${t.disc?`<tr><td colspan="4"></td><td class="right">Discount: −${inr(t.disc)}</td></tr>`:''}
<tr class="totals"><td colspan="4">Grand Total</td><td class="right">${inr(t.grand)}</td></tr>
<tr><td colspan="4">Paid: ${inr(t.paid)}</td><td class="right">Balance Due: ${inr(t.due)}</td></tr></table>
<p class="words">Amount in words: ${words(t.grand)}</p>
${o.upiId?`<div class="qr"><div id="qr"></div><p>Scan to pay ${inr(t.due>0?t.due:t.grand)}<br>UPI: ${esc(o.upiId)}</p></div>`:''}
${o.notes?`<p>${esc(o.notes).replace(/\n/g,'<br>')}</p>`:''}
<p class="right">For ${esc(o.shopName)||'Shop'}<br><br>Authorised Signatory</p></div>`;
if(o.upiId&&window.QRCode){const amt=(t.due>0?t.due:t.grand).toFixed(2);
new QRCode($('qr'),{text:`upi://pay?pa=${encodeURIComponent(o.upiId)}&pn=${encodeURIComponent(o.shopName||'Shop')}&am=${amt}&cu=INR`,width:130,height:130});}}
function load(){let o=null;try{o=JSON.parse(localStorage.getItem('monkbills-draft'))}catch(e){}
if(o){fields.forEach(f=>{if(o[f]!=null)$(f).value=o[f]});(o.items?.length?o.items:[{}]).forEach(addItem);}
else{$('billDate').value=new Date().toISOString().slice(0,10);$('billNo').value='MB-'+Date.now().toString().slice(-6);addItem({name:'',qty:1,rate:'',gst:18});}
render();}
fields.forEach(f=>$(f).addEventListener('input',render));
$('addItem').onclick=()=>{addItem();render();};
$('pdfBtn').onclick=()=>window.print();
$('waBtn').onclick=()=>{const o=collect(),t=totals(o);const msg=`Namaste ${o.custName||''}, aapka bill ${o.billNo} (${o.shopName||'Shop'}) kul ${inr(t.grand)} hai. Balance due: ${inr(t.due)}.${o.upiId?' UPI: '+o.upiId:''}`;
const ph=(o.custPhone||'').replace(/\D/g,'');window.open(`https://wa.me/${ph.length===10?'91'+ph:ph}?text=${encodeURIComponent(msg)}`,'_blank');};
$('newBtn').onclick=()=>{if(confirm('Naya bill shuru karein? Shop details rahengi.')){const keep={};['shopName','shopPhone','shopGstin','shopAddr','upiId'].forEach(f=>keep[f]=$(f).value);
localStorage.removeItem('monkbills-draft');fields.forEach(f=>$(f).value=keep[f]||'');$('items').innerHTML='';$('taxType').value='intra';$('discount').value=0;$('paid').value=0;
$('billDate').value=new Date().toISOString().slice(0,10);$('billNo').value='MB-'+Date.now().toString().slice(-6);addItem();render();}};
let deferred;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('installBtn').hidden=false;});
$('installBtn').onclick=async()=>{if(deferred){deferred.prompt();await deferred.userChoice;$('installBtn').hidden=true;}};
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
/* code rain accent (outside bill) */
const c=$('rain'),x=c.getContext('2d');let cols=[];
function size(){c.width=innerWidth;c.height=innerHeight;cols=Array(Math.floor(c.width/18)).fill(0).map(()=>Math.random()*c.height/18);}size();addEventListener('resize',size);
const chars='{}<>/=;()[]01$#';setInterval(()=>{x.fillStyle='rgba(5,4,10,.18)';x.fillRect(0,0,c.width,c.height);x.font='14px monospace';
cols.forEach((y,i)=>{x.fillStyle=i%5?'#00E5FF':'#FF2BD6';x.fillText(chars[Math.floor(Math.random()*chars.length)],i*18,y*18);cols[i]=y*18>c.height&&Math.random()>.98?0:y+1;});},90);
load();
