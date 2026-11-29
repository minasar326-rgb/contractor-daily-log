(function(){
var $=function(i){return document.getElementById(i)};
var COLS=['sites','workers','att','pay','exp'],DB={},user=null,db=null,unsubs=[],CFG=window.FIREBASE_CONFIG;
var cur=localStorage.getItem('dl3_cur')||'',page='sites',attDate='',repFrom='',repTo='',payFilter='';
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
function put(c,o){var i=-1;DB[c].forEach(function(x,j){if(x.id==o.id)i=j});if(i<0)DB[c].push(o);else DB[c][i]=o;persist(c);if(user&&db)cref(c).doc(String(o.id)).set(o).catch(fail)}
function rm(c,id){DB[c]=DB[c].filter(function(x){return x.id!=id});persist(c);if(user&&db)cref(c).doc(String(id)).delete().catch(fail)}
function site(){return DB.sites.filter(function(s){return s.id==cur})[0]}
function cu(){var s=site();return s&&s.cur||'ج.م'}
function money(x){return fmt(x)+' '+cu()}
function wk(sid){return DB.workers.filter(function(w){return w.siteId==sid}).sort(function(a,b){return (a.name||'').localeCompare(b.name||'','ar')})}
function earned(wid,from,to){return DB.att.filter(function(a){return a.workerId==wid&&(!from||a.date>=from)&&(!to||a.date<=to)}).reduce(function(s,a){return s+n(a.days)*n(a.rate)},0)}
function days(wid,from,to){return DB.att.filter(function(a){return a.workerId==wid&&(!from||a.date>=from)&&(!to||a.date<=to)}).reduce(function(s,a){return s+n(a.days)},0)}
function paid(wid,from,to){return DB.pay.filter(function(p){return p.workerId==wid&&(!from||p.date>=from)&&(!to||p.date<=to)}).reduce(function(s,p){return s+n(p.amount)},0)}
function bal(wid){return earned(wid)-paid(wid)}
function siteTot(sid){var ws=wk(sid),e=0,p=0;ws.forEach(function(w){e+=earned(w.id);p+=paid(w.id)});var x=DB.exp.filter(function(r){return r.siteId==sid}).reduce(function(s,r){return s+n(r.amount)},0);return{w:ws.length,e:e,p:p,r:e-p,x:x}}
/* ---------- navigation ---------- */
function go(p){page=p;document.querySelectorAll('.pane').forEach(function(e){e.hidden=e.id!=p});document.querySelectorAll('.tabs button').forEach(function(b){b.className=b.getAttribute('data-t')==p?'on':''});document.body.className=site()&&p!='sites'?'insite':'';render();window.scrollTo(0,0)}
function openSite(id){cur=id;localStorage.setItem('dl3_cur',id);go('dash')}
document.querySelectorAll('.tabs button').forEach(function(b){b.onclick=function(){var t=b.getAttribute('data-t');if(t!='sites'&&!site()){toast('اختر موقعاً أولاً');return}go(t)}});
$('backBtn').onclick=function(){go('sites')};
function chrome(){var s=site(),ins=s&&page!='sites';$('backBtn').hidden=!ins;$('siteName').hidden=!ins;if(ins)$('siteName').textContent='🏗 '+s.name;document.body.className=ins?'insite':''}
/* ---------- modal ---------- */
function openM(h){$('mbox').innerHTML=h;$('mdl').hidden=false}
function closeM(){$('mdl').hidden=true;$('mbox').innerHTML=''}
$('mdl').onclick=function(e){if(e.target==$('mdl'))closeM()};
/* ---------- render ---------- */
function render(){chrome();var f={sites:rSites,dash:rDash,workers:rWorkers,att:rAtt,pay:rPay,exp:rExp,rep:rRep}[page];if(page!='sites'&&!site()){page='sites';return render()}f()}
function head(t,btn){return'<div class="ph"><h2>'+t+'</h2>'+(btn||'')+'</div>'}
function empty(m){return'<div class="empty">'+m+'</div>'}
/* sites */
function rSites(){var a=DB.sites.slice().sort(function(x,y){return (y.created||'').localeCompare(x.created||'')});
 $('sites').innerHTML=head('مواقع العمل','<button class="btn" data-a="newSite">+ موقع جديد</button>')+
 (a.length?'<div class="sgrid">'+a.map(function(s){var t=siteTot(s.id);return'<div class="card sc" data-open="'+s.id+'"><div class="sch"><h3>🏗 '+esc(s.name)+'</h3><button class="rb" data-a="editSite" data-id="'+s.id+'">تعديل</button></div><div class="mut">'+esc(s.note||'')+'</div><div class="mini"><div><b>'+t.w+'</b><span>عامل</span></div><div><b>'+fmt(t.e)+'</b><span>مستحق</span></div><div><b>'+fmt(t.p)+'</b><span>مدفوع</span></div><div class="'+(t.r>0?'hot':'')+'"><b>'+fmt(t.r)+'</b><span>باقي</span></div></div></div>'}).join('')+'</div>':empty('لسه مفيش مواقع. اضغط "+ موقع جديد" وابدأ. كل موقع بعماله وحضوره ودفعاته مستقل تماماً عن أي موقع تاني.'))}
function siteForm(s){s=s||{};openM('<h3>'+(s.id?'تعديل الموقع':'موقع جديد')+'</h3><label>اسم الموقع *</label><input id="fName" value="'+esc(s.name)+'" placeholder="مثال: عمارة الحي الثالث"><label>ملاحظة (العنوان أو المالك)</label><input id="fNote" value="'+esc(s.note)+'"><label>العملة</label><input id="fCur" value="'+esc(s.cur||'ج.م')+'"><div class="act"><button class="btn" id="fSave">حفظ</button><button class="btn alt" id="fX">إلغاء</button>'+(s.id?'<button class="btn red" id="fDel">حذف الموقع</button>':'')+'</div>');
 $('fX').onclick=closeM;$('fSave').onclick=function(){var nm=$('fName').value.trim();if(!nm){toast('اكتب اسم الموقع');return}var o={id:s.id||uid(),name:nm,note:$('fNote').value.trim(),cur:$('fCur').value.trim()||'ج.م',created:s.created||today()};put('sites',o);closeM();if(!s.id)openSite(o.id);else render()};
 if(s.id)$('fDel').onclick=function(){if(!confirm('حذف الموقع "'+s.name+'" بكل عماله وحضوره ودفعاته؟ لا يمكن التراجع.'))return;['workers','att','pay','exp'].forEach(function(c){DB[c].filter(function(x){return x.siteId==s.id}).forEach(function(x){rm(c,x.id)})});rm('sites',s.id);if(cur==s.id){cur='';localStorage.removeItem('dl3_cur')}closeM();go('sites')}}
/* dashboard */
function rDash(){var s=site(),t=siteTot(s.id),ws=wk(s.id),td=today(),present=0;
 ws.forEach(function(w){present+=DB.att.filter(function(a){return a.workerId==w.id&&a.date==td&&n(a.days)>0}).length});
 var cs=['#f59e0b','#fb923c','#34d399','#f43f5e','#60a5fa','#a78bfa'],ic=['👷','💵','✅','⏳','🧱','📊'],v=[ws.length+' ('+present+' حاضر اليوم)',fmt(t.e),fmt(t.p),fmt(t.r),fmt(t.x),fmt(t.e+t.x)],l=['عدد العمال','مستحق العمال','مدفوع للعمال','باقي للعمال','مصروفات مواد','إجمالي تكلفة الموقع'];
 var days7=[],i;for(i=6;i>=0;i--){var d=addDays(td,-i),e=0;DB.att.forEach(function(a){if(a.siteId==s.id&&a.date==d)e+=n(a.days)*n(a.rate)});days7.push({d:d,e:e})}
 var mx=Math.max.apply(null,days7.map(function(x){return x.e}).concat([1])),sv='<svg viewBox="0 0 300 150" class="bars">';
 days7.forEach(function(x,j){var h=Math.max(x.e?4:2,x.e/mx*108),xx=j*42+8;sv+='<rect class="bb" x="'+xx+'" y="'+(118-h)+'" width="26" height="'+h+'" rx="'+Math.min(7,h/2)+'"/><text x="'+(xx+13)+'" y="138" text-anchor="middle">'+x.d.slice(8)+'</text>'});sv+='</svg>';
 var R=44,CI=2*Math.PI*R,pp=t.e?Math.min(1,t.p/t.e):0,len=pp*CI,dn='<div class="donw"><svg viewBox="0 0 120 120" class="don"><circle cx="60" cy="60" r="'+R+'" fill="none" stroke="#ffffff1a" stroke-width="16"/><circle cx="60" cy="60" r="'+R+'" fill="none" stroke="#fb923c" stroke-width="16" stroke-linecap="round" stroke-dasharray="'+len+' '+(CI-len)+'" transform="rotate(-90 60 60)"/><text x="60" y="66" text-anchor="middle" class="dt">'+Math.round(pp*100)+'%</text></svg><ul class="leg"><li><i style="background:#fb923c"></i>مدفوع <b>'+fmt(t.p)+'</b></li><li><i style="background:#ffffff40"></i>باقي <b>'+fmt(t.r)+'</b></li></ul></div>';
 var top=ws.map(function(w){return{w:w,b:bal(w.id)}}).filter(function(x){return x.b>0}).sort(function(a,b){return b.b-a.b}).slice(0,5);
 $('dash').innerHTML=head('🏗 '+esc(s.name),'<div class="hb"><button class="btn" data-go="att">✅ تسجيل حضور اليوم</button><button class="btn alt" data-go="pay">💵 دفعة</button></div>')+
 '<div class="stats">'+l.map(function(x,j){return'<div class="card" style="--c:'+cs[j]+'"><em>'+ic[j]+'</em><b>'+v[j]+'</b><span>'+x+'</span></div>'}).join('')+'</div>'+
 '<div class="charts"><div class="gc"><h3>أجور آخر 7 أيام</h3>'+sv+'</div><div class="gc"><h3>المدفوع من المستحق</h3>'+dn+'</div></div>'+
 '<div class="gc"><h3>أعلى المتبقي للعمال</h3>'+(top.length?top.map(function(x){return'<div class="srow"><div>'+esc(x.w.name)+'</div><div class="barbg"><div class="bar" style="width:'+Math.max(4,x.b/top[0].b*100)+'%"></div></div><div><b>'+money(x.b)+'</b></div></div>'}).join(''):'<p class="mut">مفيش متبقي عند حد.</p>')+'</div>'}
/* workers */
function wForm(w){w=w||{};openM('<h3>'+(w.id?'تعديل عامل':'عامل جديد')+'</h3><label>الاسم *</label><input id="wn" value="'+esc(w.name)+'"><label>المهنة</label><input id="wt" value="'+esc(w.trade)+'" placeholder="مثال: نجار، سباك، عامل"><label>اليومية (الأجر في اليوم) *</label><input id="wr" type="number" min="0" step="any" inputmode="decimal" value="'+esc(w.rate||'')+'"><label>رقم الموبايل</label><input id="wp" inputmode="tel" value="'+esc(w.phone)+'"><div class="act"><button class="btn" id="wS">حفظ</button><button class="btn alt" id="wX">إلغاء</button>'+(w.id?'<button class="btn red" id="wD">حذف</button>':'')+'</div>');
 $('wX').onclick=closeM;$('wS').onclick=function(){var nm=$('wn').value.trim();if(!nm){toast('اكتب الاسم');return}var o={id:w.id||uid(),siteId:cur,name:nm,trade:$('wt').value.trim(),rate:n($('wr').value),phone:$('wp').value.trim()};put('workers',o);closeM();render()};
 if(w.id)$('wD').onclick=function(){if(!confirm('حذف '+w.name+' وكل حضوره ودفعاته؟'))return;DB.att.filter(function(a){return a.workerId==w.id}).forEach(function(a){rm('att',a.id)});DB.pay.filter(function(a){return a.workerId==w.id}).forEach(function(a){rm('pay',a.id)});rm('workers',w.id);closeM();render()}}
function rWorkers(){var ws=wk(cur),tE=0,tP=0;
 var rows=ws.map(function(w){var e=earned(w.id),p=paid(w.id),b=e-p;tE+=e;tP+=p;return'<tr><td><b>'+esc(w.name)+'</b><br><small>'+esc(w.trade||'')+'</small></td><td>'+fmt(w.rate)+'</td><td>'+fmt(days(w.id))+'</td><td>'+fmt(e)+'</td><td>'+fmt(p)+'</td><td class="'+(b>0?'hot':'')+'"><b>'+fmt(b)+'</b></td><td class="ac"><button class="rb" data-a="stm" data-id="'+w.id+'">كشف</button>'+(b>0?'<button class="rb ok" data-a="settle" data-id="'+w.id+'">صرف الباقي</button>':'')+'<button class="rb" data-a="editW" data-id="'+w.id+'">تعديل</button></td></tr>'}).join('');
 $('workers').innerHTML=head('العمال','<button class="btn" data-a="newW">+ عامل</button>')+(ws.length?'<div class="panel scroll"><table class="lt"><thead><tr><th>العامل</th><th>اليومية</th><th>أيام</th><th>مستحق</th><th>مدفوع</th><th>باقي</th><th></th></tr></thead><tbody>'+rows+'</tbody><tfoot><tr><td colspan="3"><b>الإجمالي</b></td><td><b>'+fmt(tE)+'</b></td><td><b>'+fmt(tP)+'</b></td><td class="hot"><b>'+fmt(tE-tP)+'</b></td><td></td></tr></tfoot></table></div>':empty('ضيف العمال بأسمائهم واليومية بتاعة كل واحد.'))}
/* attendance */
function rAtt(){if(!attDate)attDate=today();var ws=wk(cur),tot=0;
 var rows=ws.map(function(w){var a=DB.att.filter(function(x){return x.id=='a_'+w.id+'_'+attDate})[0],d=a?n(a.days):null;if(d)tot+=d*n(a.rate);
 return'<div class="arow"><div class="an"><b>'+esc(w.name)+'</b><small>'+esc(w.trade||'')+' · '+fmt(w.rate)+'/يوم</small></div><div class="chips">'+[[0,'غائب'],[0.5,'نصف'],[1,'يوم'],[1.5,'يوم ونصف'],[2,'يومين']].map(function(c){return'<button class="chip'+(d===c[0]?' on':'')+'" data-a="mark" data-id="'+w.id+'" data-v="'+c[0]+'">'+c[1]+'</button>'}).join('')+'</div></div>'}).join('');
 $('att').innerHTML=head('تسجيل الحضور','<div class="hb"><button class="ghost" id="dPrev">▶</button><input type="date" id="dIn" value="'+attDate+'"><button class="ghost" id="dNext">◀</button></div>')+
 (ws.length?'<div class="panel"><div class="bar2"><button class="btn sm" data-a="allP">الكل حاضر</button><span class="mut">أجور اليوم: <b>'+money(tot)+'</b></span></div>'+rows+'</div>':empty('ضيف عمال الأول من تبويب العمال.'));
 var di=$('dIn');if(di)di.onchange=function(){attDate=di.value||today();rAtt()};$('dPrev').onclick=function(){attDate=addDays(attDate,-1);rAtt()};$('dNext').onclick=function(){attDate=addDays(attDate,1);rAtt()}}
function mark(wid,v){var w=DB.workers.filter(function(x){return x.id==wid})[0];if(!w)return;var id='a_'+wid+'_'+attDate,old=DB.att.filter(function(a){return a.id==id})[0];put('att',{id:id,siteId:cur,workerId:wid,date:attDate,days:v,rate:old?old.rate:n(w.rate)})}
/* payments */
function rPay(){var ws=wk(cur),ids=ws.map(function(w){return w.id}),nm={};ws.forEach(function(w){nm[w.id]=w.name});
 var l=DB.pay.filter(function(p){return p.siteId==cur&&(!payFilter||p.workerId==payFilter)}).sort(function(a,b){return b.date.localeCompare(a.date)||String(b.id).localeCompare(String(a.id))});
 var sum=l.reduce(function(s,p){return s+n(p.amount)},0);
 $('pay').innerHTML=head('الدفعات والسلف')+(ws.length?'<div class="panel"><div class="grid"><div><label>العامل *</label><select id="pW">'+ws.map(function(w){return'<option value="'+w.id+'">'+esc(w.name)+' (باقي '+fmt(bal(w.id))+')</option>'}).join('')+'</select></div><div><label>المبلغ *</label><input id="pA" type="number" min="0" step="any" inputmode="decimal"></div><div><label>النوع</label><select id="pT"><option value="pay">دفعة / أسبوعية</option><option value="adv">سلفة</option></select></div><div><label>التاريخ</label><input id="pD" type="date" value="'+today()+'"></div><div class="full"><label>ملاحظة</label><input id="pN" placeholder="اختياري"></div></div><div class="act"><button class="btn" id="pS">💾 تسجيل الدفعة</button></div></div>'+
 '<div class="panel"><div class="bar2"><select id="pF"><option value="">كل العمال</option>'+ws.map(function(w){return'<option value="'+w.id+'"'+(payFilter==w.id?' selected':'')+'>'+esc(w.name)+'</option>'}).join('')+'</select><span class="mut">الإجمالي: <b>'+money(sum)+'</b></span></div><div class="scroll"><table class="lt"><thead><tr><th>التاريخ</th><th>العامل</th><th>النوع</th><th>المبلغ</th><th>ملاحظة</th><th></th></tr></thead><tbody>'+(l.length?l.map(function(p){return'<tr><td>'+p.date+'</td><td>'+esc(nm[p.workerId]||'—')+'</td><td><span class="tag '+(p.type=='adv'?'adv':'')+'">'+(p.type=='adv'?'سلفة':'دفعة')+'</span></td><td><b>'+fmt(p.amount)+'</b></td><td>'+esc(p.note||'')+'</td><td><button class="rb d" data-a="delPay" data-id="'+p.id+'">حذف</button></td></tr>'}).join(''):'<tr><td colspan="6">لا توجد دفعات.</td></tr>')+'</tbody></table></div></div>':empty('ضيف عمال الأول.'));
 if($('pS')){$('pS').onclick=function(){var a=n($('pA').value);if(a<=0){toast('اكتب المبلغ');return}put('pay',{id:uid(),siteId:cur,workerId:$('pW').value,amount:a,type:$('pT').value,date:$('pD').value||today(),note:$('pN').value.trim()});toast('تم تسجيل الدفعة ✔');rPay()};$('pF').onchange=function(){payFilter=$('pF').value;rPay()}}}
/* expenses */
function rExp(){var l=DB.exp.filter(function(x){return x.siteId==cur}).sort(function(a,b){return b.date.localeCompare(a.date)}),sum=l.reduce(function(s,x){return s+n(x.amount)},0);
 $('exp').innerHTML=head('مصروفات الموقع (مواد ومعدات ونقل)')+'<div class="panel"><div class="grid"><div><label>البند *</label><input id="eT" placeholder="مثال: أسمنت 20 شيكارة"></div><div><label>المبلغ *</label><input id="eA" type="number" min="0" step="any" inputmode="decimal"></div><div><label>النوع</label><select id="eC"><option>مواد</option><option>معدات</option><option>نقل</option><option>أخرى</option></select></div><div><label>التاريخ</label><input id="eD" type="date" value="'+today()+'"></div></div><div class="act"><button class="btn" id="eS">💾 تسجيل</button></div></div><div class="panel"><div class="bar2"><span class="mut">الإجمالي: <b>'+money(sum)+'</b></span></div><div class="scroll"><table class="lt"><thead><tr><th>التاريخ</th><th>البند</th><th>النوع</th><th>المبلغ</th><th></th></tr></thead><tbody>'+(l.length?l.map(function(x){return'<tr><td>'+x.date+'</td><td>'+esc(x.title)+'</td><td>'+esc(x.cat)+'</td><td><b>'+fmt(x.amount)+'</b></td><td><button class="rb d" data-a="delExp" data-id="'+x.id+'">حذف</button></td></tr>'}).join(''):'<tr><td colspan="5">لا توجد مصروفات.</td></tr>')+'</tbody></table></div></div>';
 $('eS').onclick=function(){var t=$('eT').value.trim(),a=n($('eA').value);if(!t||a<=0){toast('اكتب البند والمبلغ');return}put('exp',{id:uid(),siteId:cur,title:t,amount:a,cat:$('eC').value,date:$('eD').value||today()});toast('تم ✔');rExp()}}
/* report */
function repSummary(){var s=site(),ws=wk(cur),f=repFrom,t=repTo,L=['📋 تقرير موقع: '+s.name,'الفترة: '+f+' إلى '+t,''],tE=0,tP=0;
 ws.forEach(function(w){var e=earned(w.id,f,t),p=paid(w.id,f,t);tE+=e;tP+=p;L.push('• '+w.name+': '+fmt(days(w.id,f,t))+' يوم، مستحق '+fmt(e)+'، مدفوع '+fmt(p)+'، باقي إجمالي '+fmt(bal(w.id)))});
 L.push('','الإجمالي: مستحق '+fmt(tE)+' / مدفوع '+fmt(tP)+' '+cu());return L.join('\n')}
function rRep(){if(!repTo){repTo=today();repFrom=addDays(repTo,-6)}var s=site(),ws=wk(cur),f=repFrom,t=repTo,tE=0,tP=0,tD=0;
 var rows=ws.map(function(w){var e=earned(w.id,f,t),p=paid(w.id,f,t),d=days(w.id,f,t);tE+=e;tP+=p;tD+=d;return'<tr><td>'+esc(w.name)+'</td><td>'+fmt(d)+'</td><td>'+fmt(e)+'</td><td>'+fmt(p)+'</td><td class="'+(bal(w.id)>0?'hot':'')+'"><b>'+fmt(bal(w.id))+'</b></td></tr>'}).join('');
 var x=DB.exp.filter(function(r){return r.siteId==cur&&r.date>=f&&r.date<=t}).reduce(function(q,r){return q+n(r.amount)},0);
 $('rep').innerHTML=head('تقرير الفترة','<div class="hb"><input type="date" id="rF" value="'+f+'"><input type="date" id="rT" value="'+t+'"></div>')+'<div class="panel" id="repBody"><h3>🏗 '+esc(s.name)+' · من '+f+' إلى '+t+'</h3><div class="scroll"><table class="lt"><thead><tr><th>العامل</th><th>أيام</th><th>مستحق الفترة</th><th>مدفوع الفترة</th><th>باقي إجمالي</th></tr></thead><tbody>'+rows+'</tbody><tfoot><tr><td><b>الإجمالي</b></td><td><b>'+fmt(tD)+'</b></td><td><b>'+fmt(tE)+'</b></td><td><b>'+fmt(tP)+'</b></td><td class="hot"><b>'+fmt(tE-tP)+'</b></td></tr></tfoot></table></div><p class="mut">مصروفات المواد في الفترة: <b>'+money(x)+'</b></p></div><div class="act"><button class="btn" data-a="print">🖨 طباعة / PDF</button><button class="btn warm" data-a="share">📲 مشاركة واتساب</button><button class="btn alt" data-a="csv">⬇ Excel/CSV</button><button class="btn alt" data-a="bk">نسخة احتياطية</button><label class="btn alt">استيراد<input type="file" id="imp" accept=".json" hidden></label></div>';
 $('rF').onchange=function(){repFrom=$('rF').value;rRep()};$('rT').onchange=function(){repTo=$('rT').value;rRep()};
 $('imp').onchange=function(){var fl=this.files[0];if(!fl)return;var rd=new FileReader();rd.onload=function(){try{var o=JSON.parse(rd.result);COLS.forEach(function(c){(o[c]||[]).forEach(function(r){if(r&&r.id)put(c,r)})});toast('تم الاستيراد ✔');render()}catch(e){toast('ملف غير صالح')}};rd.readAsText(fl)}}
/* statement */
function stmt(wid){var w=DB.workers.filter(function(x){return x.id==wid})[0];if(!w)return;var L=[];
 DB.att.filter(function(a){return a.workerId==wid&&n(a.days)>0}).forEach(function(a){L.push({d:a.date,t:'حضور '+fmt(a.days)+' يوم × '+fmt(a.rate),p:n(a.days)*n(a.rate),k:0})});
 DB.pay.filter(function(p){return p.workerId==wid}).forEach(function(p){L.push({d:p.date,t:(p.type=='adv'?'سلفة':'دفعة')+(p.note?' ('+p.note+')':''),p:-n(p.amount),k:1})});
 L.sort(function(a,b){return a.d.localeCompare(b.d)||a.k-b.k});var run=0;
 var rows=L.map(function(r){run+=r.p;return'<tr><td>'+r.d+'</td><td>'+esc(r.t)+'</td><td class="'+(r.p<0?'neg':'')+'">'+(r.p<0?'-':'+')+fmt(Math.abs(r.p))+'</td><td>'+fmt(run)+'</td></tr>'}).join('');
 openM('<div id="stmB"><h3>كشف حساب: '+esc(w.name)+'</h3><p class="mut">'+esc(w.trade||'')+' · موقع '+esc(site().name)+'</p><div class="scroll"><table class="lt"><thead><tr><th>التاريخ</th><th>البيان</th><th>المبلغ</th><th>الرصيد</th></tr></thead><tbody>'+(rows||'<tr><td colspan="4">لا توجد حركات.</td></tr>')+'</tbody></table></div><p><b>مستحق '+money(earned(wid))+' · مدفوع '+money(paid(wid))+' · الباقي '+money(bal(wid))+'</b></p></div><div class="act"><button class="btn" id="sP">🖨 طباعة / PDF</button><button class="btn warm" id="sW">📲 واتساب</button><button class="btn alt" id="sX">إغلاق</button></div>');
 $('sX').onclick=closeM;$('sP').onclick=function(){document.body.setAttribute('data-pr','stm');window.print();setTimeout(function(){document.body.removeAttribute('data-pr')},500)};
 $('sW').onclick=function(){var t='كشف حساب '+w.name+' - '+site().name+'\nمستحق '+fmt(earned(wid))+' / مدفوع '+fmt(paid(wid))+' / الباقي '+fmt(bal(wid))+' '+cu();window.open('https://wa.me/'+(w.phone?w.phone.replace(/\D/g,''):'')+'?text='+encodeURIComponent(t),'_blank')}}
/* global click handler */
function dl(name,blob){var l=document.createElement('a');l.href=URL.createObjectURL(blob);l.download=name;l.click()}
document.addEventListener('click',function(e){var t=e.target;if(t.getAttribute&&t.getAttribute('data-go')){go(t.getAttribute('data-go'));return}
 var op=t.closest&&t.closest('[data-open]');var a=t.getAttribute&&t.getAttribute('data-a'),id=t.getAttribute&&t.getAttribute('data-id');
 if(a){e.stopPropagation();
  if(a=='newSite')siteForm();else if(a=='editSite')siteForm(DB.sites.filter(function(s){return s.id==id})[0]);
  else if(a=='newW')wForm();else if(a=='editW')wForm(DB.workers.filter(function(w){return w.id==id})[0]);
  else if(a=='stm')stmt(id);
  else if(a=='settle'){var b=bal(id);if(b>0&&confirm('تسجيل صرف '+fmt(b)+' '+cu()+' لهذا العامل (الباقي كله)؟')){put('pay',{id:uid(),siteId:cur,workerId:id,amount:b,type:'pay',date:today(),note:'صرف الباقي'});toast('تم ✔');rWorkers()}}
  else if(a=='mark'){mark(id,Number(t.getAttribute('data-v')));rAtt()}
  else if(a=='allP'){wk(cur).forEach(function(w){var o=DB.att.filter(function(x){return x.id=='a_'+w.id+'_'+attDate})[0];if(!o)mark(w.id,1)});rAtt()}
  else if(a=='delPay'){if(confirm('حذف هذه الدفعة؟')){rm('pay',id);rPay()}}
  else if(a=='delExp'){if(confirm('حذف هذا المصروف؟')){rm('exp',id);rExp()}}
  else if(a=='print'){document.body.setAttribute('data-pr','rep');window.print();setTimeout(function(){document.body.removeAttribute('data-pr')},500)}
  else if(a=='share')window.open('https://wa.me/?text='+encodeURIComponent(repSummary()),'_blank');
  else if(a=='csv'){var rows=[['العامل','أيام','مستحق','مدفوع','باقي']].concat(wk(cur).map(function(w){return[w.name,days(w.id,repFrom,repTo),earned(w.id,repFrom,repTo),paid(w.id,repFrom,repTo),bal(w.id)]}));dl('report.csv',new Blob(['\ufeff'+rows.map(function(r){return r.map(function(c){return'"'+String(c).replace(/"/g,'""')+'"'}).join(',')}).join('\r\n')],{type:'text/csv;charset=utf-8'}))}
  else if(a=='bk'){var o={};COLS.forEach(function(c){o[c]=DB[c]});dl('site-backup.json',new Blob([JSON.stringify(o)],{type:'application/json'}))}
  return}
 if(op&&!(t.closest('button'))){openSite(op.getAttribute('data-open'))}});
/* firebase */
function setSync(){$('sync').textContent=user?'☁ متزامن':'● محلي';$('sync').className='pill'+(user?' on':'');$('authBtn').textContent=user?'خروج ('+(user.email||'')+')':'☁ تسجيل الدخول للمزامنة'}
function onUser(u){user=u;setSync();unsubs.forEach(function(f){f()});unsubs=[];if(!u)return;
 COLS.forEach(function(c){var first=true;unsubs.push(cref(c).onSnapshot(function(q){var m={};q.forEach(function(d){m[d.id]=d.data()});
  if(first){DB[c].forEach(function(r){if(!m[String(r.id)]){m[String(r.id)]=r;cref(c).doc(String(r.id)).set(r).catch(fail)}});first=false}
  DB[c]=Object.keys(m).map(function(k){return m[k]});persist(c);if(!document.activeElement||!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))render()},fail))})}
if(CFG&&window.firebase){try{firebase.initializeApp(CFG);db=firebase.firestore();firebase.auth().onAuthStateChanged(onUser)}catch(e){console.error(e)}}
$('authBtn').onclick=function(){if(!CFG||!window.firebase){toast('المزامنة غير متاحة الآن');return}if(user){firebase.auth().signOut();return}
 openM('<h3>تسجيل الدخول للمزامنة</h3><p class="mut">سجّل دخولك لتظهر بياناتك على كل أجهزتك.</p><button class="btn google" id="gBtn">تسجيل الدخول بحساب Google</button><p class="mut c">أو بالبريد الإلكتروني</p><input id="aMail" type="email" placeholder="Email" dir="ltr"><input id="aPass" type="password" placeholder="Password" dir="ltr"><p class="err" id="aMsg"></p><div class="act"><button class="btn" id="aIn">دخول</button><button class="btn warm" id="aUp">إنشاء حساب</button><button class="btn alt" id="aX">إغلاق</button></div>');
 var done=function(){closeM()},err=function(e){$('aMsg').textContent=e.message};$('aX').onclick=closeM;
 $('gBtn').onclick=function(){firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(done).catch(err)};
 $('aIn').onclick=function(){firebase.auth().signInWithEmailAndPassword($('aMail').value,$('aPass').value).then(done).catch(err)};
 $('aUp').onclick=function(){firebase.auth().createUserWithEmailAndPassword($('aMail').value,$('aPass').value).then(done).catch(err)}};
if(!site())cur='';go(cur&&site()?'dash':'sites');
})();
