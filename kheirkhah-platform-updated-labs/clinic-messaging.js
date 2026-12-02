const clinicThreadKey='kheirkhah-v2-conversations';
const clinicThreadStates={sent:'ارسال‌شده',answered:'پاسخ داده‌شده',closed:'بسته‌شده'};
const clinicThreadRoles={patient:'بیمار',staff:'پرسنل'};
const clinicThreadEsc=clinicAccountEsc;
const clinicThreadTime=value=>new Intl.DateTimeFormat('fa-IR-u-ca-persian',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Tehran'}).format(new Date(value));
const clinicThreadDay=value=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date(value));

function clinicThreadActor(role){
  const session=clinicDemoSession(role);
  if(session)return session.id;
  if(sessionStorage.getItem(clinicSessionKey))return '';
  return role==='patient'?'patient:'+(sessionStorage.getItem('kheirkhah-v2-active-patient-code')||clinicDemoPatientCode):'role:'+role;
}
function clinicThreadUsers(){
  return readClinicUsers().users;
}
function readClinicThreads(){
  const raw=localStorage.getItem(clinicThreadKey);
  if(raw)return JSON.parse(raw);
  const event=(side,text,time)=>({side,text,time});
  const first='2026-11-28T07:15:00Z',second='2026-11-28T08:30:00Z';
  return [
    {id:'sample-shift',recipient:'role:staff',role:'staff',subject:'هماهنگی شیفت',canReply:true,status:'answered',seen:1,
      events:[event('admin','لطفاً شیفت هفته آینده را تأیید کنید.',first),event('recipient','بله، شیفت من مطابق برنامه است.',second)]},
    {id:'sample-arrival',recipient:'patient:KH-DEMO001',role:'patient',subject:'اطلاع‌رسانی پذیرش',canReply:false,status:'closed',seen:0,
      events:[event('admin','پذیرش مرکز در روز شنبه طبق روال معمول فعال است.',first)]},
    {id:'sample-staff-closed',recipient:'role:staff',role:'staff',subject:'تحویل فرم مرخصی',canReply:true,status:'closed',seen:1,
      closedAt:second,events:[event('admin','آیا فرم مرخصی تحویل داده شد؟',first),event('recipient','بله، فرم به امور پرسنل تحویل شد.',second)]},
    {id:'sample-staff-open',recipient:'role:staff',role:'staff',subject:'تأیید دریافت برنامه هفتگی',canReply:true,status:'sent',seen:0,
      events:[event('admin','لطفاً دریافت برنامه جدید را تأیید کنید.',second)]}
  ];
}
const clinicThreadAdminCount=thread=>thread.events.filter(event=>event.side==='admin').length;
function changeClinicThreads(change){
  const threads=readClinicThreads();
  change(threads);
  localStorage.setItem(clinicThreadKey,JSON.stringify(threads));
}
function clinicCanAdminMessage(){
  const actor=clinicThreadActor('admin');
  const state=readClinicUsers();
  const user=state.users.find(row=>row.id===actor&&row.role==='admin'&&row.status==='active');
  return Boolean(user&&clinicUserAllows(state,user,'ارسال پیام'));
}
function clinicInboxRows(role){
  const recipient=clinicThreadActor(role);
  return readClinicThreads().filter(thread=>thread.recipient===recipient).reverse().map(thread=>({
    id:'thread-'+thread.id,title:thread.subject,sender:'مرکز جراحی خیرخواه',
    text:'برای خواندن متن کامل، پیام را باز کنید.',date:clinicThreadDay(thread.events.at(-1).time),
    thread,threadRead:thread.seen>=clinicThreadAdminCount(thread)
  }));
}
function clinicThreadDialog(dialog,title,body){
  dialog.classList.add('clinic-user-dialog','clinic-thread-dialog');
  dialog.innerHTML='<header><h2>'+title+'</h2><button class="reception-close" type="button" aria-label="بستن" data-thread-exit>×</button></header>'+body;
  dialog.setAttribute('aria-label',dialog.querySelector('h2').textContent);
  dialog.removeAttribute('aria-labelledby');
  if(!dialog.open)dialog.showModal();
  for(const button of dialog.querySelectorAll('[data-thread-exit]'))button.onclick=()=>dialog.close();
}
function openClinicThread(dialog,id,role,onChange=()=>{}){
  const admin=role==='admin';
  const allowed=thread=>thread&&(admin?clinicCanAdminMessage():thread.recipient===clinicThreadActor(role));
  const get=threads=>threads.find(thread=>thread.id===id);
  let thread=get(readClinicThreads());
  if(!allowed(thread))return;
  if(!admin&&thread.seen<clinicThreadAdminCount(thread)){
    try{changeClinicThreads(threads=>{const fresh=get(threads);if(allowed(fresh))fresh.seen=clinicThreadAdminCount(fresh);});}catch{}
  }
  thread=get(readClinicThreads());
  const recipient=clinicThreadUsers().find(user=>user.id===thread.recipient);
  const name=recipient?clinicUserName(recipient):'گیرنده';
  const open=thread.canReply&&thread.status!=='closed';
  clinicThreadDialog(dialog,clinicThreadEsc(thread.subject),
    '<div class="clinic-thread-meta"><span>'+(admin?'گیرنده · '+clinicThreadEsc(name):'فرستنده · مرکز جراحی خیرخواه')+'</span>'+
    '<span class="clinic-user-status">'+(!thread.canReply?'فقط برای اطلاع‌رسانی':clinicThreadStates[thread.status])+'</span></div>'+
    '<div class="clinic-thread-events">'+thread.events.map(event=>'<article data-side="'+event.side+'"><header><strong>'+
    clinicThreadEsc(event.side==='admin'?'مدیریت مرکز خیرخواه':name)+'</strong><time>'+clinicThreadTime(event.time)+'</time></header><p>'+
    clinicThreadEsc(event.text)+'</p></article>').join('')+'</div>'+
    (open?'<form class="clinic-account-form"><label>پاسخ<textarea name="text" rows="3" maxlength="4000" required></textarea></label>'+
    '<p role="alert" class="doctor-error"></p><footer><button class="solid">ارسال پاسخ</button>'+
    (admin?'<button type="button" data-thread-close>بستن گفت‌وگو</button>':'')+'</footer></form>':
    '<footer><button type="button" data-thread-exit>بازگشت به پیام‌ها</button></footer>'));
  const close=dialog.querySelector('[data-thread-close]');
  const form=dialog.querySelector('form');
  if(!form)return;
  const error=form.querySelector('[role=alert]');
  const token=crypto.randomUUID();
  form.onsubmit=event=>{
    event.preventDefault();
    const text=form.elements.text.value.trim();
    if(!text){error.textContent='متن پاسخ را وارد کنید.';return;}
    try{
      changeClinicThreads(threads=>{
        const current=get(threads);
        if(!allowed(current)||!current.canReply||current.status==='closed')throw Error('این گفت‌وگو برای پاسخ در دسترس نیست.');
        if(current.events.some(item=>item.token===token))return;
        current.events.push({side:admin?'admin':'recipient',text,time:new Date().toISOString(),token});
        current.status=admin?'sent':'answered';
      });
    }catch(failure){error.textContent=failure instanceof DOMException?'ارسال انجام نشد. دوباره تلاش کنید.':failure.message;return;}
    onChange();
    openClinicThread(dialog,id,role,onChange);
  };
  if(close)close.onclick=()=>{
    if(close.dataset.confirm!=='true'){
      close.dataset.confirm='true';
      close.textContent='تأیید بستن گفت‌وگو';
      return;
    }
    try{
      changeClinicThreads(threads=>{
        const current=get(threads);
        if(!allowed(current))throw Error();
        if(current.status!=='closed'){current.status='closed';current.closedAt=new Date().toISOString();}
      });
      onChange();
      openClinicThread(dialog,id,role,onChange);
    }catch{error.textContent='بستن گفت‌وگو انجام نشد.';}
  };
}

