const clinicShiftKey='kheirkhah-v2-shift-plan';
const clinicShiftDays=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
const clinicShiftTypes={
  morning:['صبح','07:00','15:00'],
  evening:['عصر','15:00','23:00'],
  night:['شب','23:00','07:00'],
  rest:['استراحت','','']
};
const clinicShiftDate=value=>patientLabDate(value);
const clinicShiftAdd=(value,days)=>new Date(Date.parse(value+'T12:00:00Z')+days*86400000).toISOString().slice(0,10);
const clinicShiftWeek=value=>clinicShiftAdd(value,-((new Date(value+'T12:00:00Z').getUTCDay()+1)%7));
const clinicShiftUsers=()=>readClinicUsers().users.filter(user=>user.role==='staff'&&user.status!=='inactive');
const clinicShiftCanEdit=(permission='شیفت‌بندی پرسنل')=>{
  const state=readClinicUsers();
  const user=state.users.find(row=>row.id===clinicThreadActor('admin')&&row.status==='active'&&row.role==='admin');
  return Boolean(user&&clinicUserAllows(state,user,'شیفت‌بندی پرسنل')&&clinicUserAllows(state,user,permission));
};
const clinicShiftGroup=(state,id,date)=>{
  const idAtDate=state.memberships[id]?.filter(item=>item.from<=date).at(-1)?.group;
  return state.groups.some(group=>group.id===idAtDate&&(!group.deletedFrom||date<group.deletedFrom))?idAtDate:'';
};
const clinicShiftSlot=(slots,id,date)=>slots[id]?.[date];
const clinicShiftDayIndex=date=>(new Date(date+'T12:00:00Z').getUTCDay()+1)%7;
function clinicShiftBase(state,id,date){
  const manual=clinicShiftSlot(state.base,id,date);
  if(manual!==undefined)return manual;
  if(!id)return '';
  const pattern=state.sharedRotation?.filter(plan=>plan.from<=date).at(-1)??state.rotation?.[id]?.filter(plan=>plan.from<=date).at(-1);
  if(!pattern?.weeks.length)return '';
  const offset=Math.floor((Date.parse(date)-Date.parse(pattern.from))/604800000);
  return pattern.weeks[offset%pattern.weeks.length][clinicShiftDayIndex(date)]??'';
}
const clinicShiftFinal=(state,id,date)=>clinicShiftSlot(state.individual,id,date)||clinicShiftBase(state,clinicShiftGroup(state,id,date),date)||'';
const clinicShiftLabel=type=>clinicShiftTypes[type]?.[0]??'تعیین نشده';
const clinicShiftTimes=(state,date,type)=>state?.hours?.[clinicShiftDayIndex(date)]?.[type]??clinicShiftTypes[type]?.slice(1)??[];
const clinicShiftTimesText=([start,end])=>start?officeFa(start)+'–'+officeFa(end):'';
const clinicShiftHours=(type,state,date)=>clinicShiftTimesText(clinicShiftTimes(state,date,type));

