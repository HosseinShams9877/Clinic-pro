const clinicStaffJobs={nurse:'پرستار',services:'نیروی خدمات',technician:'تکنسین',support:'پشتیبانی',other:'سایر'};
const clinicUserStore='kheirkhah-v2-users';
const clinicRoles={
  admin:['ادمین',{'آزمایش‌ها':['ثبت جواب آزمایش'],'کاربران':['مشاهده کاربران','مدیریت کاربران','تنظیم نقش‌ها','ارسال پیام','شیفت‌بندی پرسنل','مدیریت وام‌ها','تعیین رمز جدید','تغییر شماره ورود'],'باشگاه مشتریان':['مشاهده باشگاه مشتریان','ساخت کمپین','تأیید ارسال کمپین','تغییر قوانین امتیاز'],'گروه‌های شیفت':['تعریف گروه شیفت','ویرایش گروه شیفت','حذف گروه شیفت'],'سایت اصلی':['مدیریت عکس‌ها','مدیریت فیلم‌ها','مدیریت متن‌ها','انتشار محتوا']}],
  doctor:['پزشک',{'جراحی':['مشاهده تقویم','ثبت درخواست جراحی','مشاهده جراحی‌ها'],'ویس و مالی':['ارسال ویس','مشاهده تسویه'],'منشی مطب':['تعریف منشی']}],
  office:['منشی مطب',{'ویس‌ها':['پخش ویس','بایگانی ویس'],'نوبت‌ها':['مشاهده نوبت‌ها','ثبت نوبت از روی ویس','ثبت بیمار']}],
  reception:['پذیرش',{'آزمایش‌ها':['ثبت جواب آزمایش'],'نوبت‌ها':['مشاهده نوبت‌ها','ثبت نوبت','تأیید نوبت','رد نوبت'],'درخواست‌های بیمار':['مشاهده درخواست‌ها','تعیین زمان مراجعه']}],
  accounting:['حسابداری',{'حسابداری':['بررسی سهم جراحی','مشاهده حساب‌های پرداختنی','ثبت پرداخت','سوابق پرداخت'],'وام':['بررسی وام','ثبت واریز وام']}],
  patient:['بیمار',{'پرونده':['درخواست نوبت','مشاهده آزمایش','مشاهده پیام‌ها','پیگیری وام','امتیازهای من','نظرسنجی']}],
  staff:['پرسنل',{'کارگزینی':['مشاهده پیام‌ها','مشاهده شیفت','مشاهده فیش حقوقی','مشاهده پرونده پرسنلی','مشاهده فایل‌ها و بخشنامه‌ها'],'درخواست‌ها':['ثبت درخواست','درخواست مساعده','انتخاب غذا']}]
};
const clinicUserEsc=clinicAccountEsc;
const clinicUserName=user=>user.firstName+' '+user.lastName;
const clinicUserPhone=value=>normalizeClinicPatientPhone(value).replace(/[\s()-]/g,'').replace(/^(?:\+98|0098|98)(?=9\d{9}$)/,'0');
const clinicPermissionKeys=role=>Object.values(clinicRoles[role][1]).flat();
const clinicRoleAllows=(state,role,key)=>state.defaults[role]?.[key]??true;
const clinicUserAllows=(state,user,key)=>user.overrides[key]??clinicRoleAllows(state,user.role,key);
const clinicUserStates={active:'فعال',pending:'در انتظار فعال‌سازی',inactive:'غیرفعال'};
const clinicDemoDoctor='role:doctor';
const clinicSessionKey='kheirkhah-demo-user';

