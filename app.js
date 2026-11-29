(function(){
var $=function(i){return document.getElementById(i)};
var COLS=['sites','workers','pay','exp'],DB={},user=null,db=null,unsubs=[],CFG=window.FIREBASE_CONFIG;
var cur=localStorage.getItem('dl3_cur')||'',page='sites';
function S(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
COLS.forEach(function(c){DB[c]=S('dl3_'+c,[])});
function persist(c){localStorage.setItem('dl3_'+c,JSON.stringify(DB[c]))}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function n(x){return Number(x)||0}
function fmt(x){return n(x).toLocaleString('en-US',{maximumFractionDigits:2})}
function pad(x){return String(x).padStart(2,'0')}
function ymd(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function today(){return ymd(new Date())}
function addDays(s,k){var d=new Date(s+'T00:00:00');d.setDate(d.getDate()+k);return ymd(d)}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function toast(m){var e=$('toast');e.textContent=m;e.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(function(){e.hidden=true},2600)}
function fail(e){toast('⚠ '+(e&&e.message||e))}
function cref(c){return db.collection('users').doc(user.uid).collection(c)}
function put(c,o){o.u=Date.now();var i=-1;DB[c].forEach(function(x,j){if(x.id==o.id)i=j});if(i<0)DB[c].push(o);else DB[c][i]=o;persist(c);if(user&&db)cref(c).doc(String(o.id)).set(o).catch(fail)}
/* NEVER hard-delete: items are only flagged as deleted so they can be restored */
function softDel(c,id){var r=DB[c].filter(function(x){return x.id==id})[0];if(!r)return;r.deleted=true;r.delAt=Date.now();put(c,r)}
function restore(c,id){var r=DB[c].filter(function(x){return x.id==id})[0];if(!r)return;delete r.deleted;delete r.delAt;put(c,r)}
function live(c){var L=DB[c].filter(function(x){return !x.deleted});if(c=='sites')return L;var sa={};live('sites').forEach(function(x){if(!x.deleted)sa[x.id]=1});L=L.filter(function(x){return sa[x.siteId]});if(c=='pay'){var wa={};live('workers').forEach(function(x){if(!x.deleted)wa[x.id]=1});L=L.filter(function(x){return wa[x.workerId]})}return L}
function site(){return live('sites').filter(function(s){return s.id==cur})[0]}
function cu(){var s=site();return s&&s.cur||'ج.م'}
function money(x){return fmt(x)+' '+cu()}
function wk(sid){return live('workers').filter(function(w){return w.siteId==sid}).sort(function(a,b){return (a.name||'').localeCompare(b.name||'','ar')})}
function earned(wid){var w=live('workers').filter(function(x){return x.id==wid})[0];return w?n(w.total):0}
function paid(wid,from,to){return live('pay').filter(function(p){return p.workerId==wid&&(!from||p.date>=from)&&(!to||p.date<=to)}).reduce(function(s,p){return s+n(p.amount)},0)}
function bal(wid){return earned(wid)-paid(wid)}
function siteTot(sid){var ws=wk(sid),e=0,p=0;ws.forEach(function(w){e+=earned(w.id);p+=paid(w.id)});var x=live('exp').filter(function(r){return r.siteId==sid}).reduce(function(s,r){return s+n(r.amount)},0);return{w:ws.length,e:e,p:p,r:e-p,x:x}}
/* ---------- navigation ---------- */
var started=false;
function hist(p,noPush){var st={p:p,cur:cur},h=history.state;if(noPush)return;if(!started){started=true;history.replaceState(st,'');return}if(h&&h.m){history.replaceState(st,'');return}if(h&&h.p==p&&h.cur==cur&&!h.dup)return;history.pushState(st,'')}
function go(p,noPush){hist(p,noPush);page=p;document.querySelectorAll('.pane').forEach(function(e){e.hidden=e.id!=p});document.querySelectorAll('.tabs button').forEach(function(b){b.className=b.getAttribute('data-t')==p?'on':''});document.body.className=site()&&p!='sites'&&p!='trash'?'insite':'';render();window.scrollTo(0,0)}
function openSite(id){cur=id;localStorage.setItem('dl3_cur',id);go('workers')}
document.querySelectorAll('.tabs button').forEach(function(b){b.onclick=function(){var t=b.getAttribute('data-t');if(t!='sites'&&!site()){toast('اختر موقعاً أولاً');return}go(t)}});
$('backBtn').onclick=function(){go('sites')};
function chrome(){var s=site(),ins=s&&page!='sites'&&page!='trash';$('backBtn').hidden=!ins;$('siteName').hidden=!ins;if(ins)$('siteName').textContent='🏗 '+s.name;document.body.className=ins?'insite':''}
/* ---------- modal ---------- */
function openM(h){if($('mdl').hidden)history.pushState({m:1,p:page,cur:cur},'');$('mbox').innerHTML=h;$('mdl').hidden=false}
function closeM(){$('mdl').hidden=true;$('mbox').innerHTML='';if(history.state&&history.state.m)history.replaceState({p:page,cur:cur,dup:1},'')}
window.addEventListener('popstate',function(e){var s=e.state||{};if(!$('mdl').hidden){$('mdl').hidden=true;$('mbox').innerHTML='';if(s.m)return}
 if(s.dup){history.back();return}
 if(s.p&&(s.p!=page||s.cur!=cur)){cur=s.cur||'';/* PWA */
if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}
var dip=null,standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone;
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();dip=e;if(!standalone)$('instBtn').hidden=false});
window.addEventListener('appinstalled',function(){$('instBtn').hidden=true;toast('التطبيق اتثبت ✔')});
var ios=/iphone|ipad|ipod/i.test(navigator.userAgent);if(ios&&!standalone)$('instBtn').hidden=false;
$('instBtn').onclick=function(){if(dip){dip.prompt();dip=null;$('instBtn').hidden=true}else openM('<h3>تثبيت التطبيق</h3><p>'+(ios?'من زرار المشاركة في سفاري اختار «إضافة إلى الشاشة الرئيسية».':'من قائمة المتصفح (⋮) اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».')+'</p><div class="act"><button class="btn" id="iX">تمام</button></div>'),$('iX')&&($('iX').onclick=closeM)};
window.addEventListener('online',function(){setSync()});window.addEventListener('offline',function(){$('sync').textContent='✈ بدون إنترنت (بياناتك محفوظة)'});
if(!site())cur='';go(cur?s.p:'sites',true)}});
$('mdl').onclick=function(e){if(e.target==$('mdl'))closeM()};
/* ---------- render ---------- */
function render(){chrome();var f={sites:rSites,dash:rDash,workers:rWorkers,exp:rExp,rep:rRep,trash:rTrash}[page];if(page!='sites'&&page!='trash'&&!site()){page='sites';return render()}f()}
function head(t,btn){return'<div class="ph"><h2>'+t+'</h2>'+(btn||'')+'</div>'}
function empty(m){return'<div class="empty">'+m+'</div>'}
/* sites */
function rSites(){var a=live('sites').slice().sort(function(x,y){return (y.created||'').localeCompare(x.created||'')});
 var lb=localStorage.getItem('dl3_lastbk');$('sites').innerHTML=head('مواقع العمل','<button class="btn" data-a="newSite">+ موقع جديد</button>')+'<div class="safe"><span>💾 '+(lb?'آخر نسخة احتياطية: '+lb:'لسه ماعملتش نسخة احتياطية')+'</span><span class="hb"><button class="rb ok" data-a="bk">نسخة احتياطية</button><label class="rb">استيراد<input type="file" id="imp2" accept=".json" hidden></label><button class="rb" data-a="trash">🗑 المهملات</button></span></div>'+
 (a.length?'<div class="sgrid">'+a.map(function(s){var t=siteTot(s.id);return'<div class="card sc" data-open="'+s.id+'"><div class="sch"><h3>🏗 '+esc(s.name)+'</h3><button class="rb" data-a="editSite" data-id="'+s.id+'">✏ تعديل</button><button class="rb d" data-a="delSite" data-id="'+s.id+'">🗑 مسح</button></div><div class="mut">'+esc(s.note||'')+'</div><div class="mini"><div><b>'+t.w+'</b><span>عامل</span></div><div><b>'+fmt(t.e)+'</b><span>الإجمالي</span></div><div><b>'+fmt(t.p)+'</b><span>أخدوا</span></div><div class="'+(t.r>0?'hot':'')+'"><b>'+fmt(t.r)+'</b><span>باقي</span></div></div></div>'}).join('')+'</div>':empty('لسه مفيش مواقع. اضغط "+ موقع جديد" وابدأ. كل موقع بعماله ودفعاته مستقل تماماً عن أي موقع تاني.'));wireImp('imp2')}
function siteForm(s){s=s||{};openM('<h3>'+(s.id?'تعديل الموقع':'موقع جديد')+'</h3><label>اسم الموقع *</label><input id="fName" value="'+esc(s.name)+'" placeholder="مثال: عمارة الحي الثالث"><label>ملاحظة (العنوان أو المالك)</label><input id="fNote" value="'+esc(s.note)+'"><label>العملة</label><input id="fCur" value="'+esc(s.cur||'ج.م')+'"><div class="act"><button class="btn" id="fSave">حفظ</button><button class="btn alt" id="fX">إلغاء</button>'+(s.id?'<button class="btn red" id="fDel">نقل للمهملات</button>':'')+'</div>');
 $('fX').onclick=closeM;$('fSave').onclick=function(){var nm=$('fName').value.trim();if(!nm){toast('اكتب اسم الموقع');return}var o={id:s.id||uid(),name:nm,note:$('fNote').value.trim(),cur:$('fCur').value.trim()||'ج.م',created:s.created||today()};put('sites',o);closeM();if(!s.id)openSite(o.id);else render()};
 if(s.id)$('fDel').onclick=function(){if(!confirm('نقل الموقع "'+s.name+'" إلى المهملات؟ كل عماله ودفعاته هتتحفظ وتقدر ترجعه من المهملات.'))return;softDel('sites',s.id);if(cur==s.id){cur='';localStorage.removeItem('dl3_cur')}closeM();toast('اتنقل للمهملات (تقدر ترجعه)');go('sites')}}
/* dashboard */
function rDash(){var s=site(),t=siteTot(s.id),ws=wk(s.id),td=today();
 var cs=['#7dd3fc','#a5b4fc','#86efac','#fcd34d'],ic=['👷','💰','✅','⏳'],v=[ws.length,fmt(t.e),fmt(t.p),fmt(t.r)],l=['عدد العمال','إجمالي المستحق','اللي أخدوه','الباقي'];
 var R=44,CI=2*Math.PI*R,pp=t.e?Math.min(1,t.p/t.e):0,len=pp*CI,dn='<div class="donw"><svg viewBox="0 0 120 120" class="don"><circle cx="60" cy="60" r="'+R+'" fill="none" stroke="#e8eef6" stroke-width="14"/><circle cx="60" cy="60" r="'+R+'" fill="none" stroke="#3b82f6" stroke-width="14" stroke-linecap="round" stroke-dasharray="'+len+' '+(CI-len)+'" transform="rotate(-90 60 60)"/><text x="60" y="66" text-anchor="middle" class="dt">'+Math.round(pp*100)+'%</text></svg><ul class="leg"><li><i style="background:#3b82f6"></i>أخدوا <b>'+fmt(t.p)+'</b></li><li><i style="background:#ffffff40"></i>باقي <b>'+fmt(t.r)+'</b></li></ul></div>';
 var d7=[],i;for(i=6;i>=0;i--){var d=addDays(td,-i),e=0;live('pay').forEach(function(a){if(a.siteId==s.id&&a.date==d)e+=n(a.amount)});d7.push({d:d,e:e})}
 var mx=Math.max.apply(null,d7.map(function(x){return x.e}).concat([1])),sv='<svg viewBox="0 0 300 150" class="bars">';
 d7.forEach(function(x,j){var h=Math.max(x.e?4:2,x.e/mx*108),xx=j*42+8;sv+='<rect class="bb" x="'+xx+'" y="'+(118-h)+'" width="26" height="'+h+'" rx="'+Math.min(7,h/2)+'"/><text x="'+(xx+13)+'" y="138" text-anchor="middle">'+x.d.slice(8)+'</text>'});sv+='</svg>';
 var top=ws.map(function(w){return{w:w,b:bal(w.id)}}).filter(function(x){return x.b>0}).sort(function(a,b){return b.b-a.b}).slice(0,5);
 $('dash').innerHTML=head('🏗 '+esc(s.name),'<div class="hb"><button class="btn" data-go="workers">👷 العمال</button></div>')+
 '<div class="stats">'+l.map(function(x,j){return'<div class="card" style="--c:'+cs[j]+'"><em>'+ic[j]+'</em><b>'+v[j]+'</b><span>'+x+'</span></div>'}).join('')+'</div>'+
 '<div class="charts"><div class="gc"><h3>اللي اتدفع آخر 7 أيام</h3>'+sv+'</div><div class="gc"><h3>المدفوع من الإجمالي</h3>'+dn+'</div></div>'+
 '<div class="gc"><h3>أعلى المتبقي</h3>'+(top.length?top.map(function(x){return'<div class="srow"><div>'+esc(x.w.name)+'</div><div class="barbg"><div class="bar" style="width:'+Math.max(4,x.b/top[0].b*100)+'%"></div></div><div><b>'+money(x.b)+'</b></div></div>'}).join(''):'<p class="mut">مفيش متبقي عند حد.</p>')+'</div>'}
/* workers */
function wForm(w){var ed=!!(w&&w.id);w=w||{};openM('<h3>'+(ed?'تعديل عامل':'عامل جديد')+'</h3><label>الاسم *</label><input id="wn" value="'+esc(w.name)+'">'+(ed?'<label>الإجمالي (كل اللي له)</label><input id="wt" type="number" min="0" step="any" inputmode="decimal" value="'+esc(w.total||'')+'">':'<div class="two"><div><label>أخد</label><input id="wp1" type="number" min="0" step="any" inputmode="decimal" placeholder="0"></div><div><label>باقي له</label><input id="wp2" type="number" min="0" step="any" inputmode="decimal" placeholder="0"></div></div>')+'<div class="act"><button class="btn" id="wS">حفظ</button><button class="btn alt" id="wX">إلغاء</button>'+(ed?'<button class="btn red" id="wD">نقل للمهملات</button>':'')+'</div>');
 $('wX').onclick=closeM;$('wS').onclick=function(){var nm=$('wn').value.trim();if(!nm){toast('اكتب الاسم');return}
  if(ed){put('workers',{id:w.id,siteId:cur,name:nm,total:n($('wt').value)})}
  else{var a=n($('wp1').value),b=n($('wp2').value),o={id:uid(),siteId:cur,name:nm,total:a+b};put('workers',o);if(a>0)put('pay',{id:uid(),siteId:cur,workerId:o.id,amount:a,type:'pay',date:today(),note:''})}
  closeM();render()};
 if(ed)$('wD').onclick=function(){if(!confirm('نقل '+w.name+' إلى المهملات؟ دفعاته هتتحفظ وتقدر ترجعه.'))return;softDel('workers',w.id);closeM();toast('اتنقل للمهملات (تقدر ترجعه)');render()}}
function payForm(id){var w=live('workers').filter(function(x){return x.id==id})[0];if(!w)return;openM('<h3>دفعة لـ '+esc(w.name)+'</h3><p class="mut">الباقي دلوقتي: <b>'+money(bal(id))+'</b></p><label>المبلغ *</label><input id="pA" type="number" min="0" step="any" inputmode="decimal" value="'+(bal(id)>0?bal(id):'')+'"><label>ملاحظة</label><input id="pN" placeholder="اختياري"><div class="act"><button class="btn" id="pS">تسجيل</button><button class="btn alt" id="pX">إلغاء</button></div>');
 $('pX').onclick=closeM;$('pS').onclick=function(){var a=n($('pA').value);if(a<=0){toast('اكتب المبلغ');return}put('pay',{id:uid(),siteId:cur,workerId:id,amount:a,type:'pay',date:today(),note:$('pN').value.trim()});closeM();toast('تم ✔');render()}}
function rWorkers(){var ws=wk(cur),tE=0,tP=0;
 var rows=ws.map(function(w){var e=earned(w.id),p=paid(w.id),b=e-p;tE+=e;tP+=p;return'<tr><td><b>'+esc(w.name)+'</b><div class="wa"><button class="rb ok" data-a="pay" data-id="'+w.id+'">+ دفعة</button><button class="rb" data-a="stm" data-id="'+w.id+'">كشف</button><button class="rb" data-a="editW" data-id="'+w.id+'">✏ تعديل</button><button class="rb d" data-a="delW" data-id="'+w.id+'">🗑 مسح</button></div></td><td>'+fmt(e)+'</td><td>'+fmt(p)+'</td><td class="'+(b>0?'hot':'')+'"><b>'+fmt(b)+'</b></td></tr>'}).join('');
 $('workers').innerHTML=head('👷 '+esc(site().name),'<button class="btn" data-a="newW">+ عامل</button>')+(ws.length?'<div class="tot3"><div><span>الإجمالي</span><b>'+fmt(tE)+'</b></div><div><span>أخدوا</span><b>'+fmt(tP)+'</b></div><div class="rem"><span>الباقي</span><b>'+fmt(tE-tP)+'</b></div></div><div class="panel scroll"><table class="lt"><thead><tr><th>العامل</th><th>الإجمالي</th><th>أخد</th><th>باقي</th></tr></thead><tbody>'+rows+'</tbody><tfoot><tr><td><b>الإجمالي</b></td><td><b>'+fmt(tE)+'</b></td><td><b>'+fmt(tP)+'</b></td><td class="hot"><b>'+fmt(tE-tP)+'</b></td></tr></tfoot></table></div>':empty('اضغط "+ عامل" واكتب اسمه، وأخد كام وباقيله كام.'))}
/* expenses */
function rExp(){var l=live('exp').filter(function(x){return x.siteId==cur}).sort(function(a,b){return b.date.localeCompare(a.date)}),sum=l.reduce(function(s,x){return s+n(x.amount)},0);
 $('exp').innerHTML=head('مصروفات الموقع (مواد ومعدات ونقل)')+'<div class="panel"><div class="grid"><div><label>البند *</label><input id="eT" placeholder="مثال: أسمنت 20 شيكارة"></div><div><label>المبلغ *</label><input id="eA" type="number" min="0" step="any" inputmode="decimal"></div><div><label>النوع</label><select id="eC"><option>مواد</option><option>معدات</option><option>نقل</option><option>أخرى</option></select></div><div><label>التاريخ</label><input id="eD" type="date" value="'+today()+'"></div></div><div class="act"><button class="btn" id="eS">💾 تسجيل</button></div></div><div class="panel"><div class="bar2"><span class="mut">الإجمالي: <b>'+money(sum)+'</b></span></div><div class="scroll"><table class="lt"><thead><tr><th>التاريخ</th><th>البند</th><th>النوع</th><th>المبلغ</th><th></th></tr></thead><tbody>'+(l.length?l.map(function(x){return'<tr><td>'+x.date+'</td><td>'+esc(x.title)+'</td><td>'+esc(x.cat)+'</td><td><b>'+fmt(x.amount)+'</b></td><td class="ac"><button class="rb" data-a="editExp" data-id="'+x.id+'">✏ تعديل</button><button class="rb d" data-a="delExp" data-id="'+x.id+'">🗑 مسح</button></td></tr>'}).join(''):'<tr><td colspan="5">لا توجد مصروفات.</td></tr>')+'</tbody></table></div></div>';
 $('eS').onclick=function(){var t=$('eT').value.trim(),a=n($('eA').value);if(!t||a<=0){toast('اكتب البند والمبلغ');return}put('exp',{id:uid(),siteId:cur,title:t,amount:a,cat:$('eC').value,date:$('eD').value||today()});toast('تم ✔');rExp()}}
/* report */
function repSummary(){var s=site(),ws=wk(cur),L=['📋 موقع: '+s.name,''],tE=0,tP=0;
 ws.forEach(function(w){var e=earned(w.id),p=paid(w.id);tE+=e;tP+=p;L.push('• '+w.name+': أخد '+fmt(p)+'، باقي '+fmt(e-p))});
 L.push('','الإجمالي: '+fmt(tE)+' / أخدوا '+fmt(tP)+' / باقي '+fmt(tE-tP)+' '+cu());return L.join('\n')}
function rRep(){var s=site(),ws=wk(cur),tE=0,tP=0;
 var rows=ws.map(function(w){var e=earned(w.id),p=paid(w.id);tE+=e;tP+=p;return'<tr><td>'+esc(w.name)+'</td><td>'+fmt(e)+'</td><td>'+fmt(p)+'</td><td class="'+(e-p>0?'hot':'')+'"><b>'+fmt(e-p)+'</b></td></tr>'}).join('');
 var x=live('exp').filter(function(r){return r.siteId==cur}).reduce(function(q,r){return q+n(r.amount)},0);
 $('rep').innerHTML=head('التقرير')+'<div class="panel" id="repBody"><h3>🏗 '+esc(s.name)+' · '+today()+'</h3><div class="scroll"><table class="lt"><thead><tr><th>العامل</th><th>الإجمالي</th><th>أخد</th><th>باقي</th></tr></thead><tbody>'+rows+'</tbody><tfoot><tr><td><b>الإجمالي</b></td><td><b>'+fmt(tE)+'</b></td><td><b>'+fmt(tP)+'</b></td><td class="hot"><b>'+fmt(tE-tP)+'</b></td></tr></tfoot></table></div><p class="mut">مصروفات المواد: <b>'+money(x)+'</b></p></div><div class="act"><button class="btn" data-a="print">🖨 طباعة / PDF</button><button class="btn warm" data-a="share">📲 واتساب</button><button class="btn alt" data-a="csv">⬇ Excel</button><button class="btn alt" data-a="bk">نسخة احتياطية</button><button class="btn alt" data-a="trash">🗑 المهملات</button><label class="btn alt">استيراد<input type="file" id="imp" accept=".json" hidden></label></div>';
 wireImp('imp')}
function wireImp(id){var e=$(id);if(!e)return;e.onchange=function(){var fl=this.files[0];if(!fl)return;var rd=new FileReader();rd.onload=function(){try{var o=JSON.parse(rd.result),k=0;COLS.forEach(function(c){(o[c]||[]).forEach(function(r){if(!r||!r.id)return;var x=DB[c].filter(function(y){return y.id==r.id})[0];if(!x||n(r.u)>n(x.u)){var u=r.u;var PP=purged();if(PP[c]&&PP[c][r.id]){delete PP[c][r.id];localStorage.setItem('dl3_purged',JSON.stringify(PP))}put(c,r);r.u=u;k++}})});toast('تم الاستيراد ✔ ('+k+' عنصر). مفيش حاجة اتمسحت');render()}catch(e){toast('ملف غير صالح')}};rd.readAsText(fl)}}
/* trash */
function editPay(id,wid){var p=live('pay').filter(function(x){return x.id==id})[0];if(!p)return;openM('<h3>تعديل الدفعة</h3><label>المبلغ *</label><input id="epA" type="number" min="0" step="any" inputmode="decimal" value="'+p.amount+'"><label>التاريخ</label><input id="epD" type="date" value="'+p.date+'"><label>ملاحظة</label><input id="epN" value="'+esc(p.note||'')+'"><div class="act"><button class="btn" id="epS">حفظ</button><button class="btn alt" id="epX">إلغاء</button></div>');$('epX').onclick=closeM;$('epS').onclick=function(){var a=n($('epA').value);if(a<=0){toast('اكتب المبلغ');return}p.amount=a;p.date=$('epD').value||p.date;p.note=$('epN').value.trim();put('pay',p);closeM();toast('اتعدلت ✔');render();if(wid)stmt(wid)}}
function editExp(id){var x=live('exp').filter(function(y){return y.id==id})[0];if(!x)return;var cs=['مواد','معدات','نقل','أخرى'];openM('<h3>تعديل المصروف</h3><label>البند *</label><input id="exT" value="'+esc(x.title)+'"><label>المبلغ *</label><input id="exA" type="number" min="0" step="any" inputmode="decimal" value="'+x.amount+'"><label>النوع</label><select id="exC">'+cs.map(function(c){return'<option'+(c==x.cat?' selected':'')+'>'+c+'</option>'}).join('')+'</select><label>التاريخ</label><input id="exD" type="date" value="'+x.date+'"><div class="act"><button class="btn" id="exS">حفظ</button><button class="btn alt" id="exX">إلغاء</button></div>');$('exX').onclick=closeM;$('exS').onclick=function(){var t=$('exT').value.trim(),a=n($('exA').value);if(!t||a<=0){toast('اكتب البند والمبلغ');return}x.title=t;x.amount=a;x.cat=$('exC').value;x.date=$('exD').value||x.date;put('exp',x);closeM();toast('اتعدل ✔');render()}}
/* permanent delete: only by hand, only from trash, only after a backup + typed word */
function purged(){try{return JSON.parse(localStorage.getItem('dl3_purged')||'{}')}catch(e){return{}}}
function doBackup(){var o={};COLS.forEach(function(c){o[c]=DB[c]});localStorage.setItem('dl3_lastbk',today());dl('site-backup-'+today()+'.json',new Blob([JSON.stringify(o)],{type:'application/json'}))}
function purge(c,id){var r=DB[c].filter(function(x){return x.id==id})[0];if(!r||!r.deleted)return;var del=[[c,id]],lab=r.name||r.title||fmt(r.amount);
 if(c=='sites'){['workers','pay','exp'].forEach(function(k){DB[k].forEach(function(x){if(x.siteId==id)del.push([k,x.id])})})}
 if(c=='workers'){DB.pay.forEach(function(x){if(x.workerId==id)del.push(['pay',x.id])})}
 var bk=false;openM('<h3>🗑 مسح نهائي</h3><p><b>'+esc(String(lab))+'</b>'+(del.length>1?' و '+(del.length-1)+' حاجة تابعة له (عمال/دفعات/مصروفات)':'')+' هتتمسح <b>للأبد</b> ومش هتعرف ترجعها.</p><p class="mut">١) نزّل نسخة احتياطية الأول (إجباري). ٢) علّم على الخانة اللي تحت. ٣) اضغط مسح نهائي.</p><button class="btn alt" id="pgB">💾 نزّل نسخة احتياطية</button><label class="ck" style="display:flex;gap:10px;align-items:flex-start;margin:12px 0;font-weight:700;cursor:pointer"><input type="checkbox" id="pgW" style="width:22px;height:22px;flex:none;margin-top:2px"><span>أنا مسؤول عن المسح النهائي وعارف إنه مش هيتسترجع</span></label><div class="act"><button class="btn red" id="pgG" disabled style="opacity:.5">مسح نهائي</button><button class="btn alt" id="pgX">إلغاء</button></div>');
 var chk=function(){var ok=bk&&$('pgW').checked;$('pgG').disabled=!ok;$('pgG').style.opacity=ok?1:.5};
 $('pgX').onclick=closeM;$('pgB').onclick=function(){doBackup();bk=true;$('pgB').textContent='✔ تم تنزيل النسخة';chk()};$('pgW').onchange=chk;
 $('pgG').onclick=function(){if(!(bk&&$('pgW').checked))return;var P=purged();del.forEach(function(d){var k=d[0],i=String(d[1]);(P[k]=P[k]||{})[i]=1;DB[k]=DB[k].filter(function(x){return String(x.id)!=i});persist(k);if(user&&db)cref(k).doc(i).delete().catch(fail)});localStorage.setItem('dl3_purged',JSON.stringify(P));closeM();toast('اتمسح نهائياً');rTrash()}}
function rTrash(){var it=[],nm={};DB.sites.forEach(function(x){nm[x.id]=x.name});DB.workers.forEach(function(x){nm['w'+x.id]=x.name});
 DB.sites.filter(function(x){return x.deleted}).forEach(function(x){it.push({c:'sites',k:'موقع',t:x.name,sub:'بكل عماله ودفعاته',x:x})});
 DB.workers.filter(function(x){return x.deleted}).forEach(function(x){it.push({c:'workers',k:'عامل',t:x.name,sub:'موقع: '+(nm[x.siteId]||'—')+' · إجمالي '+fmt(x.total),x:x})});
 DB.pay.filter(function(x){return x.deleted}).forEach(function(x){it.push({c:'pay',k:'دفعة',t:fmt(x.amount)+' ج.م',sub:(nm['w'+x.workerId]||'—')+' · '+x.date+' · '+(nm[x.siteId]||''),x:x})});
 DB.exp.filter(function(x){return x.deleted}).forEach(function(x){it.push({c:'exp',k:'مصروف',t:x.title+' · '+fmt(x.amount),sub:(nm[x.siteId]||'—')+' · '+x.date,x:x})});
 it.sort(function(a,b){return n(b.x.delAt)-n(a.x.delAt)});
 $('trash').innerHTML=head('🗑 المهملات','<button class="ghost" data-a="back">← رجوع</button>')+'<p class="mut">أي حاجة بتمسحها بتيجي هنا ومبتتمسحش نهائي. اضغط «استرجاع» وترجع زي ما كانت. «مسح نهائي» بس بإيدك، بعد نسخة احتياطية وتأكيد.</p>'+(it.length?'<div class="panel">'+it.map(function(r){return'<div class="arow"><div class="an"><b>'+esc(r.t)+'</b><small>'+r.k+' · '+esc(r.sub)+'</small></div><span class="hb"><button class="rb ok" data-a="restore" data-c="'+r.c+'" data-id="'+r.x.id+'">استرجاع</button><button class="rb d" data-a="purge" data-c="'+r.c+'" data-id="'+r.x.id+'">مسح نهائي</button></span></div>'}).join('')+'</div>':empty('المهملات فاضية.'))}
/* statement */
function stmt(wid){var w=live('workers').filter(function(x){return x.id==wid})[0];if(!w)return;
 var L=live('pay').filter(function(p){return p.workerId==wid}).sort(function(a,b){return a.date.localeCompare(b.date)||String(a.id).localeCompare(String(b.id))}),run=earned(wid);
 var rows=L.map(function(p){run-=n(p.amount);return'<tr><td>'+p.date.slice(5)+'</td><td>'+esc(p.note||'دفعة')+'</td><td class="neg">-'+fmt(p.amount)+'</td><td>'+fmt(run)+'</td><td class="np"><button class="rb" data-a="editPay" data-id="'+p.id+'" data-w="'+wid+'">✏</button><button class="rb d" data-a="delPay" data-id="'+p.id+'" data-w="'+wid+'">🗑 مسح</button></td></tr>'}).join('');
 openM('<div id="stmB"><h3>كشف حساب: '+esc(w.name)+'</h3><p class="mut">موقع '+esc(site().name)+'</p><div class="scroll"><table class="lt"><thead><tr><th>التاريخ</th><th>البيان</th><th>المبلغ</th><th>الباقي</th><th class="np"></th></tr></thead><tbody><tr><td></td><td>إجمالي المستحق</td><td></td><td>'+fmt(earned(wid))+'</td><td class="np"></td></tr>'+rows+'</tbody></table></div><p><b>الإجمالي '+money(earned(wid))+' · أخد '+money(paid(wid))+' · باقي '+money(bal(wid))+'</b></p></div><div class="act"><button class="btn" id="sP">🖨 طباعة / PDF</button><button class="btn warm" id="sW">📲 واتساب</button><button class="btn alt" id="sX">إغلاق</button></div>');
 $('sX').onclick=closeM;$('sP').onclick=function(){document.body.setAttribute('data-pr','stm');window.print();setTimeout(function(){document.body.removeAttribute('data-pr')},500)};
 $('sW').onclick=function(){var t='حساب '+w.name+' - '+site().name+'\nالإجمالي '+fmt(earned(wid))+' / أخد '+fmt(paid(wid))+' / باقي '+fmt(bal(wid))+' '+cu();window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank')}}
/* global click handler */
function dl(name,blob){var l=document.createElement('a');l.href=URL.createObjectURL(blob);l.download=name;l.click()}
document.addEventListener('click',function(e){var t=e.target;if(t.getAttribute&&t.getAttribute('data-go')){go(t.getAttribute('data-go'));return}
 var op=t.closest&&t.closest('[data-open]');var a=t.getAttribute&&t.getAttribute('data-a'),id=t.getAttribute&&t.getAttribute('data-id');
 if(a){e.stopPropagation();
  if(a=='newSite')siteForm();else if(a=='editSite')siteForm(live('sites').filter(function(s){return s.id==id})[0]);
  else if(a=='newW')wForm();else if(a=='editW')wForm(live('workers').filter(function(w){return w.id==id})[0]);
  else if(a=='trash')go('trash');else if(a=='back')history.back();else if(a=='restore'){restore(t.getAttribute('data-c'),id);toast('اترجع ✔');rTrash()}
  else if(a=='delSite'){var ss=live('sites').filter(function(x){return x.id==id})[0];if(ss&&confirm('نقل الموقع "'+ss.name+'" إلى المهملات؟ كل عماله ودفعاته هتتحفظ وتقدر ترجعه.')){softDel('sites',id);if(cur==id){cur='';localStorage.removeItem('dl3_cur')}toast('اتنقل للمهملات (تقدر ترجعه)');render()}}
  else if(a=='delW'){var ww=live('workers').filter(function(x){return x.id==id})[0];if(ww&&confirm('نقل '+ww.name+' إلى المهملات؟ دفعاته هتتحفظ وتقدر ترجعه.')){softDel('workers',id);toast('اتنقل للمهملات (تقدر ترجعه)');render()}}
  else if(a=='editPay')editPay(id,t.getAttribute('data-w'));else if(a=='editExp')editExp(id);
  else if(a=='purge')purge(t.getAttribute('data-c'),id);
  else if(a=='stm')stmt(id);else if(a=='pay')payForm(id);
  else if(a=='delPay'){if(confirm('نقل هذه الدفعة إلى المهملات؟ تقدر ترجعها.')){softDel('pay',id);stmt(t.getAttribute('data-w'));render()}}
  else if(a=='delExp'){if(confirm('نقل هذا المصروف إلى المهملات؟ تقدر ترجعه.')){softDel('exp',id);rExp()}}
  else if(a=='print'){document.body.setAttribute('data-pr','rep');window.print();setTimeout(function(){document.body.removeAttribute('data-pr')},500)}
  else if(a=='share')window.open('https://wa.me/?text='+encodeURIComponent(repSummary()),'_blank');
  else if(a=='csv'){var rows=[['العامل','الإجمالي','أخد','باقي']].concat(wk(cur).map(function(w){return[w.name,earned(w.id),paid(w.id),bal(w.id)]}));dl('report.csv',new Blob(['\ufeff'+rows.map(function(r){return r.map(function(c){return'"'+String(c).replace(/"/g,'""')+'"'}).join(',')}).join('\r\n')],{type:'text/csv;charset=utf-8'}))}
  else if(a=='bk'){doBackup()}
  return}
 if(op&&!(t.closest('button'))){openSite(op.getAttribute('data-open'))}});
/* firebase */
function setSync(){$('sync').textContent=user?'☁ متزامن':'● محلي';$('sync').className='pill'+(user?' on':'');$('authBtn').textContent=user?'خروج ('+(user.email||'')+')':'☁ تسجيل الدخول للمزامنة'}
function onUser(u){user=u;setSync();unsubs.forEach(function(f){f()});unsubs=[];if(!u)return;
 COLS.forEach(function(c){unsubs.push(cref(c).onSnapshot({includeMetadataChanges:true},function(q){var out={};var PG=purged()[c]||{};q.forEach(function(d){if(PG[d.id]){if(!q.metadata.fromCache)cref(c).doc(d.id).delete().catch(fail);return}out[d.id]=d.data()});
  /* never drop a local record, and keep local edits that are newer than the cloud copy */
  DB[c].forEach(function(r){var k=String(r.id),x=out[k];if(PG[k])return;if(!x||n(r.u)>n(x.u)){out[k]=r;if(!q.metadata.fromCache)cref(c).doc(k).set(r).catch(fail)}});
  DB[c]=Object.keys(out).map(function(k){return out[k]});persist(c);if(!document.activeElement||!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))if($('mdl').hidden)render()},fail))})}
if(CFG&&window.firebase){try{firebase.initializeApp(CFG);db=firebase.firestore();try{db.enablePersistence({synchronizeTabs:true}).catch(function(){})}catch(e){}firebase.auth().onAuthStateChanged(onUser)}catch(e){console.error(e)}}
$('authBtn').onclick=function(){if(!CFG||!window.firebase){toast('المزامنة غير متاحة الآن');return}if(user){firebase.auth().signOut();return}
 openM('<h3>تسجيل الدخول للمزامنة</h3><p class="mut">سجّل دخولك لتظهر بياناتك على كل أجهزتك.</p><button class="btn google" id="gBtn">تسجيل الدخول بحساب Google</button><p class="mut c">أو بالبريد الإلكتروني</p><input id="aMail" type="email" placeholder="Email" dir="ltr"><input id="aPass" type="password" placeholder="Password" dir="ltr"><p class="err" id="aMsg"></p><div class="act"><button class="btn" id="aIn">دخول</button><button class="btn warm" id="aUp">إنشاء حساب</button><button class="btn alt" id="aX">إغلاق</button></div>');
 var done=function(){closeM()},err=function(e){$('aMsg').textContent=e.message};$('aX').onclick=closeM;
 $('gBtn').onclick=function(){firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(done).catch(err)};
 $('aIn').onclick=function(){firebase.auth().signInWithEmailAndPassword($('aMail').value,$('aPass').value).then(done).catch(err)};
 $('aUp').onclick=function(){firebase.auth().createUserWithEmailAndPassword($('aMail').value,$('aPass').value).then(done).catch(err)}};
/* PWA */
if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}
var dip=null,standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone;
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();dip=e;if(!standalone)$('instBtn').hidden=false});
window.addEventListener('appinstalled',function(){$('instBtn').hidden=true;toast('التطبيق اتثبت ✔')});
var ios=/iphone|ipad|ipod/i.test(navigator.userAgent);if(ios&&!standalone)$('instBtn').hidden=false;
$('instBtn').onclick=function(){if(dip){dip.prompt();dip=null;$('instBtn').hidden=true}else openM('<h3>تثبيت التطبيق</h3><p>'+(ios?'من زرار المشاركة في سفاري اختار «إضافة إلى الشاشة الرئيسية».':'من قائمة المتصفح (⋮) اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».')+'</p><div class="act"><button class="btn" id="iX">تمام</button></div>'),$('iX')&&($('iX').onclick=closeM)};
window.addEventListener('online',function(){setSync()});window.addEventListener('offline',function(){$('sync').textContent='✈ بدون إنترنت (بياناتك محفوظة)'});
if(!site())cur='';go(cur&&site()?'workers':'sites');
})();
