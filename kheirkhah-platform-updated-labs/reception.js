function receptionTimeField(){
  const options=(count,step)=>Array.from({length:count},(_,index)=>{
    const value=String(index*step).padStart(2,'0');
    return '<option value="'+value+'">'+officeFa(value)+'</option>';
  }).join('');
  return '<fieldset class="reception-time-field"><legend>ساعت حضور (اختیاری)</legend><div>'+
    '<label>ساعت<select name="arrivalHour"><option value="">—</option>'+options(24,1)+'</select></label>'+
    '<label>دقیقه<select name="arrivalMinute">'+options(12,5)+'</select></label>'+
    '</div></fieldset>';
}

function readReceptionTime(data){
  const hour=data.get('arrivalHour');
  return hour?hour+':'+(data.get('arrivalMinute')||'00'):'';
}

const receptionDecisionKey = 'kheirkhah-v2-reception-decisions';
const receptionDirectKey = 'kheirkhah-v2-reception-appointments';
const receptionDoctorKey = 'kheirkhah-v2-doctor-appointments';
const receptionLabels = {waiting:'در انتظار پذیرش',confirmed:'تأییدشده',rejected:'ردشده'};

function readReceptionDecisions() {
  return JSON.parse(localStorage.getItem(receptionDecisionKey) ?? '{}');
}

function readReceptionAppointments(rows, decisions) {
  if (!decisions) {
    try { decisions = readReceptionDecisions(); }
    catch { decisions = {}; }
  }
  return rows.map(row => Object.hasOwn(decisions,row.id) ? {...row,...decisions[row.id]} : row);
}

function readClinicSurgeryAppointments() {
    const office = readOfficeBookings().map(row => ({...row,d:row.date,source:'office'}));
    const saved = JSON.parse(localStorage.getItem(receptionDoctorKey) ?? '[]');
    const doctor = (Array.isArray(saved) ? saved : []).filter(row => row.d && !row.id.startsWith('demo-') &&
      !office.some(item=>item.id===row.id)).map(row => ({...row,doctor:row.doctor||'دکتر '+clinicAccountProfiles.doctor[2],doctorId:row.doctorId??(!row.doctor?clinicDemoDoctor:undefined),status:row.status||(row.time?'confirmed':'waiting'),source:row.source||'doctor'}));
    return [...office.map(row => row.id==='ج-آزمایشی-۴' ? {...row,source:'doctor'} : row),...doctor,...JSON.parse(localStorage.getItem(receptionDirectKey)??'[]')];
  }