function readClinicShifts(){
  const raw=localStorage.getItem(clinicShiftKey);
  return raw?JSON.parse(raw):{
    groups:[{id:'sample-a',name:'گروه الف'},{id:'sample-b',name:'گروه ب'}],
    memberships:{'role:staff':[{from:'2020-01-01',group:'sample-a'}],'demo:staff-ahmadi':[{from:'2020-01-01',group:'sample-b'}]},
    base:{
      'sample-a':Object.fromEntries(['morning','morning','evening','morning','rest','morning','rest'].map((type,index)=>[clinicShiftAdd('2026-11-28',index),type])),
      'sample-b':Object.fromEntries(['evening','night','rest','evening','morning','rest','morning'].map((type,index)=>[clinicShiftAdd('2026-11-28',index),type]))
    },individual:{'role:staff':{'2026-12-01':'evening'}},independent:[],published:{},notifications:[]
  };
}
function saveClinicShifts(state){
  if(!clinicShiftCanEdit())throw Error('دسترسی شیفت‌بندی در دسترس نیست.');
  localStorage.setItem(clinicShiftKey,JSON.stringify(state));
}
function clinicShiftPublished(id,date){
  const published=readClinicShifts().published[clinicShiftWeek(date)];
  const type=published?.people[id]?.[date]??'';
  return {type,times:published?.hours?.[date]?.[type]??clinicShiftTimes(null,date,type)};
}
function clinicShiftNotices(id){
  return readClinicShifts().notifications.filter(note=>note.recipient===id);
}
function clinicShiftInterval(date,[start,end]){
  if(!start)return null;
  return [Date.parse(date+'T'+start+'Z'),Date.parse(clinicShiftAdd(date,end<start?1:0)+'T'+end+'Z')];
}
function clinicShiftReview(state,users,week,requests){
  const dates=clinicShiftDays.map((_,index)=>clinicShiftAdd(week,index));
  const people={},issues=[];
  const hours=Object.fromEntries(dates.map(date=>[date,Object.fromEntries(Object.keys(clinicShiftTypes).map(type=>[type,clinicShiftTimes(state,date,type)]))]));
  for(const user of users){
    const id=user.id;
    people[id]=Object.fromEntries(dates.map(date=>[date,clinicShiftFinal(state,id,date)]));
    for(const date of dates){
      const type=people[id][date];
      if(!type){issues.push({id,date,label:'تعیین نشده',blocking:false});continue;}
      const interval=clinicShiftInterval(date,hours[date][type]);
      if(!interval)continue;
      for(const delta of [-1,1]){
        const adjacent=clinicShiftAdd(date,delta);
        const published=state.published[clinicShiftWeek(adjacent)];
        const inWeek=Object.hasOwn(people[id],adjacent);
        const adjacentType=inWeek?people[id][adjacent]:published?published.people[id]?.[adjacent]:clinicShiftFinal(state,id,adjacent);
        const other=clinicShiftInterval(adjacent,inWeek?hours[adjacent][adjacentType]??[]:
          published?published.hours?.[adjacent]?.[adjacentType]??clinicShiftTimes(null,adjacent,adjacentType):clinicShiftTimes(state,adjacent,adjacentType));
        if(other&&interval[0]<other[1]&&other[0]<interval[1])issues.push({id,date,label:'تداخل با '+clinicShiftDate(adjacent),blocking:true});
      }
      const lastDay=new Date(interval[1]-1).toISOString().slice(0,10);
      if(requests.some(row=>(row.staffId??'role:staff')===id&&row.type==='مرخصی'&&row.status==='confirmed'&&row.from<=lastDay&&row.to>=date)){
        issues.push({id,date,label:'هم‌پوشانی با مرخصی تأییدشده',blocking:true});
      }
    }
  }
  return {people,issues,dates,hours};
}

