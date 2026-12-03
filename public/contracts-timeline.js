(function(){
'use strict';
const key='contractsTimeline', title='التحليل الزمني للعقود', DAY=86400000;
const el=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const fmt=v=>v?v.split('-').reverse().join('/'):'غير متوفر';
const labels={active:'ساري',alert:'تنبيه مبكر',notice:'داخل الإشعار',expired:'منتهي',ending:'ينتهي اليوم',missing:'تاريخ النهاية غير متوفر',unknown:'فترة الإشعار غير متوفرة'};
let data=null,query='',status='',role='',presence='',zoom='quarter',seq=0;
const root=()=>el('contractsTimelineRoot');
function load(){
 const token=++seq;root().innerHTML='<p class="ct-message">جاري قراءة العقود من ورقة الكادر...</p>';
 fetch('/api/hr/contracts-timeline',{credentials:'same-origin',cache:'no-store'}).then(async r=>{const j=await r.json();if(!r.ok||!j.ok)throw Error(j.error||'تعذر تحميل البيانات');return j;}).then(j=>{if(token!==seq)return;data=j;render();}).catch(e=>{if(token!==seq)return;root().innerHTML='<p class="ct-message">'+esc(e.message)+'</p><button id="ct-retry">إعادة المحاولة</button>';el('ct-retry').onclick=load;});
}
function selectOptions(values,current,all){return '<option value="">'+esc(all)+'</option>'+values.map(v=>'<option value="'+esc(v)+'" '+(v===current?'selected':'')+'>'+esc(v)+'</option>').join('');}
function render(){
 if(!data||!root())return;
 const all=(data.rows||[]).filter(r=>String(r.presence??'').normalize('NFKC').trim()==='متواجد');
 const rows=all.filter(r=>(!query||(r.name+' '+r.role).includes(query))&&(!status||r.status===status)&&(!role||r.role===role)&&(!presence||r.presence===presence));
 const valid=all.filter(r=>r.end);
 const cards=[['الكادر المتواجد',all.length],['عقود سارية',all.filter(r=>['active','alert','notice','unknown','ending'].includes(r.status)).length],['تنبيه مبكر',all.filter(r=>r.status==='alert').length],['داخل الإشعار / ينتهي اليوم',all.filter(r=>['notice','ending'].includes(r.status)).length],['عقود منتهية',all.filter(r=>r.status==='expired').length],['تنتهي قبل المشروع',valid.filter(r=>r.difference<0).length],['متوافقة مع نهاية المشروع',valid.filter(r=>r.difference===0).length],['تمتد بعد المشروع',valid.filter(r=>r.difference>0).length],['بداية عقد غير مؤكدة',all.filter(r=>!r.start).length],['بيانات نهاية / إشعار ناقصة',all.filter(r=>!r.end||r.noticeDays===null).length]];
 const dates=[data.start,data.end,data.today,...all.flatMap(r=>[r.start,r.noticeStart,r.end])].filter(Boolean).sort();
 let min=new Date(dates[0]),max=new Date(dates[dates.length-1]);min.setUTCDate(1);max.setUTCDate(1);max.setUTCMonth(max.getUTCMonth()+1);
 const step=zoom==='month'?1:zoom==='year'?12:3;
 const x=v=>Math.max(0,Math.min(100,(Date.parse(v)-min.getTime())/(max-min)*100));
 const ticks=[];for(let d=new Date(min);d<max;d.setUTCMonth(d.getUTCMonth()+step))ticks.push({x:x(d.toISOString()),label:new Intl.DateTimeFormat('ar-SA',{calendar:'gregory',month:'short',year:'numeric',timeZone:'UTC'}).format(d)});
 const line=ticks.map(t=>'<i class="ct-gridline" style="left:'+t.x+'%"></i>').join('')+'<i class="ct-today" style="left:'+x(data.today)+'%" title="اليوم '+fmt(data.today)+'"></i>';
 function bar(a,b,cls,tip){if(!a||!b||b<a)return '';const end=new Date(Date.parse(b)+DAY).toISOString().slice(0,10);return '<span class="ct-bar '+cls+'" style="left:'+x(a)+'%;width:'+Math.max(.2,x(end)-x(a))+'%" title="'+esc(tip)+'"></span>';}
 const compare=r=>r.difference===null?'—':r.difference===0?'متوافق':Math.abs(r.difference)+' يوم '+(r.difference<0?'قبل المشروع':'بعد المشروع');
 const track=r=>{
  if(!r.end)return line+'<span class="ct-empty">تاريخ النهاية غير متوفر</span>';
  let out=line;
  const preEnd=r.noticeStart?new Date(Date.parse(r.noticeStart)-DAY).toISOString().slice(0,10):r.end;
  if(r.start)out+=bar(r.start,preEnd,'ct-active','عقد مؤكد من '+fmt(r.start)+' إلى '+fmt(preEnd));
  else if(preEnd>=data.start)out+=bar(data.start,preEnd,'ct-unknown','امتداد توضيحي؛ بداية العقد غير مؤكدة');
  if(r.noticeStart&&r.noticeDays>0)out+=bar(r.noticeStart,r.end,'ct-notice','فترة الإشعار: '+r.noticeDays+' يوم');
  if(r.end>data.end)out+=bar(new Date(Date.parse(data.end)+DAY).toISOString().slice(0,10),r.end,'ct-overrun','الامتداد بعد نهاية المشروع');
  out+='<span class="ct-end" style="left:'+x(r.end)+'%" title="انتهاء '+fmt(r.end)+'"></span>';
  return out;
 };
 root().innerHTML='<div class="ct-head"><div><h2>'+title+'</h2><p>'+esc(data.project)+' • '+fmt(data.start)+' — '+fmt(data.end)+' • 3 سنوات</p></div><div class="ct-export-actions"><button id="ct-export-pdf" type="button">⤓ تصدير تقرير PDF</button><button id="ct-export-preview" type="button">معاينة / طباعة</button><button id="ct-refresh" type="button">↻ تحديث البيانات</button><span id="ct-export-message" class="ct-export-message" role="status" aria-live="polite"></span></div></div>'+
 '<div class="ct-kpis">'+cards.map(([a,b])=>'<div class="ct-kpi"><small>'+a+'</small><b>'+b+'</b></div>').join('')+'</div>'+
 '<div class="ct-filters"><label>المهندس / الوظيفة<input id="ct-query" placeholder="بحث..." value="'+esc(query)+'"></label><label>حالة العقد<select id="ct-status">'+selectOptions(Object.keys(labels),status,'جميع الحالات').replace(/<option value="([^"]+)"([^>]*)>[^<]+<\/option>/g,(m,k,a)=>k in labels?'<option value="'+k+'"'+a+'>'+labels[k]+'</option>':m)+'</select></label><label>الوظيفة<select id="ct-role">'+selectOptions([...new Set(all.map(r=>r.role).filter(Boolean))],role,'جميع الوظائف')+'</select></label><label>التواجد<select id="ct-presence">'+selectOptions([...new Set(all.map(r=>r.presence).filter(Boolean))],presence,'جميع الحالات')+'</select></label><label>المقياس<select id="ct-zoom"><option value="month" '+(zoom==='month'?'selected':'')+'>شهري</option><option value="quarter" '+(zoom==='quarter'?'selected':'')+'>ربع سنوي</option><option value="year" '+(zoom==='year'?'selected':'')+'>سنوي</option></select></label></div>'+
 '<div class="ct-legend"><span><i class="ct-project"></i>عقد المشروع</span><span><i class="ct-active"></i>عقد مؤكد</span><span><i class="ct-unknown"></i>بداية غير مؤكدة (امتداد توضيحي)</span><span><i class="ct-notice"></i>فترة الإشعار</span><span><i class="ct-overrun"></i>يتجاوز المشروع</span><span>│ اليوم '+fmt(data.today)+'</span></div>'+
 '<p class="ct-note">المصدر: الكادر (EQ / ER). بداية عقد الموظف لا تظهر كمؤكدة إلا عند تطابق تاريخ النهاية مع ورقة الموظفين؛ الخط المتقطع ليس مدة عقد مؤكدة. المؤشرات تشمل الكادر المتواجد فعليًا فقط؛ الفلاتر تؤثر على المخطط فقط.</p>'+
 '<div class="ct-scroll"><div class="ct-chart" style="min-width:'+Math.max(1050,ticks.length*(zoom==='month'?56:35)+500)+'px"><div class="ct-row ct-axis"><div class="ct-person">المهندس / الوظيفة</div><div class="ct-track">'+ticks.map(t=>'<span class="ct-tick" style="left:'+t.x+'%">'+esc(t.label)+'</span>').join('')+'</div><div class="ct-meta">النهاية / المقارنة</div></div>'+
 '<div class="ct-row ct-main"><div class="ct-person"><b>'+esc(data.project)+'</b><small>العقد الرئيسي</small></div><div class="ct-track">'+line+bar(data.start,data.end,'ct-project','العقد الرئيسي')+'</div><div class="ct-meta">'+fmt(data.end)+'</div></div>'+
 rows.map((r,i)=>'<button class="ct-row ct-staff" type="button" data-row="'+i+'"><div class="ct-person"><b>'+esc(r.name)+'</b><small>'+esc(r.role)+' · '+esc(r.presence)+'</small></div><div class="ct-track">'+track(r)+'</div><div class="ct-meta"><b>'+fmt(r.end)+'</b><small class="ct-status-'+r.status+'">'+esc(labels[r.status])+'</small><small>'+esc(compare(r))+'</small></div></button>').join('')+
 (rows.length?'':'<p class="ct-message">لا توجد نتائج مطابقة للفلاتر.</p>')+'</div></div><div id="ct-detail" class="ct-detail" hidden></div>';
 el('ct-refresh').onclick=load;
 const reportData={...data,rows:[...all]},reportRows=rows.map(r=>({...r})),reportFilters={query,status,role,presence};
 const reportButton=el('ct-export-pdf'),reportMessage=el('ct-export-message');
 reportButton.onclick=async()=>{
  reportButton.disabled=true;reportMessage.textContent='جاري تجهيز التقرير...';
  try{
   await window.VDContractsReport.pdf(reportData,reportRows,reportFilters,(i,n)=>{reportMessage.textContent='جاري تجهيز الصفحة '+i+' / '+n;});
   reportMessage.textContent='تم تجهيز ملف PDF وإرساله للتنزيل';
  }catch(e){reportMessage.textContent='تعذر تصدير PDF: '+(e.message||e)+' — استخدم معاينة / طباعة.';}
  finally{reportButton.disabled=false;}
 };
 el('ct-export-preview').onclick=()=>{try{window.VDContractsReport.preview(reportData,reportRows,reportFilters);}catch(e){reportMessage.textContent=e.message||String(e);}};
 el('ct-query').oninput=e=>{query=e.target.value;const pos=e.target.selectionStart;render();el('ct-query').focus();el('ct-query').setSelectionRange(pos,pos);};
 for(const [id,set] of [['ct-status',v=>status=v],['ct-role',v=>role=v],['ct-presence',v=>presence=v],['ct-zoom',v=>zoom=v]])el(id).onchange=e=>{set(e.target.value);render();};
 root().querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>{const r=rows[+b.dataset.row],d=el('ct-detail');d.hidden=false;d.innerHTML='<div class="ct-head"><h3>'+esc(r.name)+'</h3><button id="ct-close">إغلاق</button></div><div class="ct-kpis">'+[['بداية العقد',fmt(r.start)],['نهاية العقد',fmt(r.end)],['مدة الإشعار',r.noticeDays===null?'غير متوفر':r.noticeDays+' يوم'],['بداية الإشعار',fmt(r.noticeStart)],['التنبيه قبل شهر',fmt(r.alert)],['المتبقي',r.remaining===null?'—':r.remaining<0?'منتهي منذ '+(-r.remaining)+' يوم':r.remaining+' يوم'],['مقارنة المشروع',compare(r)],['الحالة',labels[r.status]]].map(([a,b])=>'<div class="ct-kpi"><small>'+esc(a)+'</small><b>'+esc(b)+'</b></div>').join('')+'</div>';el('ct-close').onclick=()=>d.hidden=true;d.scrollIntoView({block:'nearest'});});
}
function activate(){
 if(typeof window.vdCanAccessLabel!=='function'||!window.vdCanAccessLabel(title))return;
 if(typeof S!=='undefined')S.current=key;
 document.querySelectorAll('.page.active').forEach(x=>x.classList.remove('active'));
 document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x.dataset.page===key));
 document.body.classList.add('ct-active-page');el('contractsTimelinePage').classList.add('active');
 for(const id of ['filterBar','vdUnifiedControls']){const n=el(id);if(n)n.style.display='none';}
 const search=document.querySelector('.top-actions .search');if(search)search.style.display='none';
 if(el('pageTitle'))el('pageTitle').textContent=title;
 load();
}
if(typeof window.openPage==='function'){
 const previous=window.openPage;
 window.openPage=function(page){
  if(page===key){activate();return;}
  if(document.body.classList.contains('ct-active-page')){
   document.body.classList.remove('ct-active-page');el('contractsTimelinePage').classList.remove('active');
   for(const id of ['filterBar','vdUnifiedControls']){const n=el(id);if(n)n.style.display='';}
   const search=document.querySelector('.top-actions .search');if(search)search.style.display='';
  }
  return previous.apply(this,arguments);
 };
}
})();