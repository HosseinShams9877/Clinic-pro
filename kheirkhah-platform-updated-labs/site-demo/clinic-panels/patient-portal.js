function mountPatientPortal(root) {
  const stateKey='kheirkhah-v2-patient-dashboard-demo';
  let state={};
  try {state=JSON.parse(localStorage.getItem(stateKey)??'{}')??{};} catch {}
  const requests=location.hash==='#patient-appointments';
  const labRows=readPatientLabResults();
  const labs=location.hash.startsWith('#patient-tests');
  const labResult=labRows.find(row=>row.ready&&location.hash==='#patient-tests/'+row.id);
  const inbox=location.hash.startsWith('#patient-messages');
  const delivered=clinicInboxRows('patient');
  const patient=clinicThreadActor('patient'),campaigns=clubMessages(patient);
  const campaignSurvey=campaigns.find(row=>location.hash==='#patient-survey/'+row.id&&row.type==='0');
  const clubInbox=campaigns.map(row=>({id:'club-'+row.id,title:row.title,sender:'باشگاه مشتریان خیرخواه',date:clinicThreadDay(row.deliveredAt),
    text:row.message+(row.type==='2'?'\n'+row.event+' · '+clubDate(row.eventDate)+' · '+row.eventTime:''),
    link:row.type==='0'?'#patient-survey/'+row.id:row.link,action:row.type==='0'?'شرکت در نظرسنجی':'مشاهده لینک'}));
  const labMessages=labRows.filter(row=>row.pdfBase64).map(row=>({id:'lab-result-'+row.id,title:'جواب آزمایش آماده است',
    sender:'مرکز جراحی خیرخواه',date:row.ready,text:'نتیجهٔ '+row.name+' برای مشاهده آماده است.',
    link:'#patient-tests/'+row.id,action:'مشاهده نتیجه'}));
  const messages=[...labMessages,...clubInbox,...delivered,...clinicPatientMessages()];
  const read=[...(Array.isArray(state.readMessages)?state.readMessages:state.read?['followup']:[]),...delivered.filter(row=>row.threadRead).map(row=>row.id)];
  const message=messages.find(row=>location.hash==='#patient-messages/'+row.id);
  const dashboardMessage=messages.find(row=>!read.includes(row.id))||messages[0];
  const loan=location.hash==='#patient-loans';
  const rewards=location.hash==='#patient-rewards';
  const account=location.hash==='#patient-account';
  const activePage=rewards?'#patient-rewards':requests?'#patient-appointments':labs?'#patient-tests':inbox?'#patient-messages':loan?'#patient-loans':account?'#patient-account':'#patient';
  const labels=['داشبورد','درخواست نوبت','آزمایش‌های من','پیام‌ها','درخواست وام من',patientRewardsTitle,'حساب کاربری'];
  const paths=[
    'M3 10l9-7 9 7v10h-6v-6H9v6H3z','M3 6h18v15H3zM7 3v5m10-5v5M3 11h18',
    'M9 3h6m-5 0v7l-6 9a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-9V3m-6 12h8',
    'M3 5h18v14H3zM3 6l9 7 9-7','M4 7c0-4 16-4 16 0S4 11 4 7zm0 0v10c0 4 16 4 16 0V7M4 12c0 4 16 4 16 0',
    'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 8a8 8 0 0 1 16 0z',
    'M5 17l-1 4 5-2c6 1 12-2 12-8 0-4-4-7-9-7s-9 3-9 7c0 2 1 4 2 6zm3-6h.1m4 0h.1m4 0h.1',
    'M3 9h18v4H3zM5 13v8h14v-8M12 9v12m0-12H8a2.5 2.5 0 1 1 2.5-2.5L12 9zm0 0h4a2.5 2.5 0 1 0-2.5-2.5L12 9z'
  ];
  const icon=index=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[index]+'"/></svg>';
  const quickLinks=[[0,'#patient','خانه'],[1,'#patient-appointments','نوبت‌ها'],[2,'#patient-tests','آزمایش‌ها'],[7,'#patient-rewards','امتیازها']];
  const mobileNav='<nav class="patient-mobile-nav" aria-label="دسترسی سریع">'+quickLinks.map(([symbol,path,label])=>
    '<a href="'+path+'"'+(activePage===path?' aria-current="page"':'')+'><span class="patient-mobile-nav-icon">'+icon(symbol)+'</span><span>'+label+'</span></a>').join('')+'</nav>';
  const button=(label,action)=>'<button type="button" data-patient-action="'+action+'">'+label+'</button>';
  root.innerHTML='<section class="doctor-shell patient-portal"><aside class="patient-side">'+
    '<a class="patient-brand" href="#">مرکز جراحی <strong>خیرخواه</strong></a>'+
    '<button class="patient-menu-toggle" type="button" aria-controls="patient-menu" aria-expanded="false" aria-label="منوی پنل بیمار">☰</button>'+
    '<div id="patient-menu" class="patient-navigation" role="navigation" aria-label="منوی پنل بیمار">'+labels.map((label,i)=>{
      const path={0:'#patient',1:'#patient-appointments',2:'#patient-tests',3:'#patient-messages',4:'#patient-loans',5:'#patient-rewards',6:'#patient-account'}[i];
      return path?'<a href="'+path+'"'+(path===activePage?' aria-current="page"':'')+'>'+icon(i===5?7:i===6?5:i)+label+'</a>':
        '<span aria-disabled="true">'+icon(i)+label+'</span>';
    }).join('')+clinicPanelBackLink()+'</div></aside><div class="patient-main">'+
    '<header class="patient-welcome"><h1 tabindex="-1">'+(rewards?'<span class="festival-title-icon">'+icon(7)+'</span>'+patientRewardsTitle:requests?'نوبت‌ها':labs?'آزمایش‌های من':inbox?(message?'جزئیات پیام':'پیام‌های من'):loan?'درخواست وام من':account?'حساب کاربری':'سلام مریم احمدی، خوش آمدید')+'</h1></header>'+
    (rewards?'<div class="patient-rewards-view"></div>':requests?'<div class="patient-request-view"></div>':labs?'<div class="patient-lab-view"></div>':inbox?'<div class="patient-inbox-view"></div>':loan?'<div class="patient-loan-view"></div>':account?'<div class="patient-account-view"></div>':
    '<section class="patient-card"><h2><span class="patient-icon">'+icon(3)+'</span>'+ (read.includes(dashboardMessage.id)?'پیام‌ها':'پیام جدید')+'</h2>'+
    '<div class="patient-message-row"><p>'+(read.includes(dashboardMessage.id)?'':'<span class="patient-unread" aria-label="خوانده‌نشده"></span>')+
    '<strong>'+officeEsc(dashboardMessage.title)+'</strong> <time datetime="'+dashboardMessage.date+'">'+patientLabDate(dashboardMessage.date)+'</time></p>'+
    patientMessageLink(dashboardMessage)+'</div></section>'+
    '<section class="patient-card patient-survey"><span class="patient-survey-icon">'+icon(6)+'</span><div><h2 tabindex="-1">نظر شما به بهتر شدن خدمات کمک می‌کند</h2>'+
    '<p>تجربه‌تان از جراحی در مرکز خیرخواه را با ما در میان بگذارید.</p></div>'+button('شرکت در نظرسنجی','survey')+'</section>'+
    '<section class="patient-card" id="patient-tests"><header class="patient-lab-heading"><h2><span class="patient-icon">'+icon(2)+'</span> آزمایش‌های من</h2><a href="#patient-tests">همه آزمایش‌ها</a></header>'+
    labRows.map(row=>'<div class="patient-test-row"><p><strong>'+officeEsc(row.name)+'</strong> <time datetime="'+row.date+'">'+
      patientLabDate(row.date)+'</time></p>'+patientLabStatus(row)+patientLabLink(row)+'</div>').join('')+'</section>')+'</div>'+
    mobileNav+'<dialog class="doctor-dialog reception-dialog" aria-labelledby="patient-dialog-title"></dialog></section>';
  const shell=root.querySelector('.patient-portal');
  const dialog=shell.querySelector('dialog');
  const menu=shell.querySelector('.patient-menu-toggle');
  shell.addEventListener('click',event=>{
    const trigger=event.target.closest('a[href^="#patient-tests/"]');
    if(!trigger||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const result=labRows.find(row=>row.ready&&trigger.hash==='#patient-tests/'+row.id);
    if(!result)return;
    event.preventDefault();
    openPatientLabResult(dialog,result,trigger);
  });
  if(requests||labs||inbox||loan||account||rewards){
    menu.onclick=()=>menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded')!=='true');
    if(rewards)mountClubPatient(shell.querySelector('.patient-rewards-view'));
    else if(requests)mountPatientRequests(shell.querySelector('.patient-request-view'));
    else if(account)mountPatientAccount(shell.querySelector('.patient-account-view'),dialog);
    else if(loan)mountPatientLoans(shell.querySelector('.patient-loan-view'),shell.querySelector('h1'));
    else if(inbox&&message?.thread){
      const view=shell.querySelector('.patient-inbox-view');
      mountPatientMessages(view,messages,null,[...new Set([...read,message.id])],()=>{});
      dialog.addEventListener('close',()=>location.replace('#patient-messages'),{once:true});
      openClinicThread(dialog,message.thread.id,'patient');
    }
    else if(inbox)mountPatientMessages(shell.querySelector('.patient-inbox-view'),messages,message,read,id=>{
      if(read.includes(id))return;
      try {localStorage.setItem(stateKey,JSON.stringify({...state,readMessages:[...read,id]}));} catch {}
    });
    else {
      mountPatientLabs(shell.querySelector('.patient-lab-view'));
      if(labResult)openPatientLabResult(dialog,labResult);
    }
    return;
  }
  const campaignSurveyKey=campaignSurvey?'clinic-club-survey:'+patient:'';
  const surveyButton=shell.querySelector('[data-patient-action=survey]');
  function reflect(){
    const survey=shell.querySelector('[data-patient-action=survey]');
    survey.textContent=state.survey?.answers?'نظرسنجی ثبت شد':'شرکت در نظرسنجی';
    survey.disabled=Boolean(campaignSurvey?localStorage.getItem(campaignSurveyKey):state.survey?.answers);
  }
  function save(next){
    localStorage.setItem(stateKey,JSON.stringify(next));
    state=next;
    reflect();
  }
  shell.addEventListener('click',event=>{
    if(event.target.closest('.patient-menu-toggle'))menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded')!=='true');
    if(event.target.closest('#patient-menu a'))menu.setAttribute('aria-expanded','false');
  });
  bindPatientSurvey(surveyButton,dialog,survey=>{
    if(!campaignSurvey){save({...state,survey});return;}
    localStorage.setItem(campaignSurveyKey,JSON.stringify(survey));
    try{clubAward(campaignSurvey.id,patient,survey);}catch(error){localStorage.removeItem(campaignSurveyKey);throw error;}
    reflect();
  });
  reflect();
  if(campaignSurvey&&!surveyButton.disabled)surveyButton.click();
}
