(function(){
'use strict';

const state={
  ready:false,
  allow:new Set(),
  all:false,
  exact:new Set(),
  precise:false,
  admin:false,
  observer:null
};

function norm(value){
  return String(value==null?'':value)
    .normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670]/g,'')
    .replace(/ـ/g,'')
    .replace(/[أإآ]/g,'ا')
    .replace(/ة/g,'ه')
    .replace(/ى/g,'ي')
    .replace(/[°º]/g,'')
    .replace(/[^\p{L}\p{N}]+/gu,' ')
    .replace(/\s+/g,' ')
    .trim()
    .toLowerCase();
}

const ROOM_CANON=norm('غرفة التدقيق الذكية');
const EXCEL_CANON=norm('تقارير الاكسيل');
const aliases=new Map([
  [norm('سجل التقارير الصادرة'),norm('مركز التقارير')],
  [norm('مركز التقارير العام'),norm('مركز التقارير')],
  [norm('مركز تقارير الاكسيل'),norm('تقارير الاكسيل')],
  [norm('غرفة التحقيق الذكية'),ROOM_CANON],
  [norm('غرفة التدقيق الذكية'),ROOM_CANON],
  [norm('تقارير الاكسيل'),EXCEL_CANON],
  [norm('تقارير Excel'),EXCEL_CANON],
  [norm('تصدير تقرير اكسيل'),EXCEL_CANON],
  [norm('تصدير تقرير Excel'),EXCEL_CANON],
  [norm('تقييم المقاولين بالسلامة'),norm('تقييم السلامة للمقاولين')],
  [norm('تقيم السلامة للمقاولين'),norm('تقييم السلامة للمقاولين')],
  [norm('تقرير السلامة والإجراءات التصحيحية'),norm('مخالفات السلامة')],
  [norm('تقرير الجودة والإجراءات التصحيحية'),norm('السلامة والجودة')],
   [norm('Projects Report Engine'),norm('المشاريع')]
]);
function canon(value){
  const n=norm(value);
  return aliases.get(n)||n;
}

function labelOf(el){
  if(!el)return '';
  const span=el.querySelector('span');
  return String(span?span.textContent:el.textContent||'').trim();
}

function canLabel(label){
  if(norm(label)===norm('التحليل الزمني للعقود'))return state.admin||canLabel('الموارد البشرية للكادر');
  // Explicit PDC 2 permissions from dp users. Older (non-v2) rows may inherit the existing PDC meeting.
  if(norm(label)===norm('اجتماع PDC 2')){
    if(state.admin||state.all)return true;
    const names=['اجتماع PDC 2','اجتماع PDC2','اجتماع مع PDC 2'];
    if(state.precise)return names.some(v=>state.exact.has(norm(v)));
    return names.some(v=>state.allow.has(canon(v)))||
      ['اجتماع الـ PDC','اجتماع PDC','اجتماع مع PDC'].some(v=>state.allow.has(canon(v)));
  }
  if(norm(label)===norm('تقرير المؤقتات والمولدات') && state.admin)return true;
   if(norm(label)===norm('وكيل الفحص الهندسي الذكي') && state.admin)return true;
  if(norm(label)===norm('إدارة المستخدمين والصلاحيات'))return state.admin;
  if(state.all)return true;
  if(state.precise)return state.exact.has(norm(label));
  return state.allow.has(canon(label));
}

function canElement(el){
  return canLabel(labelOf(el));
}

function setElementAccess(el,allowed){
  el.hidden=!allowed;
  if(allowed){
    el.style.removeProperty('display');
    el.removeAttribute('aria-hidden');
  }else{
    el.style.display='none';
    el.setAttribute('aria-hidden','true');
    el.classList.remove('active');
  }
}

function syncSectionLabels(){
  document.querySelectorAll('#nav .nav-section-label').forEach(label=>{
    let node=label.nextElementSibling;
    let hasVisible=false;
    while(node && !node.classList.contains('nav-section-label')){
      if(node.classList.contains('nav-item') && !node.hidden && node.style.display!=='none'){
        hasVisible=true;
        break;
      }
      node=node.nextElementSibling;
    }
    label.hidden=!hasVisible;
    label.style.display=hasVisible?'':'none';
  });
}

function removeNoAccess(){
  document.getElementById('permissionDeniedPage')?.remove();
}

function showNoAccess(){
  document.querySelectorAll('.page').forEach(page=>page.classList.remove('active'));
  let box=document.getElementById('permissionDeniedPage');
  if(box)return;
  box=document.createElement('section');
  box.id='permissionDeniedPage';
  box.className='page active';
  box.innerHTML='<article class="panel" style="max-width:760px;margin:48px auto;text-align:center;padding:34px"><h2 style="margin:0 0 10px">لا توجد صلاحية لعرض أي صفحة</h2><p style="margin:0">يرجى مراجعة مسؤول النظام لتحديد الصفحات المسموحة من عمود الصلاحية.</p></article>';
  const main=document.querySelector('main');
  if(main)main.appendChild(box);
}