const clinicShiftDemoStaff=[
  ['نازنین','کریمی','nurse'],['مریم','قاسمی','nurse'],['امیر','رضایی','nurse'],['یاسمن','نوری','nurse'],
  ['علی','کاظمی','nurse'],['نگار','صالحی','nurse'],['حسین','اکبری','services'],['زهرا','رحیمی','services'],
  ['محمد','حسینی','services'],['سمیه','شریفی','services'],['مهدی','موسوی','services'],['رضا','مرادی','technician'],
  ['مهسا','جعفری','technician'],['میلاد','احمدی','technician'],['الهام','محمدی','technician'],['سحر','زارعی','support'],
  ['حامد','صادقی','support'],['هانیه','قنبری','support'],['پویا','عباسی','other'],['سارا','رستمی','other']
].map(([firstName,lastName,job],index)=>({
  id:'demo:shift-staff-'+(index+1),role:'staff',firstName,lastName,job,scope:String(1201+index),
  phone:'0900000'+String(1201+index),doctors:[],status:'active',sms:'',overrides:{}
}));

function readClinicUsers(){
  const data=JSON.parse(localStorage.getItem(clinicUserStore)??'{"users":[],"defaults":{},"audit":[]}');
  const defaults=Object.keys(clinicAccountProfiles).map(role=>({id:'role:'+role,role,...clinicAccountProfile(role),
    doctors:role==='office'?[clinicDemoDoctor]:[],status:'active',sms:'',overrides:{}}));
  defaults.push({id:'demo:doctor-hosseini',role:'doctor',firstName:'مهدی',lastName:'حسینی',phone:'09120001007',doctors:[],status:'active',sms:'',overrides:{}},
    {id:'demo:reception-mousavi',role:'reception',firstName:'زهرا',lastName:'موسوی',phone:'09120001008',doctors:[],status:'active',sms:'',overrides:{'رد نوبت':false}},
    {id:'demo:staff-ahmadi',role:'staff',firstName:'سمیرا',lastName:'احمدی',phone:'09120001009',doctors:[],status:'pending',sms:'failed',overrides:{}},
    {id:'demo:staff-heydari',role:'staff',firstName:'فاطمه',lastName:'حیدری',phone:'09120001010',scope:'1026',job:'nurse',doctors:[],status:'active',sms:'',overrides:{}});
  defaults.push(...clinicShiftDemoStaff);
  defaults.push(...readClinicPatients().map(patient=>({id:'patient:'+patient.code,role:'patient',firstName:patient.firstName,lastName:patient.lastName,
    phone:patient.phone,scope:patient.code,doctors:[],status:'active',sms:'',overrides:{}})));
  const jobs={'role:staff':'nurse','demo:staff-ahmadi':'services'};
  return {...data,users:[...defaults.filter(user=>!data.users.some(saved=>saved.id===user.id)),...data.users]
    .map(user=>user.role==='staff'&&!user.job&&jobs[user.id]?{...user,job:jobs[user.id]}:user)};

}

function saveClinicUsers(state,actor,user,action){
  state.audit.unshift({actor,subject:user,action,time:new Date().toISOString()});
  localStorage.setItem(clinicUserStore,JSON.stringify(state));
}

