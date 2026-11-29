(function(){
var $=function(i){return document.getElementById(i)};
var K='contractor_daily_log_v2',OLD='contractor_daily_log_v1';
var user=null,db=null,unsub=null,editing=null,CFG=window.FIREBASE_CONFIG;
function S(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
function load(){var a=S(K,null);if(a==null){a=S(OLD,[]);localStorage.setItem(K,JSON.stringify(a))}return a}
function save(a){localStorage.setItem(K,JSON.stringify(a))}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function n(x){return Number(x)||0}
function fmt(x){return n(x).toLocaleString('en-US',{maximumFractionDigits:2})}
function tot(r){return n(r.wages)+n(r.materials)+n(r.equip)}
function toast(m){var e=$('toast');e.textContent=m;e.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(function(){e.hidden=true},3000)}
function today(){var d=new Date(),p=function(x){return String(x).padStart(2,'0')};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())}
function col(){return db.collection('users').doc(user.uid).collection('logs')}
function cloudSave(r){if(user&&db)col().doc(String(r.id)).set(r).catch(fail)}
function cloudDel(id){if(user&&db)col().doc(String(id)).delete().catch(fail)}
function fail(e){toast('⚠ '+(e&&e.message||e))}
function show(t){document.querySelectorAll('.pane').forEach(function(p){p.hidden=p.id!=t});document.querySelectorAll('.tabs button').forEach(function(b){b.className=b.getAttribute('data-t')==t?'on':''});window.scrollTo(0,0)}
document.querySelectorAll('.tabs button').forEach(function(b){b.onclick=function(){if(b.getAttribute('data-t')=='add'&&!editing)resetForm();show(b.getAttribute('data-t'))}});
$('heroBtn').onclick=function(){resetForm();show('add')};
function resetForm(){editing=null;$('f').reset();$('date').value=today();$('hours').value=8;['workers','wages','materials','equip'].forEach(function(i){$(i).value=0});$('fTitle').textContent='تسجيل يومية';$('cancelBtn').hidden=true}
$('cancelBtn').onclick=function(){resetForm();show('list')};
$('f').onsubmit=function(e){e.preventDefault();var a=load();
 var r={id:editing?editing.id:Date.now(),date:$('date').value,project:$('project').value.trim(),sup:$('sup').value.trim(),workers:n($('workers').value),hours:n($('hours').value),wages:n($('wages').value),materials:n($('materials').value),equip:n($('equip').value),status:$('status').value,work:$('work').value.trim(),notes:$('notes').value.trim()};
 if(editing)a=a.map(function(x){return x.id==r.id?r:x});else a.unshift(r);
 save(a);cloudSave(r);toast(editing?'تم تحديث اليومية ✔':'تم حفظ اليومية ✔');resetForm();render();show('list')};
function filtered(){var a=load(),p=$('fp').value,s=$('fs').value,f=$('ff').value,t=$('ft').value,q=$('q').value.trim();
 return a.filter(function(r){return(!p||r.project==p)&&(!s||r.status==s)&&(!f||r.date>=f)&&(!t||r.date<=t)&&(!q||((r.work||'')+(r.notes||'')+r.project+(r.sup||'')).indexOf(q)>-1)}).sort(function(x,y){return y.date.localeCompare(x.date)||y.id-x.id})}
function charts(all){var now=new Date(),M=[],i;
 for(i=5;i>=0;i--){var d=new Date(now.getFullYear(),now.getMonth()-i,1);M.push({k:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),l:d.toLocaleDateString('ar-EG',{month:'short'}),v:0})}
 all.forEach(function(r){var k=(r.date||'').slice(0,7);M.forEach(function(m){if(m.k==k)m.v+=tot(r)})});
 var mx=Math.max.apply(null,M.map(function(m){return m.v}).concat([1])),s='<svg viewBox="0 0 300 150" class="bars">';
 M.forEach(function(m,j){var h=Math.max(m.v?4:2,m.v/mx*110),x=j*50+10;s+='<rect class="bb" x="'+x+'" y="'+(120-h)+'" width="30" height="'+h+'" rx="'+Math.min(8,h/2)+'" style="animation-delay:'+(j*70)+'ms"/><text x="'+(x+15)+'" y="141" text-anchor="middle">'+m.l+'</text>'});
 $('barC').innerHTML=s+'</svg>';
 var w=0,mt=0,e=0;all.forEach(function(r){w+=n(r.wages);mt+=n(r.materials);e+=n(r.equip)});
 var V=[w,mt,e],L=['أجور العمالة','مواد','معدات ونقل'],C=['#fb923c','#f43f5e','#fbbf24'],T=w+mt+e,R=44,CI=2*Math.PI*R,off=0;
 var ds='<div class="donw"><svg viewBox="0 0 120 120" class="don"><circle cx="60" cy="60" r="'+R+'" fill="none" stroke="#ffffff14" stroke-width="16"/>';
 if(T)V.forEach(function(v,j){if(!v)return;var len=v/T*CI;ds+='<circle cx="60" cy="60" r="'+R+'" fill="none" stroke="'+C[j]+'" stroke-width="16" stroke-dasharray="'+len+' '+(CI-len)+'" stroke-dashoffset="'+(-off)+'" transform="rotate(-90 60 60)"/>';off+=len});
 ds+='<text x="60" y="66" text-anchor="middle" class="dt">'+(T?Math.round(w/T*100)+'%':'0%')+'</text></svg><ul class="leg">'+L.map(function(x,j){return'<li><i style="background:'+C[j]+'"></i>'+x+' <b>'+fmt(V[j])+'</b></li>'}).join('')+'</ul></div>';
 $('donC').innerHTML=ds}
function render(){var all=load(),a=filtered();charts(all);
 var ps=[];all.forEach(function(r){if(ps.indexOf(r.project)<0)ps.push(r.project)});
 $('plist').innerHTML=ps.map(function(p){return'<option value="'+esc(p)+'">'}).join('');
 var cur=$('fp').value;$('fp').innerHTML='<option value="">كل المشاريع</option>'+ps.map(function(p){return'<option>'+esc(p)+'</option>'}).join('');$('fp').value=cur;
 var tw=0,tm=0,te=0,hr=0;all.forEach(function(r){tw+=n(r.wages);tm+=n(r.materials);te+=n(r.equip);hr+=n(r.workers)*n(r.hours)});
 var cs=['#d97706','#2563eb','#059669','#7c3aed','#dc2626','#0891b2','#db2777'];
 $('cards').innerHTML=[[all.length,'عدد اليوميات'],[ps.length,'عدد المشاريع'],[fmt(tw),'إجمالي الأجور'],[fmt(tm),'إجمالي المواد'],[fmt(te),'معدات ونقل'],[fmt(tw+tm+te),'إجمالي المصروفات'],[fmt(hr),'ساعات عمل (عامل×ساعة)']].map(function(c,i){return'<div class="card" style="--c:'+cs[i]+'"><em>'+['📋','🏗️','👷','🧱','🚚','💰','⏱️'][i]+'</em><b>'+c[0]+'</b><span>'+c[1]+'</span></div>'}).join('');
 var rec=all.slice().sort(function(x,y){return y.date.localeCompare(x.date)||y.id-x.id}).slice(0,6);
 $('recent').innerHTML=rec.length?rec.map(function(r){return'<tr><td>'+r.date+'</td><td>'+esc(r.project)+'</td><td>'+r.workers+'</td><td><b>'+fmt(tot(r))+'</b></td><td><span class="tag '+esc(r.status)+'">'+esc(r.status)+'</span></td></tr>'}).join(''):'<tr><td colspan="5">لا توجد يوميات بعد.</td></tr>';
 $('tbl').tBodies[0].innerHTML=a.length?a.map(function(r){return'<tr><td>'+r.date+'</td><td>'+esc(r.project)+(r.sup?'<br><small>'+esc(r.sup)+'</small>':'')+'</td><td>'+r.workers+'</td><td>'+r.hours+'</td><td>'+fmt(r.wages)+'</td><td>'+fmt(r.materials)+'</td><td>'+fmt(r.equip)+'</td><td><b>'+fmt(tot(r))+'</b></td><td><span class="tag '+esc(r.status)+'">'+esc(r.status)+'</span></td><td>'+esc(r.work)+(r.notes?'<br><small>'+esc(r.notes)+'</small>':'')+'</td><td><button class="rb" data-e="'+r.id+'">تعديل</button><button class="rb d" data-id="'+r.id+'">حذف</button></td></tr>'}).join(''):'<tr><td colspan="11">لا توجد يوميات.</td></tr>';
 var by={};all.forEach(function(r){var s=by[r.project]||(by[r.project]={d:0,t:0});s.d++;s.t+=tot(r)});
 var mx=Math.max.apply(null,Object.keys(by).map(function(k){return by[k].t}).concat([1]));
 $('sum').innerHTML=Object.keys(by).map(function(k){return'<div class="srow"><div>'+esc(k)+' ('+by[k].d+' يومية)</div><div class="barbg"><div class="bar" style="width:'+Math.max(2,by[k].t/mx*100)+'%"></div></div><div><b>'+fmt(by[k].t)+'</b></div></div>'}).join('')||'<p class="mut">لا توجد بيانات.</p>';
 var m={};all.forEach(function(r){var k=(r.date||'').slice(0,7);var s=m[k]||(m[k]={d:0,w:0,m:0,e:0});s.d++;s.w+=n(r.wages);s.m+=n(r.materials);s.e+=n(r.equip)});
 $('mon').innerHTML=Object.keys(m).sort().reverse().map(function(k){var s=m[k];return'<tr><td>'+k+'</td><td>'+s.d+'</td><td>'+fmt(s.w)+'</td><td>'+fmt(s.m)+'</td><td>'+fmt(s.e)+'</td><td><b>'+fmt(s.w+s.m+s.e)+'</b></td></tr>'}).join('')||'<tr><td colspan="6">لا توجد بيانات.</td></tr>'}
$('tbl').onclick=function(e){var id=e.target.getAttribute('data-id'),ed=e.target.getAttribute('data-e');
 if(id&&confirm('حذف هذه اليومية؟')){save(load().filter(function(r){return String(r.id)!=id}));cloudDel(id);render()}
 if(ed){var r=load().filter(function(x){return String(x.id)==ed})[0];if(!r)return;editing=r;
  $('date').value=r.date;$('project').value=r.project;$('sup').value=r.sup||'';$('workers').value=r.workers;$('hours').value=r.hours;$('wages').value=r.wages;$('materials').value=r.materials;$('equip').value=r.equip||0;$('status').value=r.status;$('work').value=r.work;$('notes').value=r.notes||'';
  $('fTitle').textContent='تعديل اليومية';$('cancelBtn').hidden=false;show('add')}};
['fp','fs','ff','ft','q'].forEach(function(i){$(i).oninput=render});
$('prt').onclick=function(){window.print()};
function dl(name,blob){var l=document.createElement('a');l.href=URL.createObjectURL(blob);l.download=name;l.click()}
$('exp').onclick=function(){var a=filtered(),h=['التاريخ','المشروع','المشرف','العمال','الساعات','الأجور','المواد','معدات','الإجمالي','الحالة','العمل','ملاحظات'];
 var rows=[h].concat(a.map(function(r){return[r.date,r.project,r.sup||'',r.workers,r.hours,r.wages,r.materials,r.equip||0,tot(r),r.status,r.work,r.notes||'']}));
 dl('daily-log.csv',new Blob(['\ufeff'+rows.map(function(r){return r.map(function(c){return'"'+String(c).replace(/"/g,'""')+'"'}).join(',')}).join('\r\n')],{type:'text/csv;charset=utf-8'}))};
$('bk').onclick=function(){dl('daily-log-backup.json',new Blob([JSON.stringify(load())],{type:'application/json'}))};
$('imp').onchange=function(){var f=this.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){try{var a=JSON.parse(rd.result);if(!Array.isArray(a))throw 0;var cur=load(),ids={};cur.forEach(function(r){ids[r.id]=1});a.forEach(function(r){if(r&&r.id&&!ids[r.id]){cur.push(r);cloudSave(r)}});save(cur);render();toast('تم الاستيراد ✔')}catch(e){toast('ملف غير صالح')}};rd.readAsText(f)};
/* firebase */
function setSync(){$('sync').textContent=user?'☁ متزامن':'● محلي';$('sync').className='pill'+(user?' on':'');$('authBtn').textContent=user?'خروج ('+(user.email||'')+')':'☁ تسجيل الدخول للمزامنة'}
function onUser(u){user=u;setSync();if(unsub){unsub();unsub=null}if(!u)return;var first=true;
 unsub=col().onSnapshot(function(q){var cloud={};q.forEach(function(d){cloud[d.id]=d.data()});var local=load(),map={};
  Object.keys(cloud).forEach(function(k){map[k]=cloud[k]});
  if(first){local.forEach(function(r){if(!map[String(r.id)]){map[String(r.id)]=r;cloudSave(r)}});first=false}
  save(Object.keys(map).map(function(k){return map[k]}));render()},fail)}
if(CFG&&window.firebase){try{firebase.initializeApp(CFG);db=firebase.firestore();firebase.auth().onAuthStateChanged(onUser)}catch(e){console.error(e)}}
$('authBtn').onclick=function(){if(!CFG||!window.firebase){toast('المزامنة غير متاحة الآن');return}if(user){firebase.auth().signOut();return}$('authModal').hidden=false};
$('aX').onclick=function(){$('authModal').hidden=true};
function done(){$('authModal').hidden=true;$('aMsg').textContent=''}
function err(e){$('aMsg').textContent=e.message}
$('gBtn').onclick=function(){firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(done).catch(err)};
$('aIn').onclick=function(){firebase.auth().signInWithEmailAndPassword($('aMail').value,$('aPass').value).then(done).catch(err)};
$('aUp').onclick=function(){firebase.auth().createUserWithEmailAndPassword($('aMail').value,$('aPass').value).then(done).catch(err)};
resetForm();render();
})();
