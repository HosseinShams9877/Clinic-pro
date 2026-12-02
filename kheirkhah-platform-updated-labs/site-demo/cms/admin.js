'use strict';
const work = document.querySelector('#workspace');
const notice = document.querySelector('#notice');
const editor = document.querySelector('#editor');
const overlay = document.querySelector('#overlay');
const labels = {image:'عکس‌ها', video:'فیلم‌ها', text:'متن‌ها'};
const languages = {fa:'فارسی', en:'انگلیسی', ar:'عربی'};
const dateTime = new Intl.DateTimeFormat('fa-IR-u-ca-persian',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tehran'});
const fa = new Intl.NumberFormat('fa-IR');
let slots = [], kind = 'image', selected, activeEdits = [], transition = false;
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pathOf = slot => [slot.page,slot.section,slot.label,languages[slot.lang]].filter(Boolean).join(' / ');
const itemURL = slot => '/cms/api/item?slot='+encodeURIComponent(slot.id);

const api = window.KHDemoCMS.api;

function dialogBox(dialog,title,body,close=()=>dialog.close()) {
  dialog.innerHTML='<div class="dialog-inner"><header class="dialog-head"><h2 id="'+dialog.id+'-title">'+esc(title)+'</h2><button type="button" data-close>بستن</button></header>'+body+'<p class="status" data-feedback role="status"></p></div>';
  dialog.querySelector('[data-close]').onclick=close;
  if(!dialog.open)dialog.showModal();
}

function message(text,error=false) {
  const target = overlay.open ? overlay.querySelector('[data-feedback]') : editor.open ? editor.querySelector('[data-feedback]') : notice;
  if (!target) return;
  target.textContent=text;
  target.classList.toggle('error',error);
}
async function task(button,callback,onError=error=>message(error.message,true)) {
  button.disabled=true;
  try {await callback();}
  catch(error){onError(error);}
  finally {button.disabled=false;}
}
function normalize(value){return value.trim().toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/‌/g,' ');}
function media(slot,value,thumb=false) {
  if(slot.kind==='image' && value?.src) return '<img src="'+esc(window.KHDemoCMS.mediaURL(value.src))+'" alt="'+esc(value.alt)+'">';
  if(slot.kind==='video' && !thumb && value?.src) return '<video controls preload="metadata" poster="'+esc(slot.poster)+'" src="'+esc(window.KHDemoCMS.mediaURL(value.src))+'"></video>';
  if(slot.kind==='video' && thumb && slot.poster) return '<img src="'+esc(slot.poster)+'" alt="">';
  return '<span>'+(slot.kind==='video'?'بدون فیلم':'بدون عکس')+'</span>';
}
function model(slot,item){
  const value=structuredClone(item.draft?item.draft.value:item.current.value);
  return {slot,item,value,base:item.draft?.base??item.current.seq,clean:JSON.stringify(value),uploadBusy:false};
}
const isDirty = edit => JSON.stringify(edit.value)!==edit.clean;
const payload = edit => ({slot:edit.slot.id,value:edit.value,base:edit.base});
async function save(edit) {
  await api('/cms/api/draft',payload(edit));
  edit.clean=JSON.stringify(edit.value);
  message('پیش‌نویس «'+pathOf(edit.slot)+'» ذخیره شد.');
}
function leave(go,edits=activeEdits){
  if(transition || edits.some(edit=>edit.uploadBusy))return;
  const dirty=edits.filter(isDirty);
  if(!dirty.length){go();return;}
  dialogBox(overlay,'تغییرات ذخیره‌نشده',
    '<p>برای ادامه، وضعیت تغییرات این فرم را مشخص کنید.</p><div class="actions"><button data-save class="primary">ذخیره پیش‌نویس</button><button data-drop>خروج بدون ذخیره</button><button data-stay>ادامه ویرایش</button></div><p class="status error" role="alert"></p>');
  overlay.querySelector('[data-drop]').onclick=()=>{overlay.close();go();};
  overlay.querySelector('[data-stay]').onclick=()=>overlay.close();
  overlay.querySelector('[data-save]').onclick=e=>task(e.currentTarget,async()=>{
    for(const edit of dirty) await save(edit);
    overlay.close();
    go();
  },error=>{overlay.querySelector('[role=alert]').textContent=error.message;});
}
editor.addEventListener('cancel',event=>{event.preventDefault();leave(()=>editor.close());});
window.addEventListener('beforeunload',event=>{
  if(activeEdits.some(isDirty)){event.preventDefault();event.returnValue='';}
});

