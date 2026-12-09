const app = document.querySelector('#app');
const dialog = document.querySelector('#details');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let lang = localStorage.getItem('pulse-lang') || 'fa';
const t = (fa,en) => lang === 'fa' ? fa : en;
const version = '1.2.0';
const paths = {shield:'M12 3 3 7v5c0 5 9 9 9 9s9-4 9-9V7z M8 12l3 3 5-6',activity:'M2 12h5l3-8 4 16 3-8h5',server:'M3 3h18v7H3z M3 14h18v7H3z M7 6h1 M7 17h1 M12 6h5 M12 17h5',globe:'M3 12h18 M12 3c-8 5-8 13 0 18 M12 3c8 5 8 13 0 18',refresh:'M20 7v5h-5 M4 17v-5h5 M6 7a7 7 0 0 1 11-2l3 3 M4 16l3 3a7 7 0 0 0 11-2',download:'M12 3v12 M7 10l5 5 5-5 M4 17v4h16v-4',arrow:'M5 12h14 M14 7l5 5-5 5',lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3',search:'M15 15l6 6 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0'};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${name==='globe'?'<circle cx="12" cy="12" r="9"/>':''}<path d="${paths[name]||paths.activity}"/></svg>`;
const brand = () => `<img src="/brand.svg" width="44" height="44" alt=""><span>PULSE<span class="brand-period">.</span></span>`;
function polishLogin() {
  document.title=`PULSE · ${version}`;
  const shell=document.querySelector('.login-shell');
  shell.insertAdjacentHTML('afterbegin',`<section class="login-art"><div class="brand">${brand()}</div><div class="signal-art" aria-hidden="true"><div class="signal-ring"></div><div class="signal-ring inner"></div><img src="/brand.svg" width="112" height="112" alt=""><span class="signal-node n1">${icon('server')}</span><span class="signal-node n2">${icon('globe')}</span><span class="signal-node n3">${icon('shield')}</span></div><div class="eyebrow">INFRASTRUCTURE INTELLIGENCE</div><h2>${t('وضوح بیشتر. نگرانی کمتر.','More clarity. Less noise.')}</h2><p>${t('آسیب‌پذیری‌ها و اطلاعیه‌های زیرساخت، در یک فضای یکپارچه.','Vulnerabilities and infrastructure notices, in one focused workspace.')}</p><div class="login-tags"><span>${icon('shield')} NIST NVD</span><span>OVHcloud</span><span>Hetzner</span></div></section>`);
  document.querySelector('#login h1').innerHTML=`${icon('lock')} ${t('خوش آمدید','Welcome back')}`;
  document.querySelector('#login [type=submit]').insertAdjacentHTML('beforeend',icon('arrow'));
}
function metrics() {
 const cves=sources.nvd?.items, notices=sources.hetzner?.items;
 const items=page==='CVE'?[
 ['server',t('سرورهای شما','Your servers'),inventory.length,t('موجودی ثبت‌شده؛ نه اسکن خودکار','Registered inventory; not an automatic scan'),'green'],
 ['shield',t('رکوردهای NVD','NVD records'),cves?.length??'—',t('داده‌های دریافت‌شده در بازهٔ انتخابی','Fetched records in the watch window'),'blue'],
 ['activity',t('شدت بحرانی','Critical severity'),cves?cves.filter(c=>c.severity==='CRITICAL').length:'—',t('در دادهٔ NVD؛ نه موارد تأییدشدهٔ شما','In NVD data; not confirmed exposure'),'red'],
 ['download',t('مرجع وصله','Patch references'),cves?cves.filter(c=>c.patch==='Patch reference').length:'—',t('نیازمند بررسی راهنمای فروشنده','Vendor advisory review required'),'amber']
 ]:[
 ['globe',t('منابع زنده','Live sources'),['ovh','hetzner'].filter(k=>sources[k]?.mode==='live').length+'/2',t('وضعیت دسترسی به منابع رسمی','Official source availability'),'green'],
 ['server',t('دیتاسنترهای VMS','VMS datacenters'),sources.ovh?.items?.filter(x=>!x.error).length??'—',t('محل‌های دارای داده؛ نه وضعیت سلامت','Locations with data; not health'),'blue'],
 ['activity',t('اطلاعیه‌های Hetzner','Hetzner notices'),notices?.length??'—',t('شامل نگهداری و اطلاع‌رسانی','Includes maintenance and information'),'amber'],
 ['server',t('سرورهای شما','Your servers'),inventory.length,t('دامنهٔ اثر باید بررسی شود','Impact scope must be verified'),'green']
 ];
 return `<section class="metrics" aria-label="${t('خلاصهٔ داده‌ها','Data summary')}">${items.map(([i,label,value,note,color])=>`<div class="metric metric-${color}"><div class="metric-label">${label}<span class="metric-icon">${icon(i)}</span></div><div class="metric-value">${value}</div><div class="metric-caption"><span class="dot ${color}"></span>${note}</div></div>`).join('')}</section>`;
}
function polishWorkspace() {
 document.title=`PULSE · ${page} · ${version}`;
 document.querySelector('.brand').innerHTML=brand();
 document.querySelectorAll('[data-page]').forEach(el=>{el.insertAdjacentHTML('afterbegin',icon(el.dataset.page==='CVE'?'shield':'activity'));el.setAttribute('aria-current',el.dataset.page===page?'page':'false');});
 const names={nvd:'NIST NVD',ovh:'OVHcloud',hetzner:'Hetzner'};
 document.querySelector('.sidebar-section').innerHTML=`<div class="nav-label">${t('منابع متصل','CONNECTED SOURCES')}</div>${['nvd','ovh','hetzner'].map(k=>`<div class="source-identity"><span class="provider-mark ${k}">${{nvd:'N',ovh:'OVH',hetzner:'H'}[k]}</span><span>${names[k]}</span>${status(k)}</div>`).join('')}`;
 document.querySelector('.sidebar-bottom p').innerHTML=`<span class="avatar">${esc(session.username.slice(0,2).toUpperCase())}</span><span>${esc(session.username)}<small>v${version} · ${t('فضای عملیاتی','Operations workspace')}</small></span>`;
 document.querySelector('.topbar').innerHTML=`<span class="breadcrumb">${icon('globe')} ${t('فضای کاری','Workspace')} <span>/</span> <b>${page}</b></span><span class="official-label"><span class="dot green"></span>${t('منابع رسمی · بدون دادهٔ ساختگی','Official sources · no mock data')}</span>`;
 document.querySelector('.page-heading h1').insertAdjacentHTML('beforebegin',`<div class="eyebrow">${page==='CVE'?'SECURITY INTELLIGENCE':'PROVIDER OBSERVABILITY'}</div>`);
 document.querySelector('#sync').insertAdjacentHTML('afterbegin',icon('refresh'));
 document.querySelector('#inventory').insertAdjacentHTML('afterbegin',icon('server'));
 document.querySelector('.context-row').insertAdjacentHTML('afterend',metrics());
 const exp=document.querySelector('#export');if(exp)exp.insertAdjacentHTML('afterbegin',icon('download'));
 document.querySelectorAll('.panel-heading h2').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(page==='CVE'?'shield':'globe')));
 document.querySelectorAll('td .badge').forEach(el=>{if(['CRITICAL','HIGH','MEDIUM','LOW','UNKNOWN'].includes(el.textContent))el.classList.add('severity-'+el.textContent.toLowerCase());});
 document.querySelectorAll('.feed-item').forEach(el=>el.insertAdjacentHTML('afterbegin',`<span class="feed-symbol">${icon(el.hasAttribute('data-notice')?'activity':'server')}</span>`));
}
let session, inventory = [], sources = {}, page = 'CVE', busy = false;
let filters = {query:'',severity:'',os:'',min:0,patch:''};
let triage = {}; try { triage = JSON.parse(localStorage.getItem('pulse-triage') || '{}'); } catch {}
async function api(url, method='GET', value) {
  const response = await fetch(url, {method, headers:{'Content-Type':'application/json', ...(session ? {'X-CSRF-Token':session.csrf} : {})}, ...(value !== undefined ? {body:JSON.stringify(value)} : {})});
  const data = await response.json();
  if (response.status === 401 && url !== '/api/login') { session = null; loginView(); }
  if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
  return data;
}
function language() { document.documentElement.lang=lang; document.documentElement.dir=lang==='fa'?'rtl':'ltr'; }
function switchLang() { lang=lang==='fa'?'en':'fa'; localStorage.setItem('pulse-lang',lang); session?render():loginView(); }
function loginView(error='') {
  language();
  app.innerHTML=`<main class="login-shell"><form id="login" class="panel login-panel"><h1>PULSE <small>1.1.0</small></h1><p>${t('ورود به پنل آسیب‌پذیری و وضعیت زیرساخت','Sign in to CVE & infrastructure status')}</p><label>${t('نام کاربری','Username')}<input name="username" autocomplete="username" required maxlength="64" dir="ltr"></label><label>${t('رمز عبور','Password')}<input type="password" name="password" autocomplete="current-password" required maxlength="256" dir="ltr"></label><p role="alert">${esc(error)}</p><button class="button" type="submit">${t('ورود','Sign in')}</button><button class="text-button" type="button" id="language">English / فارسی</button></form></main>`;
  polishLogin();
  document.querySelector('#language').onclick=switchLang;
  document.querySelector('#login').onsubmit=async e=>{e.preventDefault(); const f=new FormData(e.target); const button=e.target.querySelector('[type=submit]'); button.disabled=true; try { session=await api('/api/login','POST',Object.fromEntries(f)); await start(); } catch(error) { loginView(t('ورود ناموفق: ','Login failed: ')+error.message); }};
}
const badge = value => `<span class="badge">${esc(value)}</span>`;
const status = key => `<span class="badge source-state ${sources[key]?.mode==='live'?'green':'amber'}"><span class="dot"></span>${({live:t('زنده','Live'),stale:t('کش قدیمی','Stale'),unavailable:t('در دسترس نیست','Unavailable')})[sources[key]?.mode] || t('در حال دریافت','Loading')}</span>`;
function matches(c) {
  const text=(c.title+' '+c.id).toLowerCase();
  return inventory.filter(s=>[s.os,...s.services.split(/[,;·]/)].map(x=>x.trim().toLowerCase()).filter(x=>x.length>=4).some(x=>text.includes(x)));
}
function rows() { return (sources.nvd?.items || []).filter(c=>(c.id+' '+c.title).toLowerCase().includes(filters.query.toLowerCase()) && (!filters.severity || c.severity===filters.severity) && (!filters.os || c.os===filters.os) && (!Number(filters.min) || (c.score??-1)>=Number(filters.min)) && (!filters.patch || c.patch===filters.patch)).sort((a,b)=>(b.score??-1)-(a.score??-1)); }
function select(id,options) {return `<select id="${id}">${options.map(([value,label])=>`<option value="${esc(value)}" ${String(filters[id])===String(value)?'selected':''}>${esc(label)}</option>`).join('')}</select>`;}
function render() {
  if(!session)return loginView();
  language(); document.title=`PULSE · ${page} · 1.1.0`;
  app.innerHTML=`<aside class="sidebar"><a class="brand" href="/">PULSE<span class="brand-period">.</span></a><p>${t('امنیت و وضعیت زیرساخت','Infrastructure security & status')}</p><nav>${['CVE','Status'].map(p=>`<button class="nav-item ${p===page?'active':''}" data-page="${p}">${p==='CVE'?t('آسیب‌پذیری‌ها / CVE','CVE'):t('وضعیت / Status','Status')}</button>`).join('')}</nav><div class="sidebar-section"><h3>${t('منابع رسمی','Official sources')}</h3>${['nvd','ovh','hetzner'].map(k=>`<p>${k.toUpperCase()} ${status(k)}</p>`).join('')}</div><div class="sidebar-bottom"><p>${esc(session.username)} · v1.1.0</p><button class="button" id="language">English / فارسی</button><button class="text-button" id="logout">${t('خروج','Sign out')}</button></div></aside><div class="main-shell"><header class="topbar"><b>${page}</b><span>${t('بدون دادهٔ ساختگی','No mock data')}</span></header><main><div class="page-heading"><div><h1>${page==='CVE'?t('آسیب‌پذیری‌ها','Vulnerabilities'):t('وضعیت ارائه‌دهندگان','Provider status')}</h1><p>${t('دادهٔ رسمی با زمان دریافت مشخص؛ بدون اسکن خودکار سرورها','Official data with fetch timestamps; no automatic server scanning')}</p></div><button class="button" id="sync" ${busy?'disabled':''}>${busy?t('در حال دریافت…','Syncing…'):t('همگام‌سازی منابع','Sync sources')}</button></div><div class="context-row"><span>${inventory.length} ${t('سرور ثبت‌شده','registered servers')}</span><button class="button" id="inventory">${t('مدیریت و ورود داده','Manage / import inventory')}</button></div>${page==='CVE'?cvePanel():statusPanel()}<footer>${t('وضعیت ارائه‌دهنده، سلامت سرور نیست. تطبیق کلمات فقط پیشنهاد بررسی است.','Provider status is not server health. Keyword matches are review suggestions only.')}</footer></main></div>`;
  polishWorkspace();
  document.querySelectorAll('[data-page]').forEach(el=>el.onclick=()=>{page=el.dataset.page;render();});
  document.querySelector('#language').onclick=switchLang;
  document.querySelector('#logout').onclick=async()=>{try{await api('/api/logout','POST',{});session=null;inventory=[];sources={};dialog.close();loginView();}catch(e){alert(e.message);}};
  document.querySelector('#sync').onclick=load;
  document.querySelector('#inventory').onclick=inventoryView;
  ['severity','os','min','patch'].forEach(id=>{const el=document.getElementById(id);if(el)el.onchange=()=>{filters[id]=el.value;render();};});
  const search=document.querySelector('#query');if(search)search.oninput=()=>{const pos=search.selectionStart;filters.query=search.value;render();const next=document.querySelector('#query');next.focus();next.setSelectionRange(pos,pos);};
  document.querySelectorAll('[data-cve]').forEach(el=>el.onclick=()=>cveDetail(el.dataset.cve));
  document.querySelectorAll('[data-notice]').forEach(el=>el.onclick=()=>{const x=sources.hetzner.items[el.dataset.notice];show(`<h2 id="detail-title">${esc(x.title)}</h2><p>${esc(x.content)}</p>${link(x.url)}`);});
  document.querySelectorAll('[data-racks]').forEach(el=>el.onclick=()=>{const x=sources.ovh.items[el.dataset.racks];show(`<h2 id="detail-title">${esc(x.dc)}</h2><div class="rack-grid">${x.racks.map(r=>`<span class="rack ${r.level===null?'unknown':r.level>0?'flagged':''}" title="${esc(r.detail)}">${esc(r.name)}</span>`).join('')}</div><p>${t('زرد: رک دارای گزارش؛ خاکستری: نامشخص. به معنی قطعی سرور شما نیست.','Amber: rack flagged; gray: unknown. Not proof of a server outage.')}</p>`);});
  const exp=document.querySelector('#export');if(exp)exp.onclick=()=>download('pulse-cves.json',rows().map(c=>({...c,triage:triage[c.id]||'Needs review'})));
}
function cvePanel() {
  const list=rows();
  return `<section class="panel"><div class="panel-heading"><h2>NIST NVD ${status('nvd')}</h2><button class="button" id="export">${t('خروجی JSON','Export JSON')}</button></div><div class="dataset-note">${t('۱۰۰ رکورد اول منتشرشده در ۳۰ روز گذشته؛ فهرست جامع یا اسکن سرور نیست. مرجع Patch به معنی وصلهٔ نصب‌شده نیست.','First 100 records published in the last 30 days; not exhaustive or a server scan. A Patch reference is not an installed fix.')} ${sources.nvd?.totalResults!=null?esc(sources.nvd.totalResults)+' '+t('رکورد در منبع','records in source'):''}<br>${freshness('nvd')}</div><div class="filter-row"><input id="query" class="search" value="${esc(filters.query)}" placeholder="${t('جستجوی CVE یا محصول','Search CVE or product')}">${select('severity',[['',t('همه شدت‌ها','All severities')],...['CRITICAL','HIGH','MEDIUM','LOW','UNKNOWN'].map(x=>[x,x])])}${select('os',[['',t('همه سیستم‌ها','All systems')],['Linux','Linux'],['Windows','Windows'],['Unknown',t('نامشخص','Unknown')]])}${select('patch',[['',t('همه وضعیت‌های وصله','Any patch status')],['Patch reference',t('دارای مرجع وصله','Patch reference')],['Not verified',t('تأیید نشده','Not verified')]])}<label>CVSS ≥ ${select('min',[0,4,7,9].map(x=>[x,x]))}</label></div><div class="table-scroll"><table><thead><tr>${[t('شناسه و شرح','CVE / description'),t('شدت / امتیاز','Severity / score'),t('سیستم','System'),t('وصله / کاهش ریسک','Patch / mitigation'),t('پیشنهاد بررسی','Review suggestions'),t('رسیدگی محلی','Local triage')].map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${list.map(c=>`<tr><td><button class="cve-link" data-cve="${esc(c.id)}">${esc(c.id)}</button><span class="table-subtitle" dir="auto">${esc(c.title)}</span></td><td>${badge(c.severity)} ${c.score??'—'}</td><td>${esc(c.os)}</td><td>${c.patch==='Patch reference'?t('مرجع وصله','Patch reference'):t('تأیید نشده','Not verified')}<small>${t('Mitigation: تأیید نشده','Mitigation: not verified')}</small></td><td>${matches(c).length} ${t('پیشنهاد؛ تأیید نشده','suggested; unconfirmed')}</td><td>${esc(triage[c.id]||t('نیازمند بررسی','Needs review'))}</td></tr>`).join('')||`<tr><td colspan="6"><div class="empty-state">${t('داده‌ای مطابق فیلتر نیست یا منبع هنوز در دسترس نیست؛ دادهٔ ساختگی جایگزین نمی‌شود.','No matching data or source unavailable. No mock fallback is used.')}</div></td></tr>`}</tbody></table></div><div class="table-footer">${list.length} ${t('رکورد','records')}</div></section>`;
}
function freshness(key) { const s=sources[key]; return esc(s?.fetchedAt?new Date(s.fetchedAt).toLocaleString(lang==='fa'?'fa-IR':'en-US'):t('هنوز دریافت نشده','Not fetched yet'))+(s?.error?' · '+esc(s.error):''); }
const link = url => /^https:\/\//.test(url||'')?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${t('مشاهدهٔ منبع رسمی','Open official source')} ↗</a>`:'';
function statusPanel() {
  return `<section class="panel"><div class="panel-heading"><h2>OVHcloud VMS ${status('ovh')}</h2></div><p class="dataset-note">${t('این بخش فقط وضعیت رک‌های VMS در سه دیتاسنتر را می‌خواند؛ فیدهای Bare Metal / VPS / Network هنوز متصل نیستند.','VMS rack observations for three datacenters only; Bare Metal / VPS / Network incident feeds are not integrated.')}<br>${freshness('ovh')}</p>${sources.ovh?.items?.map((x,i)=>`<div class="feed-item"><div><b>${esc(x.dc)}</b><p>${x.error?esc(x.error):`${x.flagged} / ${x.total} `+t('رک دارای گزارش یا نامشخص','flagged or unknown racks')}</p><small>${inventory.filter(s=>s.provider==='OVHcloud'&&s.datacenter===x.dc).length} ${t('سرور ثبت‌شده در این محل؛ تأثیر تأیید نشده','registered servers here; impact unverified')}</small></div>${!x.error?`<button class="button" data-racks="${i}">${t('جزئیات رک','Racks')}</button>`:''}${link(x.url)}</div>`).join('')||`<p>${t('منبع در دسترس نیست','Source unavailable')}</p>`}</section><section class="panel"><div class="panel-heading"><h2>Hetzner ${status('hetzner')}</h2></div><p class="dataset-note">${t('اطلاعیه‌ها شامل نگهداری و اطلاعات هستند؛ الزاماً قطعی فعال نیستند.','Notices include maintenance and information; not necessarily active outages.')}<br>${freshness('hetzner')}</p>${sources.hetzner?.items?.map((x,i)=>`<button class="feed-item" data-notice="${i}"><div><b dir="auto">${esc(x.title)}</b><small>${esc(x.kind)} · ${esc(x.updated)}</small></div></button>`).join('')||`<p>${t('منبع در دسترس نیست','Source unavailable')}</p>`}</section>`;
}
function show(html) { dialog.innerHTML=`<button class="dialog-close button" id="close">${t('بستن','Close')}</button>${html}`;document.querySelector('#close').onclick=()=>dialog.close();if(!dialog.open)dialog.showModal(); }
function cveDetail(id) {
  const c=sources.nvd.items.find(x=>x.id===id);
  show(`<h2 id="detail-title">${esc(c.id)}</h2><p dir="auto">${esc(c.title)}</p><p>${t('برای وصله یا کاهش ریسک، راهنمای فروشنده و نسخهٔ دقیق بسته و backport را بررسی کنید.','Check vendor advisories, exact package builds and backports for patching and mitigation.')}</p><h3>${t('سرورهای پیشنهادی برای بررسی (صرفاً تطبیق کلمات)','Suggested servers (keyword-only matching)')}</h3><p>${matches(c).map(s=>esc(s.hostname)).join('، ')||t('بدون پیشنهاد','No suggestions')}</p><p>${t('هیچ آسیب‌پذیری روی این سرورها تأیید نشده است.','No confirmed exposure on these servers.')}</p><label>${t('رسیدگی — فقط همین مرورگر','Triage — this browser only')}<select id="triage">${['Needs review','In progress','Mitigated','Resolved','Risk accepted'].map((x,i)=>`<option value="${x}" ${triage[id]===x?'selected':''}>${t(['نیازمند بررسی','در حال بررسی','کاهش ریسک انجام شد','رفع شد','ریسک پذیرفته شد'][i],x)}</option>`).join('')}</select></label>${link(c.url)}`);
  document.querySelector('#triage').onchange=e=>{triage[id]=e.target.value;localStorage.setItem('pulse-triage',JSON.stringify(triage));render();};
}
function download(name,data) {const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function inventoryView() {
  show(`<h2 id="detail-title">${t('داده‌های سرورها','Server inventory')}</h2><p>${t('داده‌ها روی سرور ذخیره می‌شوند. فایل JSON آرایه‌ای را وارد کنید؛ قبل از ذخیره پیش‌نمایش بگیرید. ثبت دستی نیز ممکن است. رمز سرورها را وارد نکنید.','Stored on the server. Import a JSON array, preview then save. Manual entry is also supported. Do not enter server passwords.')}</p><form id="add-server" class="inventory-form">${['hostname','provider','datacenter','rack','kind','os','services','versions'].map((key,i)=>`<label>${t(['نام سرور','ارائه‌دهنده','دیتاسنتر','رک','نوع سرور','سیستم‌عامل','سرویس‌ها (با کاما)','نسخه‌ها'][i],key)}${key==='provider'?'<select name="provider"><option>OVHcloud</option><option>Hetzner</option><option>Other</option></select>':`<input name="${key}" ${key==='hostname'?'required':''} maxlength="1000" dir="auto">`}</label>`).join('')}<button class="button">${t('افزودن به پیش‌نمایش','Add to preview')}</button></form><label>${t('ورود فایل JSON','Import JSON file')}<input id="file" type="file" accept=".json,application/json"></label><textarea id="json" rows="10" dir="ltr" aria-label="Inventory JSON">${esc(JSON.stringify(inventory,null,2))}</textarea><p id="preview" role="status"></p><div class="dialog-links"><button class="button" id="validate">${t('پیش‌نمایش','Preview')}</button><button class="button" id="save">${t('ذخیرهٔ کل موجودی','Save entire inventory')}</button><button class="button" id="backup">${t('خروجی / بکاپ','Export / backup')}</button></div><p>${t('ذخیره، کل موجودی قبلی را جایگزین می‌کند. API: GET/PUT /api/inventory (ورود و CSRF لازم است).','Saving replaces the entire inventory. API: GET/PUT /api/inventory (login and CSRF required).')}</p>`);
  const area=document.querySelector('#json'), preview=document.querySelector('#preview');
  const parse=()=>{const rows=JSON.parse(area.value);if(!Array.isArray(rows))throw new Error(t('آرایه لازم است','Array required'));preview.textContent=`${rows.length} `+t('سرور؛ اعتبارسنجی نهایی هنگام ذخیره','servers; final validation on save');return rows;};
  document.querySelector('#validate').onclick=()=>{try{parse();}catch(e){preview.textContent=e.message;}};
  document.querySelector('#file').onchange=async e=>{const file=e.target.files[0];if(!file)return;if(file.size>1024*1024)return preview.textContent=t('حداکثر ۱ مگابایت','Maximum 1 MB');area.value=await file.text();try{parse();}catch(e){preview.textContent=e.message;}};
  document.querySelector('#add-server').onsubmit=e=>{e.preventDefault();try{const rows=parse();rows.push(Object.fromEntries(new FormData(e.target)));area.value=JSON.stringify(rows,null,2);parse();e.target.reset();}catch(e){preview.textContent=e.message;}};
  document.querySelector('#save').onclick=async()=>{try{const items=parse();if(!confirm(t('کل موجودی جایگزین شود؟','Replace the entire inventory?')))return;inventory=(await api('/api/inventory','PUT',{items})).items;dialog.close();render();}catch(e){preview.textContent=e.message;}};
  document.querySelector('#backup').onclick=()=>download('pulse-inventory.json',inventory);
}
async function load() {if(busy||!session)return;busy=true;render();await Promise.allSettled(['nvd','ovh','hetzner'].map(async key=>{try{sources[key]=await api('/api/'+key);}catch(e){sources[key]={mode:'unavailable',error:e.message};}render();}));busy=false;render();}
async function start() {inventory=(await api('/api/inventory')).items;render();load();}
try {session=await api('/api/session');await start();}catch{loginView();}