function ensureAllowedActive(){
  const allowedActive=[...document.querySelectorAll('#nav .nav-item.active')]
    .find(el=>canElement(el) && !el.hidden && el.style.display!=='none');
  if(allowedActive){
    removeNoAccess();
    return;
  }
  const first=[...document.querySelectorAll('#nav .nav-item')]
    .find(el=>canElement(el) && !el.hidden && el.style.display!=='none');
  if(first){
    removeNoAccess();
    first.click();
  }else{
    showNoAccess();
  }
}

function applyAccess(){
  if(!state.ready)return;
  document.querySelectorAll('.nav-item,[data-smart-target]').forEach(el=>{
    setElementAccess(el,canElement(el));
  });
  syncSectionLabels();
  ensureAllowedActive();
}

function deny(){
  if(typeof window.toast==='function'){
    window.toast('لا تملك صلاحية الدخول إلى هذه الصفحة');
  }
}

document.addEventListener('click',event=>{
  if(!state.ready)return;
  const target=event.target.closest('.nav-item,[data-smart-target]');
  if(!target || canElement(target))return;
  event.preventDefault();
  event.stopImmediatePropagation();
  deny();
},true);

function wrapOpenPage(){
  if(typeof window.openPage!=='function' || window.openPage.__vdPermissionWrapped)return;
  const original=window.openPage;
  const pageLabels={
    master:'الرئيسية',projects:'المشاريع',connections:'التوصيلات',permits:'التصاريح',
    assets:'الأصول',closures:'الإغلاقات',tasks:'متابعة أعمال المواقع',emergency:'الطوارئ',
    safety:'مخالفات السلامة',engineeringInspection:'وكيل الفحص الهندسي الذكي',qualityCorrective:'تقرير الجودة والإجراءات التصحيحية',safetyCorrective:'تقرير السلامة والإجراءات التصحيحية',temporaryGenerators:'تقرير المؤقتات والمولدات',contractorSafety:'تقييم السلامة للمقاولين',executionViolations:'مخالفات التنفيذ',
    minutes:'محاضر مخالفة إثبات الحالة',dataQuality:'جودة البيانات',hrStaff:'الموارد البشرية للكادر',contractsTimeline:'التحليل الزمني للعقود',
    employeeEvaluation:'تقييم مهندسي المواقع',electricityEngineerEvaluation:'تقييم مهندسي شركة الكهرباء',
    wednesdayMeeting:'اجتماع الـ PDC',pdcMeeting2:'اجتماع PDC 2',smartThursday:'تقرير الخميس الذكي',
    reportsCenter:'مركز التقارير العام',importantLinks:'الروابط المهمة',excelExport:'مركز تقارير الاكسيل',projectsReportEngine:'Projects Report Engine'
  };
  const wrapped=function(key){
    const label=pageLabels[key];
    if(state.ready && label && !canLabel(label)){
      deny();
      return;
    }
    return original.apply(this,arguments);
  };
  wrapped.__vdPermissionWrapped=true;
  window.openPage=wrapped;
}

async function start(){
  try{
    const response=await fetch('/api/auth/me',{
      credentials:'same-origin',
      cache:'no-store'
    });
    if(response.status===401){
      window.location.replace('/login');
      return;
    }
    if(!response.ok)throw new Error('PERMISSIONS_LOAD_FAILED');
    const data=await response.json();
    const permissions=Array.isArray(data?.user?.permissions)?data.user.permissions:[];
    state.allow=new Set(permissions.map(canon).filter(Boolean));
    state.exact=new Set(permissions.map(norm).filter(Boolean));
    state.precise=data?.user?.precisePermissions===true;
    state.admin=data?.user?.canManageUsers===true;
    state.all=permissions.some(v=>['*','all','الكل','جميع الصفحات','كامل الصلاحيات'].includes(norm(v)));
    state.ready=true;
    window.vdCanAccessLabel=canLabel;
    window.vdAllowedPages=()=>permissions.slice();
    wrapOpenPage();
    applyAccess();

    const nav=document.getElementById('nav');
    const smartHost=document.getElementById('smartPageHeroHost');
    state.observer=new MutationObserver(()=>applyAccess());
    if(nav)state.observer.observe(nav,{childList:true,subtree:true});
    if(smartHost)state.observer.observe(smartHost,{childList:true,subtree:true});
  }catch(error){
    console.error('Dashboard permissions error:',error);
  }
}

if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',start,{once:true});
}else{
  start();
}
})();
