const patientSurveyQuestions=[
  [
    ['booking','نوبت‌گیری و اطلاع‌رسانی','ثبت نوبت چقدر آسان بود؟ اطلاعات زمان مراجعه چقدر واضح بود؟'],
    ['reception','پذیرش و انتظار','از برخورد کارکنان پذیرش و مدت انتظار چقدر راضی بودید؟'],
    ['doctor','پزشک','پزشک تا چه حد روند جراحی را روشن توضیح داد و به سؤال‌هایتان پاسخ داد؟'],
    ['nursing','پرستاران','از مراقبت پرستاران و رسیدگی به درخواست‌هایتان چقدر راضی بودید؟']
  ],[
    ['cleanliness','نظافت و امکانات','از تمیزی و راحتی فضای مرکز چقدر راضی بودید؟'],
    ['lab','آزمایشگاه','از روند انجام آزمایش و دسترسی به جواب چقدر راضی بودید؟'],
    ['payment','هزینه و پرداخت','هزینه‌ها و مراحل پرداخت چقدر برایتان روشن بود؟'],
    ['discharge','ترخیص و پیگیری','راهنمای مراقبت پس از ترخیص و پیگیری بعد از عمل چقدر برایتان روشن بود؟']
  ]
];

function bindPatientSurvey(button,dialog,onSave,{backLabel='بازگشت به داشبورد'}={}){
  const answers={};
  let step=0,comment='';
  const scores=['1','2','3','4','5','unused'];

  function show(title,body){
    dialog.innerHTML='<header><h2 id="patient-dialog-title" tabindex="-1">'+title+'</h2>'+
      '<button type="button" class="reception-close" data-survey-close aria-label="بستن">×</button></header>'+body;
    if(!dialog.open)dialog.showModal();
    dialog.querySelector('h2').focus();
  }

  function render(){
    show('نظرسنجی تجربه شما','<p class="survey-intro">برای بهبود کیفیت خدمات، تجربهٔ خود را پس از جراحی ارزیابی کنید.</p>'+
      '<div class="survey-progress"><strong>مرحله '+clinicNumber(step+1)+' از ۲</strong><progress aria-label="پیشرفت نظرسنجی" max="2" value="'+(step+1)+'"></progress></div>'+
      '<p class="survey-scale">۱ خیلی ضعیف · ۵ عالی</p><form class="patient-survey-form">'+
      patientSurveyQuestions[step].map(([key,label,question])=>'<fieldset><legend>'+label+'</legend><p>'+question+'</p><div class="survey-score-options">'+
        scores.map(score=>'<label><input type="radio" name="'+key+'" value="'+score+'" required'+(answers[key]===score?' checked':'')+
          '><span>'+(score==='unused'?'استفاده نکردم':clinicNumber(Number(score)))+'</span></label>').join('')+'</div></fieldset>').join('')+
      (step?'<label>چه کاری می‌توانستیم بهتر انجام دهیم؟ (اختیاری)<textarea name="comment" rows="3" maxlength="500">'+officeEsc(comment)+'</textarea></label>':'')+
      '<p class="doctor-error" role="alert"></p><footer>'+(step?'<button type="button" data-survey-back>مرحله قبل</button>':'')+
      '<button class="solid">'+(step?'ثبت نظرسنجی':'مرحله بعد')+'</button></footer></form>');
    const form=dialog.querySelector('form');
    form.onchange=event=>{if(event.target.type==='radio')answers[event.target.name]=event.target.value;};
    if(step)form.elements.comment.oninput=event=>{comment=event.target.value;};
    form.onsubmit=event=>{
      event.preventDefault();
      for(const [key,value] of new FormData(form))if(key!=='comment')answers[key]=value;
      if(!step){step=1;render();return;}
      let feedback;
      try {feedback=onSave({answers:{...answers},comment:comment.trim()});}
      catch {form.querySelector('[role=alert]').textContent='ذخیره نظر انجام نشد. دوباره تلاش کنید.';return;}
      show('نظر شما ثبت شد','<div class="survey-success"><span aria-hidden="true">✓</span>'+
        '<p>'+officeEsc(feedback||'از اینکه تجربه‌تان را با ما در میان گذاشتید، سپاسگزاریم.')+'</p>'+
        '<button type="button" class="solid" data-survey-close>'+backLabel+'</button></div>');
    };
  }

  button.addEventListener('click',()=>{
    step=0;
    dialog.classList.add('patient-survey-dialog');
    render();
  });
  dialog.addEventListener('click',event=>{
    if(event.target.closest('[data-survey-close]'))dialog.close();
    if(event.target.closest('[data-survey-back]')){step=0;render();}
  });
  dialog.addEventListener('close',()=>{
    if(!dialog.classList.contains('patient-survey-dialog'))return;
    dialog.classList.remove('patient-survey-dialog');
    if(button.disabled)button.closest('.patient-survey').querySelector('h2').focus();
  });
}
