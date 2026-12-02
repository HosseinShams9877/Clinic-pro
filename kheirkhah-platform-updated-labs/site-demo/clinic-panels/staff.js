function mountStaffPortal(root,section='dashboard'){
  const key='kheirkhah-v2-staff-demo';
  const labels={dashboard:'داشبورد پرسنل',messages:'پیام‌ها',shifts:'برنامه شیفت',requests:'درخواست‌های من',payroll:'فیش‌های حقوقی',profile:'پرونده پرسنلی من',files:'فایل‌ها و بخشنامه‌ها',lunch:'ناهار'};
  const menu=[['home','داشبورد','#staff'],['mail','پیام‌ها','#staff/messages'],['calendar','برنامه شیفت','#staff/shifts'],
    ['wallet','فیش‌های حقوقی','#staff/payroll'],['document','درخواست‌های من','#staff/requests'],['person','پرونده پرسنلی من','#staff/profile'],['folder','فایل‌ها و بخشنامه‌ها','#staff/files'],['calendar','ناهار','#staff/lunch']];
  let week=0,state={};
  try {state=JSON.parse(localStorage.getItem(key)??'{}')??{};} catch {}
  const today=new Date(new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date())+'T12:00:00Z');
  const saturday=today.getTime()-((today.getUTCDay()+1)%7)*86400000;
  const iso=offset=>new Date(saturday+offset*86400000).toISOString().slice(0,10);
  const days=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
  const staffId=clinicThreadActor('staff');
  const date=value=>patientLabDate(value);
  const esc=officeEsc;
  const button=(label,action,cls='')=>'<button type="button" class="'+cls+'" data-staff="'+action+'">'+label+'</button>';
  const sampleMessages=[
    {id:'shift',title:'به‌روزرسانی برنامه شیفت',sender:'مسئول شیفت',date:'2026-11-26',
      text:'برنامه شیفت هفته آینده به‌روزرسانی شد. روزها و ساعت‌های جدید را در بخش برنامه شیفت ببینید.',
      path:'#staff/shifts',action:'مشاهده برنامه شیفت'},
    {id:'payroll',title:'فیش حقوقی آبان منتشر شد',sender:'واحد مالی',date:'2026-11-25',text:'فیش حقوقی آبان در سامانه پرسنلی منتشر شده است.',path:'#staff/payroll',action:'مشاهده فیش‌های حقوقی'},
    {id:'leave',title:'نتیجه درخواست مرخصی',sender:'امور پرسنل',date:'2026-11-23',
      text:'درخواست مرخصی بررسی شد. وضعیت درخواست‌های خود را در بخش درخواست‌های من دنبال کنید.',
      path:'#staff/requests',action:'مشاهده درخواست‌ها'},
    {id:'notice',title:'بخشنامه جدید پرسنل',sender:'امور پرسنل',date:'2026-11-22',text:'لطفاً هنگام تحویل شیفت، موارد باز را به مسئول شیفت بعد اطلاع دهید.'},
    {id:'lunch',title:'ثبت ناهار روزانه',sender:'امور پرسنل',date:'2026-11-27',text:'انتخاب ناهار را از بخش ناهار ثبت کنید.',path:'#staff/lunch',action:'مشاهده ناهار'}
  ];
  let read=new Set(Array.isArray(state.readMessages)?state.readMessages:['leave','notice',...(state.messageRead?['shift']:[])]);
  let messages;
  const isRead=row=>row.thread?row.threadRead:read.has(row.id);
  let inboxTab='unread';
  const unreadDot='<span class="patient-unread" aria-label="خوانده‌نشده"></span>';
  const messageButton=row=>button('مشاهده پیام','message-'+row.id);
  root.innerHTML='<section class="doctor-shell office-shell staff-shell"><div class="office-layout">'+
    clinicPanelMenu('پرسنل',menu,section==='dashboard'?'#staff':'#staff/'+section)+
    '<div class="office-main"><header class="office-title staff-title"><h1 tabindex="-1">'+labels[section]+'</h1>'+
    (section==='dashboard'||section==='requests'?button('＋ درخواست جدید','new','solid'):'')+
    '</header><div class="staff-content"></div></div></div>'+
    '<dialog class="doctor-dialog reception-dialog staff-dialog" aria-labelledby="staff-dialog-title"></dialog></section>';
  const shell=root.querySelector('.staff-shell');
  const content=shell.querySelector('.staff-content');
  const dialog=shell.querySelector('dialog');
  if(section==='lunch'){mountStaffLunch(content);return;}
  function save(next){
    const latest=clinicStaffRequestState();
    const previousIds=new Set((state.requests??[]).map(row=>row.id));
    const additions=(next.requests??[]).filter(row=>!previousIds.has(row.id)).map(row=>({...row,staffId}));
    next={...latest,...next,requests:[...additions,...(latest.requests??[]).filter(row=>!additions.some(item=>item.id===row.id))]};
    localStorage.setItem(key,JSON.stringify(next));
    state=next;
  }
  let renderRequests;
  function render(){
    state=clinicStaffRequestState();
    if(section==='requests'){renderRequests();return;}
    const publishedNotices=clinicShiftNotices(staffId).slice().reverse().map(note=>({
      id:note.id,title:'برنامه شیفت شما به‌روزرسانی شد',text:'برنامه هفتهٔ '+clinicShiftDate(note.week)+' منتشر شد.',
      date:clinicThreadDay(note.time),sender:'مدیریت مرکز خیرخواه',path:'#staff/shifts',action:'مشاهده برنامه شیفت'
    }));
    const reviewNotices=clinicStaffRequestRows(state).filter(row=>row.reviewedAt&&clinicStaffRequestOwner(row)===staffId).map(row=>({
      id:'review-'+row.id,title:'نتیجه درخواست '+row.type,text:clinicStaffRequestStatus[row.status]+(row.response?' · '+row.response:''),
      date:clinicThreadDay(row.reviewedAt),sender:'مدیریت مرکز خیرخواه',path:'#staff/requests',action:'مشاهده درخواست‌ها'
    }));
    messages=[...reviewNotices,...publishedNotices,...clinicInboxRows('staff'),...sampleMessages];
    const unread=messages.filter(row=>!isRead(row));
    const latest=unread[0];
    const message=latest?'<section class="office-board staff-message"><h2>پیام جدید</h2>'+
      '<div class="staff-message-row"><div><strong>'+unreadDot+esc(latest.title)+'</strong><p>'+esc(latest.text)+'</p></div>'+
      messageButton(latest)+'</div></section>':'';
    if(section==='messages'){
      const rows=inboxTab==='unread'?unread:messages.filter(isRead);
      const subject=row=>(isRead(row)?'':unreadDot)+esc(row.title);
      content.innerHTML='<div class="office-voice-tabs patient-message-tabs" role="group" aria-label="وضعیت پیام">'+
        ['unread','read'].map(tab=>'<button type="button" data-staff="inbox-'+tab+'" aria-pressed="'+(tab===inboxTab)+'" class="'+
          (tab===inboxTab?'solid':'')+'">'+(tab==='unread'?'خوانده‌نشده <span>'+clinicNumber(unread.length)+'</span>':'خوانده‌شده')+'</button>').join('')+
        '</div><section class="office-board" aria-live="polite">'+(rows.length?
          '<div class="patient-lab-table"><table><thead><tr><th scope="col">موضوع</th><th scope="col">فرستنده</th><th scope="col">تاریخ</th><th scope="col">عملیات</th></tr></thead><tbody>'+
          rows.map(row=>'<tr><td><strong>'+subject(row)+'</strong></td><td>'+row.sender+'</td><td>'+date(row.date)+'</td><td>'+messageButton(row)+'</td></tr>').join('')+
          '</tbody></table></div><div class="patient-lab-cards">'+rows.map(row=>'<article><strong>'+subject(row)+'</strong><p>'+
          row.sender+' · '+date(row.date)+'</p>'+messageButton(row)+'</article>').join('')+'</div>':
          '<p class="office-empty">'+(inboxTab==='unread'?'پیام خوانده‌نشده‌ای وجود ندارد.':'پیام خوانده‌شده‌ای وجود ندارد.')+'</p>')+'</section>';
      return;
    }
    const first=week*7;
    content.innerHTML='<section class="office-board staff-week"><header>'+button('هفته قبل','prev')+
      '<h2>برنامه شیفت من <small>'+date(iso(first))+' تا '+date(iso(first+6))+'</small></h2>'+button('هفته بعد','next')+'</header>'+
      '<div class="staff-week-grid">'+days.map((day,index)=>{
        const {type:style,times:[start,end]}=clinicShiftPublished(staffId,iso(first+index));
        const label=clinicShiftLabel(style);
        return '<article><header><strong>'+day+'</strong><time datetime="'+iso(first+index)+'">'+date(iso(first+index))+'</time></header>'+
          '<div class="staff-shift '+style+'"><strong>'+label+'</strong>'+
          (start?'<span><bdi>'+officeFa(start)+'</bdi> تا <bdi>'+officeFa(end)+'</bdi></span>':'')+
          (start&&end<start?'<small>پایان در روز بعد</small>':'')+'</div></article>';
      }).join('')+'</div></section>'+(section==='dashboard'?message:'');
  }
  function open(title,body){
    dialog.innerHTML='<header><h2 id="staff-dialog-title">'+title+'</h2>'+
      '<button type="button" class="reception-close" data-staff="close" aria-label="بستن">×</button></header>'+body;
    if(!dialog.open)dialog.showModal();
    else dialog.querySelector('button').focus();
  }
  shell.addEventListener('click',event=>{
    const action=event.target.closest('[data-staff]')?.dataset.staff;
    if(action==='new'){
      open('درخواست جدید','<form><label>نوع درخواست<select name="type"><option>مرخصی</option><option>جابه‌جایی شیفت</option><option>مساعده</option><option>مساعدت و کمک</option></select></label>'+
        '<div class="staff-request-dates">'+persianCalendar.field('from','از تاریخ','',false)+persianCalendar.field('to','تا تاریخ','',false)+'</div>'+
        '<label data-staff-amount hidden>مبلغ درخواستی (تومان)<input name="amount" inputmode="numeric" data-grouped-number maxlength="22" disabled></label>'+
        '<label>توضیحات (اختیاری)<textarea name="note" rows="3" maxlength="400" placeholder="در صورت نیاز توضیحات خود را وارد کنید."></textarea></label>'+
        '<p class="doctor-error" role="alert"></p><footer><button class="solid">ارسال درخواست</button></footer>'+
        '<small>پس از ارسال: در انتظار بررسی</small></form>');
      const form=dialog.querySelector('form');
      form.elements.type.onchange=()=>{
        const financial=staffFinancialRequest(form.elements.type.value);
        form.querySelector('.staff-request-dates').hidden=financial;
        form.querySelector('[data-staff-amount]').hidden=!financial;
        form.elements.amount.disabled=!financial;
        form.elements.amount.required=financial;
        form.querySelector('[role=alert]').textContent='';
      };
    } else if(action?.startsWith('inbox-')){
      inboxTab=action.slice(6);
      render();
      content.querySelector('[data-staff="'+action+'"]').focus();
    } else if(action?.startsWith('message-')){
      const row=messages.find(message=>message.id===action.slice(8));
      if(!row)return;
      if(row.thread){
        const threadDialog=document.createElement('dialog');
        threadDialog.className='doctor-dialog';
        shell.append(threadDialog);
        openClinicThread(threadDialog,row.thread.id,'staff',render);
        if(threadDialog.open)threadDialog.addEventListener('close',()=>{threadDialog.remove();render();},{once:true});
        else threadDialog.remove();
        return;
      }
      read.add(row.id);
      try {save({...state,readMessages:[...read]});} catch {}
      open(esc(row.title),'<dl class="reception-info"><div><dt>فرستنده</dt><dd>'+row.sender+'</dd></div>'+
        '<div><dt>تاریخ</dt><dd>'+date(row.date)+'</dd></div></dl><p class="staff-message-body">'+esc(row.text)+'</p>'+
        '<div class="patient-lab-actions">'+(row.path?'<a class="patient-lab-button" href="'+row.path+'">'+row.action+'</a>':'')+
        (section==='messages'?button('بازگشت به پیام‌ها','close'):'<a class="patient-lab-back" href="#staff/messages">بازگشت به پیام‌ها</a>')+'</div>');
      dialog.addEventListener('close',()=>{
        render();
        const target=content.querySelector('[data-staff="inbox-'+inboxTab+'"]')||content.querySelector('[data-staff^="message-"]');
        if(target)target.focus();
        else shell.querySelector('h1').focus();
      },{once:true});
    } else if(action==='close')dialog.close();
    else if(action==='prev'||action==='next'){
      week+=action==='prev'?-1:1;
      render();
      shell.querySelector('[data-staff="'+action+'"]').focus();
    }
  });
  if(section==='requests')renderRequests=mountStaffRequests(content,()=>clinicStaffRequestState(),open,staffId);
  if(section==='files'){mountStaffFiles(content,()=>state,save,open);return;}
  if(section==='profile'){mountStaffProfile(content,dialog,()=>state,save,open);return;}
  if(section==='payroll'){mountStaffPayroll(content,dialog,()=>state,save,open);return;}
  dialog.addEventListener('submit',event=>{
    event.preventDefault();
    const form=event.target;
    const {type,from,to,note,amount:rawAmount}=Object.fromEntries(new FormData(form));
    const error=form.querySelector('[role=alert]');
    const financial=staffFinancialRequest(type);
    const amount=financial?accountingAmount(rawAmount||''):0;
    if(financial&&!amount){error.textContent='مبلغ درخواستی معتبر وارد کنید.';return;}
    if(!financial&&(!from||!to||from>to)){error.textContent='بازهٔ تاریخ معتبر انتخاب کنید.';return;}
    try {save({...state,requests:[{id:crypto.randomUUID(),staffId,type,...(financial?{amount}:{from,to}),date:patientLoanToday(),note:note.trim()},...(state.requests??[])]});}
    catch {error.textContent='ذخیره انجام نشد. دوباره تلاش کنید.';return;}
    dialog.close();
    if(section==='requests')render();
    else location.hash='#staff/requests';
  });
  if(section!=='requests')render();
}
