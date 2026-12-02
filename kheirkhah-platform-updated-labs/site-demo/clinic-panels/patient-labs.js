const patientLabSamples=[
  {id:'blood',name:'آزمایش خون',date:'2026-11-25',ready:'2026-11-26',pdf:'sample-lab-result.pdf'},
  {id:'urine',name:'آزمایش ادرار',date:'2026-11-26'},
  {id:'glucose',name:'قند خون (نمونه)',date:'2026-11-24',ready:'2026-11-25',pdf:'sample-lab-result.pdf'},
  {id:'thyroid',name:'آزمایش تیروئید (نمونه)',date:'2026-11-26'},
  {id:'vitamin',name:'ویتامین D (نمونه)',date:'2026-11-27'}
];
const patientLabDate=value=>new Intl.DateTimeFormat('fa-IR-u-ca-persian',{month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(value+'T12:00:00Z'));
const patientLabStatus=row=>'<span class="patient-test-status '+(row.ready?'ready':'waiting')+'">'+
  (row.ready?'آماده مشاهده':'در حال آماده‌سازی')+'</span>';
const patientLabLink=row=>row.ready?'<a class="patient-lab-button" href="#patient-tests/'+row.id+'">مشاهده نتیجه</a>':'';

function openPatientLabResult(dialog,result,trigger){
  const uploaded=Boolean(result.pdfBase64);
  const pdf=uploaded?URL.createObjectURL(new Blob([Uint8Array.from(atob(result.pdfBase64),byte=>byte.charCodeAt(0))],{type:'application/pdf'})):result.pdf;
  if(uploaded)dialog.addEventListener('close',()=>URL.revokeObjectURL(pdf),{once:true});
  dialog.innerHTML='<header><h2 id="patient-dialog-title">نتیجه '+officeEsc(result.name)+'</h2>'+
    '<button type="button" class="reception-close" aria-label="بستن">×</button></header>'+
    '<dl class="reception-info"><div><dt>تاریخ آزمایش</dt><dd>'+patientLabDate(result.date)+
    '</dd></div><div><dt>تاریخ آماده‌شدن جواب</dt><dd>'+patientLabDate(result.ready)+'</dd></div></dl>'+
    '<div class="patient-pdf-preview"><strong dir="ltr">PDF</strong><span>فایل جواب آزمایش</span></div>'+
    '<div class="patient-lab-actions"><a class="patient-lab-button" href="'+officeEsc(pdf)+'" target="_blank" rel="noopener">مشاهده PDF</a>'+
    '<a class="patient-lab-button" href="'+officeEsc(pdf)+'" download>دانلود جواب آزمایش</a></div>';
  dialog.querySelector('button').onclick=()=>dialog.close();
  if(trigger)dialog.addEventListener('close',()=>trigger.focus(),{once:true});
  dialog.showModal();
}

function mountPatientLabs(view){
  view.innerHTML='<section class="patient-card"><label class="patient-lab-filter">وضعیت آزمایش<select><option value="all">همه وضعیت‌ها</option>'+
    '<option value="ready">آماده مشاهده</option><option value="waiting">در حال آماده‌سازی</option></select></label>'+
    '<div class="patient-lab-list" aria-live="polite"></div></section>';
  const filter=view.querySelector('select');
  const list=view.querySelector('.patient-lab-list');
  function render(){
    const rows=readPatientLabResults().filter(row=>filter.value==='all'||Boolean(row.ready)===(filter.value==='ready'));
    list.innerHTML=rows.length?'<div class="patient-lab-table"><table><thead><tr><th scope="col">نام آزمایش</th><th scope="col">تاریخ آزمایش</th>'+
      '<th scope="col">وضعیت</th><th scope="col">عملیات</th></tr></thead><tbody>'+rows.map(row=>'<tr><td><strong>'+officeEsc(row.name)+
      '</strong></td><td>'+patientLabDate(row.date)+'</td><td>'+patientLabStatus(row)+'</td><td>'+(patientLabLink(row)||'—')+'</td></tr>').join('')+
      '</tbody></table></div><div class="patient-lab-cards">'+rows.map(row=>'<article class="'+(row.ready?'ready':'')+'"><div><h2>'+officeEsc(row.name)+
      '</h2><time datetime="'+row.date+'">'+patientLabDate(row.date)+'</time></div><div class="patient-lab-card-actions">'+patientLabStatus(row)+patientLabLink(row)+'</div></article>').join('')+'</div>':'<p class="office-empty">آزمایشی با این وضعیت پیدا نشد.</p>';
  }
  filter.addEventListener('change',render);
  render();
}

const clinicLabStore='kheirkhah-v2-lab-results';
function clinicPublishedLabs(){
  return JSON.parse(localStorage.getItem(clinicLabStore)??'[]');
}

function readPatientLabResults(){
  const user=clinicDemoSession('patient'),actor=clinicThreadActor('patient');
  if(!actor)return [];
  const code=user?.scope??actor.slice('patient:'.length);
  if(user&&!clinicUserAllows(readClinicUsers(),user,'مشاهده آزمایش'))return [];
  return [...clinicPublishedLabs().filter(row=>row.patientCode===code).reverse(),
    ...(code===clinicDemoPatientCode?patientLabSamples:[])];
}

function clinicCanPublishLabs(role){
  if(role!=='admin'&&role!=='reception')return false;
  const actor=clinicThreadActor(role),state=readClinicUsers();
  const user=state.users.find(row=>row.id===actor&&row.role===role&&row.status==='active');
  return Boolean(user&&clinicUserAllows(state,user,'ثبت جواب آزمایش'));
}

async function clinicReadLabPdf(file){
  if(!file?.size||file.size>1024*1024||!file.name.toLowerCase().endsWith('.pdf'))
    throw Error('یک فایل PDF حداکثر ۱ مگابایتی انتخاب کنید.');
  if(await file.slice(0,5).text()!=='%PDF-')throw Error('فایل انتخاب‌شده PDF معتبر نیست.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  let raw='';
  for(let offset=0;offset<bytes.length;offset+=8192)raw+=String.fromCharCode(...bytes.subarray(offset,offset+8192));
  return btoa(raw);
}

function mountClinicLabPublisher(view,role){
  if(!clinicCanPublishLabs(role)){view.textContent='دسترسی ثبت جواب آزمایش برای این حساب فعال نیست.';return;}
  const patients=readClinicPatients();
  view.innerHTML='<section class="clinic-account-page clinic-lab-workspace">'+
    '<div class="clinic-user-tabs" role="group" aria-label="جواب آزمایش‌ها">'+
    '<button type="button" data-lab-tab="compose" aria-pressed="true">ثبت جواب</button>'+
    '<button type="button" data-lab-tab="sent" aria-pressed="false">ارسال‌شده‌ها</button></div>'+
    '<form class="clinic-account-card clinic-account-form" data-lab-pane="compose"><h2>ثبت و ارسال جواب آزمایش</h2><p>در محیط تست فقط از فایل نمونه استفاده کنید. نتیجه و اعلان در همین مرورگر ذخیره می‌شوند.</p>'+
    '<label>بیمار<select name="patient" required><option value="">انتخاب بیمار</option>'+patients.map(p=>
      '<option value="'+officeEsc(p.code)+'">'+officeEsc(p.firstName+' '+p.lastName+' · '+p.code)+'</option>').join('')+'</select></label>'+
    '<label>نام آزمایش<input name="name" required maxlength="100"></label>'+
    persianCalendar.field('date','تاریخ آزمایش','',false)+
    '<label class="clinic-lab-upload"><strong>فایل جواب آزمایش</strong><small>PDF تا ۱ مگابایت</small>'+
    '<span class="clinic-lab-file-row"><span class="clinic-lab-file-action">انتخاب PDF</span><bdi data-lab-filename>فایلی انتخاب نشده</bdi></span>'+
    '<input type="file" name="pdf" accept=".pdf,application/pdf" required></label>'+
    '<p role="status"></p><footer><button class="solid">ثبت و ارسال به پنل بیمار</button></footer></form>'+
    '<section class="clinic-account-card clinic-account-form" data-lab-pane="sent" hidden>'+
    '<h2>جواب‌های ارسال‌شده</h2><label>جست‌وجو در ارسال‌ها<input type="search" data-lab-search placeholder="نام بیمار، کد پرونده یا نام آزمایش"></label>'+
    '<p role="status" data-lab-count></p><div data-lab-history></div></section></section>';
  const form=view.querySelector('form'),status=form.querySelector('[role=status]'),button=form.querySelector('button.solid');
  const search=view.querySelector('[data-lab-search]'),historyView=view.querySelector('[data-lab-history]');
  const filename=form.querySelector('[data-lab-filename]');
  const fileInput=form.elements.pdf;
  fileInput.addEventListener('change',()=>{filename.textContent=fileInput.files[0]?.name??'فایلی انتخاب نشده';});
  const names=new Map(patients.map(p=>[p.code,p.firstName+' '+p.lastName]));
  const normalize=value=>normalizeClinicPatientPhone(value).toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s‌]+/g,' ').trim();
  function renderHistory(){
    const terms=normalize(search.value).split(' ').filter(Boolean);
    const rows=clinicPublishedLabs().slice().reverse().filter(row=>{
      const searchable=normalize([names.get(row.patientCode),row.patientCode,row.name].join(' '));
      return terms.every(term=>searchable.includes(term));
    });
    view.querySelector('[data-lab-count]').textContent=clinicNumber(rows.length)+' جواب آزمایش';
    const headings=['بیمار','کد پرونده','آزمایش','تاریخ آزمایش','تاریخ ارسال'];
    historyView.innerHTML=rows.length?'<div class="clinic-lab-history"><table class="doctor-table"><thead><tr>'+
      headings.map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+
      rows.map(row=>'<tr>'+[names.get(row.patientCode)??'—',row.patientCode,row.name,patientLabDate(row.date),patientLabDate(row.ready)]
        .map((value,index)=>'<td data-label="'+headings[index]+'">'+(index===1?'<bdi>'+officeEsc(value)+'</bdi>':officeEsc(value))+'</td>').join('')+'</tr>').join('')+
      '</tbody></table></div>':'<p class="office-empty">'+(terms.length?'نتیجه‌ای برای این جست‌وجو پیدا نشد.':'هنوز جوابی ارسال نشده است.')+'</p>';
  }
  search.addEventListener('input',renderHistory);
  for(const tab of view.querySelectorAll('[data-lab-tab]'))tab.onclick=()=>{
    const active=tab.dataset.labTab;
    for(const item of view.querySelectorAll('[data-lab-tab]'))item.setAttribute('aria-pressed',String(item===tab));
    for(const pane of view.querySelectorAll('[data-lab-pane]'))pane.hidden=pane.dataset.labPane!==active;
    if(active==='sent')renderHistory();
  };
  form.onsubmit=async event=>{
    event.preventDefault();
    if(button.disabled)return;
    const {patient,name,date,pdf}=form.elements;
    const patientCode=patient.value,title=name.value.trim(),testDate=date.value;
    const ready=clinicThreadDay(new Date());
    button.disabled=true;
    try{
      if(!patients.some(p=>p.code===patientCode)||!title||!testDate||testDate>ready)
        throw Error('بیمار، نام آزمایش و تاریخ معتبر را وارد کنید.');
      const pdfBase64=await clinicReadLabPdf(pdf.files[0]);
      const publish=()=>{
        if(!clinicCanPublishLabs(role))throw Error('دسترسی ثبت جواب آزمایش برای این حساب فعال نیست.');
        const rows=clinicPublishedLabs();
        if(rows.some(row=>row.patientCode===patientCode&&row.name===title&&row.date===testDate&&row.pdfBase64===pdfBase64))
          throw Error('این جواب قبلاً برای همین بیمار ثبت شده است.');
        try{
          localStorage.setItem(clinicLabStore,JSON.stringify([...rows,{id:crypto.randomUUID(),patientCode,name:title,
            date:testDate,ready,pdfBase64,author:clinicThreadActor(role)}]));
        }catch{throw Error('فضای ذخیره‌سازی مرورگر کافی نیست یا در دسترس نیست. جواب ارسال نشد.');}
      };
      if(navigator.locks)await navigator.locks.request(clinicLabStore,publish);else publish();
      form.reset();
      filename.textContent='فایلی انتخاب نشده';
      renderHistory();
      status.textContent='جواب آزمایش ثبت شد و اعلان در پیام‌های بیمار قرار گرفت.';
    }catch(error){status.textContent=error.message;}
    finally{button.disabled=false;}
  };
}