async function preview(edit,restored) {
  const result = await api('/cms/api/preview',{...payload(edit),restored});
  overlay.classList.add('preview');
  dialogBox(overlay,'پیش‌نمایش · '+pathOf(edit.slot),
    '<div class="actions"><button data-desktop aria-pressed="true">نمای دسکتاپ</button><button data-mobile aria-pressed="false">نمای موبایل</button></div>'+
    '<iframe title="پیش‌نمایش صفحه عمومی" referrerpolicy="no-referrer" src="'+esc(result.url)+'"></iframe>');
  for(const size of ['desktop','mobile'])overlay.querySelector('[data-'+size+']').onclick=()=>{
    overlay.querySelector('iframe').classList.toggle('mobile',size==='mobile');
    overlay.querySelector('[data-desktop]').setAttribute('aria-pressed',size==='desktop');
    overlay.querySelector('[data-mobile]').setAttribute('aria-pressed',size==='mobile');
  };
}
overlay.addEventListener('close',()=>{overlay.classList.remove('preview');overlay.querySelector('iframe')?.remove();});
function affected(slot) {
  return slot.targets?.length?'<p class="hint">محل‌های تحت تأثیر: '+slot.targets.map(esc).join('، ')+'</p>':'';
}
function describe(slot,value) {
  return slot.kind==='text'?'<p class="compare">'+esc(value)+'</p>':value?
    '<div class="media-box">'+media(slot,value)+'</div>':'<p class="muted">بدون فیلم</p>';
}
function confirmPublish(edit,after,restored) {
  const slot=edit.slot;
  dialogBox(overlay,restored===undefined?'تأیید انتشار':'تأیید انتشار مجدد',
    '<p class="crumb">'+esc(pathOf(slot))+'</p>'+affected(slot)+
    '<div class="actions"><button type="button" class="primary" data-confirm>انتشار</button></div><div data-publish-error role="alert"></div>');
  const button=overlay.querySelector('[data-confirm]');
  button.onclick=()=>task(button,async()=>{
    if(restored===undefined)await save(edit);
    await api('/cms/api/publish',{...payload(edit),restored});
    overlay.close();
    edit.clean=JSON.stringify(edit.value);
    message('«'+pathOf(slot)+'» منتشر شد.');
    await after(edit);
  },error=>{
    const area=overlay.querySelector('[data-publish-error]');
    area.textContent=error.message;
    if(error.status!==409)return;
    const local=restored===undefined?edit.value:restored===0?slot.initial:edit.item.history.find(row=>row.seq===restored)?.value;
    area.innerHTML='<p class="error">'+esc(error.message)+'</p><strong>نسخهٔ عمومی جدید</strong>'+describe(slot,error.current.value)+
      '<strong>نسخهٔ در حال انتشار</strong>'+describe(slot,local)+
      '<p class="hint">هر دو نسخه حفظ شده‌اند. در صورت تأیید، با مبنای نسخهٔ جدید دوباره اقدام کنید.</p><button type="button" data-rebase>تأیید نسخهٔ جدید به‌عنوان مبنا</button>';
    button.hidden=true;
    area.querySelector('[data-rebase]').onclick=()=>{edit.base=error.current.seq;confirmPublish(edit,after,restored);};
  });
}
function history(edit,after) {
  const revisions=[...edit.item.history,{seq:0,value:edit.slot.initial,actor:'نسخهٔ اولیه',time:null}];
  dialogBox(overlay,'سابقه تغییرات · '+edit.slot.label,'<p class="crumb">'+esc(pathOf(edit.slot))+'</p><div class="versions">'+
    revisions.map((row,index)=>'<div class="history-row"><div><strong>'+esc(row.actor)+'</strong><br><small>'+
      (row.time?esc(dateTime.format(new Date(row.time))):'نسخهٔ اولیه سایت')+' · '+(row.seq===edit.item.current.seq?'منتشرشده':'نسخهٔ قبلی')+
      (row.restored!==null&&row.restored!==undefined?' · انتشار مجدد':'')+'</small></div><div class="actions">'+
      '<button data-version-preview="'+index+'">پیش‌نمایش نسخه</button>'+
      (row.seq!==edit.item.current.seq?'<button data-version-publish="'+index+'">انتشار مجدد</button>':'')+'</div></div>').join('')+'</div>');
  overlay.querySelectorAll('[data-version-preview]').forEach(button=>button.onclick=()=>task(button,()=>preview(edit,revisions[button.dataset.versionPreview].seq)));
  overlay.querySelectorAll('[data-version-publish]').forEach(button=>button.onclick=()=>confirmPublish(edit,after,revisions[button.dataset.versionPublish].seq));
}
function controls(){return '<div class="actions"><button data-action="preview">پیش‌نمایش</button><button data-action="draft">ذخیره پیش‌نویس</button><button class="primary" data-action="publish">انتشار</button><button data-action="history">سابقه تغییرات</button></div>';}
function bindActions(container,edit,after){
  container.querySelectorAll('[data-action]').forEach(button=>button.onclick=()=>task(button,async()=>{
    const action=button.dataset.action;
    if(action==='preview')await preview(edit);
    if(action==='draft')await save(edit);
    if(action==='publish')confirmPublish(edit,after);
    if(action==='history')history(edit,after);
  }));
}
async function editMedia(slot,loadingButton) {
  const item=await api(itemURL(slot));
  const edit=model(slot,item);
  activeEdits=[edit];
  const image=slot.kind==='image';
  const action=image?'جایگزینی عکس':item.current.value?'جایگزینی فیلم':'افزودن فیلم';
  const initialSource=slot.initial?.src || '';
  if(image&&!edit.value)edit.value={src:'',alt:''};
  const close=()=>leave(()=>editor.close());
  editor.onclose=()=>{activeEdits=[];loadingButton.focus();};
  dialogBox(editor,action,'<p class="crumb">'+esc(pathOf(slot))+'</p>'+affected(slot)+
    '<div class="media-pair"><div><strong>نسخهٔ فعلی</strong><div class="media-box">'+media(slot,item.current.value)+'</div></div>'+
    '<div><strong>نسخهٔ جدید</strong><div class="media-box" data-media-preview></div></div></div>'+
    '<div class="upload"><input id="cms-upload" type="file" accept="'+(image?'image/jpeg,image/png,image/webp':'video/mp4,video/webm')+'"><label for="cms-upload">انتخاب فایل</label><span data-file-name class="hint"></span></div>'+
    '<div class="file-actions"><span class="status" role="status"></span><button data-retry hidden>تلاش مجدد</button>'+
    (!image&&slot.optional?'<button data-remove>برداشتن فیلم از سایت</button>':'')+'</div>'+
    (image?'<label>متن جایگزین تصویر<input data-alt maxlength="300" value="'+esc(edit.value.alt) +'"></label>':'')+controls(),close);
  const file=editor.querySelector('[type=file]');
  const status=editor.querySelector('[role=status]');
  const retry=editor.querySelector('[data-retry]');
  const remove=editor.querySelector('[data-remove]');
  function draw(){
    editor.querySelector('[data-media-preview]').innerHTML=media(slot,edit.value);
    if(remove)remove.hidden=!edit.value;
  }
  async function upload(){
    const candidate=file.files[0];
    if(!candidate)return;
    retry.hidden=true;
    editor.querySelector('[data-file-name]').textContent=candidate.name;
    status.classList.remove('error');
    status.textContent='در حال بارگذاری و بررسی فایل…';
    const buttons=[...editor.querySelectorAll('[data-action], [data-remove]')];
    edit.uploadBusy=true;
    file.disabled=true;
    buttons.forEach(button=>button.disabled=true);
    try{
      const sizeLimit=(image?8:40)*1024**2;
      if(!file.accept.split(',').includes(candidate.type)||candidate.size>sizeLimit||!candidate.size)
        throw new Error('نوع یا حجم فایل مجاز نیست. حداکثر حجم '+(image?'۸':'۴۰')+' مگابایت است.');
      const value=await api('/cms/api/upload',candidate);
      edit.value=image?{src:value.src,alt:editor.querySelector('[data-alt]').value}:value;
      status.textContent='فایل آماده است.';
      draw();
    }catch(error){status.textContent=error.message;status.classList.add('error');retry.hidden=false;}
    finally{edit.uploadBusy=false;file.disabled=false;buttons.forEach(button=>button.disabled=false);}
  }
  file.onchange=upload;
  retry.onclick=upload;
  if(remove)remove.onclick=()=>{edit.value=null;status.textContent='فیلم پس از انتشار برداشته می‌شود.';draw();};
  if(image)editor.querySelector('[data-alt]').oninput=e=>{edit.value={src:edit.value?.src||initialSource,alt:e.target.value};};
  draw();
  bindActions(editor,edit,async()=>{editor.close();await refreshCatalog();renderMedia(false);});
}

