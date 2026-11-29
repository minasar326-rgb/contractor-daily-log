(function(){
var $=function(i){return document.getElementById(i)};
var K='contractor_daily_log_v1';
function load(){try{return JSON.parse(localStorage.getItem(K))||[]}catch(e){return[]}}
function save(a){localStorage.setItem(K,JSON.stringify(a))}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function n(x){return Number(x)||0}
function fmt(x){return n(x).toLocaleString('ar-EG',{maximumFractionDigits:2})}
$('date').value=new Date().toISOString().slice(0,10);
$('f').onsubmit=function(e){e.preventDefault();var a=load();
 a.unshift({id:Date.now(),date:$('date').value,project:$('project').value.trim(),workers:n($('workers').value),hours:n($('hours').value),wages:n($('wages').value),materials:n($('materials').value),status:$('status').value,work:$('work').value.trim(),notes:$('notes').value.trim()});
 save(a);$('work').value='';$('notes').value='';$('wages').value=0;$('materials').value=0;render()};
function filtered(){var a=load(),p=$('fp').value,f=$('ff').value,t=$('ft').value,q=$('q').value.trim();
 return a.filter(function(r){return(!p||r.project==p)&&(!f||r.date>=f)&&(!t||r.date<=t)&&(!q||(r.work+r.notes+r.project).indexOf(q)>-1)}).sort(function(x,y){return y.date.localeCompare(x.date)||y.id-x.id})}
function render(){var all=load(),a=filtered();
 var ps=[];all.forEach(function(r){if(ps.indexOf(r.project)<0)ps.push(r.project)});
 $('plist').innerHTML=ps.map(function(p){return'<option value="'+esc(p)+'">'}).join('');
 var cur=$('fp').value;$('fp').innerHTML='<option value="">كل المشاريع</option>'+ps.map(function(p){return'<option>'+esc(p)+'</option>'}).join('');$('fp').value=cur;
 var tw=0,tm=0,wk=0,hr=0;a.forEach(function(r){tw+=r.wages;tm+=r.materials;wk+=r.workers;hr+=r.workers*r.hours});
 $('cards').innerHTML=[[a.length,'عدد اليوميات'],[ps.length,'عدد المشاريع'],[fmt(tw),'إجمالي الأجور'],[fmt(tm),'إجمالي المواد'],[fmt(tw+tm),'إجمالي المصروفات'],[fmt(hr),'ساعات عمل (عامل×ساعة)']].map(function(c){return'<div class="card"><b>'+c[0]+'</b><span>'+c[1]+'</span></div>'}).join('');
 $('tbl').tBodies[0].innerHTML=a.length?a.map(function(r){return'<tr><td>'+r.date+'</td><td>'+esc(r.project)+'</td><td>'+r.workers+'</td><td>'+r.hours+'</td><td>'+fmt(r.wages)+'</td><td>'+fmt(r.materials)+'</td><td><b>'+fmt(r.wages+r.materials)+'</b></td><td><span class="tag '+r.status+'">'+r.status+'</span></td><td>'+esc(r.work)+(r.notes?'<br><small>'+esc(r.notes)+'</small>':'')+'</td><td><button class="del" data-id="'+r.id+'">حذف</button></td></tr>'}).join(''):'<tr><td colspan="10">لا توجد يوميات بعد.</td></tr>';
 var by={};a.forEach(function(r){var s=by[r.project]||(by[r.project]={d:0,t:0});s.d++;s.t+=r.wages+r.materials});
 var mx=Math.max.apply(null,Object.keys(by).map(function(k){return by[k].t}).concat([1]));
 $('sum').innerHTML=Object.keys(by).map(function(k){return'<div class="srow"><div>'+esc(k)+' ('+by[k].d+' يومية)</div><div><div class="bar" style="width:'+Math.max(2,by[k].t/mx*100)+'%"></div></div><div>'+fmt(by[k].t)+'</div></div>'}).join('')||'<p>لا توجد بيانات.</p>'}
$('tbl').onclick=function(e){var id=e.target.getAttribute('data-id');if(id&&confirm('حذف هذه اليومية؟')){save(load().filter(function(r){return String(r.id)!=id}));render()}};
['fp','ff','ft','q'].forEach(function(i){$(i).oninput=render});
$('prt').onclick=function(){window.print()};
$('exp').onclick=function(){var a=filtered(),h=['التاريخ','المشروع','العمال','الساعات','الأجور','المواد','الإجمالي','الحالة','العمل','ملاحظات'];
 var rows=[h].concat(a.map(function(r){return[r.date,r.project,r.workers,r.hours,r.wages,r.materials,r.wages+r.materials,r.status,r.work,r.notes]}));
 var csv='\ufeff'+rows.map(function(r){return r.map(function(c){return'"'+String(c).replace(/"/g,'""')+'"'}).join(',')}).join('\r\n');
 var l=document.createElement('a');l.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));l.download='daily-log.csv';l.click()};
render();
})();