function mountClinicUsers(content,doctorMode=false){
  const esc=clinicUserEsc;
  const fa=value=>String(value).replace(/\d/g,digit=>'۰۱۲۳۴۵۶۷۸۹'[digit]);
  const mask=phone=>fa(phone.slice(0,4)+'•••'+phone.slice(-4));
  const actorId=doctorMode?(clinicDemoSession('doctor')?.id??clinicDemoDoctor):(clinicDemoSession('admin')?.id??'role:admin');
  let tab='users',roleView='reception',search='',filterRole='',filterStatus='';
  content.innerHTML='<div class="clinic-users"><header><h1 tabindex="-1">'+(doctorMode?'منشی‌های مطب':'کاربران و دسترسی‌ها')+'</h1><button type="button" class="solid" data-new>＋ '+(doctorMode?'تعریف منشی':'کاربر جدید')+'</button></header>'+
    (doctorMode?'':'<div class="clinic-user-tabs"><button type="button" data-tab="users">کاربران</button><button type="button" data-tab="roles">نقش‌ها</button><button type="button" data-tab="audit">سابقه تغییرات</button></div>')+
    '<p role="status" data-user-notice></p><div data-user-view></div></div><dialog class="doctor-dialog clinic-user-dialog" aria-labelledby="clinic-user-title"></dialog>';
  const dialog=content.querySelector('dialog'),view=content.querySelector('[data-user-view]');
  const notice=content.querySelector('[data-user-notice]');
  const selectRoles=selected=>Object.entries(clinicRoles).map(([key,[name]])=>'<option value="'+key+'"'+(key===selected?' selected':'')+'>'+name+'</option>').join('');
  const button=(label,action,id)=>'<button type="button" data-action="'+action+'" data-user="'+esc(id)+'">'+label+'</button>';
  const duplicate=(state,phone,id)=>state.users.some(user=>user.id!==id&&clinicUserPhone(user.phone)===phone);
  const scopeAllows=user=>!doctorMode||(user.role==='office'&&user.doctors.includes(actorId));
  const actor=state=>clinicUserName(state.users.find(user=>user.id===actorId));
  const save=(state,user,action)=>saveClinicUsers(state,actor(state),user,action);
  const canEdit=user=>!doctorMode||(scopeAllows(user)&&user.createdBy===actorId&&user.doctors.length===1);

  function table(){
    const normalized=clinicUserPhone(search);
    const users=readClinicUsers().users.filter(user=>scopeAllows(user)&&(!filterRole||user.role===filterRole)&&
      (!filterStatus||user.status===filterStatus)&&(!search||clinicUserName(user).includes(search)||(normalized&&user.phone.includes(normalized))));
    const dates=value=>new Intl.DateTimeFormat('fa-IR-u-ca-persian',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Tehran'}).format(new Date(value));
    if(tab==='audit'){
      view.innerHTML='<div class="clinic-account-card">'+(readClinicUsers().audit.map(row=>'<p><bdi>'+dates(row.time)+'</bdi> · '+esc(row.actor)+' · '+esc(row.action)+' · '+esc(row.subject)+'</p>').join('')||'<p>هنوز تغییری ثبت نشده است.</p>')+'</div>';
      return;
    }
    const result=view.querySelector('[data-user-results]');
    result.innerHTML='<table class="clinic-user-table"><thead><tr>'+['نام و نام خانوادگی','شماره ورود','نقش','وضعیت','عملیات'].map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+
      (users.length?users.map(user=>{
        const actions=canEdit(user)?button('ویرایش','edit',user.id)+(!doctorMode?button('تغییر شماره ورود','phone',user.id)+button('تعیین رمز جدید','reset',user.id):'')+
          (user.sms==='failed'?button('ارسال مجدد','retry',user.id):''):'';
        return '<tr><td data-label="نام"><strong>'+esc(clinicUserName(user))+'</strong></td><td data-label="شماره ورود"><bdi>'+mask(user.phone)+'</bdi></td>'+
          '<td data-label="نقش">'+clinicRoles[user.role][0]+(user.role==='staff'&&user.job?'<small>'+clinicStaffJobs[user.job]+'</small>':'')+'</td><td data-label="وضعیت"><span class="clinic-user-status" data-status="'+user.status+'">'+clinicUserStates[user.status]+'</span>'+
          (user.sms?'<small>'+({failed:'خطای ارسال پیامک آزمایشی',queued:'پیامک در صف آزمایشی'}[user.sms])+'</small>':'')+'</td>'+
          '<td data-label="عملیات"><div class="clinic-user-actions">'+actions+'</div></td></tr>';
      }).join('') :'<tr class="clinic-table-empty"><td colspan="5">کاربری برای نمایش وجود ندارد.</td></tr>')+'</tbody></table>';
  }

  function modal(title,body,submit){
    dialog.innerHTML='<header><h2 id="clinic-user-title">'+title+'</h2><button type="button" data-close class="reception-close" aria-label="بستن">×</button></header>'+body;
    if(!dialog.open)dialog.showModal();
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    if(submit)dialog.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      submit(event.target,event.target.querySelector('[role=alert]'));
    };
  }
  const alert='<p role="alert" class="doctor-error"></p>';
  const footer=label=>'<footer><button class="solid">'+label+'</button></footer>';
  const passwordInput=(name,label)=>'<label>'+label+'<input type="password" dir="ltr" autocomplete="new-password" name="'+name+'" minlength="8" maxlength="128" required></label>';
  const pwdKey=id=>'kheirkhah-v2-password:'+id;
  async function storeTemporary(id,password){
    const salt=Array.from(crypto.getRandomValues(new Uint8Array(16)));
    const hash=await clinicPasswordHash(password,salt);
    localStorage.setItem(pwdKey(id),JSON.stringify({salt,hash,temporary:true,expires:Date.now()+24*60*60*1000}));
  }
  const finish=text=>{dialog.close();render();notice.textContent=text;};

  function permissionRows(state,role,overrides,individual){
    return Object.entries(clinicRoles[role][1]).map(([group,keys])=>'<details open class="clinic-permission-group"><summary>'+group+'</summary>'+
      keys.map(key=>{
        const base=clinicRoleAllows(state,role,key),custom=Object.hasOwn(overrides,key);
        return '<div class="clinic-permission"><span>'+key+(individual?'<small data-custom'+(custom?'':' hidden')+'>اختصاصی</small>':'')+'</span>'+
          (individual?'<input type="checkbox" disabled aria-label="پیش‌فرض نقش برای '+key+'"'+(base?' checked':'')+'>':'')+
          '<input type="checkbox" data-permission="'+key+'" aria-label="'+key+'"'+((overrides[key]??base)?' checked':'')+'>'+
          (individual?'<button type="button" data-inherit="'+key+'"'+(custom?'':' hidden')+'>طبق نقش</button>':'')+'</div>';
      }).join('')+'</details>').join('');
  }

  function editPermissions(draft,existing){
    const state=readClinicUsers();
    modal('دسترسی‌های کاربر','<p class="clinic-user-context"><strong>'+esc(clinicUserName(draft))+'</strong><span>'+clinicRoles[draft.role][0]+'</span></p><form class="clinic-permission-form"><div class="clinic-permission-list">'+
      '<div class="clinic-permission-head"><span>دسترسی</span><span>پیش‌فرض نقش</span><span>دسترسی کاربر</span></div>'+
      permissionRows(state,draft.role,draft.overrides,true)+'</div>'+alert+'<footer><button type="button" data-previous>مرحله قبل</button>'+
      '<button type="button" data-defaults>بازگشت به پیش‌فرض نقش</button><button class="solid">'+(existing?'ذخیره دسترسی‌ها':'ایجاد کاربر و ارسال پیامک')+'</button></footer></form>',async(form,error)=>{
        const current=readClinicUsers();
        const saved=current.users.find(user=>user.id===draft.id);
        if(existing&&(!saved||!canEdit(saved))){error.textContent='ویرایش این حساب در دسترس نیست.';return;}
        const phone=saved?.phone??draft.phone;
        if(!existing&&duplicate(current,phone,draft.id)){error.textContent='شماره ورود تکراری است.';return;}
        const {password,...record}=draft;
        const user={...record,phone};
        if(existing){user.sms=saved.sms;user.revision=(saved.revision??0)+Number(saved.status!==user.status||saved.role!==user.role);}else{user.status='pending';user.sms='queued';}
        form.querySelector('button.solid').disabled=true;
        try{
          if(!existing)await storeTemporary(user.id,password);
          const fresh=readClinicUsers();
          if(!existing&&duplicate(fresh,phone,user.id))throw Error('این شماره قبلاً ثبت شده است.');
          fresh.users=existing?fresh.users.map(item=>item.id===user.id?user:item):[...fresh.users,user];
          save(fresh,clinicUserName(user),existing?'ویرایش حساب و دسترسی‌ها':'ایجاد حساب');
          finish(existing?'تغییرات حساب ذخیره شد.':'حساب ایجاد و پیامک در صف آزمایشی ثبت شد.');
        }catch(failure){
          if(!existing)localStorage.removeItem(pwdKey(user.id));
          error.textContent=failure.message==='این شماره قبلاً ثبت شده است.'?failure.message:'ذخیره حساب انجام نشد.';
          form.querySelector('button.solid').disabled=false;
        }
      });
    dialog.querySelector('[data-previous]').onclick=()=>editIdentity(draft,existing);
    dialog.querySelector('[data-defaults]').onclick=()=>{draft.overrides={};editPermissions(draft,existing);};
    for(const input of dialog.querySelectorAll('[data-permission]'))input.onchange=()=>{
      draft.overrides[input.dataset.permission]=input.checked;
      const row=input.closest('.clinic-permission');
      row.querySelector('[data-custom]').hidden=false;
      row.querySelector('[data-inherit]').hidden=false;
    };
    for(const control of dialog.querySelectorAll('[data-inherit]'))control.onclick=()=>{
      delete draft.overrides[control.dataset.inherit];
      editPermissions(draft,existing);
    };
  }

  function editIdentity(user,existing=false){
    const state=readClinicUsers();
    const doctors=state.users.filter(row=>row.role==='doctor'&&row.status!=='inactive'&&(!doctorMode||row.id===actorId));
    modal(existing?'ویرایش حساب کاربر':doctorMode?'تعریف منشی':'تعریف کاربر','<form class="clinic-account-form"><div class="clinic-user-fields">'+
      '<label>نام<input name="firstName" required maxlength="60" value="'+esc(user.firstName)+'"></label>'+
      '<label>نام خانوادگی<input name="lastName" required maxlength="80" value="'+esc(user.lastName)+'"></label>'+
      '<label>شماره همراه | نام کاربری<input type="tel" dir="ltr" name="phone" required maxlength="24" value="'+esc(existing?mask(user.phone):user.phone)+'"'+(existing?' readonly':'')+'></label>'+
      (doctorMode?'<label>نقش<input readonly value="منشی مطب"></label>':'<label>نقش<select name="role">'+selectRoles(user.role)+'</select></label>')+
      (existing&&!doctorMode?'<label>وضعیت حساب<select name="status">'+Object.entries(clinicUserStates).map(([key,label])=>'<option value="'+key+'"'+(key===user.status?' selected':'')+'>'+label+'</option>').join('')+'</select></label>':'')+
      (existing?'':passwordInput('initial','رمز اولیه موقت'))+'</div>'+
      '<fieldset data-doctors><legend>پزشکان مرتبط</legend>'+doctors.map(row=>'<label class="clinic-doctor-check"><input type="checkbox" name="doctors" value="'+esc(row.id)+'"'+(user.doctors.includes(row.id)?' checked':'')+(doctorMode?' disabled':'')+'>'+esc(clinicUserName(row))+'</label>').join('')+'</fieldset>'+
      '<label data-job>سمت پرسنل<select name="job"><option value="">انتخاب سمت</option>'+Object.entries(clinicStaffJobs)
        .map(([key,label])=>'<option value="'+key+'"'+(key===user.job?' selected':'')+'>'+label+'</option>').join('')+'</select></label>'+
      '<label data-scope>شناسه پرونده یا پرسنلی<input name="scope" value="'+esc(user.scope)+'" maxlength="60"></label>'+
      alert+footer('ادامه به دسترسی‌ها')+'</form>',(form,error)=>{
        const data=new FormData(form);
        const firstName=data.get('firstName').trim(),lastName=data.get('lastName').trim(),role=doctorMode?'office':data.get('role');
        const phone=existing?user.phone:clinicUserPhone(data.get('phone'));
        if(!firstName||!lastName||!/^09\d{9}$/.test(phone)){error.textContent='نام، نام خانوادگی و شماره همراه معتبر وارد کنید.';return;}
        if(!existing&&duplicate(readClinicUsers(),phone,user.id)){error.textContent='این شماره ورود قبلاً ثبت شده است.';return;}
        const job=role==='staff'?data.get('job'):'';
        if(role==='staff'&&!Object.hasOwn(clinicStaffJobs,job)){error.textContent='سمت پرسنل را انتخاب کنید.';return;}
        const selected=role==='office'?(doctorMode?[actorId]:data.getAll('doctors')):[];
        if(role==='office'&&!selected.length){error.textContent='حداقل یک پزشک مرتبط انتخاب کنید.';return;}
        editPermissions({...user,firstName,lastName,phone,role,doctors:selected,status:data.get('status')??user.status,
          job,scope:['patient','staff'].includes(role)?data.get('scope').trim():'',overrides:role===user.role?{...user.overrides}:{},
          password:existing?undefined:data.get('initial')},existing);
      });
    const form=dialog.querySelector('form');
    if(!existing&&user.password)form.elements.initial.value=user.password;
    const sync=()=>{
      const role=doctorMode?'office':form.elements.role.value;
      form.querySelector('[data-doctors]').hidden=role!=='office';
      form.querySelector('[data-job]').hidden=role!=='staff';
      form.elements.job.required=role==='staff';
      form.querySelector('[data-scope]').hidden=!['patient','staff'].includes(role);
    };
    if(!doctorMode)form.elements.role.onchange=sync;
    sync();
  }

  function changePhone(user){
    modal('تغییر شماره ورود','<p class="clinic-user-context">'+esc(clinicUserName(user))+' · <bdi>'+mask(user.phone)+'</bdi></p>'+
      '<form class="clinic-account-form"><label>شماره جدید<input name="phone" type="tel" dir="ltr" maxlength="24" required></label>'+
      '<label class="clinic-doctor-check"><input name="verified" type="checkbox" required>تأیید مالکیت شماره در سناریوی تست</label>'+
      alert+footer('ذخیره شماره جدید')+'</form>',(form,error)=>{
        const state=readClinicUsers(),record=state.users.find(row=>row.id===user.id);
        const phone=clinicUserPhone(form.elements.phone.value);
        if(!/^09\d{9}$/.test(phone)||duplicate(state,phone,user.id)||!form.elements.verified.checked){
          error.textContent='شماره معتبر، یکتا و تأییدشده وارد کنید.';return;
        }
        record.phone=phone;
        record.revision=(record.revision??0)+1;
        if(record.id.startsWith('patient:')){
          const code=record.id.slice(8);
          localStorage.setItem(clinicPatientKey,JSON.stringify(readClinicPatients().map(row=>row.code===code?{...row,phone}:row)));
        }else if(record.id.startsWith('role:')){
          const overrides=JSON.parse(localStorage.getItem(clinicAccountPhones)??'{}');
          overrides[record.id.slice(5)]=phone;
          localStorage.setItem(clinicAccountPhones,JSON.stringify(overrides));
        }
        save(state,clinicUserName(record),'تغییر شماره ورود');
        finish('شماره ورود جدید ذخیره شد.');
      });
  }

  function resetPassword(user,retry=false){
    modal(retry?'ارسال مجدد پیامک':'تعیین رمز جدید','<p class="clinic-user-context">'+esc(clinicUserName(user))+' · <bdi>'+mask(user.phone)+'</bdi></p>'+
      '<form class="clinic-account-form"><p>کاربر در ورود بعدی رمز خودش را تعیین می‌کند.</p>'+
      passwordInput('next','رمز موقت جدید')+passwordInput('confirm','تکرار رمز موقت')+alert+footer(retry?'ثبت ارسال مجدد':'تعیین رمز جدید')+'</form>',
      async(form,error)=>{
        if(form.elements.next.value!==form.elements.confirm.value){error.textContent='رمز جدید و تکرار آن یکسان نیستند.';return;}
        const button=form.querySelector('button.solid');
        button.disabled=true;
        try{
          const key=user.id.startsWith('role:')?user.id.slice(5):user.id;
          await storeTemporary(key,form.elements.next.value);
          const state=readClinicUsers(),record=state.users.find(row=>row.id===user.id);
          record.sms='queued';
          record.revision=(record.revision??0)+1;
          save(state,clinicUserName(record),retry?'ارسال مجدد پیامک آزمایشی':'تعیین رمز موقت');
          finish('رمز موقت ذخیره شد و پیامک در صف آزمایشی ثبت شد.');
        }catch{error.textContent='ذخیره رمز موقت انجام نشد.';button.disabled=false;}
      });
  }

  function renderRoles(){
    const state=readClinicUsers();
    view.innerHTML='<div class="clinic-role-layout"><div class="clinic-role-list">'+Object.entries(clinicRoles).map(([key,[name]])=>
      '<button type="button" data-role="'+key+'" aria-pressed="'+(key===roleView)+'">'+name+'</button>').join('')+'</div>'+
      '<section class="clinic-account-card"><h2>'+clinicRoles[roleView][0]+'</h2>'+
      (roleView==='admin'&&clinicShiftCanEdit('تعریف گروه شیفت')?'<p><a href="#admin/shifts">مدیریت و تعریف گروه‌های شیفت</a></p>':'')+
      '<form>'+permissionRows(state,roleView,{},false)+
      '<footer><button class="solid">مرور تغییرات</button></footer></form></section></div>';
    for(const button of view.querySelectorAll('[data-role]'))button.onclick=()=>{roleView=button.dataset.role;renderRoles();};
    view.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      const role=roleView;
      const values=Object.fromEntries([...event.target.querySelectorAll('[data-permission]')].map(input=>[input.dataset.permission,input.checked]));
      const changes=clinicPermissionKeys(role).filter(key=>values[key]!==clinicRoleAllows(state,role,key));
      if(!changes.length){notice.textContent='پیش‌فرض‌ها تغییری نکرده‌اند.';return;}
      const affected=state.users.filter(user=>user.role===role&&changes.some(key=>!Object.hasOwn(user.overrides,key)));
      modal('تأیید تغییر پیش‌فرض نقش','<form><p>'+fa(affected.length)+' کاربر از تغییر پیش‌فرض تأثیر می‌گیرند.</p><ul>'+
        changes.map(key=>'<li>'+key+' · '+(values[key]?'فعال':'غیرفعال')+'</li>').join('')+'</ul>'+alert+footer('ذخیره پیش‌فرض نقش')+'</form>',()=>{
          const latest=readClinicUsers();
          latest.defaults[role]={...latest.defaults[role],...Object.fromEntries(changes.map(key=>[key,values[key]]))};
          save(latest,clinicRoles[role][0],'تغییر پیش‌فرض مجوزها');
          finish('پیش‌فرض نقش به‌روزرسانی شد.');
        });
    };
  }

  function render(){
    for(const control of content.querySelectorAll('[data-tab]'))control.setAttribute('aria-pressed',String(control.dataset.tab===tab));
    content.querySelector('[data-new]').hidden=tab!=='users';
    if(tab==='roles'){renderRoles();return;}
    if(tab==='audit'){table();return;}
    view.innerHTML='<div class="clinic-user-filters clinic-account-form"><label>جست‌وجو<input type="search" data-search placeholder="نام یا شماره همراه"></label>'+
      (doctorMode?'':'<label>نقش<select data-filter-role><option value="">همه نقش‌ها</option>'+selectRoles(filterRole)+'</select></label>')+
      '<label>وضعیت<select data-filter-status><option value="">همه وضعیت‌ها</option>'+Object.entries(clinicUserStates).map(([key,label])=>
      '<option value="'+key+'"'+(key===filterStatus?' selected':'')+'>'+label+'</option>').join('')+'</select></label></div><div data-user-results></div>';
    const input=view.querySelector('[data-search]');
    input.value=search;
    input.oninput=()=>{search=input.value.trim();table();};
    const roleFilter=view.querySelector('[data-filter-role]');
    if(roleFilter)roleFilter.onchange=()=>{filterRole=roleFilter.value;table();};
    const statusFilter=view.querySelector('[data-filter-status]');
    statusFilter.onchange=()=>{filterStatus=statusFilter.value;table();};
    table();
  }
  content.querySelector('[data-new]').onclick=()=>editIdentity({id:crypto.randomUUID(),role:doctorMode?'office':'reception',phone:'',
    doctors:doctorMode?[actorId]:[],createdBy:actorId,overrides:{}});
  for(const control of content.querySelectorAll('[data-tab]'))control.onclick=()=>{tab=control.dataset.tab;notice.textContent='';render();};
  view.addEventListener('click',event=>{
    const action=event.target.closest('[data-action]');
    if(!action)return;
    const user=readClinicUsers().users.find(row=>row.id===action.dataset.user);
    if(!user||!canEdit(user))return;
    if(action.dataset.action==='edit')editIdentity(user,true);
    if(action.dataset.action==='phone'&&!doctorMode)changePhone(user);
    if(action.dataset.action==='reset'&&!doctorMode)resetPassword(user);
    if(action.dataset.action==='retry'&&user.sms==='failed')resetPassword(user,true);
  });
  render();
}

