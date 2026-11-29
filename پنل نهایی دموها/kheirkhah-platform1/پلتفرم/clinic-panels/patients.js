const clinicPatientKey = 'kheirkhah-v2-patients';

function normalizeClinicPatientPhone(value) {
  return value.trim().replace(/[۰-۹٠-٩]/g,digit=>String('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩'.indexOf(digit)%10));
}

function readClinicPatients() {
  const patients=JSON.parse(localStorage.getItem(clinicPatientKey)??'[]');
  if(!Array.isArray(patients))throw Error('Invalid patient registry');
  const demoCode='KH-DEMO001';
  return patients.some(row=>row.code===demoCode)?patients:[...patients,{
    code:demoCode,firstName:'مریم',lastName:'احمدی',phone:'09120004567',nationalId:'0080000097',source:'demo'
  }];
}

function registerClinicPatient(firstName,lastName,phone,source){
  const patients=readClinicPatients();
  const existing=patients.find(patient=>patient.phone===phone&&patient.firstName===firstName&&patient.lastName===lastName);
  if(existing)return {patient:existing,alreadyRegistered:true};
  let code;
  do {
    code='KH-'+crypto.randomUUID().replaceAll('-','').slice(0,10).toUpperCase();
  } while(patients.some(patient=>patient.code===code));
  const patient={code,firstName,lastName,phone,source,createdAt:new Date().toISOString()};
  localStorage.setItem(clinicPatientKey,JSON.stringify([...patients,patient]));
  return {patient,alreadyRegistered:false};
}

function bindClinicPatientRegistration(shell,source){
  const trigger=shell.querySelector('[data-register-patient]');
  if(!trigger)return;
  const dialog=document.createElement('dialog');
  dialog.className='doctor-dialog reception-dialog patient-registration-dialog';
  dialog.setAttribute('aria-labelledby','patient-registration-title');
  shell.append(dialog);
  function render(title,content){
    dialog.innerHTML='<header><h2 id="patient-registration-title">'+title+'</h2>'+
      '<button type="button" class="reception-close" data-patient-close aria-label="بستن">×</button></header>'+content;
  }

  trigger.addEventListener('click',()=>{
    render('ثبت بیمار','<form><label>نام<input name="firstName" required maxlength="60" autocomplete="off"></label>'+
      '<label>نام خانوادگی<input name="lastName" required maxlength="80" autocomplete="off"></label>'+
      '<label>شماره همراه<input name="phone" type="tel" inputmode="tel" dir="ltr" required maxlength="11" autocomplete="off"></label>'+
      '<p class="doctor-error" role="alert"></p><footer><button type="button" data-patient-close>انصراف</button>'+
      '<button class="solid">ثبت و دریافت کد</button></footer></form>');
    dialog.showModal();
    dialog.querySelector('[name=firstName]').focus();
  });

  dialog.addEventListener('click',event=>{
    if(event.target.closest('[data-patient-close]'))dialog.close();
  });
  dialog.addEventListener('submit',event=>{
    event.preventDefault();
    const form=event.target;
    const data=Object.fromEntries(new FormData(form));
    const firstName=data.firstName.trim().replace(/\s+/g,' ');
    const lastName=data.lastName.trim().replace(/\s+/g,' ');
    const phone=normalizeClinicPatientPhone(data.phone);
    const error=form.querySelector('[role=alert]');
    if(!firstName||!lastName||!/^09\d{9}$/.test(phone)){
      error.textContent='نام، نام خانوادگی و شماره همراه ۱۱ رقمی معتبر وارد کن.';
      return;
    }
    let result;
    try {result=registerClinicPatient(firstName,lastName,phone,source);}
    catch {error.textContent='ذخیرهٔ پرونده انجام نشد. دوباره تلاش کن.';return;}
    const {patient,alreadyRegistered}=result;
    render(alreadyRegistered?'پرونده قبلاً ثبت شده':'بیمار ثبت شد',
      '<label class="patient-copy-label">کد پرونده بیمار<input readonly dir="ltr" value="'+patient.code+'"></label>'+
      '<p>این کد را به بیمار بدهید.</p><footer><button type="button" data-patient-close>بستن</button>'+
      '<button type="button" class="solid" data-copy-patient>کپی کد</button></footer><p role="status"></p>');
    dialog.querySelector('[data-copy-patient]').onclick=async()=>{
      const status=dialog.querySelector('[role=status]');
      try {await navigator.clipboard.writeText(patient.code);status.textContent='کد کپی شد.';}
      catch {dialog.querySelector('input').select();status.textContent='کد انتخاب شد و می‌توانید آن را کپی کنید.';}
    };
    dialog.querySelector('[data-copy-patient]').focus();
  });
}
