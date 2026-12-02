function mountStaffProfile(content,dialog,getState,save,open){
  const personal=[['نام و نام خانوادگی','سارا محمدی'],['کد پرسنلی','۱۰۲۴'],['کد ملی','••••••••••'],['شماره همراه',officeFa(clinicAccountProfile('staff').phone.slice(0,2))+'•••••••'+officeFa(clinicAccountProfile('staff').phone.slice(-2))]];
  const job=[['سمت','پرستار'],['واحد','اتاق عمل'],['نوع همکاری','تمام‌وقت'],['تاریخ شروع همکاری','۱۴۰۳/۰۵/۰۱']];
  const docs=[
    ['قرارداد همکاری','۱۴۰۳/۰۵/۰۱','sample-staff-contract.pdf'],
    ['مدرک تحصیلی','۱۴۰۰/۰۶/۱۵','sample-staff-education.pdf'],
    ['فرم مرخصی (نمونه)','۱۴۰۳/۰۶/۰۱','staff-leave-form.pdf'],
    ['راهنمای ثبت درخواست (نمونه)','۱۴۰۳/۰۷/۰۱','staff-request-guide.pdf'],
    ['اعلان برنامه شیفت (نمونه)','۱۴۰۳/۰۸/۰۱','staff-shift-notice.pdf']
  ];
  let active='personal';
  content.innerHTML='<div class="staff-profile-tabs" role="group" aria-label="بخش‌های پرونده">'+
    [['personal','اطلاعات فردی'],['job','اطلاعات شغلی'],['docs','مدارک من']].map(([key,label])=>
      '<button type="button" data-profile-tab="'+key+'">'+label+'</button>').join('')+
    '</div><div class="staff-profile-content"></div>';
  const target=content.querySelector('.staff-profile-content');

  function render(){
    for(const button of content.querySelectorAll('[data-profile-tab]')){
      button.setAttribute('aria-pressed',button.dataset.profileTab===active);
    }
    if(active==='docs'){
      target.innerHTML='<div class="staff-profile-docs">'+docs.map(([name,date,file])=>
        '<article class="office-board"><h2>'+name+'</h2><p>تاریخ بارگذاری: <bdi>'+date+'</bdi></p>'+
        '<div class="patient-lab-actions"><a class="patient-message-link" href="'+file+'" target="_blank" rel="noopener">مشاهده</a>'+
        '<a class="patient-message-link" href="'+file+'" download>دانلود</a></div></article>').join('')+'</div>';
      return;
    }
    target.innerHTML='<section class="office-board"><dl class="staff-profile-fields">'+(active==='personal'?personal:job).map(([key,value])=>
      '<div><dt>'+key+'</dt><dd><bdi>'+value+'</bdi></dd></div>').join('')+'</dl>'+
      (active==='personal'?'<button type="button" data-profile-correction>درخواست اصلاح اطلاعات</button>':'')+'</section>';
  }

  content.addEventListener('click',event=>{
    const tab=event.target.closest('[data-profile-tab]');
    if(tab){active=tab.dataset.profileTab;render();return;}
    if(!event.target.closest('[data-profile-correction]'))return;
    open('درخواست اصلاح اطلاعات','<form><label>اطلاعات نیازمند اصلاح<select name="field">'+personal.map(([label])=>'<option>'+label+'</option>').join('')+
      '</select></label><label>توضیح اصلاح<textarea name="note" rows="3" maxlength="400" required></textarea></label>'+
      '<p class="doctor-error" role="alert"></p><footer><button class="solid">ارسال درخواست</button></footer></form>');
    const form=dialog.querySelector('form');
    form.onsubmit=submit=>{
      submit.preventDefault();
      const note=form.elements.note.value.trim();
      const error=form.querySelector('[role=alert]');
      if(!note){error.textContent='توضیح اصلاح را وارد کنید.';return;}
      const state=getState();
      try {
        save({...state,requests:[{id:crypto.randomUUID(),type:'اصلاح اطلاعات',summary:form.elements.field.value,
          date:patientLoanToday(),note},...(state.requests??[])]});
      } catch {error.textContent='ذخیره درخواست انجام نشد.';return;}
      open('درخواست اصلاح ثبت شد','<p>وضعیت: در انتظار بررسی</p><a class="patient-lab-back" href="#staff/requests">مشاهده در درخواست‌های من</a>');
    };
  });
  render();
}
