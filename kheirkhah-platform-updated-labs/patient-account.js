const clinicDemoPatientCode='KH-DEMO001';

function mountPatientAccount(view){
  const sessionKey='kheirkhah-v2-active-patient-code';
  const code=sessionStorage.getItem(sessionKey)||clinicDemoPatientCode;
  const getPatient=()=>readClinicPatients().find(row=>row.code===code);
  const field=(label,value)=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>';

  function render(message=''){
    const patient=getPatient();
    if(!patient){
      view.innerHTML='<p class="office-empty">پرونده بیمار پیدا نشد. <a href="#patient">بازگشت به داشبورد</a></p>';
      return;
    }
    const masked=patient.nationalId?officeFa(patient.nationalId.slice(0,3))+'•••••'+officeFa(patient.nationalId.slice(-2)):'ثبت نشده';
    view.innerHTML='<section class="patient-card patient-account-card"><h2>اطلاعات بیمار</h2><dl class="reception-info patient-account-info">'+
      field('نام و نام خانوادگی',officeEsc(patient.firstName+' '+patient.lastName))+field('کد ملی','<bdi>'+masked+'</bdi>')+
      field('کد اختصاصی بیمار','<div class="patient-code-line"><input aria-label="کد اختصاصی بیمار" readonly dir="ltr" value="'+officeEsc(patient.code)+'">'+
      '<button type="button" data-copy-account-code>کپی کد</button></div>')+'</dl></section>'+
      '<section class="patient-card patient-account-card"><h2>نام کاربری ورود</h2><div class="patient-code-line"><bdi>'+officeFa(officeEsc(patient.phone))+'</bdi>'+
      '</div><p>تغییر شماره همراه از طریق ادمین انجام می‌شود.</p></section>'+
      '<section class="patient-card clinic-account-card" data-password></section>'+
      '<p role="status" class="patient-account-status">'+message+'</p>'+
      '<button type="button" data-patient-exit>خروج از حساب آزمایشی</button>';
    mountClinicPassword(view.querySelector('[data-password]'),'patient:'+patient.code);
  }

  view.addEventListener('click',async event=>{
    if(event.target.closest('[data-patient-exit]')){
      sessionStorage.removeItem(sessionKey);
      sessionStorage.removeItem(clinicSessionKey);
      sessionStorage.removeItem(patientLoanSession);
      location.hash='';
    }
    if(event.target.closest('[data-copy-account-code]')){
      const input=view.querySelector('input[readonly]');
      const status=view.querySelector('.patient-account-status');
      try {await navigator.clipboard.writeText(input.value);status.textContent='کد اختصاصی کپی شد.';}
      catch {input.select();status.textContent='کد انتخاب شد و می‌توانید آن را کپی کنید.';}
    }
  });
  try {render();}
  catch {view.innerHTML='<p class="doctor-error" role="alert">خواندن پرونده بیمار ممکن نیست.</p>';}
}
