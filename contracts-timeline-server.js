'use strict';
const DAY=86400000;
const START='2026-06-01', END='2029-05-31';
const clean=v=>String(v??'').trim();
const norm=v=>clean(v).normalize('NFKC').replace(/[\u064B-\u065F\u0670ـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').toLowerCase();
function date(v){
 const s=clean(v);let y,m,d,a;
 if((a=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))){[,y,m,d]=a;}
 else if((a=s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/))){[,d,m,y]=a;}
 else return null;
 const t=Date.UTC(+y,+m-1,+d),dt=new Date(t);
 return +y>=1900&&+y<=2100&&dt.getUTCFullYear()===+y&&dt.getUTCMonth()===+m-1&&dt.getUTCDate()===+d?dt.toISOString().slice(0,10):null;
}
const days=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/DAY);
const shift=(v,n)=>new Date(Date.parse(v)+n*DAY).toISOString().slice(0,10);
function monthBefore(v){const d=new Date(v),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-1);const limit=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(day,limit));return d.toISOString().slice(0,10);}
function build(staff,employees,city,today){
 const project='عقد موحد '+city, rows=[];
 const headers=staff[0]||[];
 const ec=headers.findIndex(v=>norm(v)===norm('تاريخ نهاية العقد'));
 const nc=headers.findIndex(v=>norm(v)===norm('فترة الاشعار باليوم'));
 if(ec<0||nc<0)throw Error('لم يتم العثور على أعمدة تاريخ نهاية العقد وفترة الإشعار');
 for(const r of staff.slice(2)){
  if(norm(r[4])!==norm(project)||!clean(r[2])||norm(r[5])!==norm('متواجد'))continue;
  const end=date(r[ec]);const raw=clean(r[nc]).replace(/[٠-٩]/g,x=>String(x.charCodeAt(0)-1632));const n=/^\d+$/.test(raw)?Number(raw):null;
  const noticeDays=n!==null&&n<=365?n:null;
  const noticeStart=end&&noticeDays!==null?shift(end,-noticeDays):null;
  const alert=noticeStart?monthBefore(noticeStart):null;
  const identity=clean(r[14]); const name=norm(r[2]);
  const candidates=employees.slice(1).filter(e=>identity&&clean(e[32])===identity);
  const fallback=employees.slice(1).filter(e=>norm(e[2])===name&&(!identity||!clean(e[32])||clean(e[32])===identity));
  const matches=candidates.length?candidates:fallback;
  const e=matches.length===1?matches[0]:null;
  const possible=e&&date(e[47]);
  const start=possible&&end&&date(e[48])===end&&possible<end?possible:null;
  const status=!end?'missing':end<today?'expired':end===today?'ending':noticeDays===null?'unknown':today>=noticeStart?'notice':today>=alert?'alert':'active';
  rows.push({name:clean(r[2]),role:clean(r[6]),presence:clean(r[5]),start,end,noticeDays,noticeStart,alert,status,remaining:end?days(end,today):null,difference:end?days(end,END):null});
 }
 return {project,start:START,end:END,today,rows:rows.sort((a,b)=>(a.end||'9999').localeCompare(b.end||'9999')||a.name.localeCompare(b.name,'ar'))};
}
function allowed(u,isAdmin){
 if(!u)return false;if(isAdmin(u))return true;
 return (Array.isArray(u.permissions)?u.permissions:[]).some(p=>['*','all','الكل','جميع الصفحات','كامل الصلاحيات','الموارد البشرية للكادر'].map(norm).includes(norm(p)));
}
module.exports=function({app,requireAuth_,valuesGetFrom_,HR_SPREADSHEET_ID,qSheet,city,isAdmin,readDashboardUsers_}){
 app.get('/api/hr/contracts-timeline',requireAuth_,async(req,res)=>{
  res.set('Cache-Control','no-store');
  try{
   const user=(await readDashboardUsers_()).find(u=>clean(u.email).toLowerCase()===clean(req.session.user.email).toLowerCase());
   if(!user||clean(user.active).toLowerCase()!=='active'||!allowed(user,isAdmin))return res.status(403).json({ok:false,error:'لا توجد صلاحية الموارد البشرية للكادر'});
   const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).filter(p=>p.type!=='literal').reduce((a,p)=>(a[p.type]=p.value,a),{});
   const staff=await valuesGetFrom_(HR_SPREADSHEET_ID,qSheet('الكادر')+'!A1:ES');
   // HR sheet may contain outdated contracts; only accept verified matching end dates.
   let employees=[];try{employees=await valuesGetFrom_(HR_SPREADSHEET_ID,qSheet('الموظفين')+'!A1:AW');}catch(e){console.warn('Contracts timeline: employee start dates unavailable');}
   res.json({ok:true,...build(staff,employees,city,[today.year,today.month,today.day].join('-'))});
  }catch(e){console.error('Contracts timeline:',e.message);res.status(500).json({ok:false,error:'تعذر قراءة بيانات العقود من ورقة الكادر'});}
 });
};
module.exports.build=build;
module.exports.date=date;
module.exports.allowed=allowed;