function mountClinicShifts(content){
  if(!clinicShiftCanEdit()){content.textContent='دسترسی شیفت‌بندی در دسترس نیست.';return;}
  const esc=clinicAccountEsc;
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date());
  let week=clinicShiftWeek(today);
  content.closest('.doctor-shell').classList.add('clinic-shift-shell');
  content.innerHTML='<div class="clinic-users"><header><div><h1 tabindex="-1">شیفت‌بندی پرسنل</h1><p class="clinic-shift-subtitle">برنامه هفتگی گروه‌های شیفت مرکز جراحی خیرخواه</p></div></header>'+
    '<p role="status" data-shift-notice></p><div data-shift-view></div></div><dialog class="doctor-dialog"></dialog>';
  const view=content.querySelector('[data-shift-view]'),dialog=content.querySelector('dialog'),notice=content.querySelector('[role=status]');
  const action=(label,key,attrs='')=>'<button type="button" data-shift-action="'+key+'" '+attrs+'>'+label+'</button>';
  const alert='<p role="alert" class="doctor-error"></p>';
  const footer=label=>'<footer>'+action('انصراف','cancel')+'<button class="solid">'+label+'</button></footer>';
  const shiftOptions=(state,date)=>Object.keys(clinicShiftTypes).map(key=>{const hours=clinicShiftHours(key,state,date);return '<option value="'+key+'">'+clinicShiftLabel(key)+(hours?' · '+hours:'')+'</option>';}).join('');
  const dates=()=>clinicShiftDays.map((_,index)=>clinicShiftAdd(week,index));
  const usersById=()=>new Map(clinicShiftUsers().map(user=>[user.id,user]));
  const name=user=>esc(clinicUserName(user));
  const staffTag=user=>user.job&&clinicStaffJobs[user.job]?'<small class="clinic-user-status">'+esc(clinicStaffJobs[user.job])+'</small>':'';
  const requests=()=>JSON.parse(localStorage.getItem('kheirkhah-v2-staff-demo')??'{}').requests??[];
  function modal(title,body,submit){
    clinicThreadDialog(dialog,title,body);
    dialog.querySelector('[data-shift-action=cancel]')?.addEventListener('click',()=>dialog.close());
    const form=dialog.querySelector('form');
    if(form)form.onsubmit=event=>{
      event.preventDefault();
      try{submit(new FormData(form),form);}catch(failure){
        form.querySelector('[role=alert]').textContent=failure.message;
      }
    };
  }
  function finish(state,message){
    saveClinicShifts(state);
    dialog.close();
    notice.textContent=message;
    render();
  }
  function editGroup(group){
    const permission=group?'ویرایش گروه شیفت':'تعریف گروه شیفت';
    if(group?.deletedFrom||!clinicShiftCanEdit(permission))return;
    const state=readClinicShifts(),users=clinicShiftUsers(),id=group?.id??crypto.randomUUID();
    modal(group?'ویرایش اعضا':'گروه جدید','<form class="clinic-account-form">'+
      '<label>نام گروه<input name="name" required maxlength="60" value="'+esc(group?.name)+'"></label>'+
      persianCalendar.field('effect','تاریخ اثر عضویت',today,false)+
      '<label>جست‌وجوی پرسنل<input type="search" data-members-search placeholder="نام یا کد پرسنلی"></label>'+
      '<div data-members class="clinic-shift-pick"></div><p data-member-summary aria-live="polite"></p>'+alert+footer('ذخیره گروه')+'</form>',(data,form)=>{
        if(!clinicShiftCanEdit(permission))throw Error('مجوز مدیریت گروه در دسترس نیست.');
        const title=data.get('name').trim(),date=data.get('effect');
        if(!title||!date)throw Error('نام گروه و تاریخ اثر را وارد کنید.');
        const fresh=readClinicShifts();
        if(fresh.groups.some(row=>row.id!==id&&!row.deletedFrom&&row.name===title))throw Error('نام گروه تکراری است.');
        if(group){
          const current=fresh.groups.find(row=>row.id===id&&!row.deletedFrom);
          if(!current)throw Error('این گروه دیگر در دسترس نیست.');
          current.name=title;
        }
        else fresh.groups.push({id,name:title});
        for(const user of users){
          const current=clinicShiftGroup(fresh,user.id,date),next=selected.has(user.id)?id:current===id?'':current;
          if(current===next)continue;
          fresh.memberships[user.id]=[...(fresh.memberships[user.id]??[]).filter(row=>row.from!==date),{from:date,group:next}].sort((a,b)=>a.from.localeCompare(b.from));
        }
        finish(fresh,'گروه و عضویت‌ها ذخیره شد.');
      });
    const form=dialog.querySelector('form'),results=form.querySelector('[data-members]');
    let selected;
    const update=()=>{
      const q=form.querySelector('[data-members-search]').value.trim(),date=form.elements.effect.value;
      results.innerHTML=users.filter(user=>!q||clinicUserName(user).includes(q)||Boolean(clinicStaffJobs[user.job]?.includes(q))||(user.scope??'').includes(normalizeClinicPatientPhone(q)))
        .map(user=>{
          const current=state.groups.find(row=>row.id===clinicShiftGroup(state,user.id,date));
          return '<label class="clinic-doctor-check"><input type="checkbox" value="'+esc(user.id)+'"'+(selected.has(user.id)?' checked':'')+'>'+name(user)+staffTag(user)+
            (current&&current.id!==id?' <small>عضو '+esc(current.name)+' · انتقال از تاریخ اثر</small>':'')+'</label>';
        }).join('')||'<p>پرسنلی یافت نشد.</p>';
      form.querySelector('[data-member-summary]').textContent=users.filter(user=>selected.has(user.id)).map(clinicUserName).join('، ')||'عضوی انتخاب نشده است.';
    };
    const reset=()=>{selected=new Set(users.filter(user=>clinicShiftGroup(state,user.id,form.elements.effect.value)===id).map(user=>user.id));update();};
    form.querySelector('[data-members-search]').oninput=update;
    form.addEventListener('change',event=>{
      if(event.target.name==='effect')update();
      if(event.target.type==='checkbox'){
        if(event.target.checked)selected.add(event.target.value);else selected.delete(event.target.value);
        form.querySelector('[data-member-summary]').textContent=users.filter(user=>selected.has(user.id)).map(clinicUserName).join('، ')||'عضوی انتخاب نشده است.';
      }
    });
    reset();
  }
  function deleteGroup(group){
    if(!group||group.deletedFrom||!clinicShiftCanEdit('حذف گروه شیفت'))return;
    modal('حذف گروه شیفت','<form class="clinic-account-form"><p>گروه «'+esc(group.name)+'» از امروز حذف می‌شود. اعضای فعلی در فهرست پرسنل بدون گروه قرار می‌گیرند و برنامه‌های منتشرشده حفظ می‌شوند.</p>'+
      alert+footer('حذف گروه')+'</form>',()=>{
        if(!clinicShiftCanEdit('حذف گروه شیفت'))throw Error('مجوز حذف گروه در دسترس نیست.');
        const fresh=readClinicShifts(),current=fresh.groups.find(row=>row.id===group.id);
        if(!current||current.deletedFrom)throw Error('این گروه قبلاً حذف شده است.');
        current.deletedFrom=today;
        finish(fresh,'گروه حذف شد.');
      });
  }
  function editSlot(id,date,group){
    const state=readClinicShifts();
    const label=group?state.groups.find(row=>row.id===id)?.name:clinicUserName(usersById().get(id));
    const current=day=>group?clinicShiftBase(state,id,day):clinicShiftSlot(state.individual,id,day);
    const members=group?clinicShiftUsers().filter(user=>clinicShiftGroup(state,user.id,date)===id):[];
    modal(group?'تعیین شیفت گروه':'تعیین شیفت فردی','<p class="clinic-user-context">'+esc(label)+' · '+clinicShiftDate(date)+'</p>'+
      '<form class="clinic-account-form"><label>شیفت<select name="shift" required><option value="">انتخاب شیفت</option>'+shiftOptions(state,date)+'</select></label>'+
      (group?'<fieldset><legend>اعمال به روزهای هفته</legend><div class="clinic-shift-day-picker">'+dates().map((day,index)=>
        '<label class="clinic-doctor-check"><input name="days" type="checkbox" value="'+day+'"'+(day===date?' checked':'')+'>'+clinicShiftDays[index]+
        '<small>'+clinicShiftLabel(current(day))+'</small>'+'</label>').join('')+'</div></fieldset>':'')+
      '<div class="clinic-rotation-tools">'+(members.length?action('تغییر شیفت فردی','override'):'')+
      action('حذف تنظیم دستی','reset-manual')+'</div>'+alert+footer('ذخیره پیش‌نویس')+'</form>',data=>{
        const chosen=group?data.getAll('days'):[date];
        if(!chosen.length)throw Error('حداقل یک روز را انتخاب کنید.');
        const fresh=readClinicShifts(),target=group?fresh.base:fresh.individual;
        target[id]??={};
        for(const day of chosen)target[id][day]=data.get('shift');
        finish(fresh,'پیش‌نویس برنامه ذخیره شد.');
      });
    dialog.querySelector('select').value=current(date)??'';
    const form=dialog.querySelector('form');
    form.querySelector('[data-shift-action=reset-manual]').onclick=()=>{
      const chosen=group?new FormData(form).getAll('days'):[date];
      if(!chosen.length){form.querySelector('[role=alert]').textContent='حداقل یک روز را انتخاب کنید.';return;}
      const fresh=readClinicShifts(),target=group?fresh.base:fresh.individual;
      for(const day of chosen){if(target[id])delete target[id][day];}
      try{finish(fresh,'تنظیم دستی حذف شد و برنامهٔ پایه اعمال شد.');}
      catch(failure){form.querySelector('[role=alert]').textContent=failure.message;}
    };
    const override=dialog.querySelector('[data-shift-action=override]');
    if(override)override.onclick=()=>editOverride(id,date,members);
  }
  function editOverride(group,date,members){
    const state=readClinicShifts();
    modal('تغییر شیفت فردی','<p class="clinic-user-context">'+esc(state.groups.find(row=>row.id===group).name)+' · '+clinicShiftDate(date)+
      ' · شیفت گروه: '+clinicShiftLabel(clinicShiftBase(state,group,date))+'</p>'+
      '<form class="clinic-account-form"><label>پرسنل<select name="person">'+members.map(user=>
      '<option value="'+esc(user.id)+'">'+name(user)+(clinicShiftSlot(state.individual,user.id,date)?' · '+clinicShiftLabel(clinicShiftSlot(state.individual,user.id,date)):'')+'</option>').join('')+
      '</select></label><label>شیفت فردی<select name="shift" required><option value="">انتخاب شیفت</option>'+shiftOptions(state,date)+'</select></label>'+
      action('بازگشت به شیفت گروه','inherit')+alert+footer('ذخیره تغییر')+'</form>',data=>{
        const fresh=readClinicShifts(),id=data.get('person');
        if(clinicShiftGroup(fresh,id,date)!==group)throw Error('عضویت فرد تغییر کرده است.');
        fresh.individual[id]??={};
        fresh.individual[id][date]=data.get('shift');
        finish(fresh,'تغییر فردی ذخیره شد.');
      });
    const form=dialog.querySelector('form');
    const sync=()=>{form.elements.shift.value=clinicShiftSlot(state.individual,form.elements.person.value,date)??'';};
    form.elements.person.onchange=sync;
    sync();
    dialog.querySelector('[data-shift-action=inherit]').onclick=()=>{
      const fresh=readClinicShifts(),id=form.elements.person.value;
      if(fresh.individual[id])delete fresh.individual[id][date];
      try{finish(fresh,'برنامه فرد به شیفت گروه برگشت.');}
      catch(failure){form.querySelector('[role=alert]').textContent=failure.message;}
    };
  }
  function review(){
    const state=readClinicShifts(),users=clinicShiftUsers(),{people,issues,dates:days,hours}=clinicShiftReview(state,users,week,requests());
    const blocking=issues.some(issue=>issue.blocking);
    modal('مرور و انتشار برنامه','<form class="clinic-account-form"><div class="clinic-shift-scroll"><table class="clinic-shift-table"><thead><tr><th>پرسنل</th>'+
      clinicShiftDays.map(day=>'<th>'+day+'</th>').join('')+'</tr></thead><tbody>'+users.map(user=>'<tr><th>'+name(user)+'</th>'+
      days.map(date=>'<td>'+clinicShiftLabel(people[user.id][date])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+
      (issues.length?'<div class="clinic-shift-issues"><h3>موارد نیازمند بررسی</h3>'+issues.map(issue=>'<div><span>'+name(usersById().get(issue.id))+' · '+
      clinicShiftDate(issue.date)+' · '+issue.label+'</span>'+action('رفتن به خانه جدول','fix','data-id="'+esc(issue.id)+'" data-date="'+issue.date+'"')+'</div>').join('')+'</div>':'')+
      alert+'<footer>'+action('بازگشت','cancel')+'<button class="solid"'+(blocking?' disabled':'')+'>انتشار برنامه</button></footer></form>',()=>{
        const latest=readClinicShifts(),current=clinicShiftReview(latest,clinicShiftUsers(),week,requests());
        if(current.issues.some(issue=>issue.blocking))throw Error('پیش از انتشار، تداخل‌ها و مرخصی‌ها را بررسی کنید.');
        if(JSON.stringify(current.people)!==JSON.stringify(people)||JSON.stringify(current.hours)!==JSON.stringify(hours))throw Error('برنامه تغییر کرده است. مرور را دوباره باز کنید.');
        const old=latest.published[week];
        const changed=Object.keys(people).filter(id=>days.some(date=>{
          const type=people[id][date],previous=old?.people[id]?.[date]??'';
          return type!==previous||Boolean(type&&JSON.stringify(old?.hours?.[date]?.[type]??clinicShiftTimes(null,date,type))!==JSON.stringify(hours[date][type]));
        }));
        if(old&&!changed.length&&Object.keys(old.people).length===Object.keys(people).length){
          dialog.close();notice.textContent='آخرین نسخهٔ همین برنامه منتشر شده است.';return;
        }
        const version=(old?.version??0)+1,time=new Date().toISOString();
        const actor=readClinicUsers().users.find(user=>user.id===clinicThreadActor('admin'));
        latest.published[week]={people,hours,version,time,by:clinicUserName(actor)};
        latest.notifications.push(...changed.map(recipient=>({id:'shift-'+week+'-'+version,recipient,time,week})));
        finish(latest,'برنامه منتشر شد. '+clinicNumber(changed.length)+' نفر پیام به‌روزرسانی دریافت کردند.');
      });
    for(const button of dialog.querySelectorAll('[data-shift-action=fix]'))button.onclick=()=>{
      const {id,date}=button.dataset,group=clinicShiftGroup(readClinicShifts(),id,date);
      if(group)editOverride(group,date,[usersById().get(id)]);else editSlot(id,date,false);
    };
  }
  function settings(mode='hours'){
    const state=readClinicShifts();
    const tabs='<div class="clinic-user-tabs">'+action('ساعت شیفت‌ها','hours','aria-pressed="'+(mode==='hours')+'"')+
      action('گردش هفتگی گروه‌ها','rotation','aria-pressed="'+(mode==='rotation')+'"')+'</div>';
    const config=(body,submit)=>{
      modal('تنظیمات شیفت',tabs+body,submit);
      dialog.querySelector('[data-shift-action=hours]').onclick=()=>settings();
      dialog.querySelector('[data-shift-action=rotation]').onclick=()=>settings('rotation');
    };
    if(mode==='hours'){
      const kinds=['morning','evening','night'];
      config('<form class="clinic-account-form"><p>ساعت هر شیفت را برای روزهای هفته تنظیم کنید. اگر ساعت پایان از شروع کمتر باشد، پایان در روز بعد است.</p>'+
        '<div class="clinic-shift-scroll"><table class="clinic-shift-table clinic-shift-hours"><thead><tr><th>روز</th>'+
        kinds.map(type=>'<th>'+clinicShiftLabel(type)+'</th>').join('')+'</tr></thead><tbody>'+
        clinicShiftDays.map((day,index)=>'<tr><th>'+day+'</th>'+kinds.map(type=>{
          const [start,end]=clinicShiftTimes(state,clinicShiftAdd(week,index),type);
          return '<td><div class="clinic-hours-inputs"><input type="time" required aria-label="شروع '+clinicShiftLabel(type)+' '+day+'" name="'+index+'-'+type+'-start" value="'+start+
            '"><input type="time" required aria-label="پایان '+clinicShiftLabel(type)+' '+day+'" name="'+index+'-'+type+'-end" value="'+end+'"></div></td>';
        }).join('')+'</tr>').join('')+'</tbody></table></div>'+alert+footer('ذخیره ساعت‌ها')+'</form>',data=>{
          const fresh=readClinicShifts();
          fresh.hours=clinicShiftDays.map((day,index)=>Object.fromEntries(kinds.map(type=>{
            const start=data.get(index+'-'+type+'-start'),end=data.get(index+'-'+type+'-end');
            if(!start||!end||start===end)throw Error('ساعت شروع و پایان '+clinicShiftLabel(type)+' '+day+' باید متفاوت باشند.');
            return [type,[start,end]];
          })));
          finish(fresh,'ساعت روزهای هفته ذخیره شد.');
        });
      return;
    }
    const saved=state.sharedRotation?.filter(plan=>plan.from<=week).at(-1);
    const standard=()=>['morning','evening','night'].map(type=>Array(7).fill(type));
    const patterns=saved?.weeks.length?saved.weeks.map(row=>[...row]):standard();
    config('<form class="clinic-account-form"><div class="clinic-rotation-start">'+
      persianCalendar.field('start','هفتهٔ شروع گردش',saved?.from??week,false)+'</div>'+
      '<p>ترتیب شیفت‌ها را با دکمه‌های بالا و پایین تغییر دهید.</p>'+
      '<ol class="clinic-rotation-flow clinic-rotation-order" data-rotation-grid></ol>'+
      (saved?.weeks.length?'<div class="clinic-rotation-tools">'+action('توقف گردش','stop-cycle')+'</div>':'')+alert+footer('ذخیره گردش')+'</form>',(data,form)=>{
        const start=data.get('start');
        if(!start)throw Error('هفتهٔ شروع را انتخاب کنید.');
        const fresh=readClinicShifts(),from=clinicShiftWeek(start);
        const weeks=form.dataset.stop==='true'?[]:patterns;
        if(weeks.some(row=>!row.some(Boolean)))throw Error('برای هر هفته دست‌کم یک شیفت تعیین کنید یا آن هفته را حذف کنید.');
        fresh.sharedRotation=[...(fresh.sharedRotation??[]).filter(rule=>rule.from!==from),{from,weeks}].sort((a,b)=>a.from.localeCompare(b.from));
        finish(fresh,weeks.length?'گردش ذخیره شد و در پیش‌نویس همهٔ گروه‌ها اعمال می‌شود.':'توقف گردش ثبت شد.');
      });
    const form=dialog.querySelector('form'),grid=form.querySelector('[data-rotation-grid]');
    const paint=()=>{
      grid.innerHTML=patterns.map((row,index)=>{
        const shift=row.every(type=>type===row[0])?clinicShiftLabel(row[0]):'برنامهٔ ترکیبی';
        const move=(label,direction,disabled)=>action(label,'move-cycle','data-index="'+index+'" data-direction="'+direction+
          '" aria-label="'+label+' بردن '+shift+'"'+(disabled?' disabled':''));
        return '<li class="clinic-cycle-card clinic-cycle-order-row"><div><small>هفتهٔ '+clinicNumber(index+1)+'</small><strong>'+shift+
          '</strong></div><div class="clinic-rotation-tools">'+move('بالا',-1,index===0)+move('پایین',1,index===patterns.length-1)+'</div></li>';
      }).join('');
    };
    grid.onclick=event=>{
      const button=event.target.closest('[data-shift-action=move-cycle]');
      if(!button)return;
      const from=Number(button.dataset.index),direction=Number(button.dataset.direction),to=from+direction;
      if(to<0||to>=patterns.length)return;
      [patterns[from],patterns[to]]=[patterns[to],patterns[from]];
      paint();
      const row=grid.children[to];
      (row.querySelector('[data-direction="'+direction+'"]:not(:disabled)')??row.querySelector('button:not(:disabled)'))?.focus();
    };
    const stop=form.querySelector('[data-shift-action=stop-cycle]');
    if(stop)stop.onclick=()=>{
      if(!window.confirm('گردش خودکار از هفتهٔ انتخابی متوقف شود؟'))return;
      form.dataset.stop='true';
      form.requestSubmit();
    };
    paint();
  }
  function render(){
    const state=readClinicShifts(),users=clinicShiftUsers(),days=dates();
    const groups=state.groups.filter(group=>!group.deletedFrom);
    const ungrouped=users.filter(user=>!clinicShiftGroup(state,user.id,today));
    const groupPanel='<aside class="clinic-shift-groups clinic-account-card clinic-shift-section"><header><h2>گروه‌های شیفت</h2></header>'+
      groups.map(group=>{
        const members=users.filter(user=>clinicShiftGroup(state,user.id,today)===group.id);
        return '<details><summary><strong>'+esc(group.name)+'</strong><span>'+clinicNumber(members.length)+' نفر</span></summary>'+
          '<p>'+(members.map(name).join('، ')||'بدون عضو')+'</p>'+
          '<div class="clinic-rotation-tools">'+
          (clinicShiftCanEdit('ویرایش گروه شیفت')?action('ویرایش اعضا','group','data-id="'+esc(group.id)+'"'):'')+
          (clinicShiftCanEdit('حذف گروه شیفت')?action('حذف گروه','delete-group','data-id="'+esc(group.id)+'" class="clinic-shift-delete"'):'')+'</div></details>';
      }).join('')+'<details><summary><strong>پرسنل بدون گروه</strong><span>'+clinicNumber(ungrouped.length)+' نفر</span></summary>'+
      (ungrouped.map(user=>'<div class="clinic-shift-line"><span>'+name(user)+'</span>'+
      action('برنامه فردی','independent','data-id="'+esc(user.id)+'"')+'</div>').join('')||'<p>همهٔ پرسنل گروه دارند.</p>')+
      '</details>'+(clinicShiftCanEdit('تعریف گروه شیفت')?action('＋ گروه جدید','new','class="clinic-shift-create"'):'')+'</aside>';
    const published=state.published[week];
    const draft=Object.fromEntries(users.map(user=>[user.id,Object.fromEntries(days.map(date=>[date,clinicShiftFinal(state,user.id,date)]))]));
    const changed=!published||JSON.stringify(published.people)!==JSON.stringify(draft)||Object.values(draft).some(row=>days.some(date=>{
      const type=row[date];
      return type&&JSON.stringify(published.hours?.[date]?.[type]??clinicShiftTimes(null,date,type))!==JSON.stringify(clinicShiftTimes(state,date,type));
    }));
    const dayHead=days.map((date,index)=>'<th scope="col">'+clinicShiftDays[index]+'<small>'+clinicShiftDate(date)+'</small></th>').join('');
    const matrix='<div class="clinic-shift-scroll"><table class="clinic-shift-table clinic-shift-matrix"><thead><tr><th scope="col">گروه</th>'+
      dayHead+'</tr></thead><tbody>'+groups.map(group=>{
        const members=users.filter(user=>days.some(date=>clinicShiftGroup(state,user.id,date)===group.id));
        return '<tr><th class="clinic-shift-group-name" scope="row">'+esc(group.name)+'<small>'+clinicNumber(members.length)+' نفر</small></th>'+
          days.map(date=>{
            const type=clinicShiftBase(state,group.id,date);
            const count=members.filter(user=>clinicShiftGroup(state,user.id,date)===group.id&&clinicShiftSlot(state.individual,user.id,date)).length;
            const attrs=' data-id="'+esc(group.id)+'" data-date="'+date+'"';
            const times=clinicShiftTimes(state,date,type),hours=clinicShiftTimesText(times);
            return '<td>'+action('<strong>'+clinicShiftLabel(type)+'</strong>'+(hours?'<small><bdi dir="ltr">'+hours+'</bdi></small>'+(times[1]<times[0]?'<small>پایان روز بعد</small>':''):''),
              'slot',attrs+' data-group="true" class="clinic-shift-cell" data-type="'+type+'" aria-label="'+
              esc('ویرایش '+group.name+'، '+clinicShiftDate(date)+'، '+clinicShiftLabel(type))+'"')+
              (count?action(clinicNumber(count)+' تغییر فردی','show-overrides',attrs+' class="clinic-shift-override"'):'')+'</td>';
          }).join('')+'</tr>';
      }).join('')+'</tbody></table></div>';
    const individualTable=rows=>'<div class="clinic-shift-scroll"><table class="clinic-shift-table"><thead><tr><th>پرسنل</th>'+dayHead+
      '</tr></thead><tbody>'+rows.map(user=>'<tr><th>'+name(user)+'</th>'+days.map(date=>{
        const type=clinicShiftSlot(state.individual,user.id,date);
        return '<td>'+action('<strong>'+clinicShiftLabel(type)+'</strong><small>'+clinicShiftHours(type,state,date)+'</small>','slot',
          'class="clinic-shift-cell" data-type="'+(type??'')+'" data-id="'+esc(user.id)+'" data-date="'+date+'"')+'</td>';
      }).join('')+'</tr>').join('')+'</tbody></table></div>';
    const individuals=users.filter(user=>state.independent.includes(user.id)||days.some(date=>!clinicShiftGroup(state,user.id,date)&&clinicShiftSlot(state.individual,user.id,date)));
    view.innerHTML='<div class="clinic-shift-workspace"><div class="clinic-shift-week"><section class="clinic-account-card clinic-shift-section"><header class="clinic-week-toolbar"><div class="clinic-week-nav" role="group" aria-label="انتخاب هفته">'+
      action('‹','prev','aria-label="هفته قبل" title="هفته قبل"')+
      persianCalendar.field('week','انتخاب هفته',week,false)+
      action('›','next','aria-label="هفته بعد" title="هفته بعد"')+'</div>'+
      '<div class="clinic-week-actions"><span class="clinic-week-state" data-published="'+!changed+'">'+(changed?'پیش‌نویس':'منتشرشده')+'</span>'+
      action('تنظیمات شیفت','settings','class="clinic-shift-settings"')+
      '<button class="solid" type="button" data-shift-action="review">مرور و انتشار</button></div></header>'+
      (published?'<p>آخرین انتشار · نسخهٔ '+clinicNumber(published.version)+' · '+clinicThreadTime(published.time)+' · '+esc(published.by)+'</p>':'')+
      '<p class="clinic-shift-guide">برای تنظیم یا تغییر شیفت، روی خانهٔ همان روز کلیک کنید.</p>'+matrix+'</section><section class="clinic-account-card clinic-shift-section"><header><h2>برنامه فردی</h2>'+
      action('انتخاب پرسنل','pick')+'</header>'+(individuals.length?individualTable(individuals):
        '<p>هنوز فردی برای برنامه مستقل انتخاب نشده است.</p>')+'</section></div>'+groupPanel+'</div>';
    const weekLabel=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Tehran'});
    view.querySelector('[name=week]').nextElementSibling.textContent='هفتهٔ '+weekLabel.formatRange(new Date(week+'T12:00:00Z'),new Date(days.at(-1)+'T12:00:00Z'));
  }
  function pick(){
    const users=clinicShiftUsers().filter(user=>dates().some(date=>!clinicShiftGroup(readClinicShifts(),user.id,date)));
    modal('انتخاب پرسنل','<form class="clinic-account-form"><label>پرسنل بدون گروه<select name="person" required><option value="">انتخاب پرسنل</option>'+
      users.map(user=>'<option value="'+esc(user.id)+'">'+name(user)+'</option>').join('')+'</select></label>'+alert+footer('افزودن به برنامه فردی')+'</form>',
      data=>addIndependent(data.get('person')));
  }
  function addIndependent(id){
    const state=readClinicShifts();
    if(!state.independent.includes(id))state.independent.push(id);
    finish(state,'ردیف برنامه فردی آماده است.');
  }
  view.addEventListener('change',event=>{
    if(event.target.name==='week'&&event.target.value){week=clinicShiftWeek(event.target.value);render();}
  });
  view.onclick=event=>{
    const button=event.target.closest('[data-shift-action]');
    if(!button)return;
    const {shiftAction,id,date,group}=button.dataset;
    const state=readClinicShifts();
    if(shiftAction==='new')editGroup();
    if(shiftAction==='group')editGroup(state.groups.find(row=>row.id===id));
    if(shiftAction==='delete-group')deleteGroup(state.groups.find(row=>row.id===id));
    if(shiftAction==='slot')editSlot(id,date,group==='true');
    if(shiftAction==='show-overrides')editOverride(id,date,clinicShiftUsers().filter(user=>clinicShiftGroup(state,user.id,date)===id));
    if(shiftAction==='pick')pick();
    if(shiftAction==='independent')addIndependent(id);
    if(shiftAction==='review')review();
    if(shiftAction==='settings')settings();
    if(shiftAction==='prev'||shiftAction==='next'){week=clinicShiftAdd(week,shiftAction==='prev'?-7:7);render();}
  };
  render();
}
