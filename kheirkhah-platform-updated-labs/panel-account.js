const clinicAccountProfiles={
  doctor:['پزشک','امیرعلی','تبرایی','09120001001'],
  office:['منشی مطب','آوا','یوسفی','09120001002'],
  reception:['پذیرش','نگار','رضایی','09120001003'],
  accounting:['حسابداری','رضا','مرادی','09120001004'],
  staff:['پرسنل','سارا','محمدی','09120001005'],
  admin:['ادمین','علی','رضایی','09120001006']
};
const clinicAccountPhones='kheirkhah-v2-account-phones';
const clinicAccountEsc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);

function clinicAccountProfile(role){
  const [title,firstName,lastName,phone]=clinicAccountProfiles[role];
  const overrides=JSON.parse(localStorage.getItem(clinicAccountPhones)??'{}');
  return {title,firstName,lastName,phone:overrides[role]??phone};
}

function clinicPasswordButton(id,onSaved,verifiedPassword){
  const form=document.createElement('form');
  const key='kheirkhah-v2-password:'+id;
  const firstLogin=verifiedPassword!==undefined;
  const hasPassword=localStorage.getItem(key)!==null;
  const field=(name,label,autocomplete)=>'<label>'+label+'<input name="'+name+'" type="password" dir="ltr" autocomplete="'+autocomplete+'" maxlength="128" required></label>';
  form.className='clinic-account-form';
  form.innerHTML='<h3>'+(firstLogin?'تعیین رمز در اولین ورود':'تغییر رمز عبور')+'</h3>'+
    (firstLogin?'':hasPassword?field('current','رمز فعلی','current-password'):'<p>برای حساب آزمایشی، رمز اولیه را تعیین کنید.</p>')+
    field('next','رمز جدید','new-password')+field('confirm','تکرار رمز جدید','new-password')+
    '<p role="status"></p><button class="solid">ذخیره رمز عبور</button>';
  form.onsubmit=async event=>{
    event.preventDefault();
    const status=form.querySelector('[role=status]');
    const button=form.querySelector('button');
    const {current=verifiedPassword,next,confirm}=Object.fromEntries(new FormData(form));
    if(next.length<8){status.textContent='رمز جدید باید دست‌کم ۸ نویسه باشد.';return;}
    if(next!==confirm){status.textContent='رمز جدید و تکرار آن یکسان نیستند.';return;}
    if(current===next){status.textContent='رمز جدید باید با رمز فعلی متفاوت باشد.';return;}
    const stored=localStorage.getItem(key);
    if(Boolean(stored)!==hasPassword){status.textContent='فرم را دوباره باز کنید.';return;}
    button.disabled=true;
    try {
      if(stored){
        const {salt,hash,expires}=JSON.parse(stored);
        if(expires&&Date.now()>expires){status.textContent='اعتبار رمز موقت پایان یافته است.';return;}
        if(await clinicPasswordHash(current,salt)!==hash){status.textContent='رمز فعلی درست نیست.';return;}
      }
      const salt=Array.from(crypto.getRandomValues(new Uint8Array(16)));
      const hash=await clinicPasswordHash(next,salt);
      if(localStorage.getItem(key)!==stored){status.textContent='رمز حساب تغییر کرده است. فرم را دوباره باز کنید.';return;}
      localStorage.setItem(key,JSON.stringify({salt,hash}));
      if(onSaved){form.reset();onSaved();return;}
      form.replaceWith(clinicPasswordButton(id));
      form.reset();
      const confirmation=document.createElement('p');
      confirmation.setAttribute('role','status');
      confirmation.textContent='رمز حساب آزمایشی ذخیره شد.';
      const section=document.querySelector('[data-clinic-password-status]');
      if(section)section.replaceChildren(confirmation);
    } catch {status.textContent='ذخیره رمز انجام نشد. دوباره تلاش کنید.';}
    finally {button.disabled=false;}
  };
  return form;
}

function mountClinicPassword(container,id,onSaved,verifiedPassword){
  const status=document.createElement('div');
  status.dataset.clinicPasswordStatus='';
  container.append(clinicPasswordButton(id,onSaved,verifiedPassword),status);
}

function bindClinicPanelAccount(root,role){
  const nav=root.querySelector('.reception-nav');
  if(!nav)return;
  const link=document.createElement('a');
  link.href='#'+role+'/account';
  link.innerHTML='<span>حساب کاربری</span>';
  if(role==='doctor')nav.insertAdjacentHTML('beforeend','<a href="#doctor/secretaries"><span>منشی‌های مطب</span></a>');
  nav.append(link);
  if(location.hash===link.hash){
    nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
    link.setAttribute('aria-current','page');
    const content=root.querySelector('.office-main,.doctor-content,.staff-main');
    if(content)mountClinicProfile(content,role);
  }
}

function mountClinicProfile(content,role){
  const session=clinicDemoSession(role);
  const profile=session?{...session,title:clinicRoles[role][0]}:clinicAccountProfile(role);
  content.innerHTML='<div class="clinic-account-page"><h1 tabindex="-1">حساب کاربری</h1><section class="clinic-account-card"><h2>اطلاعات حساب</h2>'+
    '<dl>'+[['نام',clinicAccountEsc(profile.firstName)],['نام خانوادگی',clinicAccountEsc(profile.lastName)],['نقش',profile.title],['نام کاربری ورود','<bdi>'+clinicAccountEsc(profile.phone)+'</bdi>']].map(([label,value])=>
      '<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('')+'</dl><p>تغییر شماره همراه از طریق ادمین انجام می‌شود.</p></section>'+
    '<section class="clinic-account-card" data-password></section></div>';
  mountClinicPassword(content.querySelector('[data-password]'),session&&!session.id.startsWith('role:')?session.id:role);
}

async function clinicPasswordHash(password,salt){
      const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
      const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new Uint8Array(salt),iterations:600000},material,256);
      return Array.from(new Uint8Array(bits)).map(byte=>byte.toString(16).padStart(2,'0')).join('');
}
