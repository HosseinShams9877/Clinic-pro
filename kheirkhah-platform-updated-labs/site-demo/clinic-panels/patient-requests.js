const patientRequestKey='kheirkhah-v2-patient-requests';

function readPatientRequests(){
  const saved=JSON.parse(localStorage.getItem(patientRequestKey)??'[]');
  const samples=Array.from({length:10},(_,index)=>{
    const id='RQ-'+String(90000001+index);
    const createdAt='2026-11-'+String(12+index)+'T08:00:00Z';
    return {id,patientCode:clinicDemoPatientCode,createdAt,note:'درخواست آزمایشی '+(index+1),
      ...(index>=5?{appointment:{date:'2026-11-'+String(20+index),time:index%2?'09:30':'',scheduledAt:createdAt}}:{})};
  });
  const ids=new Set(saved.map(row=>row.id));
  return [...samples.filter(row=>!ids.has(row.id)),...saved];
}

function writePatientRequests(rows){
  localStorage.setItem(patientRequestKey,JSON.stringify(rows));
}

function patientRequestDate(date,withWeekday=false){
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian',{
    year:'numeric',month:'long',day:'numeric',...(withWeekday?{weekday:'long'}:{}),timeZone:'Asia/Tehran'
  }).format(new Date(date.length===10?date+'T12:00:00Z':date));
}

