const clinicDemoPatientCode='KH-DEMO001';

function mountPatientAccount(view,dialog){
  const sessionKey='kheirkhah-v2-active-patient-code';
  const code=sessionStorage.getItem(sessionKey)||clinicDemoPatientCode;
  const getPatient=()=>readClinicPatients().find(row=>row.code===code);
  let challenge;
  dialog.classList.add('patient-account-dialog');
  const field=(label,value)=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>';

  function render(message=''){
    const patient=getPatient();
    if(!patient){
      view.innerHTML='<p class="office-empty">پرونده بیمار پیدا نشد. <a href="#patient-appointments">وارد کردن کد اختصاصی</a></p>';
      return;
    }
    const masked=patient.nationalId?officeFa(patient.nationalId.slice(0,3))+'•••••'+officeFa(patient.nationalId.slice(-2)):'ثبت نشده';
    view.innerHTML='<section class="patient-card patient-account-card"><h2>اطلاعات بیمار</h2><dl class="reception-info patient-account-info">'+
      field('نام و نام خانوادگی',officeEsc(patient.firstName+' '+patient.lastName))+field('کد ملی','<bdi>'+masked+'</bdi>')+
      field('کد اختصاصی بیمار','<div class="patient-code-line"><input aria-label="کد اختصاصی بیمار" readonly dir="ltr" value="'+officeEsc(patient.code)+'">'+
      '<button type="button" data-copy-account-code>کپی کد</button></div>')+'</dl></section>'+
      '<section class="patient-card patient-account-card"><h2>شماره همراه</h2><div class="patient-code-line"><bdi>'+officeFa(officeEsc(patient.phone))+'</bdi>'+
      '<button type="button" data-change-phone>تغییر شماره همراه</button></div></section>'+
      '<p role="status" class="patient-account-status">'+message+'</p>'+
      '<button type="button" data-patient-exit>خروج از حساب آزمایشی</button>';
  }

  function show(title,body){
    dialog.innerHTML='<header class="patient-account-dialog-heading"><h2 id="patient-dialog-title">'+title+'</h2>'+
      '<button type="button" class="reception-close" data-phone-close aria-label="بستن">×</button></header>'+body;
    if(!dialog.open)dialog.showModal();
    dialog.querySelector('input')?.focus();
  }

  function issue(phone){
    const value=crypto.getRandomValues(new Uint32Array(1))[0];
    challenge={phone,otp:String(100000+value%900000),expires:Date.now()+5*60000};
    show('تأیید شماره همراه','<form data-phone-verify><p>شماره جدید: <bdi>'+officeFa(phone)+'</bdi></p>'+
      '<p class="patient-demo-code">کد تأیید آزمایشی: <bdi>'+officeFa(challenge.otp)+'</bdi></p>'+
      '<label class="patient-otp-label">کد تأیید<input name="otp" dir="ltr" inputmode="numeric" maxlength="6" autocomplete="one-time-code" required></label>'+
      '<p class="doctor-error" role="alert"></p><footer><button type="button" data-phone-resend>ارسال دوباره کد</button>'+
      '<button class="solid">تأیید و ذخیره</button></footer></form>');
  }

  view.addEventListener('click',async event=>{
    if(event.target.closest('[data-patient-exit]')){
      sessionStorage.removeItem(sessionKey);
      sessionStorage.removeItem(patientLoanSession);
      location.hash='';
    }
    if(event.target.closest('[data-change-phone]')){
      show('تغییر شماره همراه','<form data-phone-change><label>شماره همراه جدید<input name="phone" dir="ltr" type="tel" inputmode="tel" required maxlength="11"></label>'+
        '<p class="doctor-error" role="alert"></p><footer><button type="button" data-phone-close>انصراف</button>'+
        '<button class="solid">ارسال کد تأیید</button></footer></form>');
    }
    if(event.target.closest('[data-copy-account-code]')){
      const input=view.querySelector('input[readonly]');
      const status=view.querySelector('[role=status]');
      try {await navigator.clipboard.writeText(input.value);status.textContent='کد اختصاصی کپی شد.';}
      catch {input.select();status.textContent='کد انتخاب شد و می‌توانید آن را کپی کنید.';}
    }
  });
  dialog.addEventListener('click',event=>{
    if(event.target.closest('[data-phone-close]'))dialog.close();
    if(event.target.closest('[data-phone-resend]')&&challenge)issue(challenge.phone);
  });
  dialog.addEventListener('close',()=>{challenge=undefined;});
  dialog.addEventListener('submit',event=>{
    event.preventDefault();
    const form=event.target;
    const error=form.querySelector('[role=alert]');
    if(form.hasAttribute('data-phone-change')){
      const phone=normalizeClinicPatientPhone(form.elements.phone.value);
      if(!/^09\d{9}$/.test(phone)){error.textContent='شماره همراه ۱۱ رقمی معتبر وارد کنید.';return;}
      if(phone===getPatient()?.phone){error.textContent='این شماره هم‌اکنون در پرونده ثبت شده است.';return;}
      issue(phone);
      return;
    }
    if(!challenge||Date.now()>challenge.expires){error.textContent='اعتبار کد تمام شده است. دوباره کد بگیرید.';return;}
    if(normalizeClinicPatientPhone(form.elements.otp.value)!==challenge.otp){error.textContent='کد تأیید درست نیست.';return;}
    try {
      const patients=readClinicPatients();
      if(!patients.some(row=>row.code===code)){error.textContent='پرونده بیمار پیدا نشد.';return;}
      localStorage.setItem(clinicPatientKey,JSON.stringify(patients.map(row=>row.code===code?{...row,phone:challenge.phone}:row)));
    } catch {error.textContent='ذخیره شماره همراه انجام نشد.';return;}
    dialog.close();
    render('شماره همراه جدید ذخیره شد.');
  });
  try {render();}
  catch {view.innerHTML='<p class="doctor-error" role="alert">خواندن پرونده بیمار ممکن نیست.</p>';}
}