const mediaFilter={page:'',search:'',number:1};
const pageSize=12;
async function refreshCatalog(){
  const data=await api('/cms/api/catalog');
  slots=data.slots;
  document.querySelector('#actor').textContent=data.actor;
}
function renderMedia(reset=true){
  if(reset)Object.assign(mediaFilter,{page:'',search:'',number:1});
  const priority=slot=>slot.label==='بنر بالای صفحه'?0:slot.label==='تصویر معرفی مرکز'?1:slot.id==='doctor.kheirkhah.photo'?2:3;
  const items=slots.filter(slot=>slot.kind===kind).sort((a,b)=>priority(a)-priority(b));
  work.innerHTML='<div class="filters"><label>انتخاب صفحه<select id="page-filter"><option value="">همه صفحه‌ها</option>'+
    [...new Set(items.map(slot=>slot.page))].map(page=>'<option>'+esc(page)+'</option>').join('')+
    '</select></label><label>جست‌وجوی محل یا پزشک<input type="search" id="search" placeholder="مثلاً معرفی مرکز"></label></div><div id="media-results"></div>';
  const filter=work.querySelector('#page-filter');
  const search=work.querySelector('#search');
  filter.value=mediaFilter.page;
  search.value=mediaFilter.search;
  function draw(){
    const filtered=items.filter(slot=>(!mediaFilter.page||slot.page===mediaFilter.page)&&normalize(pathOf(slot)).includes(normalize(mediaFilter.search)));
    const pages=Math.max(1,Math.ceil(filtered.length/pageSize));
    mediaFilter.number=Math.min(pages,mediaFilter.number);
    const rows=filtered.slice((mediaFilter.number-1)*pageSize,mediaFilter.number*pageSize);
    const results=work.querySelector('#media-results');
    results.innerHTML=rows.length?'<div class="list">'+rows.map((slot,index)=>{
      const value=slot.current;
      return '<article class="list-item"><div class="thumb">'+media(slot,value,true)+'</div><div><p class="path">'+esc(slot.page+' / '+slot.section)+'</p>'+
        '<strong>'+esc(slot.label)+'</strong>'+(kind==='video'?'<p class="hint">'+(value?'فیلم دارد':'بدون فیلم')+'</p>':'')+'</div><div class="actions">'+
        (kind==='video'&&value?'<button data-watch="'+index+'">مشاهده</button>':'')+
        '<button class="primary" data-edit="'+index+'">'+(kind==='image'?'جایگزینی عکس':value?'جایگزینی فیلم':'افزودن فیلم')+'</button></div></article>';
    }).join('')+'</div>':'<p>موردی با این فیلتر پیدا نشد.</p>';
    if(pages>1)results.insertAdjacentHTML('beforeend','<div class="pagination"><button data-step="-1" '+(mediaFilter.number===1?'disabled':'')+'>قبلی</button><span>'+
      fa.format(mediaFilter.number)+' از '+fa.format(pages)+'</span><button data-step="1" '+(mediaFilter.number===pages?'disabled':'')+'>بعدی</button></div>');
    results.querySelectorAll('[data-edit]').forEach(button=>button.onclick=()=>task(button,()=>editMedia(rows[button.dataset.edit],button)));
    results.querySelectorAll('[data-watch]').forEach(button=>button.onclick=()=>task(button,async()=>{
      const slot=rows[button.dataset.watch];
      const item=await api(itemURL(slot));
      dialogBox(overlay,'مشاهده فیلم','<p class="crumb">'+esc(pathOf(slot))+'</p>'+describe(slot,item.current.value));
    }));
    results.querySelectorAll('[data-step]').forEach(button=>button.onclick=()=>{mediaFilter.number+=Number(button.dataset.step);draw();});
  }
  filter.onchange=()=>{mediaFilter.page=filter.value;mediaFilter.number=1;draw();};
  search.oninput=()=>{mediaFilter.search=search.value;mediaFilter.number=1;draw();};
  draw();
}
async function renderText(group=selected,language='fa'){
  const pages=new Map();
  for(const slot of slots.filter(slot=>slot.kind==='text')){
    if(!pages.has(slot.page))pages.set(slot.page,new Map());
    const groups=pages.get(slot.page);
    if(!groups.has(slot.section))groups.set(slot.section,[]);
    groups.get(slot.section).push(slot);
  }
  selected=group||['درباره ما','معرفی مرکز'];
  const groups=[...pages].flatMap(([page,sections])=>[...sections.keys()].map(section=>[page,section]));
  const [page,section]=selected;
  const fields=pages.get(page)?.get(section)||[];
  const variants=[...new Set(fields.flatMap(slot=>slot.lang?[slot.lang]:[]))];
  if(variants.length&&!variants.includes(language))language=variants[0];
  transition=true;
  try{
    const edits=await Promise.all(fields.filter(slot=>!slot.lang||slot.lang===language).map(async slot=>model(slot,await api(itemURL(slot)))));
    activeEdits=edits;
    work.innerHTML='<div class="text-layout"><aside class="tree"><h2>ساختار صفحه‌ها</h2>'+[...pages].map(([title,sections])=>
      '<details '+(title===page||title==='صفحه اصلی'?'open':'')+'><summary>'+esc(title)+'</summary>'+
      [...sections.keys()].map(name=>'<button data-group="'+groups.findIndex(row=>row[0]===title&&row[1]===name)+'" aria-current="'+(title===page&&name===section)+'">'+esc(name)+'</button>').join('')+'</details>').join('')+
      '</aside><section class="text-panel"><header><h2>'+esc(page+' / '+section)+'</h2><button class="mobile-back" type="button">بازگشت به بخش‌ها</button></header>'+
      (variants.length>1?'<label>زبان<select id="language">'+variants.map(lang=>'<option value="'+lang+'" '+(lang===language?'selected':'')+'>'+languages[lang]+'</option>').join('')+'</select></label>':'')+
      edits.map((edit,index)=>'<div class="text-field" data-field="'+index+'"><label>'+esc(edit.slot.label)+(edit.slot.style==='long'?
        '<textarea maxlength="8000">'+esc(edit.value)+'</textarea>':'<input maxlength="300" value="'+esc(edit.value)+'">')+'</label>'+controls()+'</div>').join('')+'</section></div>';
    work.querySelectorAll('[data-group]').forEach(button=>button.onclick=()=>leave(()=>renderText(groups[button.dataset.group],language).catch(error=>message(error.message,true))));
    work.querySelector('.mobile-back').onclick=()=>work.querySelector('.text-layout').classList.add('choosing');
    const languageSelect=work.querySelector('#language');
    if(languageSelect)languageSelect.onchange=()=>{
      const next=languageSelect.value;
      languageSelect.value=language;
      leave(()=>renderText(selected,next).catch(error=>message(error.message,true)));
    };
    work.querySelectorAll('[data-field]').forEach(container=>{
      const edit=edits[container.dataset.field];
      container.querySelector('input,textarea').oninput=event=>{edit.value=event.target.value;};
      bindActions(container,edit,async()=>{
        const item=await api(itemURL(edit.slot));
        Object.assign(edit,model(edit.slot,item));
        container.querySelector('input,textarea').value=edit.value;
      });
    });
  }finally{transition=false;}
}

async function switchKind(next){
  kind=next;
  activeEdits=[];
  document.querySelector('#heading').textContent=labels[next];
  document.querySelectorAll('[data-kind]').forEach(button=>{
    if(button.dataset.kind===next)button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  if(next==='text')await renderText();
  else renderMedia();
}
document.querySelectorAll('[data-kind]').forEach(button=>button.onclick=()=>{
  if(button.dataset.kind!==kind)leave(()=>switchKind(button.dataset.kind).catch(error=>message(error.message,true)));
});
refreshCatalog().then(()=>switchKind('image')).catch(error=>{work.textContent=error.message;}).finally(()=>work.removeAttribute('aria-busy'));