function mountClinicMessaging(content){
  if(!clinicCanAdminMessage()){content.textContent='دسترسی به درخواست‌ها و پیام‌ها در دسترس نیست.';return;}
  content.innerHTML='<div class="clinic-users"><header><h1 tabindex="-1">درخواست‌ها و پیام‌ها</h1><button class="solid" data-compose>＋ پیام جدید</button></header>'+
    '<div class="clinic-user-tabs" data-thread-tabs></div><div class="clinic-user-filters clinic-account-form clinic-thread-filters">'+
    '<label>جست‌وجو<input type="search" data-search placeholder="موضوع یا نام گیرنده"></label>'+
    '<label>نوع گیرنده<select data-recipient-role><option value="">همه</option><option value="patient">بیمار</option><option value="staff">پرسنل</option></select></label>'+
    persianCalendar.field('from','از تاریخ ارسال')+persianCalendar.field('to','تا تاریخ ارسال')+'</div>'+
    '<p role="status" data-thread-notice></p><div data-threads></div></div><dialog class="doctor-dialog"></dialog>';
  const dialog=content.querySelector('dialog'),list=content.querySelector('[data-threads]'),tabs=content.querySelector('[data-thread-tabs]');
  let active='sent';
  const render=()=>{
    const users=clinicThreadUsers(),threads=readClinicThreads();
    const requestCount=clinicStaffRequestRows(clinicStaffRequestState()).filter(row=>!row.status||row.status==='waiting').length;
    const name=thread=>{const user=users.find(user=>user.id===thread.recipient);return user?clinicUserName(user):'گیرنده';};
    const q=content.querySelector('[data-search]').value.trim();
    const role=content.querySelector('[data-recipient-role]').value;
    const from=content.querySelector('[name=from]').value,to=content.querySelector('[name=to]').value;
    tabs.innerHTML=Object.entries(clinicThreadStates).map(([key,label])=>'<button data-state="'+key+'" aria-pressed="'+(key===active)+'">'+label+' <small>'+
      clinicNumber(threads.filter(thread=>thread.status===key).length)+'</small></button>').join('')+
      '<button data-state="staff-requests" aria-pressed="'+(active==='staff-requests')+'">درخواست‌های پرسنل <small>'+clinicNumber(requestCount)+'</small></button>';
    for(const button of tabs.querySelectorAll('button'))button.onclick=()=>{active=button.dataset.state;render();tabs.querySelector('[aria-pressed=true]').focus();};
    content.querySelector('.clinic-thread-filters').hidden=active==='staff-requests';
    if(active==='staff-requests'){renderClinicStaffReview(list,dialog,render);return;}
    list.onclick=openThreadFromList;
    const activity=thread=>thread.closedAt||thread.events.at(-1).time;
    const rows=threads.filter(thread=>{
      const day=clinicThreadDay(thread.events[0].time);
      return thread.status===active&&(!role||role===thread.role)&&(!q||thread.subject.includes(q)||name(thread).includes(q))&&(!from||day>=from)&&(!to||day<=to);
    }).sort((a,b)=>activity(b).localeCompare(activity(a)));
    const columns=['موضوع','گیرنده','تاریخ ارسال','آخرین فعالیت','عملیات'];
    list.innerHTML='<table class="clinic-user-table"><thead><tr>'+columns.map(label=>'<th scope="col">'+label+'</th>').join('')+
      '</tr></thead><tbody>'+(rows.length?rows.map(thread=>'<tr>'+[clinicThreadEsc(thread.subject),clinicThreadEsc(name(thread))+' · '+clinicThreadRoles[thread.role],
        clinicThreadTime(thread.events[0].time),clinicThreadTime(activity(thread)),
        '<button type="button" data-open-thread="'+clinicThreadEsc(thread.id)+'">مشاهده</button>'].map((value,index)=>'<td data-label="'+columns[index]+'">'+value+'</td>').join('')+'</tr>').join('') :'<tr class="clinic-table-empty"><td colspan="5">پیامی برای نمایش وجود ندارد.</td></tr>')+'</tbody></table>';
  };
  content.querySelector('.clinic-thread-filters').addEventListener('input',render);
  content.querySelector('.clinic-thread-filters').addEventListener('change',render);
  function openThreadFromList(event){
    const button=event.target.closest('[data-open-thread]');
    if(button)openClinicThread(dialog,button.dataset.openThread,'admin',render);
  };
  content.querySelector('[data-compose]').onclick=()=>{
    const id=crypto.randomUUID();
    clinicThreadDialog(dialog,'پیام جدید','<form class="clinic-account-form">'+
      '<label>نوع گیرنده<select name="role" required><option value="">انتخاب نوع گیرنده</option><option value="patient">بیمار</option><option value="staff">پرسنل</option></select></label>'+
      '<div class="clinic-recipient-picker" hidden><label>جست‌وجوی گیرنده<input name="search" type="search" placeholder="نام یا شماره همراه"></label><div data-picker-results></div><p data-selected aria-live="polite"></p></div>'+
      '<label>موضوع<input name="subject" required maxlength="120"></label><label>متن پیام<textarea name="text" required maxlength="4000" rows="4"></textarea></label>'+
      '<fieldset><legend>امکان پاسخ</legend><label class="clinic-doctor-check"><input name="mode" type="radio" value="reply" required>گیرنده می‌تواند پاسخ دهد</label>'+
      '<label class="clinic-doctor-check"><input name="mode" type="radio" value="notice">فقط برای اطلاع‌رسانی</label><small>پس از ارسال، پیام اطلاع‌رسانی خودکار بسته می‌شود.</small></fieldset>'+
      '<p role="alert" class="doctor-error"></p><footer><button type="button" data-thread-exit>انصراف</button><button class="solid">ارسال پیام</button></footer></form>');
    const form=dialog.querySelector('form'),fields=form.elements;
    const picker=form.querySelector('.clinic-recipient-picker');
    const results=picker.querySelector('[data-picker-results]');
    let selection;
    const eligible=()=>clinicThreadUsers().filter(user=>user.role===fields.role.value&&user.status!=='inactive');
    const sync=()=>{
      picker.hidden=!fields.role.value;
      const q=fields.search.value.trim(),phone=clinicUserPhone(q);
      const users=eligible();
      const names=users.filter(user=>!q||clinicUserName(user).includes(q)||(phone&&user.phone.includes(phone)));
      const groups=fields.role.value==='staff'?Object.entries(clinicStaffJobs).filter(([job,label])=>
        (!q||label.includes(q))&&users.some(user=>user.job===job)):[];
      results.innerHTML=groups.map(([job,label])=>'<button type="button" data-job="'+job+'">همهٔ '+label+' · '+clinicNumber(users.filter(user=>user.job===job).length)+' نفر</button>').join('')+
        names.map(user=>'<button type="button" data-person="'+clinicThreadEsc(user.id)+'">'+clinicThreadEsc(clinicUserName(user))+
        (user.job&&user.role==='staff'?' · '+clinicStaffJobs[user.job]:'')+' · '+clinicNumber(user.phone.slice(-4))+'</button>').join('');
      if(!results.innerHTML)results.textContent='گیرنده‌ای یافت نشد.';
      const picked=picker.querySelector('[data-selected]');
      picked.textContent=selection?'گیرنده: '+selection.label:'';
      results.hidden=Boolean(selection);
    };
    results.onclick=event=>{
      const button=event.target.closest('button');
      if(!button)return;
      selection={person:button.dataset.person,job:button.dataset.job,label:button.textContent};
      sync();
      fields.search.focus();
    };
    fields.role.onchange=()=>{selection=undefined;fields.search.value='';sync();fields.search.focus();};
    fields.search.oninput=()=>{selection=undefined;sync();};
    sync();
    form.onsubmit=event=>{
      event.preventDefault();
      const error=form.querySelector('[role=alert]');
      const data=Object.fromEntries(new FormData(form)),subject=data.subject.trim(),text=data.text.trim();
      const users=selection?eligible().filter(user=>selection.job?user.role==='staff'&&user.job===selection.job:user.id===selection.person):[];
      if(!clinicCanAdminMessage()||!users.length||!subject||!text||!['reply','notice'].includes(data.mode)){
        error.textContent='گیرنده، موضوع، متن و امکان پاسخ را مشخص کنید.';return;
      }
      const canReply=data.mode==='reply',status=canReply?'sent':'closed';
      try{
        changeClinicThreads(threads=>{
          if(threads.some(thread=>thread.batch===id))return;
          const time=new Date().toISOString();
          threads.push(...users.map(user=>({id:crypto.randomUUID(),batch:id,recipient:user.id,role:user.role,subject,canReply,status,seen:0,
            events:[{side:'admin',author:clinicThreadActor('admin'),text,time}]})));
        });
      }catch{error.textContent='ارسال انجام نشد. دوباره تلاش کنید.';return;}
      active=status;
      content.querySelector('[data-thread-notice]').textContent='پیام به '+clinicNumber(users.length)+' گیرنده ارسال شد.';
      dialog.close();
      render();
    };
  };
  render();
}
