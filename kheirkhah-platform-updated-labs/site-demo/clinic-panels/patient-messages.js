function clinicPatientMessages(){
  const samples=[
    {id:'followup',title:'یادآوری پیگیری پس از جراحی',sender:'پذیرش خیرخواه',date:'2026-11-26',
      text:'برای هماهنگی پیگیری پس از جراحی، با پذیرش مرکز تماس بگیرید.'},
    {id:'lab',title:'جواب آزمایش شما آماده است',sender:'آزمایشگاه خیرخواه',date:'2026-11-26',
      text:'نتیجه آزمایش خون شما آماده است و از بخش آزمایش‌های من قابل مشاهده است.',
      link:'#patient-tests/blood',action:'مشاهده نتیجه'},
    {id:'prep',title:'آماده‌سازی مدارک مراجعه',sender:'پذیرش خیرخواه',date:'2026-11-25',text:'برای مشاهده جزئیات نوبت نمونه، بخش نوبت‌ها را باز کنید.',link:'#patient-appointments',action:'مشاهده نوبت‌ها'},
    {id:'desk',title:'پاسخ پذیرش به درخواست نمونه',sender:'پذیرش خیرخواه',date:'2026-11-24',text:'درخواست نمونه برای بررسی به پذیرش ارجاع شد.'},
    {id:'update',title:'تازه‌های باشگاه بیماران',sender:'کلینیک خیرخواه',date:'2026-11-23',text:'پیشنهادهای نمونه در بخش امتیازها در دسترس هستند.',link:'#patient-rewards',action:'مشاهده امتیازها'}
  ];
  try {
    const code=sessionStorage.getItem('kheirkhah-v2-active-patient-code')||clinicDemoPatientCode;
    const scheduled=readPatientRequests().filter(row=>row.patientCode===code&&row.appointment).reverse();
    return [...scheduled.map(row=>({
      id:row.id,title:'تاریخ نوبت شما مشخص شد',sender:'پذیرش خیرخواه',date:(row.appointment.scheduledAt||row.createdAt).slice(0,10),
      text:'روز مراجعه و ساعت حضور در بخش نوبت‌ها قابل مشاهده است.',
      link:'#patient-appointments',action:'مشاهده نوبت'
    })),...samples];
  } catch {return samples;}
}

function patientMessageLink(message){
  return '<a class="patient-message-link" href="#patient-messages/'+message.id+'">مشاهده پیام</a>';
}

function mountPatientMessages(view,messages,selected,read,markRead){
  if(selected){
    markRead(selected.id);
    view.innerHTML='<article class="patient-card patient-message-detail"><h2>'+officeEsc(selected.title)+'</h2>'+
      '<dl class="reception-info"><div><dt>فرستنده</dt><dd>'+officeEsc(selected.sender)+'</dd></div>'+
      '<div><dt>تاریخ</dt><dd>'+patientLabDate(selected.date)+'</dd></div></dl><p>'+officeEsc(selected.text)+'</p>'+
      '<div class="patient-lab-actions">'+(selected.link?'<a class="patient-lab-button" href="'+officeEsc(selected.link)+'">'+selected.action+'</a>':'')+
      '<a class="patient-lab-back" href="#patient-messages">بازگشت به پیام‌ها</a></div></article>';
    return;
  }
  let active='unread';
  view.innerHTML='<div class="office-voice-tabs patient-message-tabs" role="group" aria-label="وضعیت پیام">'+
    '<button type="button" data-message-tab="unread">خوانده‌نشده <span></span></button>'+
    '<button type="button" data-message-tab="read">خوانده‌شده</button></div>'+
    '<section class="patient-card patient-message-list" aria-live="polite"></section>';
  const list=view.querySelector('.patient-message-list');
  function render(){
    const unread=messages.filter(row=>!read.includes(row.id)).length;
    view.querySelector('[data-message-tab=unread] span').textContent=clinicNumber(unread);
    for(const button of view.querySelectorAll('[data-message-tab]')){
      const on=button.dataset.messageTab===active;
      button.classList.toggle('solid',on);
      button.setAttribute('aria-pressed',on);
    }
    const rows=messages.filter(row=>read.includes(row.id)===(active==='read'));
    if(!rows.length){
      list.innerHTML='<p class="office-empty">'+(active==='read'?'پیام خوانده‌شده‌ای وجود ندارد.':'پیام خوانده‌نشده‌ای وجود ندارد.')+'</p>';
      return;
    }
    const title=row=>(active==='unread'?'<span class="patient-unread" aria-label="خوانده‌نشده"></span>':'')+officeEsc(row.title);
    list.innerHTML='<div class="patient-lab-table"><table><thead><tr><th scope="col">موضوع پیام</th><th scope="col">ارسال‌کننده</th>'+
      '<th scope="col">تاریخ</th><th scope="col">عملیات</th></tr></thead><tbody>'+rows.map(row=>
      '<tr><td><strong>'+title(row)+'</strong></td><td>'+officeEsc(row.sender)+'</td><td>'+
      patientLabDate(row.date)+'</td><td>'+patientMessageLink(row)+'</td></tr>').join('')+'</tbody></table></div>'+
      '<div class="patient-lab-cards">'+rows.map(row=>'<article><h2>'+title(row)+'</h2><p>'+officeEsc(row.sender)+
      ' · '+patientLabDate(row.date)+'</p>'+patientMessageLink(row)+'</article>').join('')+'</div>';
  }
  view.addEventListener('click',event=>{
    const tab=event.target.closest('[data-message-tab]');
    if(tab){active=tab.dataset.messageTab;render();}
  });
  render();
}
