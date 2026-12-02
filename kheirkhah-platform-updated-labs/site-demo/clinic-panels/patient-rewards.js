const patientRewardsTitle='جشنواره‌ها و امتیازها';
const patientRewardsOffers=[
  {id:'visit',title:'تخفیف ویزیت پیگیری',amount:100000,cost:200},
  {id:'lab',title:'تخفیف خدمات آزمایشگاه',amount:150000,cost:400},
  {id:'dressing',title:'تخفیف نمونهٔ خدمات پانسمان',amount:75000,cost:150},
  {id:'checkup',title:'تخفیف نمونهٔ بررسی دوره‌ای',amount:125000,cost:260},
  {id:'consult',title:'تخفیف نمونهٔ مشاوره',amount:175000,cost:450},
];
const patientRewardsCampaign={id:'digital',title:'جشنواره همراه دیجیتال',points:60};

function mountPatientRewards(view,dashboardState){
  const code=sessionStorage.getItem('kheirkhah-v2-active-patient-code')||clinicDemoPatientCode;
  const storageKey='kheirkhah-v2-rewards:'+code;
  const number=new Intl.NumberFormat('fa-IR');
  const fa=value=>number.format(value);
  const money=value=>fa(value)+' تومان';
  const earned=[
    {title:'امتیاز آغاز عضویت',points:code===clinicDemoPatientCode?320:100},
  ];
  let hasAppointment=false;
  try {hasAppointment=readPatientRequests().some(row=>row.patientCode===code&&row.appointment);} catch {}
  const hasSurvey=code===clinicDemoPatientCode&&Boolean(dashboardState.survey?.answers);
  if(hasSurvey)earned.push({title:'تکمیل نظرسنجی تجربه بیمار',points:80});
  if(hasAppointment)earned.push({title:'نوبت تأییدشده از پنل بیمار',points:50});

  function read(){
    try {
      const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');
      return {joined:Boolean(saved.joined),vouchers:Array.isArray(saved.vouchers)?saved.vouchers:[]};
    } catch {return {joined:false,vouchers:[]};}
  }

  function balance(state){
    const spent=state.vouchers.reduce((total,voucher)=>total+voucher.cost,0);
    return earned.reduce((total,item)=>total+item.points,0)+(state.joined?patientRewardsCampaign.points:0)-spent;
  }

  function render(){
    const state=read();
    const available=balance(state);
    const activity=[
      ...state.vouchers.slice().reverse().map(item=>({title:item.title,points:-item.cost})),
      ...(state.joined?[{title:patientRewardsCampaign.title,points:patientRewardsCampaign.points}]:[]),
      ...earned.slice().reverse(),
    ];
    content.innerHTML=`
      <section class="rewards-balance" aria-label="موجودی امتیاز">
        <div><p>موجودی قابل استفاده</p><strong>${fa(available)}</strong> <span>امتیاز</span></div>
        <button type="button" data-reward-action="offers">مشاهده تخفیف‌ها</button>
      </section>
      <p class="rewards-demo">امتیازها، جشنواره و کدهای تخفیف این صفحه آزمایشی‌اند.</p>
      <section class="rewards-section">
        <h2>جشنواره فعال</h2>
        <article class="rewards-campaign">
          <div><h3>${patientRewardsCampaign.title}</h3><p>با ثبت‌نام در جشنواره، ${fa(patientRewardsCampaign.points)} امتیاز هدیه بگیرید.</p></div>
          <button type="button" data-reward-action="join" ${state.joined?'disabled':''}>${state.joined?'شرکت کرده‌اید':'شرکت در جشنواره'}</button>
        </article>
      </section>
      <section class="rewards-section" id="patient-reward-offers" tabindex="-1">
        <h2>تبدیل امتیاز به تخفیف</h2>
        <div class="rewards-offers">${patientRewardsOffers.map(offer=>{
          const voucher=state.vouchers.find(item=>item.id===offer.id);
          return `<article class="rewards-offer"><h3>${offer.title}</h3>
            <strong>${money(offer.amount)}</strong><p>${fa(offer.cost)} امتیاز</p>
            ${voucher?`<p>کد تخفیف <bdi class="rewards-code">${officeEsc(voucher.code)}</bdi></p>`:
              `<button type="button" data-reward-action="${offer.id}" ${available<offer.cost?'disabled':''}>${available<offer.cost?'امتیاز کافی نیست':'دریافت کد تخفیف'}</button>`}
          </article>`;
        }).join('')}</div>
      </section>
      <section class="rewards-section">
        <h2>راه‌های کسب امتیاز</h2>
        <ul class="rewards-list">
          ${code===clinicDemoPatientCode?`<li><a href="#patient">تکمیل نظرسنجی تجربه بیمار</a><strong>${hasSurvey?'دریافت شد':fa(80)+' امتیاز'}</strong></li>`:''}
          <li><a href="#patient-appointments">نوبت تأییدشده از پنل بیمار</a><strong>${hasAppointment?'دریافت شد':fa(50)+' امتیاز'}</strong></li>
        </ul>
      </section>
      <section class="rewards-section">
        <h2>تاریخچه امتیاز</h2>
        <ul class="rewards-list">${activity.map(item=>`<li><span>${item.title}</span><strong class="${item.points<0?'spent':''}"><bdi>${item.points>0?'+':'−'}${fa(Math.abs(item.points))}</bdi> امتیاز</strong></li>`).join('')}</ul>
      </section>`;
  }

  const content=document.createElement('div');
  const notice=document.createElement('p');
  notice.className='rewards-notice';
  notice.setAttribute('role','status');
  view.replaceChildren(notice,content);
  render();
  view.addEventListener('click',event=>{
    const button=event.target.closest('[data-reward-action]');
    if(!button)return;
    const action=button.dataset.rewardAction;
    if(action==='offers'){
      const offers=content.querySelector('#patient-reward-offers');
      offers.focus({preventScroll:true});
      offers.scrollIntoView({block:'start'});
      return;
    }
    const state=read();
    let message;
    if(action==='join'){
      if(state.joined)return;
      state.joined=true;
      message='عضویت در جشنواره ثبت شد و '+fa(patientRewardsCampaign.points)+' امتیاز اضافه شد.';
    } else {
      const offer=patientRewardsOffers.find(item=>item.id===action);
      if(!offer||state.vouchers.some(item=>item.id===action)||balance(state)<offer.cost)return;
      const suffix=Array.from(crypto.getRandomValues(new Uint8Array(4)),byte=>byte.toString(16).padStart(2,'0')).join('').toUpperCase();
      state.vouchers.push({...offer,code:'KH-'+suffix});
      message='کد تخفیف صادر شد و '+fa(offer.cost)+' امتیاز از موجودی کم شد.';
    }
    try {
      localStorage.setItem(storageKey,JSON.stringify(state));
    } catch {
      notice.textContent='ثبت تغییر در مرورگر ممکن نبود. دوباره تلاش کنید.';
      notice.focus();
      return;
    }
    render();
    notice.textContent=message;
    notice.focus();
  });
  notice.tabIndex=-1;
}