function referralImage(file){
  const limit=1024*1024;
  if(!file?.size||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>limit){
    throw new Error('عکس برگه را با فرمت JPG، PNG یا WebP و حداکثر حجم ۱ مگابایت انتخاب کنید.');
  }
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error('خواندن تصویر ممکن نبود.'));
    reader.onload=()=>{
      const image=new Image();
      image.onload=()=>resolve(reader.result);
      image.onerror=()=>reject(new Error('این فایل تصویر معتبری نیست.'));
      image.src=reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function patientAppointmentStatus(row){
  return row.appointment?'نوبت تعیین شد':'در انتظار بررسی';
}

function patientAppointmentTime(row){
  return row.appointment?patientRequestDate(row.appointment.date,true)+(row.appointment.time?'، ساعت '+officeFa(row.appointment.time):''):'—';
}

function appointmentDialog(dialog,title,body){
  dialog.innerHTML='<div class="appointment-dialog-head"><h2 id="appointment-dialog-title">'+title+'</h2><form method="dialog"><button type="submit">بستن</button></form></div>'+body;
  dialog.showModal();
}

function mountPatientRequests(view){
  const sessionKey='kheirkhah-v2-active-patient-code';
  const code=sessionStorage.getItem(sessionKey)||clinicDemoPatientCode;
  const rows=()=>readPatientRequests().filter(row=>row.patientCode===code).reverse();
  const findPatient=()=>readClinicPatients().find(row=>row.code===code);
  view.innerHTML='<section class="patient-card appointment-content"></section><dialog class="doctor-dialog reception-dialog appointment-dialog" aria-labelledby="appointment-dialog-title"></dialog>';
  const content=view.querySelector('.appointment-content');
  const dialog=view.querySelector('dialog');

  function render(){
    const patient=findPatient();
    if(!patient){
      content.innerHTML='<p class="office-empty">پرونده بیمار پیدا نشد. <a href="#patient-account">حساب کاربری</a></p>';
      return;
    }
    const appointments=rows();
    content.innerHTML='<div class="appointment-toolbar"><h2>نوبت‌های من</h2><button type="button" class="solid" data-new-appointment>ثبت نوبت جدید</button></div>'+
      '<p class="patient-appointment-owner">'+officeEsc(patient.firstName+' '+patient.lastName)+'</p>'+
      (appointments.length?'<div class="doctor-table-wrap"><table class="doctor-table appointment-table"><thead><tr><th scope="col">کد پیگیری</th><th scope="col">تاریخ ثبت</th><th scope="col">وضعیت</th><th scope="col">زمان مراجعه</th></tr></thead><tbody>'+
        appointments.map(row=>'<tr><td><bdi>'+officeEsc(row.id)+'</bdi></td><td>'+patientRequestDate(row.createdAt)+'</td><td><span class="appointment-status '+(row.appointment?'confirmed':'waiting')+'">'+patientAppointmentStatus(row)+'</span></td><td>'+patientAppointmentTime(row)+'</td></tr>').join('')+
        '</tbody></table></div><ul class="patient-appointment-cards">'+appointments.map(row=>
          '<li><div class="patient-appointment-summary"><strong>'+patientAppointmentTime(row)+'</strong><span class="appointment-status '+(row.appointment?'confirmed':'waiting')+'">'+
          patientAppointmentStatus(row)+'</span></div><dl><div><dt>تاریخ ثبت</dt><dd>'+patientRequestDate(row.createdAt)+'</dd></div>'+
          '<div><dt>کد پیگیری</dt><dd><bdi>'+officeEsc(row.id)+'</bdi></dd></div></dl></li>').join('')+
        '</ul>':'<p class="office-empty">هنوز نوبتی ثبت نکرده‌اید.</p>')+'<p role="status" class="appointment-feedback"></p>';
  }

  view.addEventListener('click',event=>{
    if(event.target.closest('[data-new-appointment]')){
      appointmentDialog(dialog,'ثبت نوبت جدید','<form class="patient-request-form" data-send-request>'+
        '<div class="referral-picker"><input id="appointment-referral" name="referral" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="referral-help" required>'+
        '<label for="appointment-referral"><span class="referral-icon" aria-hidden="true">↑</span><strong>عکس برگهٔ پزشک</strong><span class="referral-pick-action">انتخاب عکس</span></label>'+
        '<p id="referral-help">JPG، PNG یا WebP تا ۱ مگابایت · فقط عکس نمونه در محیط تست</p>'+
        '<div class="referral-selection" hidden><img alt="پیش‌نمایش برگهٔ پزشک"><bdi></bdi><button type="button" data-remove-referral>حذف عکس</button></div></div>'+
        '<label>توضیحات برای پذیرش (اختیاری)<textarea name="note" maxlength="400" rows="2" placeholder="اگر نکته‌ای برای پذیرش دارید، اینجا بنویسید."></textarea></label>'+
        '<p>پذیرش برگه را بررسی می‌کند و روز و ساعت مراجعه در جدول نمایش داده می‌شود.</p>'+
        '<p class="doctor-error" role="alert"></p><button type="submit" class="solid">ارسال برای بررسی</button></form>');
    }
  });
  view.addEventListener('click',event=>{
    const remove=event.target.closest('[data-remove-referral]');
    if(!remove)return;
    const input=dialog.querySelector('[name=referral]');
    input.value='';
    input.dispatchEvent(new Event('change',{bubbles:true}));
    input.focus();
  });
  view.addEventListener('change',async event=>{
    const input=event.target;
    if(input.name!=='referral')return;
    const file=input.files[0];
    const selection=dialog.querySelector('.referral-selection');
    const image=selection.querySelector('img');
    const error=input.form.querySelector('[role=alert]');
    selection.hidden=true;
    image.removeAttribute('src');
    error.textContent='';
    if(!file)return;
    try {
      const source=await referralImage(file);
      if(input.files[0]!==file||!input.isConnected||!dialog.open)return;
      image.src=source;
      selection.querySelector('bdi').textContent=file.name;
      selection.hidden=false;
    } catch(failure){
      if(input.files[0]!==file||!input.isConnected)return;
      input.value='';
      error.textContent=failure.message;
    }
  });
  view.addEventListener('submit',async event=>{
    const form=event.target;
    if(!form.matches('[data-send-request]'))return;
    event.preventDefault();
    const error=form.querySelector('[role=alert]');
    const submit=form.querySelector('[type=submit]');
    submit.disabled=true;
    try {
      const attachment=await referralImage(form.elements.referral.files[0]);
      if(!dialog.open||!form.isConnected||!view.isConnected)return;
      const id='RQ-'+crypto.randomUUID().slice(0,8).toUpperCase();
      writePatientRequests([...readPatientRequests(),{id,patientCode:code,createdAt:new Date().toISOString(),note:form.elements.note.value.trim(),attachment}]);
      dialog.close();
      dialog.innerHTML='';
      render();
      content.querySelector('[role=status]').textContent='درخواست ثبت شد و در انتظار بررسی پذیرش است.';
      content.querySelector('[data-new-appointment]').focus();
    } catch (failure) {
      error.textContent=failure.name==='QuotaExceededError'?'فضای ذخیره مرورگر کافی نیست.':'ارسال انجام نشد. '+(failure.message||'دوباره تلاش کنید.');
    } finally {submit.disabled=false;}
  });
  window.addEventListener('storage',event=>{
    if(event.key===patientRequestKey&&view.isConnected)render();
  });
  render();
}

function mountReceptionPatientRequests(view){
  let archive=false;
  view.innerHTML='<div class="appointment-toolbar" role="group" aria-label="وضعیت درخواست‌ها">'+
    '<button type="button" data-appointment-filter="pending">در انتظار بررسی</button>'+
    '<button type="button" data-appointment-filter="archive">بایگانی</button></div>'+
    '<p class="appointment-feedback" role="status"></p><div class="appointment-queue-list"></div>'+
    '<dialog class="doctor-dialog reception-dialog appointment-dialog" aria-labelledby="appointment-dialog-title"></dialog>';
  const list=view.querySelector('.appointment-queue-list');
  const dialog=view.querySelector('dialog');
  const notice=view.querySelector('[role=status]');
  const patients=()=>new Map(readClinicPatients().map(row=>[row.code,row]));
  const patientName=patient=>patient?patient.firstName+' '+patient.lastName:'بیمار';

  function render(){
    const names=patients();
    const all=readPatientRequests().slice().reverse();
    view.querySelectorAll('[data-appointment-filter]').forEach(button=>{
      const isArchive=button.dataset.appointmentFilter==='archive';
      button.setAttribute('aria-pressed',isArchive===archive);
      button.textContent=(isArchive?'بایگانی':'در انتظار بررسی')+' ('+officeFa(all.filter(row=>Boolean(row.appointment)===isArchive).length)+')';
    });
    const rows=all.filter(row=>Boolean(row.appointment)===archive);
    list.innerHTML=rows.length?'<div class="doctor-table-wrap"><table class="doctor-table appointment-table"><thead><tr><th scope="col">بیمار</th><th scope="col">کد پیگیری</th><th scope="col">تاریخ ثبت</th>'+
      (archive?'<th scope="col">زمان مراجعه</th><th scope="col">پیامک آزمایشی</th>':'')+'<th scope="col">اقدام</th></tr></thead><tbody>'+
      rows.map(row=>'<tr><td>'+officeEsc(patientName(names.get(row.patientCode)))+'</td><td><bdi>'+officeEsc(row.id)+'</bdi></td><td>'+patientRequestDate(row.createdAt)+'</td>'+
        (archive?'<td>'+patientAppointmentTime(row)+'</td><td>'+(row.appointment.sms?'ثبت شد':'—')+'</td>':'')+
        '<td><button type="button" data-review-appointment="'+officeEsc(row.id)+'">'+(archive?'مشاهده جزئیات':'بررسی درخواست')+'</button></td></tr>').join('')+
      '</tbody></table></div>':'<p class="office-empty">'+(archive?'هنوز نوبتی بایگانی نشده است.':'درخواستی در انتظار بررسی نیست.')+'</p>';
  }

  view.addEventListener('click',event=>{
    const filter=event.target.closest('[data-appointment-filter]');
    if(filter){
      archive=filter.dataset.appointmentFilter==='archive';
      render();
      return;
    }
    const review=event.target.closest('[data-review-appointment]');
    if(!review)return;
    const row=readPatientRequests().find(item=>item.id===review.dataset.reviewAppointment);
    if(!row)return;
    const patient=patients().get(row.patientCode);
    const validImage=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(row.attachment||'');
    appointmentDialog(dialog,row.appointment?'جزئیات نوبت':'بررسی برگه پزشک',
      '<p><strong>'+officeEsc(patientName(patient))+'</strong> · <bdi>'+officeEsc(row.id)+'</bdi></p>'+
      (row.note?'<p>'+officeEsc(row.note)+'</p>':'')+
      (validImage?'<img class="appointment-referral" src="'+row.attachment+'" alt="تصویر برگه پزشک">':'<p class="office-empty">برای این درخواست تصویری ثبت نشده است.</p>')+
      (row.appointment?'<p>'+patientAppointmentTime(row)+'</p>'+
        (row.appointment.sms?'<p><strong>متن پیامک آزمایشی</strong><br>'+officeEsc(row.appointment.sms)+'</p>':''):
        '<form class="patient-request-form" data-schedule-patient="'+officeEsc(row.id)+'">'+persianCalendar.field('date','روز مراجعه','',false)+
        receptionTimeField()+'<button class="solid">ثبت نوبت و پیامک آزمایشی</button><p class="doctor-error" role="alert"></p></form>'));
  });
  view.addEventListener('submit',event=>{
    const form=event.target;
    if(!form.matches('[data-schedule-patient]'))return;
    event.preventDefault();
    const data=new FormData(form);
    const date=data.get('date');
    const time=readReceptionTime(data);
    const error=form.querySelector('[role=alert]');
    const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date());
    if(!date||date<today){error.textContent='روز مراجعه را از امروز به بعد انتخاب کنید.';return;}
    try {
      const rows=readPatientRequests();
      const request=rows.find(row=>row.id===form.dataset.schedulePatient&&!row.appointment);
      if(!request){dialog.close();render();return;}
      const sms='کلینیک خیرخواه؛ نوبت شما '+patientRequestDate(date,true)+(time?' ساعت '+officeFa(time):'')+' تعیین شد. کد پیگیری '+request.id;
      writePatientRequests(rows.map(row=>row===request?{...row,appointment:{date,time,scheduledAt:new Date().toISOString(),sms}}:row));
      dialog.close();
      dialog.innerHTML='';
      render();
      notice.textContent='نوبت در پنل بیمار ثبت شد. متن پیامک آزمایشی در بایگانی قابل مشاهده است.';
      view.querySelector('[data-appointment-filter="pending"]').focus();
    } catch {error.textContent='ثبت نوبت انجام نشد.';}
  });
  window.addEventListener('storage',event=>{
    if(event.key===patientRequestKey&&view.isConnected)render();
  });
  render();
}
