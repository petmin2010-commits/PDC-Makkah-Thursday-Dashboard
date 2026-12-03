(function(global){
'use strict';
const DAY=86400000;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>v?String(v).split('-').reverse().join('/'):'غير متوفر';
const labels={active:'ساري',alert:'تنبيه مبكر',notice:'داخل الإشعار',expired:'منتهي',ending:'ينتهي اليوم',missing:'تاريخ النهاية غير متوفر',unknown:'فترة الإشعار غير متوفرة'};
const split=(rows,n)=>{const p=[];for(let i=0;i<rows.length;i+=n)p.push(rows.slice(i,i+n));return p.length?p:[[]];};
const plus=(v,n)=>new Date(Date.parse(v)+n*DAY).toISOString().slice(0,10);
const diff=r=>r.difference==null?'—':r.difference===0?'متوافق':Math.abs(r.difference)+' يوم '+(r.difference<0?'قبل نهاية المشروع':'بعد نهاية المشروع');
const number=v=>v==null?'—':String(v);
const dateOK=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v));
const style=String.raw`
*{box-sizing:border-box}html,body{margin:0;padding:0;font-family:Arial,Tahoma,sans-serif;color:#172b40;background:#fff}body{direction:rtl}.ct-report-page{position:relative;width:1400px;height:960px;padding:34px 42px 50px;background:#fff;overflow:hidden;page-break-after:always;break-after:page}.ct-report-page:last-child{page-break-after:auto;break-after:auto}.brand{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #244c75;padding-bottom:12px}.brand strong{font-size:24px;color:#244c75}.brand small{display:block;font-size:13px;color:#52687b;margin-top:4px}.brand .stamp{font-size:14px;text-align:left}.title{font-size:28px;margin:18px 0 6px;color:#173c63}.sub{font-size:16px;color:#43596d;margin:0 0 10px}.filters{font-size:13px;background:#f0f4f8;padding:8px 12px;margin:8px 0;border-radius:5px;color:#30495f;overflow-wrap:anywhere;max-height:48px;overflow:hidden}.kpis{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin:10px 0}.kpi{background:#f1f5f9;border-top:3px solid #244c75;padding:8px 10px;border-radius:4px}.kpi small{display:block;font-size:13px;color:#42576a}.kpi b{display:block;font-size:24px;margin-top:3px;color:#183b60}.legend{display:flex;flex-wrap:wrap;gap:16px;margin:10px 0;font-size:13px}.legend span{display:flex;align-items:center;gap:6px}.legend i{width:25px;height:12px;border-radius:3px;display:inline-block}.project{background:#2b65a6}.active{background:#25a26e}.notice{background:#e8a43a}.unknown{background:#e0e8ee;border:1px dashed #71869a}.overrun{background:#c94545}.chart{direction:ltr;border:1px solid #a9b8c7}.line{display:grid;grid-template-columns:230px 1fr 164px;align-items:stretch;min-height:43px;border-bottom:1px solid #dbe3ea}.line:last-child{border-bottom:0}.axis{background:#eaf0f5;min-height:32px}.person,.meta{direction:rtl;text-align:right;padding:6px 8px;overflow-wrap:anywhere;border-right:1px solid #dbe3ea}.person strong,.meta strong{font-size:14px;display:block;line-height:1.2}.person small,.meta small{display:block;font-size:12px;color:#455b70;line-height:1.2}.meta{border-right:0;border-left:1px solid #dbe3ea}.track{position:relative;overflow:hidden;min-height:42px}.axis .track{min-height:32px}.tick{position:absolute;top:9px;font-size:11px;white-space:nowrap;transform:translateX(3px);color:#243d55}.gridline,.today{position:absolute;top:0;bottom:0;width:1px;background:#dbe3ea}.today{border-left:2px dashed #b93838;width:0;background:none;z-index:3}.bar{position:absolute;height:16px;top:13px;border-radius:3px;z-index:1}.bar.overrun{top:32px;height:4px}.mark{position:absolute;width:3px;height:22px;top:10px;background:#b93838;z-index:2}.empty{position:absolute;left:8px;top:13px;color:#596b7d;font-size:12px}.mainrow{background:#edf4fa}.note{font-size:12px;color:#536579;margin:10px 0;line-height:1.4}.details{width:100%;border-collapse:collapse;table-layout:fixed;direction:rtl;font-size:14px;margin-top:12px}.details th{background:#244c75;color:#fff;padding:9px 5px;font-size:13px}.details td{padding:8px 5px;vertical-align:middle;border:1px solid #dbe3ea;overflow-wrap:anywhere;line-height:1.2}.details tr:nth-child(even) td{background:#f3f6f9}.details td:nth-child(1){font-weight:bold}.state-expired,.state-ending{color:#a72828;font-weight:bold}.state-notice,.state-alert{color:#985500;font-weight:bold}.state-active{color:#167247;font-weight:bold}.footer{position:absolute;bottom:20px;left:42px;right:42px;border-top:1px solid #a9b8c7;padding-top:9px;display:flex;justify-content:space-between;font-size:12px;color:#52687b}.toolbar{position:sticky;top:0;background:#244c75;padding:10px;text-align:center;z-index:100}.toolbar button{background:#fff;color:#244c75;border:0;border-radius:5px;padding:10px 25px;font-size:15px;cursor:pointer}.print-doc{background:#e5ebf1}.print-doc .ct-report-page{margin:12px auto;box-shadow:0 2px 12px #aab8c5}@page{size:A4 landscape;margin:5mm}@media print{html,body,.print-doc{background:#fff!important}.toolbar{display:none!important}.print-doc .ct-report-page,.ct-report-page{margin:0!important;box-shadow:none!important;width:1400px;height:960px;padding:34px 42px 50px;zoom:.77;print-color-adjust:exact;-webkit-print-color-adjust:exact}.footer{bottom:20px;left:42px;right:42px}}
`;
function build(data,rows,filters,preview=false){
 const present=r=>String(r.presence??'').normalize('NFKC').trim()==='متواجد';
 const selected=Array.isArray(rows)?rows.filter(present):[],valid=selected.filter(r=>dateOK(r.end));
 const presentTotal=(data.rows||[]).filter(present).length;
 const cards=[['عدد العقود المعروضة',selected.length],['سارية قبل التنبيه',selected.filter(r=>r.status==='active').length],['تنبيه مبكر',selected.filter(r=>r.status==='alert').length],['داخل الإشعار / اليوم',selected.filter(r=>['notice','ending'].includes(r.status)).length],['منتهية',selected.filter(r=>r.status==='expired').length],['بيانات نهاية / إشعار ناقصة',selected.filter(r=>!r.end||r.noticeDays==null).length],['تنتهي قبل المشروع',valid.filter(r=>r.difference<0).length],['متوافقة مع نهاية المشروع',valid.filter(r=>r.difference===0).length],['تمتد بعد المشروع',valid.filter(r=>r.difference>0).length],['بداية غير مؤكدة',selected.filter(r=>!r.start).length]];
 const dates=[data.start,data.end,data.today,...selected.flatMap(r=>[r.start,r.noticeStart,r.end])].filter(dateOK).sort();
 let min=new Date(dates[0]),max=new Date(dates[dates.length-1]);min.setUTCDate(1);max.setUTCDate(1);max.setUTCMonth(max.getUTCMonth()+1);
 const pos=v=>Math.min(100,Math.max(0,(Date.parse(v)-min.getTime())/(max-min)*100));
 const span=(max.getUTCFullYear()-min.getUTCFullYear())*12+max.getUTCMonth()-min.getUTCMonth();
 const step=span>84?12:span>48?6:3,ticks=[];
 for(let d=new Date(min);d<max;d.setUTCMonth(d.getUTCMonth()+step))ticks.push({p:pos(d.toISOString()),label:String(d.getUTCMonth()+1).padStart(2,'0')+'/'+d.getUTCFullYear()});
 const grid=ticks.map(t=>'<i class="gridline" style="left:'+t.p+'%"></i>').join('')+'<i class="today" style="left:'+pos(data.today)+'%"></i>';
 const bar=(a,b,c)=>dateOK(a)&&dateOK(b)&&b>=a?'<i class="bar '+c+'" style="left:'+pos(a)+'%;width:'+Math.max(.15,pos(plus(b,1))-pos(a))+'%"></i>':'';
 const track=r=>{
  if(!dateOK(r.end))return grid+'<span class="empty">تاريخ النهاية غير متوفر</span>';
  let out=grid,pre=r.noticeStart?plus(r.noticeStart,-1):r.end;
  if(r.start)out+=bar(r.start,pre,'active');else if(pre>=data.start)out+=bar(data.start,pre,'unknown');
  if(r.noticeStart&&r.noticeDays>0)out+=bar(r.noticeStart,r.end,'notice');
  if(r.end>data.end)out+=bar(plus(data.end,1),r.end,'overrun');
  return out+'<i class="mark" style="left:'+pos(r.end)+'%"></i>';
 };
 const applied=[filters.query?'بحث: '+filters.query:'',filters.status?'الحالة: '+(labels[filters.status]||filters.status):'',filters.role?'الوظيفة: '+filters.role:'',filters.presence?'التواجد: '+filters.presence:''].filter(Boolean);
 const filterText=applied.length?applied.join(' | '):'جميع عقود الكادر المتواجد فعليًا';
 const head=(kind)=>'<header class="brand"><div><strong>أبعاد الرؤية للاستشارات الهندسية</strong><small>VISION DIMENSIONS ENGINEERING CONSULTANCY</small></div><div class="stamp">متابعة العقود والموارد البشرية<br>تاريخ البيانات: '+esc(fmt(data.today))+'</div></header><h1 class="title">'+kind+' — '+esc(data.project)+'</h1><p class="sub">العقد الرئيسي: '+esc(fmt(data.start))+' إلى '+esc(fmt(data.end))+' | 36 شهرًا | العقود المعروضة: '+selected.length+' من '+presentTotal+'</p><div class="filters">'+esc(filterText)+'</div>';
 const axis='<div class="line axis"><div class="person">المهندس / الوظيفة</div><div class="track">'+ticks.map(t=>'<span class="tick" style="left:'+t.p+'%">'+t.label+'</span>').join('')+'</div><div class="meta">نهاية العقد / الحالة</div></div>';
 const main='<div class="line mainrow"><div class="person"><strong>'+esc(data.project)+'</strong><small>العقد الرئيسي</small></div><div class="track">'+grid+bar(data.start,data.end,'project')+'</div><div class="meta"><strong>'+esc(fmt(data.end))+'</strong><small>نهاية المشروع</small></div></div>';
 const legend='<div class="legend"><span><i class="project"></i>العقد الرئيسي</span><span><i class="active"></i>عقد مؤكد</span><span><i class="unknown"></i>امتداد توضيحي غير مؤكد</span><span><i class="notice"></i>فترة الإشعار</span><span><i class="overrun"></i>بعد نهاية المشروع</span><span>│ اليوم '+esc(fmt(data.today))+'</span></div>';
 const notes='<p class="note">المصدر: ورقة الكادر EQ وER، وبداية العقد من ورقة الموظفين عند تطابق تاريخ النهاية. الامتداد الرمادي ليس مدة عقد مؤكدة. يقتصر التقرير على الكادر المتواجد فعليًا والمطابق للفلاتر.</p>';
 const pages=[];
 const timelineGroups=selected.length>8?[selected.slice(0,8),...split(selected.slice(8),12)]:[selected];
 for(const [index,group] of timelineGroups.entries()){
  const summary=index===0?'<div class="kpis">'+cards.map(([a,b])=>'<div class="kpi"><small>'+esc(a)+'</small><b>'+b+'</b></div>').join('')+'</div>':'';
  const chart=group.map(r=>'<div class="line"><div class="person"><strong>'+esc(r.name)+'</strong><small>'+esc(r.role)+' · '+esc(r.presence)+'</small></div><div class="track">'+track(r)+'</div><div class="meta"><strong>'+esc(fmt(r.end))+'</strong><small class="state-'+esc(r.status)+'">'+esc(labels[r.status]||r.status)+'</small></div></div>').join('');
  pages.push(head('التحليل الزمني للعقود')+summary+legend+'<div class="chart">'+axis+main+chart+'</div>'+(!group.length?'<p class="note">لا توجد نتائج مطابقة للفلاتر.</p>':'')+notes);
 }
 const cols=['المهندس / الوظيفة','بداية العقد','نهاية العقد','الإشعار (يوم)','بداية الإشعار','التنبيه قبل شهر','متبقي (يوم)','المقارنة مع المشروع','الحالة'];
 for(const group of split(selected,14)){
  const detail=group.map(r=>'<tr><td>'+esc(r.name)+'<br><small>'+esc(r.role)+'</small></td><td>'+esc(fmt(r.start))+'</td><td>'+esc(fmt(r.end))+'</td><td>'+esc(number(r.noticeDays))+'</td><td>'+esc(fmt(r.noticeStart))+'</td><td>'+esc(fmt(r.alert))+'</td><td>'+esc(number(r.remaining))+'</td><td>'+esc(diff(r))+'</td><td class="state-'+esc(r.status)+'">'+esc(labels[r.status]||r.status)+'</td></tr>').join('');
  pages.push(head('البيانات التفصيلية للعقود')+'<table class="details"><colgroup>'+[20,10,10,7,10,10,7,14,12].map(w=>'<col style="width:'+w+'%">').join('')+'</colgroup><thead><tr>'+cols.map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+detail+'</tbody></table>'+(!group.length?'<p class="note">لا توجد نتائج مطابقة للفلاتر.</p>':'')+'<p class="note">القيمة السالبة في المتبقي تعني أن العقد منتهي. تاريخ البداية غير المتوفر لم يتم افتراضه.</p>');
 }
 const body=pages.map((page,i)=>'<section class="ct-report-page">'+page+'<footer class="footer"><span>أبعاد الرؤية | للاستخدام الإداري الداخلي</span><span>صفحة '+(i+1)+' / '+pages.length+'</span></footer></section>').join('');
 return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>تقرير العقود — '+esc(data.project)+'</title><style>'+style+'</style></head><body'+(preview?' class="print-doc"':'')+'>'+(preview?'<div class="toolbar"><button type="button" onclick="window.print()">طباعة / حفظ PDF</button></div>':'')+body+'</body></html>';
}
function preview(data,rows,filters){
 const win=global.open('','_blank');if(!win)throw Error('يرجى السماح بالنوافذ المنبثقة للمعاينة');
 win.opener=null;win.document.open();win.document.write(build(data,rows,filters,true));win.document.close();
}
async function pdf(data,rows,filters,onProgress){
 if(typeof global.VDReportPdfCapture?.createWindowPdf!=='function')throw Error('مكتبة PDF غير متاحة؛ استخدم معاينة الطباعة.');
 const iframe=global.document.createElement('iframe');iframe.setAttribute('aria-hidden','true');iframe.style.cssText='position:fixed;left:-1600px;top:0;width:1450px;height:1000px;border:0;pointer-events:none;';
 try{
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('تعذر تجهيز التقرير')),12000);iframe.onload=()=>{clearTimeout(timer);resolve();};iframe.onerror=()=>{clearTimeout(timer);reject(Error('تعذر تجهيز التقرير'));};iframe.srcdoc=build(data,rows,filters,false);global.document.body.appendChild(iframe);});
  const blob=await global.VDReportPdfCapture.createWindowPdf(iframe.contentWindow,'.ct-report-page',onProgress);
  const url=URL.createObjectURL(blob),a=global.document.createElement('a');a.href=url;a.download='VD_Contracts_Timeline_'+(String(data.project).includes('مكة')?'Makkah':'Jeddah')+'_'+data.today+'.pdf';
  global.document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }finally{iframe.remove();}
}
global.VDContractsReport={build,preview,pdf};
})(typeof window!=='undefined'?window:globalThis);