function mountReceptionDashboard(root, appointments = false, patientRequests = false, labs = false) {
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date());
  const base = new Date(today + 'T12:00:00Z');
  const weekday = (base.getUTCDay() + 1) % 7;
  const dateAt = n => new Date(base.getTime() + (n-weekday)*86400000).toISOString().slice(0,10);
  const formatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
  const dateFa = d => formatter.format(new Date(d+'T12:00:00Z'));
  const btn = (label,action,value='') => '<button type="button" data-reception="' + action + '" data-value="' + officeEsc(value) + '">' + label + '</button>';
  let week = 0;
  let records = [];
  let list = false;
  const closeButton = '<button type="button" class="reception-close" data-reception="close" aria-label="بستن">×</button>';
  const icon = path => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
  const homeIcon = icon('M3 10.5 12 3l9 7.5M5 9v11h5v-6h4v6h5V9');
  const calendarIcon = icon('M3 6h18v15H3zM7 3v5m10-5v5M3 11h18m-13 5h2m4 0h2');
  const nav = (label,path,active,symbol) => '<a href="'+path+'"'+(active?' aria-current="page"':'')+'>'+symbol+'<span>'+label+'</span></a>';
  root.innerHTML = '<section class="doctor-shell office-shell reception-shell"><div class="office-layout"><aside class="reception-sidebar">' +
    '<a class="reception-brand" href="#" aria-label="مرکز جراحی خیرخواه، بازگشت به انتخاب پنل‌ها"><span class="reception-brand-mark">'+
    icon('M9 4h6v5h5v6h-5v5H9v-5H4V9h5z')+'</span><span><strong>کلینیک خیرخواه</strong><small>پنل پذیرش</small></span></a>' +
    '<div class="reception-nav" role="navigation" aria-label="منوی پذیرش">'+
    nav('داشبورد','#reception',!appointments&&!patientRequests&&!labs,homeIcon)+nav('نوبت‌ها','#reception/appointments',appointments,calendarIcon)+nav('درخواست‌های بیماران','#reception/patient-requests',patientRequests,calendarIcon)+(clinicCanPublishLabs('reception')?nav('جواب آزمایش‌ها','#reception/labs',labs,calendarIcon):'')+'</div>'+
    '</aside><div class="office-main"><header class="office-title reception-title"><h1 tabindex="-1">'+(labs?'جواب آزمایش‌ها':patientRequests?'درخواست‌های نوبت بیماران':appointments?'نوبت‌ها':'داشبورد پذیرش')+'</h1>'+
    (appointments?btn('＋ ثبت نوبت جدید','add',today):'')+'</header>'+
    (appointments?'<div class="reception-toolbar"><label>پزشک <select aria-label="پزشک"></select></label><div class="office-voice-tabs" role="group" aria-label="نوع نمایش">'+
      btn('جدول هفتگی','view','week')+btn('نمای لیستی','view','list')+'</div></div>':'')+
    (labs?'<section class="clinic-lab-publisher"></section>':patientRequests?'<section class="office-board patient-request-queue"></section>':clinicWeekLayout(btn))+(appointments?'<div class="doctor-table-wrap reception-list" hidden></div>':'') + '<p class="doctor-error reception-message" role="status"></p></div></div>' +
    '<dialog class="doctor-dialog reception-dialog" aria-labelledby="reception-dialog-title"></dialog></section>';
  const shell = root.querySelector('.reception-shell');
  const dialog = shell.querySelector('dialog');
  const message = shell.querySelector('.reception-message');
  if(labs){mountClinicLabPublisher(shell.querySelector('.clinic-lab-publisher'),'reception');return;}
  if(patientRequests){
    mountReceptionPatientRequests(shell.querySelector('.patient-request-queue'));
    return;
  }

  const loadRows=readClinicSurgeryAppointments;
  function render() {
    const view = shell.querySelector('#doctor-week');
    const filter = shell.querySelector('select');
    const visible = records.filter(row=>!filter?.value || row.doctor===filter.value);
    view.parentElement.hidden=list;
    if(appointments){
      const table=shell.querySelector('.reception-list');
      table.hidden=!list;
      for(const button of shell.querySelectorAll('[data-reception=view]')){
        const active=(button.dataset.value==='list')===list;
        button.classList.toggle('solid',active);
        button.setAttribute('aria-pressed',active);
      }
      if(list){
        const rows=visible.filter(row=>row.d>=dateAt(week*7)&&row.d<=dateAt(week*7+6)).sort((a,b)=>a.d.localeCompare(b.d));
        table.innerHTML=rows.length?'<table><thead><tr>'+['بیمار','پزشک','نوع جراحی','روز جراحی','ساعت حضور','وضعیت','عملیات'].map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+
          rows.map(row=>'<tr>'+[row.name,row.doctor,row.type,dateFa(row.d),officeFa(row.time||'—'),receptionLabels[row.status]].map(value=>'<td>'+officeEsc(value)+'</td>').join('')+'<td>'+btn('جزئیات','details',row.id)+'</td></tr>').join('')+'</tbody></table>':
          '<p class="office-empty">نوبتی در این هفته برای فیلتر انتخاب‌شده وجود ندارد.</p>';
      }
    }
    renderClinicWeek(view,{today,dateAt,dateFa:d=>dateFa(d).replace(/^[^۰-۹]+/,''),week,records:visible,btn,add:appointments,
      card: row => '<article class="doctor-slot '+ row.status +'"><b>'+receptionLabels[row.status]+'</b><strong>'+officeEsc(row.name)+'</strong>' +
        '<small>'+officeEsc(row.type || 'جراحی')+'</small><small>'+officeEsc(row.doctor)+'</small>' +
        '<small class="reception-source">'+sourceLabel(row)+'</small>' +
        (row.time ? '<small>ساعت حضور '+officeEsc(officeFa(row.time))+'</small>' : '') +
        (appointments?btn('جزئیات','details',row.id):'') + (row.status==='waiting' ? '<div class="reception-actions">'+btn('تأیید','confirm',row.id)+btn('رد','reject',row.id)+'</div>' :
          row.status==='rejected' ? btn('مشاهده دلیل','reason',row.id) : '') + '</article>'
    });
    for(const button of shell.querySelectorAll('[data-reception=week]')) button.classList.toggle('solid',week===0&&button.dataset.value==='0');
  }
  const sourceLabel = row => ({doctor:'ارسال از پنل پزشک',office:'ارسال از پنل منشی',reception:'ثبت مستقیم پذیرش'})[row.source];
  const doctors = () => [...new Set(records.map(row=>row.doctor).filter(Boolean))];
  const doctorOptions = () => doctors().map(name=>'<option>'+officeEsc(name)+'</option>').join('');

  function refresh() {
    try { records = readReceptionAppointments(loadRows(),readReceptionDecisions()); }
    catch { message.textContent = 'خواندن نوبت‌های ذخیره‌شده ممکن نیست.'; }
    const filter=shell.querySelector('select');
    if(filter){
      const selected=filter.value;
      filter.innerHTML='<option value="">همه پزشکان</option>'+doctorOptions();
      if(doctors().includes(selected)) filter.value=selected;
    }
    render();
  }
  shell.querySelector('select')?.addEventListener('change',render);

  shell.addEventListener('click',event=>{
    const button=event.target.closest('[data-reception]');
    if(!button) return;
    const {reception:action,value}=button.dataset;
    if(action==='week'){
      week=Number(value)?week+Number(value):0;
      render();
      return;
    }
    if(action==='close'){dialog.close();return;}
    if(action==='view'){list=value==='list';render();return;}
    if(action==='add'){
      dialog.innerHTML='<header><h2 id="reception-dialog-title">ثبت نوبت جدید</h2>'+closeButton+'</header><form data-decision="add">'+
        '<label>پزشک<select name="doctor" required><option value="">انتخاب پزشک</option>'+doctorOptions()+'</select></label>'+
        '<label>نام بیمار<input name="name" required maxlength="90"></label><label>شماره همراه<input name="phone" required inputmode="tel" maxlength="15"></label>'+
        '<label>نوع جراحی<input name="type" required maxlength="80"></label>'+persianCalendar.field('date','روز پیشنهادی',value,false)+
        receptionTimeField()+'<p class="doctor-error" role="alert"></p>'+
        '<footer>'+btn('انصراف','close')+'<button class="solid">ثبت نوبت</button></footer></form>';
      dialog.querySelector('[name=doctor]').value=shell.querySelector('.reception-toolbar select').value;
      dialog.showModal();
      return;
    }
    const row=records.find(item=>item.id===value);
    if(!row) return;
    const title={confirm:'تأیید نوبت',reject:'رد نوبت',reason:'دلیل رد نوبت',details:'جزئیات نوبت'}[action];
    const info=[['نام بیمار',row.name],['تاریخ جراحی',dateFa(row.d)],['نوع جراحی',row.type||'—'],['مبدأ درخواست',sourceLabel(row)],...(action==='details'?[['پزشک',row.doctor],['وضعیت',(row.completedAt?'انجام‌شده':receptionLabels[row.status])],['ساعت حضور',officeFa(row.time||'—')]]:[])];
    dialog.innerHTML='<header><h2 id="reception-dialog-title">'+title+'</h2>'+closeButton+'</header><dl class="reception-info">'+
      info.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+officeEsc(value)+'</dd></div>').join('')+'</dl>'+
      (action==='reason'||action==='details'?(row.reason?'<p class="reception-reason">'+officeEsc(row.reason)+'</p>':'')+
        (action==='details'&&row.status==='waiting'?'<div class="reception-actions">'+btn('تأیید','confirm',row.id)+btn('رد','reject',row.id)+'</div>':'')+
        (action==='details'&&row.status==='confirmed'&&!row.completedAt&&row.d<=today?'<form data-decision="complete" data-id="'+officeEsc(row.id)+'">'+
          '<p class="doctor-error" role="alert"></p><button class="solid">ثبت انجام جراحی</button></form>':''):
        '<form data-decision="'+action+'" data-id="'+officeEsc(row.id)+'">'+
        (action==='confirm'?receptionTimeField():
          '<label>دلیل رد نوبت <textarea name="reason" required maxlength="400" rows="3" placeholder="مثلاً ظرفیت اتاق عمل در این روز تکمیل است"></textarea></label>')+
        '<p class="doctor-error" role="alert"></p><footer>'+btn('انصراف','close')+
        '<button class="'+(action==='reject'?'reception-danger':'solid')+'">'+(action==='confirm'?'تأیید نوبت':'ثبت رد نوبت')+'</button></footer></form>');
    if(!dialog.open) dialog.showModal();
  });

  dialog.addEventListener('submit',event=>{
    event.preventDefault();
    const form=event.target;
    const {id,decision}=form.dataset;
    const data=new FormData(form);
    const error=form.querySelector('[role=alert]');
    if(decision==='add'){
      const row=Object.fromEntries([...data].map(([key,value])=>[key,value.trim()]));
      delete row.arrivalHour;
      delete row.arrivalMinute;
      row.time=readReceptionTime(data);
      row.phone=row.phone.replace(/[۰-۹٠-٩]/g,digit=>String('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩'.indexOf(digit)%10));
      if(!row.name||!row.type||!row.date||!doctors().includes(row.doctor)||!/^09\d{9}$/.test(row.phone)){
        error.textContent='اطلاعات نوبت و شماره همراه معتبر را وارد کن.';
        return;
      }
      try {
        const direct=JSON.parse(localStorage.getItem(receptionDirectKey)??'[]');
        localStorage.setItem(receptionDirectKey,JSON.stringify([...direct,{...row,d:row.date,id:crypto.randomUUID(),source:'reception',status:'confirmed'}]));
        week=Math.floor((Date.parse(row.date)-Date.parse(dateAt(0)))/604800000);
        shell.querySelector('.reception-toolbar select').value=row.doctor;
        dialog.close();
        refresh();
        message.textContent='نوبت ثبت شد.';
      } catch {error.textContent='ذخیره نوبت انجام نشد. دوباره تلاش کن.';}
      return;
    }
    const reason=String(data.get('reason')??'').trim();
    if(decision==='reject'&&!reason){error.textContent='دلیل رد را وارد کن.';return;}
    try {
      const decisions=readReceptionDecisions();
      const row=readReceptionAppointments(loadRows(),decisions).find(item=>item.id===id);
      if(decision==='complete'){
        if(!row||row.status!=='confirmed'||row.completedAt||row.d>today){error.textContent='ثبت انجام برای این نوبت در دسترس نیست.';return;}
        decisions[id]={...decisions[id],completedAt:new Date().toISOString()};
        localStorage.setItem(receptionDecisionKey,JSON.stringify(decisions));
        dialog.close();refresh();message.textContent='انجام جراحی ثبت شد و برای حسابداری در دسترس است.';
        return;
      }
      if(row?.status!=='waiting'){
        dialog.close();
        refresh();
        message.textContent='این نوبت قبلاً بررسی شده است.';
        return;
      }
      decisions[id]=decision==='confirm'?{status:'confirmed',time:readReceptionTime(data)}:{status:'rejected',reason};
      localStorage.setItem(receptionDecisionKey,JSON.stringify(decisions));
      dialog.close();
      refresh();
      message.textContent=decision==='confirm'?'نوبت تأیید شد.':'رد نوبت و دلیل آن ثبت شد.';
    } catch {error.textContent='ذخیره نتیجه انجام نشد. دوباره تلاش کن.';}
  });
  refresh();
}