function clinicDemoSession(role){
  const session=JSON.parse(sessionStorage.getItem(clinicSessionKey)??'null');
  return session?readClinicUsers().users.find(user=>user.id===session.id&&user.role===role&&user.status==='active'&&(user.revision??0)===session.revision):undefined;
}

function mountClinicDemoLogin(content){
  content.innerHTML='<div class="clinic-account-page"><a class="back" href="#">بازگشت به پنل‌ها</a><h1>ورود آزمایشی</h1>'+
    '<form class="clinic-account-card clinic-account-form"><label>نام کاربری ورود<input name="phone" type="tel" dir="ltr" required autocomplete="username"></label>'+
    '<label>رمز عبور<input name="password" type="password" dir="ltr" required autocomplete="current-password"></label>'+
    '<p role="status"></p><button class="solid">ورود</button></form></div>';
  const form=content.querySelector('form');
  const status=form.querySelector('[role=status]');
  form.onsubmit=async event=>{
    event.preventDefault();
    const state=readClinicUsers();
    const user=state.users.find(row=>clinicUserPhone(row.phone)===clinicUserPhone(form.elements.phone.value)&&row.status!=='inactive');
    const key=user?.id.startsWith('role:')?user.id.slice(5):user?.id;
    const saved=key?localStorage.getItem('kheirkhah-v2-password:'+key):null;
    const password=form.elements.password.value;
    const button=form.querySelector('button');
    button.disabled=true;
    try{
      const credential=saved&&JSON.parse(saved);
      if(!credential||(credential.expires&&Date.now()>credential.expires)||await clinicPasswordHash(password,credential.salt)!==credential.hash){
        status.textContent='شماره ورود یا رمز معتبر نیست.';return;
      }
      const enter=()=>{
        sessionStorage.setItem(clinicSessionKey,JSON.stringify({id:user.id,revision:user.revision??0}));
        if(user.role==='patient'&&user.scope)sessionStorage.setItem('kheirkhah-v2-active-patient-code',user.scope);
        location.hash=user.role==='admin'?'admin/account':user.role;
      };
      if(credential.temporary){
        const section=document.createElement('section');
        section.className='clinic-account-card';
        form.replaceWith(section);
        mountClinicPassword(section,key,()=>{
          const latest=readClinicUsers(),record=latest.users.find(row=>row.id===user.id);
          if(!record||record.status==='inactive'||record.phone!==user.phone){location.hash='';return;}
          if(record.status==='pending'){
            record.status='active';
            saveClinicUsers(latest,clinicUserName(record),clinicUserName(record),'فعال‌سازی حساب');
          }
          enter();
        },password);
      }else if(user.status==='active')enter();
      else status.textContent='حساب در انتظار فعال‌سازی است.';
    }catch{status.textContent='ورود آزمایشی انجام نشد.';}
    finally{button.disabled=false;}
  };
}
