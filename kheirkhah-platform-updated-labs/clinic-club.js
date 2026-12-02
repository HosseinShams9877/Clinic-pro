const clubKey='kheirkhah-club-v1';
const clubTypes=['دعوت به نظرسنجی','اطلاع‌رسانی','دعوت به رویداد','تبریک و مناسبت','معرفی مزیت','پیام دلخواه'];
const clubServices={'visit':'مشاوره تخصصی','lab':'خدمات آزمایشگاه','followup':'ویزیت پیگیری'};
const clubStatus={draft:'پیش‌نویس',scheduled:'زمان‌بندی‌شده',sent:'ارسال‌شده',failed:'ارسال ناموفق',cancelled:'لغوشده'};
const clubEsc=clinicAccountEsc;
const clubToday=()=>clinicThreadDay(new Date());
const clubRead=()=>{
  const state=JSON.parse(localStorage.getItem(clubKey)??'null')??{campaigns:[],groups:[],payments:[],earn:[],spend:[],ledger:[]};
  state.participation??=[];
  const firstSeed=!state.storyboardSeed;
  if(firstSeed){
  const patient='patient:KH-DEMO001',date=clubToday(),from=clinicShiftAdd(date,-5),to=clinicShiftAdd(date,90);
  const campaign={type:'0',channel:'panel',method:'now',title:'جشنواره نوبهار',message:'با تکمیل نظرسنجی تجربه بیمار، ۵۰ امتیاز دریافت کنید.',
    manual:[patient],points:{action:'survey',amount:50,days:90},
    discount:{code:'NOBAHAR',mode:'shared',type:'percent',value:10,cap:200000,service:'visit',from,to,perPatient:1,capacity:100}};
  state.campaigns.push({...campaign,id:'demo-nobahar-draft',title:'نوبهار · نمونه ساخت کمپین',status:'draft',previewStep:2,
    discount:{...campaign.discount,code:'NOBAHAR-DEMO'}},
    {...campaign,id:'demo-nobahar',status:'sent',recipients:[patient],results:[{id:patient,status:'sent',code:'NOBAHAR'}],deliveredAt:new Date().toISOString()});
  state.groups.push({id:'demo-club-members',title:'اعضای نمونه باشگاه',method:'manual',ids:[patient]});
  if(!state.ledger.some(row=>row.patient===patient))state.ledger.push(
    {id:'demo-membership',patient,kind:'earn',amount:250,remaining:250,date:from,until:to},
    {id:'demo-survey-points',patient,kind:'earn',title:'تکمیل نظرسنجی',amount:50,remaining:50,date:from,until:clinicShiftAdd(date,20)});
  state.storyboardSeed=true;
  }
  if(state.festivalSeed)return state;
  const patient='patient:KH-DEMO001',from=clubToday(),to=clinicShiftAdd(from,30);
  const base={channel:'panel',method:'now',status:'sent',recipients:[patient],manual:[patient],deliveredAt:new Date().toISOString(),festivalUntil:to};
  const survey=state.campaigns.find(row=>row.id==='demo-nobahar');
  if(survey){
    survey.title='تکمیل نظرسنجی مراجعه';
    survey.message='با پاسخ به چند سؤال کوتاه به بهبود خدمات ما کمک کنید.';
    survey.festivalAction='survey';
    if(firstSeed){delete survey.discount;survey.results[0].code='';}
  }
  state.campaigns.push(
    {...base,id:'demo-education',type:'2',festivalAction:'education',title:'شرکت در برنامه آموزشی',
      event:'آشنایی با مراحل مراجعه',eventDate:to,eventTime:'10:00',
      message:'در برنامه آموزشی کوتاه مرکز شرکت کنید و از تخفیف خدمات منتخب بهره‌مند شوید.',
      results:[{id:patient,status:'sent',code:''}],
      discount:{code:'KH10',mode:'shared',type:'percent',value:10,cap:200000,service:'visit',from,to:clinicShiftAdd(to,30),perPatient:1,capacity:100}},
    {...base,id:'demo-welcome',type:'4',festivalAction:'membership',title:'فعال‌سازی عضویت باشگاه',
      message:'با فعال‌سازی عضویت، امتیاز خوش‌آمدگویی بگیرید.',
      results:[{id:patient,status:'sent',code:''}],points:{action:'membership',amount:30,days:90}}
  );
  state.festivalSeed=true;
  clubSave(state);
  return state;
};
const clubSave=state=>localStorage.setItem(clubKey,JSON.stringify(state));
const clubDefaults={earn:{amount:50,days:90},spend:{unit:100,value:50000,min:100,cap:20,stack:false,service:''}};
const clubRule=(state,key)=>state[key].filter(rule=>rule.from<=clubToday()).sort((a,b)=>a.from.localeCompare(b.from)).at(-1)??clubDefaults[key];
const clubPatients=()=>readClinicUsers().users.filter(user=>user.role==='patient');
const clubAllowed=(permission)=>{
  const state=readClinicUsers(),id=clinicThreadActor('admin');
  const user=state.users.find(user=>user.id===id&&user.status==='active'&&user.role==='admin');
  return Boolean(user&&clinicUserAllows(state,user,permission));
};
const clubDate=date=>date?officeDate.format(new Date(date+'T12:00:00Z')):'—';
const clubMoney=value=>clinicNumber(value)+' تومان';
const clubOption=(value,label,current)=>'<option value="'+clubEsc(value)+'"'+(value===current?' selected':'')+'>'+clubEsc(label)+'</option>';
const clubField=(name,label,value='',attrs='')=>'<label>'+label+'<input name="'+name+'" value="'+clubEsc(value)+'" '+attrs+'></label>';
const clubSelect=(name,label,options,value)=>'<label>'+label+'<select name="'+name+'">'+Object.entries(options).map(([k,v])=>clubOption(k,v,value)).join('')+'</select></label>';
const clubLedger=(state,id)=>state.ledger.filter(row=>row.patient===id);
const clubLots=(state,id)=>clubLedger(state,id).filter(row=>row.kind==='earn'&&row.until>=clubToday()&&row.remaining>0).sort((a,b)=>a.until.localeCompare(b.until));
const clubBalance=(state,id)=>clubLots(state,id).reduce((sum,row)=>sum+row.remaining,0);

function clubDeliver(state,campaign){
  const users=clubPatients();
  campaign.results=campaign.recipients.map(id=>{
    const user=users.find(user=>user.id===id);
    const status=!user||user.status!=='active'||user[campaign.channel==='sms'?'smsConsent':'panelConsent']===false?'skipped':
      campaign.channel==='sms'?'failed':'sent';
    const code=status==='sent'&&campaign.discount&&clubFestivalAction(campaign)==='offer'?(campaign.discount.mode==='unique'?
      campaign.discount.code+'-'+crypto.randomUUID().slice(0,8).toUpperCase():campaign.discount.code):'';
    return {id,status,code,reason:status==='failed'?'درگاه پیامک در محیط تست متصل نیست':status==='skipped'?'حساب یا رضایت دریافت پیام معتبر نیست':''};
  });
  campaign.status=campaign.results.some(row=>row.status==='sent')?'sent':'failed';
  campaign.deliveredAt=new Date().toISOString();
}
function clubRefresh(state){
  let changed=false;
  for(const campaign of state.campaigns){
    if(campaign.status==='scheduled'&&Date.parse(campaign.schedule+'+03:30')<=Date.now()){
      clubDeliver(state,campaign);
      changed=true;
    }
  }
  if(changed)clubSave(state);
  return state;
}
function clubMessages(patient){
  return clubRefresh(clubRead()).campaigns.filter(c=>c.results?.some(r=>r.id===patient&&r.status==='sent'));
}
const clubFestivalAction=campaign=>campaign.festivalAction??(campaign.type==='0'?'survey':'offer');
const clubParticipation=(state,campaign,patient)=>state.participation.find(row=>row.campaign===campaign.id&&row.patient===patient);
const clubFestivalEnded=campaign=>Boolean(campaign.festivalUntil&&campaign.festivalUntil<clubToday());

function clubCompleteFestival(state,campaign,patient,action,details={}){
  const result=campaign?.results?.find(row=>row.id===patient&&row.status==='sent');
  if(!result||clubFestivalAction(campaign)!==action||clubFestivalEnded(campaign))throw Error('امکان تکمیل این جشنواره وجود ندارد.');
  const progress=clubParticipation(state,campaign,patient);
  if(progress?.status==='completed')return progress.points;
  if(action==='education'&&progress?.status!=='started')throw Error('ابتدا برنامه آموزشی را شروع کنید.');
  const date=clubToday();
  const alreadyEarned=['survey','membership'].includes(action)&&state.ledger.some(row=>row.patient===patient&&row.action===action);
  const points=alreadyEarned?0:campaign.points?.amount??0;
  if(points)state.ledger.push({id:crypto.randomUUID(),patient,kind:'earn',action,campaign:campaign.id,title:campaign.title,
    amount:points,remaining:points,date,until:clinicShiftAdd(date,campaign.points.days)});
  if(campaign.discount&&!result.code){
    const discount=campaign.discount;
    result.code=discount.mode==='unique'?discount.code+'-'+crypto.randomUUID().slice(0,8).toUpperCase():discount.code;
  }
  const completion={patient,campaign:campaign.id,status:'completed',date,points,...details};
  if(progress)Object.assign(progress,completion);
  else state.participation.push(completion);
  clubSave(state);
  return points;
}

function clubAward(campaignId,patient,survey){
  const state=clubRead(),campaign=state.campaigns.find(row=>row.id===campaignId);
  return clubCompleteFestival(state,campaign,patient,'survey',{survey});
}

function clubDiscountIssue(discount){
  const {code,type,value,cap,from,to,perPatient,capacity}=discount;
  if(!/^[A-Z0-9-]{2,30}$/.test(code))
    return ['code','کد تخفیف باید ۲ تا ۳۰ کاراکتر و شامل حروف انگلیسی، عدد یا خط تیره باشد.'];
  if(!Number.isSafeInteger(value)||value<1||(type==='percent'&&value>100))
    return ['discountValue',type==='percent'?'درصد تخفیف باید عددی صحیح بین ۱ تا ۱۰۰ باشد.':'مبلغ تخفیف را به تومان و به‌صورت عدد صحیح مثبت وارد کنید.'];
  if(!Number.isSafeInteger(cap)||cap<0)
    return ['discountCap','سقف تخفیف را خالی بگذارید یا عدد صحیح نامنفی وارد کنید.'];
  if(!from)return ['discountFrom','تاریخ شروع اعتبار را انتخاب کنید.'];
  if(!to)return ['discountTo','تاریخ پایان اعتبار را انتخاب کنید.'];
  if(to<from)return ['discountTo','پایان اعتبار باید هم‌زمان با شروع اعتبار یا پس از آن باشد.'];
  if(!Number.isSafeInteger(perPatient)||perPatient<1)
    return ['perPatient','سقف استفاده هر بیمار باید دست‌کم یک بار باشد.'];
  if(!Number.isSafeInteger(capacity)||capacity<perPatient)
    return ['capacity','ظرفیت کل باید حداقل برابر با سقف استفاده هر بیمار باشد.'];
}

function mountClinicClub(content){
  if(!clubAllowed('مشاهده باشگاه مشتریان'))return;
  let tab='campaigns',rulesTab='earn';
  content.innerHTML='<div class="club-storyboard"><section class="club-storyboard-main">'+
    '<div class="clinic-user-tabs club-section-tabs" data-club-tabs aria-label="بخش‌های باشگاه مشتریان">'+
    '<button data-tab="campaigns">کمپین‌ها</button><button data-tab="groups">مخاطبان</button><button data-tab="rules">قوانین امتیاز</button></div>'+
    '<p role="status" data-club-notice></p><div data-club-view></div></section></div><dialog class="doctor-dialog"></dialog>';
  const view=content.querySelector('[data-club-view]'),dialog=content.querySelector('dialog'),notice=content.querySelector('[data-club-notice]');
  dialog.classList.add('club-dialog');
  const alert='<p role="alert" class="doctor-error"></p>';
  const button=(label,action,style='')=>'<button type="button" class="'+style+'" data-club-action="'+action+'">'+label+'</button>';
  function show(title,html,submit,screen=''){
    const target=screen?view:dialog;
    if(screen){
      const description={discount:'مشخصات کد تخفیف این کمپین را تعیین کنید.',points:'نحوه دریافت و میزان امتیاز این کمپین را تعیین کنید.'}[screen];
      view.innerHTML='<section class="club-screen club-screen-'+screen+'"><header class="club-screen-head"><h1>'+title+'</h1>'+
        (screen==='wizard'?'<button type="button" class="club-return" data-club-return>فهرست کمپین‌ها</button>':'<button type="button" data-club-return>بازگشت به ساخت کمپین</button>')+
        '</header>'+(description?'<p class="club-screen-intro">'+description+'</p>':'')+html+'</section>';
      if(screen==='wizard')view.querySelector('[data-club-return]').onclick=render;
    }else clinicThreadDialog(dialog,title,html);
    if(submit)target.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      try{submit(Object.fromEntries(new FormData(event.currentTarget)),event.currentTarget);}
      catch(error){event.currentTarget.querySelector('[role=alert]').textContent=error.message;}
    };
  }
  function finish(state,message){clubSave(state);dialog.close();notice.textContent=message;render();}
  const head=(title,action)=>'<header class="clinic-shift-line"><h2>'+title+'</h2>'+action+'</header>';
  const table=(labels,rows,empty='موردی برای نمایش وجود ندارد.')=>'<div class="clinic-shift-scroll"><table class="clinic-user-table"><thead><tr>'+labels.map(label=>'<th>'+label+'</th>').join('')+
    '</tr></thead><tbody>'+(rows.length?rows.map(row=>'<tr>'+row.map((cell,index)=>'<td data-label="'+labels[index]+'">'+cell+'</td>').join('')+'</tr>') .join(''):'<tr class="clinic-table-empty"><td colspan="'+labels.length+'">'+empty+'</td></tr>')+'</tbody></table></div>';
  const activeUsers=()=>clubPatients().filter(user=>user.status==='active');
  const matches=(config)=>{
    if(config.method==='manual')return config.ids??[];
    return activeUsers().filter(user=>{
      let visits=[];
      try{visits=readPatientRequests().filter(row=>row.patientCode===user.scope&&row.appointment).map(row=>row.appointment.date??row.createdAt?.slice(0,10));}catch{}
      const recent=visits.filter(Boolean).sort().at(-1);
      return (!config.from||recent>=config.from)&&(!config.to||recent<=config.to)&&(!config.first||visits.length<=1);
    }).map(user=>user.id);
  };
  function editGroup(group={}){
    if(!clubAllowed('ساخت کمپین'))return;
    show('گروه مخاطبان','<form class="clinic-account-form">'+clubField('title','نام گروه',group.title,'required maxlength="90"')+
      clubSelect('method','روش انتخاب',{manual:'انتخاب دستی',filter:'فیلتر مراجعه'},group.method)+
      '<section data-manual class="club-checklist">'+activeUsers().map(user=>'<label><input type="checkbox" name="patient" value="'+clubEsc(user.id)+'"'+
      (group.ids?.includes(user.id)?' checked':'')+'>'+clubEsc(clinicUserName(user))+'</label>').join('')+'</section>'+
      '<section data-filter class="club-grid">'+persianCalendar.field('from','آخرین مراجعه از',group.from)+persianCalendar.field('to','تا',group.to)+
      '<label><input type="checkbox" name="first"'+(group.first?' checked':'')+'>اولین مراجعه</label></section><p data-count></p>'+
      alert+'<footer><button class="solid">ذخیره گروه</button></footer></form>',(data,form)=>{
        if(!clubAllowed('ساخت کمپین'))throw Error('مجوز ساخت کمپین در دسترس نیست.');
        if(data.from&&data.to&&data.from>data.to)throw Error('بازه مراجعه معتبر نیست.');
        const item={id:group.id??crypto.randomUUID(),title:data.title.trim(),method:data.method,from:data.from,to:data.to,first:Boolean(data.first),ids:new FormData(form).getAll('patient')};
        if(!item.title||!matches(item).length)throw Error('نام گروه و دست‌کم یک مخاطب را مشخص کنید.');
        const state=clubRead();
        state.groups=[...state.groups.filter(row=>row.id!==item.id),item];
        finish(state,'گروه ذخیره شد.');
      });
    const form=dialog.querySelector('form');
    const sync=()=>{
      const data=new FormData(form),manual=data.get('method')==='manual';
      form.querySelector('[data-manual]').hidden=!manual;
      form.querySelector('[data-filter]').hidden=manual;
      form.querySelector('[data-count]').textContent=clinicNumber(matches({...Object.fromEntries(data),ids:data.getAll('patient')}).length)+' مخاطب';
    };
    form.addEventListener('change',sync);sync();
  }
  function editCampaign(existing={}){
    if(!clubAllowed('ساخت کمپین'))return;
    const draft={id:crypto.randomUUID(),status:'draft',type:'0',channel:'panel',method:'now',...existing};
    let step=existing.previewStep??0;
    const steps=['نوع','مخاطبان','مزایا','پیام و زمان','مرور'];
    const actions='<footer>'+button('مرحله قبل','back')+button('ذخیره پیش‌نویس','draft')+'<button class="solid"></button></footer>';
    function paint(){
      const state=clubRead(),earn=clubRule(state,'earn'),discount=draft.discount??{},points=draft.points??{};
      const selected=new Set(draft.manual??[]),group=state.groups.find(row=>row.id===draft.group);
      const recipients=group?matches(group):[...selected];
      const eligible=activeUsers().filter(user=>recipients.includes(user.id)&&user[draft.channel==='sms'?'smsConsent':'panelConsent']!==false);
      const stage=[
        '<h3>نوع کمپین</h3><div class="club-type-grid">'+clubTypes.map((name,index)=>'<label><input type="radio" name="type" value="'+index+'"'+
          (String(index)===draft.type?' checked':'')+'>'+name+'</label>').join('')+'</div>',
        clubSelect('group','گروه ذخیره‌شده',{'':'انتخاب دستی',...Object.fromEntries(state.groups.map(row=>[row.id,row.title]))},draft.group)+
          '<div class="club-checklist" data-club-manual>'+activeUsers().map(user=>'<label><input type="checkbox" name="manual" value="'+clubEsc(user.id)+'"'+
          (selected.has(user.id)?' checked':'')+'>'+clubEsc(clinicUserName(user))+'</label>').join('')+'</div><p data-club-count></p>',
        '<h2>مزایای کمپین</h2><p class="club-screen-intro">مزایای این کمپین را انتخاب و تنظیم کنید.</p><div class="club-benefits">'+['discount','points'].map(key=>{
          const benefit=draft[key],label=key==='discount'?'کد تخفیف':'امتیاز';
          const summary=key==='discount'&&benefit?'کد '+clubEsc(benefit.code)+' · '+(benefit.type==='percent'?clinicNumber(benefit.value)+'٪':clubMoney(benefit.value))+
            (benefit.cap?' تا سقف '+clubMoney(benefit.cap):'')+' · '+clinicNumber(benefit.perPatient)+' بار برای هر نفر':
            benefit?clinicNumber(benefit.amount)+' امتیاز پس از تکمیل نظرسنجی · اعتبار '+clinicNumber(benefit.days)+' روز':'مزیت هنوز تنظیم نشده است.';
          return '<article class="club-benefit club-benefit-summary"><label><input type="checkbox" name="'+key+'"'+(benefit?' checked':'')+'> '+label+
            '</label><p>'+summary+'</p>'+button('تنظیم','configure-'+key)+'</article>';
        }).join('')+'</div>',
        '<div class="club-grid">'+clubField('title','عنوان کمپین',draft.title,'maxlength="120"')+clubSelect('channel','کانال',{panel:'پیام داخل پنل',sms:'پیامک'},draft.channel)+
          (draft.type==='2'?clubField('event','نام رویداد',draft.event)+persianCalendar.field('eventDate','تاریخ رویداد',draft.eventDate)+clubField('eventTime','ساعت رویداد',draft.eventTime,'type="time"'):
          draft.type==='3'?clubField('occasion','نام مناسبت',draft.occasion):'')+
          (draft.type!=='0'?clubSelect('festivalAction','اقدام برای دریافت پاداش',{offer:'دریافت پس از ارسال',education:'تکمیل برنامه آموزشی',membership:'فعال‌سازی عضویت'},draft.festivalAction):'')+
          persianCalendar.field('festivalUntil','مهلت شرکت در جشنواره (اختیاری)',draft.festivalUntil)+
          clubField('link','لینک اختیاری',draft.link,'type="url"')+clubSelect('method','زمان ارسال',{now:'ارسال اکنون',later:'زمان‌بندی'},draft.method)+
          '<div data-club-schedule class="club-grid">'+persianCalendar.field('date','تاریخ ارسال',draft.date)+clubField('time','ساعت تهران',draft.time,'type="time"')+'</div></div>'+
          '<label>متن پیام<textarea name="message" rows="4" maxlength="2000">'+clubEsc(draft.message)+'</textarea></label>',
        '<div class="club-grid"><section class="clinic-account-card"><h3>'+clubEsc(draft.title)+'</h3><p class="club-message">'+clubEsc(draft.message)+'</p>'+
          (draft.discount?'<p>کد تخفیف: '+(draft.discount.mode==='unique'?'کد اختصاصی شما':clubEsc(draft.discount.code))+'</p>':'')+
          (draft.points?'<p>'+clinicNumber(draft.points.amount)+' امتیاز پس از تکمیل نظرسنجی</p>':'')+'</section>'+
          '<section class="clinic-account-card"><h3>خلاصه ارسال</h3><p>'+clubTypes[Number(draft.type)]+' · '+clinicNumber(eligible.length)+' واجد شرایط از '+clinicNumber(recipients.length)+' مخاطب</p>'+
          '<p>'+(draft.channel==='sms'?'پیامک':'پیام داخل پنل')+' · '+(draft.method==='later'?clubDate(draft.date)+'، '+clubEsc(draft.time):'اکنون')+'</p>'+
          '<p>'+clubEsc(group?.title??'انتخاب دستی')+'</p></section></div>'
      ];
      show('ساخت کمپین','<ol class="club-steps">'+steps.map((label,index)=>'<li data-step="'+index+'"'+(index===step?' aria-current="step"':index<step?' data-done':'')+'>'+
        '<span>'+(index<step?'✓':clinicNumber(index+1))+'</span>'+label+'</li>').join('')+'</ol><form class="clinic-account-form">'+stage[step]+alert+actions+'</form>',(data,form)=>{
        capture(data,form,true);
        if(step<4){step++;paint();return;}
        if(!clubAllowed('تأیید ارسال کمپین'))throw Error('مجوز تأیید ارسال در دسترس نیست.');
        if(!eligible.length)throw Error('هیچ گیرنده واجد شرایطی انتخاب نشده است.');
        const fresh=clubRead();
        if(fresh.campaigns.some(row=>row.id===draft.id&&row.status!=='draft'))throw Error('کمپین قبلاً تأیید شده است.');
        if(draft.discount&&fresh.campaigns.some(row=>row.id!==draft.id&&row.status!=='cancelled'&&row.discount?.code===draft.discount.code))throw Error('این کد یا پیشوند قبلاً ثبت شده است.');
        const campaign={...draft,recipients:eligible.map(user=>user.id),status:'scheduled',schedule:draft.date+'T'+draft.time};
        if(draft.method!=='later')clubDeliver(fresh,campaign);
        fresh.campaigns=[...fresh.campaigns.filter(row=>row.id!==campaign.id),campaign];
        finish(fresh,draft.method==='later'?'زمان‌بندی ثبت شد.':'نتیجه ارسال ثبت شد.');
      },'wizard');
      const form=view.querySelector('form');
      const sync=()=>{
        if(step===1){
          const group=state.groups.find(row=>row.id===form.elements.group.value);
          form.querySelector('[data-club-manual]').hidden=Boolean(group);
          const ids=group?matches(group):new FormData(form).getAll('manual');
          form.querySelector('[data-club-count]').textContent=clinicNumber(ids.length)+' مخاطب انتخاب‌شده';
        }
        if(step===3)form.querySelector('[data-club-schedule]').hidden=form.elements.method.value!=='later';
      };
      if(step===2)for(const key of ['discount','points']){
        form.querySelector('[data-club-action=configure-'+key+']').onclick=()=>configureBenefit(key);
        form.elements[key].onchange=()=>{
          if(form.elements[key].checked)configureBenefit(key);
          else{draft[key]=null;paint();}
        };
      }
      form.addEventListener('change',sync);sync();
      form.querySelector('button.solid').textContent=step<4?'ادامه':draft.method==='later'?'تأیید زمان‌بندی':'تأیید و ارسال';
      const back=form.querySelector('[data-club-action=back]');back.hidden=!step;
      back.onclick=()=>{capture(Object.fromEntries(new FormData(form)),form,false);step--;paint();};
      form.querySelector('[data-club-action=draft]').onclick=()=>{
        if(!clubAllowed('ساخت کمپین'))return;
        capture(Object.fromEntries(new FormData(form)),form,false);
        const fresh=clubRead();fresh.campaigns=[...fresh.campaigns.filter(row=>row.id!==draft.id),draft];finish(fresh,'پیش‌نویس ذخیره شد.');
      };
    }
    function configureBenefit(key){
      const discount=draft.discount??{},points=draft.points??{},earn=clubRule(clubRead(),'earn');
      const code=key==='discount';
      const fields=code?
        '<div class="club-grid">'+clubField('code','کد تخفیف',discount.code,'dir="ltr" required')+clubSelect('discountType','نوع تخفیف',{percent:'درصدی',fixed:'مبلغ ثابت'},discount.type)+clubField('discountValue','<span data-value-label></span>',discount.value,'type="number" min="1" required')+
          clubField('discountCap','سقف تخفیف (تومان، اختیاری)',discount.cap,'type="number" min="0"')+clubSelect('service','خدمت مشمول',{'':'همه خدمات',...clubServices},discount.service)+
          persianCalendar.field('discountFrom','شروع اعتبار',discount.from)+persianCalendar.field('discountTo','پایان اعتبار',discount.to)+
          clubField('perPatient','دفعات استفاده هر بیمار',discount.perPatient??1,'type="number" min="1"')+clubField('capacity','ظرفیت کل استفاده',discount.capacity??100,'type="number" min="1"')+clubSelect('codeMode','نوع تخصیص کد',{shared:'مشترک',unique:'اختصاصی هر بیمار'},discount.mode)+'</div>':
        '<div class="club-grid club-points-fields">'+clubSelect('awardTime','زمان اعطای امتیاز',{action:'بعد از انجام اقدام'},'action')+
          clubSelect('pointAction','اقدام (شرط دریافت امتیاز)',{survey:'تکمیل نظرسنجی'},points.action)+
          clubField('pointAmount','میزان امتیاز',points.amount??earn.amount,'required type="number" min="1"')+
          clubSelect('awardLimit','دریافت برای هر نفر',{once:'یک‌بار برای هر نفر'},'once')+
          '<p class="club-info club-full">اعتبار امتیاز: '+clinicNumber(earn.days)+' روز پس از دریافت</p></div>';
      show(code?'تنظیم کد تخفیف':'تنظیم امتیاز کمپین','<form class="clinic-account-form"'+(code?' novalidate':'')+'>'+fields+alert+
        '<footer><button class="solid">ذخیره</button></footer></form>',(data,form)=>{
        if(code){
          const d={code:data.code.trim().toUpperCase(),mode:data.codeMode,type:data.discountType,value:+data.discountValue,cap:data.discountType==='percent'?+data.discountCap:0,
            service:data.service,from:data.discountFrom,to:data.discountTo,perPatient:+data.perPatient,capacity:+data.capacity};
          const previous=form.querySelector('[aria-invalid=true]');
          previous?.removeAttribute('aria-invalid');
          previous?.removeAttribute('aria-describedby');
          const issue=clubDiscountIssue(d);
          if(issue){
            const [name,message]=issue;
            const input=form.elements[name];
            const control=input.type==='hidden'?input.closest('.persian-date').querySelector('button'):input;
            const field=control.closest('label,.persian-date');
            const feedback=form.querySelector('[role=alert]');
            feedback.id='club-discount-error';
            field.append(feedback);
            control.setAttribute('aria-invalid','true');
            control.setAttribute('aria-describedby',feedback.id);
            control.focus();
            throw Error(message);
          }
          draft.discount=d;
        }else{
          if(+data.pointAmount<1)throw Error('مقدار امتیاز باید مثبت باشد.');
          draft.points={amount:+data.pointAmount,days:earn.days,action:data.pointAction};
        }
        paint();
      },key);
      if(code){
        const form=view.querySelector('form');
        const syncDiscountType=()=>{
          const percent=form.elements.discountType.value==='percent';
          const value=form.elements.discountValue;
          if(percent)value.max='100';
          else value.removeAttribute('max');
          form.querySelector('[data-value-label]').textContent=percent?'درصد تخفیف (۱ تا ۱۰۰)':'مبلغ تخفیف (تومان)';
          form.elements.discountCap.closest('label').hidden=!percent;
        };
        function clearDiscountError(){
          const invalid=form.querySelector('[aria-invalid=true]');
          invalid?.removeAttribute('aria-invalid');
          invalid?.removeAttribute('aria-describedby');
          form.querySelector('[role=alert]').textContent='';
        }
        form.addEventListener('input',clearDiscountError);
        form.addEventListener('change',clearDiscountError);
        form.elements.discountType.addEventListener('change',syncDiscountType);
        syncDiscountType();
      }
      view.querySelector('[data-club-return]').onclick=paint;
    }
    function capture(data,form,validate){
      if(step===0)draft.type=data.type??'0';
      if(step===1){
        draft.group=data.group;draft.manual=new FormData(form).getAll('manual');
        if(validate&&!draft.group&&!draft.manual.length)throw Error('مخاطب را انتخاب کنید.');
      }
      if(step===2&&validate&&draft.type==='4'&&!draft.discount&&!draft.points)throw Error('حداقل یک مزیت تعریف کنید.');
      if(step===3){
        Object.assign(draft,data,{title:data.title.trim(),message:data.message.trim()});
        if(draft.type==='0')draft.festivalAction='survey';
        if(validate&&(!draft.title||!draft.message))throw Error('عنوان و متن را وارد کنید.');
        if(validate&&draft.link&&!/^https?:\/\//i.test(draft.link))throw Error('لینک باید با https یا http آغاز شود.');
        if(validate&&draft.type==='2'&&(!draft.event.trim()||!draft.eventDate||!draft.eventTime))throw Error('نام، تاریخ و ساعت رویداد را وارد کنید.');
        if(validate&&draft.type==='3'&&!draft.occasion.trim())throw Error('نام مناسبت را وارد کنید.');
        if(validate&&draft.method==='later'&&(!draft.date||!draft.time||Date.parse(draft.date+'T'+draft.time+'+03:30')<=Date.now()))throw Error('زمان ارسال باید در آینده باشد.');
      }
    }
    paint();
  }
  function render(){
    const state=clubRefresh(clubRead());
    [...content.querySelector('[data-club-tabs]').children].forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
    if(tab==='groups'){
      view.innerHTML=head('مخاطبان',button('گروه جدید','group-new','solid'))+table(['نام گروه','روش','تعداد','اقدام'],
        state.groups.map(g=>[clubEsc(g.title),g.method==='manual'?'دستی':'فیلتر مراجعه',clinicNumber(matches(g).length),button('ویرایش','group:'+g.id)]));
    }else if(tab==='rules'){
      const rule=clubRule(state,rulesTab);
      const num=(key,label,max='')=>clubField(key,label,rule[key],'required type="number" min="1" '+max);
      view.innerHTML='<section class="club-screen club-screen-rules"><header class="club-screen-head"><h1>قوانین امتیاز</h1></header><p class="club-screen-intro">قواعد تبدیل و مصرف امتیاز در باشگاه مشتریان را تنظیم کنید.</p><div class="clinic-user-tabs club-rule-tabs">'+button('دریافت امتیاز','earn',rulesTab==='earn'?'solid':'')+
        button('مصرف امتیاز','spend',rulesTab==='spend'?'solid':'')+'</div><form class="clinic-account-form clinic-account-card"><div class="club-grid">'+
        (rulesTab==='earn'?'<div class="club-full">'+table(['اقدام','میزان امتیاز','محدودیت اجرا'],[['تکمیل نظرسنجی',clinicNumber(rule.amount)+' امتیاز','یک‌بار برای هر بیمار']])+'</div>'+
          num('amount','امتیاز پیشنهادی')+num('days','مدت اعتبار امتیاز (روز)')+
          '<p class="club-info club-full">امتیازها تا '+clinicNumber(rule.days)+' روز پس از دریافت معتبرند.</p>':
         num('unit','واحد تبدیل (امتیاز)')+num('value','ارزش تبدیل (تومان)')+num('min','حداقل مصرف')+num('cap','سقف مصرف (%)','max="100"')+
         clubSelect('service','خدمت مشمول',{'':'همه خدمات',...clubServices},rule.service)+'<label><input type="checkbox" name="stack"'+(rule.stack?' checked':'')+'> ترکیب با کد تخفیف</label><p data-example></p>')+
        persianCalendar.field('from','تاریخ اثر',clubToday(),false)+'</div>'+alert+'<footer><button class="solid">ذخیره قوانین</button></footer></form></section>';
      const form=view.querySelector('form');
      if(rulesTab==='spend'){
        const preview=()=>form.querySelector('[data-example]').textContent=clinicNumber(+form.elements.unit.value)+' امتیاز = '+clubMoney(+form.elements.value.value);
        form.oninput=preview;preview();
      }
      form.onsubmit=event=>{
        event.preventDefault();
        if(!clubAllowed('تغییر قوانین امتیاز')){form.querySelector('[role=alert]').textContent='مجوز تغییر قوانین در دسترس نیست.';return;}
        const data=Object.fromEntries(new FormData(form)),fresh=clubRead();
        if(!data.from){form.querySelector('[role=alert]').textContent='تاریخ اثر را انتخاب کنید.';return;}
        const next=rulesTab==='earn'?{amount:+data.amount,days:+data.days}:{unit:+data.unit,value:+data.value,min:+data.min,cap:+data.cap,service:data.service,stack:Boolean(data.stack)};
        fresh[rulesTab]=[...fresh[rulesTab].filter(r=>r.from!==data.from),{...next,from:data.from}];
        finish(fresh,'قانون ذخیره شد.');
      };
    }else{
      view.innerHTML=head('کمپین‌ها',button('کمپین جدید','new','solid'))+'<div class="club-grid clinic-account-form">'+
        clubField('query','جست‌وجو','','type="search" placeholder="عنوان کمپین"')+clubSelect('type','نوع',{'':'همه',...clubTypes},'')+
        clubSelect('status','وضعیت',{'':'همه',...clubStatus})+'</div><div data-club-results></div>';
      const draw=()=>{
        const q=view.querySelector('[name=query]').value.trim(),type=view.querySelector('[name=type]').value,status=view.querySelector('[name=status]').value;
        const rows=state.campaigns.filter(row=>(!q||row.title?.includes(q))&&(!type||row.type===type)&&(!status||row.status===status));
        view.querySelector('[data-club-results]').innerHTML=table(['عنوان','نوع','کانال','مخاطبان','زمان ارسال','وضعیت','اقدام'],rows.map(c=>[
          clubEsc(c.title||'بدون عنوان'),clubTypes[+c.type],c.channel==='sms'?'پیامک':'داخل پنل',clinicNumber(c.recipients?.length??c.manual?.length??0),
          c.deliveredAt?clinicThreadTime(c.deliveredAt):clubDate(c.date),clubStatus[c.status],button(c.status==='draft'?'ادامه ویرایش':'مشاهده','campaign:'+c.id)
         ]),'کمپینی پیدا نشد.');
      };
      for(const field of view.querySelectorAll('input,select'))field.oninput=draw;
      draw();
    }
  }
  content.querySelector('[data-club-tabs]').onclick=event=>{const key=event.target.dataset.tab;if(key){tab=key;render();}};
  view.onclick=event=>{
    const action=event.target.closest('[data-club-action]')?.dataset.clubAction;
    if(!action)return;
    const state=clubRefresh(clubRead()),[kind,id]=action.split(':');
    if(kind==='new')editCampaign();
    if(kind==='group-new')editGroup();
    if(kind==='group')editGroup(state.groups.find(row=>row.id===id));
    if(kind==='earn'||kind==='spend'){rulesTab=kind;render();}
    if(kind==='campaign'){
      const campaign=state.campaigns.find(row=>row.id===id);
      if(!campaign)return;
      if(campaign.status==='draft'){editCampaign(campaign);return;}
      const patients=clubPatients();
      show(clubEsc(campaign.title),'<p>'+clubStatus[campaign.status]+'</p><p class="club-message">'+clubEsc(campaign.message)+'</p>'+
        table(['گیرنده','نتیجه'],(campaign.results??[]).map(row=>{
          const patient=patients.find(user=>user.id===row.id);
          const progress=clubParticipation(state,campaign,row.id);
          const confirmEducation=clubFestivalAction(campaign)==='education'&&progress?.status==='started'&&clubAllowed('تأیید ارسال کمپین')&&!clubFestivalEnded(campaign);
          return [clubEsc(patient?clinicUserName(patient):row.id),clubEsc(row.reason||'ارسال موفق')+
            (confirmEducation?'<button type="button" data-confirm-education="'+clubEsc(row.id)+'">تأیید تکمیل آموزش</button>':
              progress?.status==='completed'?' · تکمیل‌شده':'')];
        }))+'<p>'+clinicNumber(state.payments.filter(row=>row.campaign===id&&!row.reversed).length)+' مصرف کد</p>'+
        (campaign.status==='scheduled'||campaign.status==='failed'?'<form>'+alert+'<button class="solid">'+(campaign.status==='scheduled'?'لغو زمان‌بندی':'تلاش مجدد')+'</button></form>':''),
        campaign.status==='scheduled'||campaign.status==='failed'?()=>{
          if(!clubAllowed('تأیید ارسال کمپین'))throw Error('مجوز ارسال در دسترس نیست.');
          const fresh=clubRefresh(clubRead()),item=fresh.campaigns.find(row=>row.id===id);
          if(item.status!==campaign.status)throw Error('وضعیت کمپین تغییر کرده است.');
          if(item.status==='scheduled')item.status='cancelled';else clubDeliver(fresh,item);
          finish(fresh,'وضعیت کمپین به‌روز شد.');
        }:null);
      dialog.onclick=event=>{
        const recipient=event.target.closest('[data-confirm-education]')?.dataset.confirmEducation;
        if(!recipient||!clubAllowed('تأیید ارسال کمپین'))return;
        const fresh=clubRead(),record=fresh.campaigns.find(row=>row.id===id);
        try{
          clubCompleteFestival(fresh,record,recipient,'education');
          finish(fresh,'تکمیل آموزش تأیید شد و پاداش ثبت شد.');
        }catch(error){notice.textContent=error.message;dialog.close();}
      };
    }
  };
  render();
}

function clubQuote(state,patient,service,amount,code,points){
  const rule=clubRule(state,'spend');
  const used=state.payments.filter(row=>!row.reversed);
  let campaign,discount=0,pointDiscount=0;
  if(code){
    campaign=state.campaigns.find(row=>row.discount&&row.results?.some(result=>result.id===patient&&result.code===code&&result.status==='sent'));
    const d=campaign?.discount;
    if(!d||d.from>clubToday()||d.to<clubToday()||d.service&&d.service!==service)throw Error('کد برای این بیمار، خدمت یا تاریخ معتبر نیست.');
    const payments=used.filter(row=>row.campaign===campaign.id);
    if(payments.length>=d.capacity||payments.filter(row=>row.patient===patient).length>=d.perPatient)throw Error('ظرفیت کد تکمیل شده است.');
    discount=Math.min(amount,d.type==='fixed'?d.value:Math.min(Math.floor(amount*d.value/100),d.cap||Infinity));
  }
  if(points){
    if(code&&!rule.stack)throw Error('کد و امتیاز همزمان قابل استفاده نیستند.');
    if(rule.service&&rule.service!==service||points<rule.min||points%rule.unit||points>clubBalance(state,patient))throw Error('موجودی، واحد مصرف یا خدمت مشمول را بررسی کنید.');
    pointDiscount=points/rule.unit*rule.value;
    if(pointDiscount>Math.floor((amount-discount)*rule.cap/100))throw Error('تخفیف امتیاز بیش از سقف این پرداخت است.');
  }
  return {campaign:campaign?.id??'',discount,pointDiscount,total:amount-discount-pointDiscount};
}

function mountClubPatient(view){
  const patient=clinicThreadActor('patient');
  if(!patient){view.textContent='برای مشاهده امتیازها وارد حساب بیمار شوید.';return;}
  const dialog=document.createElement('dialog');
  dialog.className='doctor-dialog club-dialog';
  view.after(dialog);
  const fees={visit:600000,lab:450000,followup:350000};
  let tab='festivals';
  const tabs={festivals:'جشنواره‌ها',points:'امتیازهای من',codes:'کدهای من'};
  const actionLabel={survey:'شروع نظرسنجی',education:'مشاهده شرایط',membership:'فعال‌سازی عضویت',offer:'مشاهده شرایط'};
  const art=(kind)=>'<div aria-hidden="true" class="festival-art festival-art-'+kind+'">'+(kind==='offer'?'<span>٪</span>':'')+'</div>';
  const discountLabel=d=>d.type==='percent'?clinicNumber(d.value)+'٪ تخفیف':clubMoney(d.value)+' تخفیف';
  const rewards=c=>[c.points?clinicNumber(c.points.amount)+' امتیاز'+(clubFestivalAction(c)==='membership'?' خوش‌آمدگویی':''):'',c.discount?discountLabel(c.discount)+(c.discount.service?' خدمات منتخب':''):''].filter(Boolean).join(' و ');
  const actionButton=(label,action,value,solid=false)=>'<button type="button" class="'+(solid?'solid':'')+'" data-'+action+'="'+clubEsc(value)+'">'+label+'</button>';
  const festivals=state=>state.campaigns.filter(row=>row.results?.some(result=>result.id===patient&&result.status==='sent')&&(row.points||row.discount||row.festivalAction));
  const codeFor=(c)=>c.results.find(r=>r.id===patient)?.code;
  const codeStatus=(state,c)=>{
    const d=c.discount,used=state.payments.filter(row=>row.campaign===c.id&&!row.reversed);
    const own=used.filter(row=>row.patient===patient);
    if(own.length>=d.perPatient)return ['استفاده‌شده',clubDate(own.at(-1).date)];
    if(d.to<clubToday())return ['منقضی‌شده',clubDate(d.to)];
    if(d.from>clubToday())return ['هنوز فعال نشده',clubDate(d.from)];
    if(used.length>=d.capacity)return ['ظرفیت تکمیل شده',''];
    return ['قابل استفاده','تا '+clubDate(d.to)];
  };
  function render(message=''){
    const state=clubRefresh(clubRead()),lots=clubLots(state,patient),balance=clubBalance(state,patient),all=festivals(state);
    const banner='<section class="festival-balance"><div>موجودی امتیاز شما<strong>'+clinicNumber(balance)+' امتیاز</strong></div>'+
      actionButton('شرایط مصرف','festival-rules','')+'</section>';
    let body;
    if(tab==='festivals'){
      body=banner+'<div class="festival-grid">'+all.map(c=>{
        const action=clubFestivalAction(c),progress=clubParticipation(state,c,patient),completed=progress?.status==='completed'||
          action==='survey'&&clubLedger(state,patient).some(row=>row.campaign===c.id&&row.action==='survey');
        return '<article class="festival-card">'+art(action)+'<div class="festival-card-body"><h2>'+clubEsc(c.title)+'</h2><p>'+clubEsc(c.message)+'</p>'+
          (rewards(c)?'<strong class="festival-reward">'+rewards(c)+'</strong>':'')+
          (completed?actionButton('مشاهده پاداش','festival-tab',c.discount&&!c.points?'codes':'points',true):
            clubFestivalEnded(c)?'<span class="festival-status">مهلت شرکت تمام شده</span>':
            actionButton(progress?.status==='started'?'ادامه برنامه':actionLabel[action]??'مشاهده شرایط','festival-open',c.id,true))+'</div></article>';
      }).join('')+'</div>'+(all.length?'':'<p class="patient-card">جشنواره‌ای برای شما در دسترس نیست.</p>');
    }else if(tab==='codes'){
      const codes=all.filter(c=>c.discount&&codeFor(c));
      body=codes.length?'<div class="festival-grid">'+codes.map(c=>{
        const code=codeFor(c),[status,date]=codeStatus(state,c),usable=status==='قابل استفاده';
        return '<article class="festival-card">'+art('offer')+'<div class="festival-card-body"><h2>کد تخفیف شما آماده است</h2><p>'+clubEsc(c.title)+'</p>'+
          '<div class="festival-code"><bdi>'+clubEsc(code)+'</bdi>'+(usable?actionButton('کپی کد','code',code):'')+'</div>'+
          '<span class="festival-status'+(usable?' available':'')+'">'+status+'</span><small>'+date+'</small>'+
          actionButton('مشاهده شرایط','festival-code-details',c.id)+(usable?actionButton('اعمال در پرداخت آزمایشی','club-pay',code,true):'')+'</div></article>';
      }).join('')+'</div>':'<section class="patient-card"><p>هنوز کدی دریافت نکرده‌اید.</p>'+actionButton('مشاهده جشنواره‌ها','festival-tab','festivals')+'</section>';
    }else{
      body=banner+(lots.length?'<section class="patient-card">نزدیک‌ترین انقضا · '+clinicNumber(lots[0].remaining)+' امتیاز در '+clubDate(lots[0].until)+'</section>':'')+
        '<section class="patient-card festival-history"><h2>گردش امتیاز</h2>'+ (clubLedger(state,patient).slice().reverse().map(row=>'<p><span>'+clubEsc(row.title??{earn:'دریافت',spend:'مصرف',return:'برگشت'}[row.kind])+
        '</span><time>'+clubDate(row.date)+'</time><strong>'+ (row.kind==='spend'?'−':'+')+clinicNumber(row.amount)+' امتیاز</strong></p>').join('')||'<p>هنوز تراکنشی ثبت نشده است.</p>')+'</section>'+
        '<section class="patient-card"><h2>پرداخت‌های آزمایشی</h2>'+(state.payments.filter(row=>row.patient===patient).map(row=>'<div class="clinic-shift-line"><span>'+
        clubServices[row.service]+' · '+clubMoney(row.total)+(row.reversed?' · ابطال‌شده':'')+'</span>'+
        (row.reversed?'':actionButton('ابطال آزمایشی','reverse',row.id))+'</div>').join('')||'<p>هنوز پرداختی ثبت نشده است.</p>')+'</section>'+
        actionButton('استفاده از امتیاز','club-pay','',true);
    }
    view.innerHTML='<div class="festival-page"><nav class="festival-tabs" aria-label="جشنواره‌ها و پاداش‌ها">'+Object.entries(tabs).map(([key,label])=>
      '<button type="button" data-festival-tab="'+key+'"'+(key===tab?' aria-current="true"':'')+'>'+label+'</button>').join('')+'</nav>'+
      '<p role="status" data-patient-club-note>'+clubEsc(message)+'</p>'+body+'</div>';
  }

  function showFestival(c,codeDetails=false){
    const state=clubRead(),action=clubFestivalAction(c),progress=clubParticipation(state,c,patient),d=c.discount;
    clinicThreadDialog(dialog,codeDetails?'شرایط استفاده از کد':'جزئیات جشنواره',
      '<div class="festival-details">'+art(codeDetails?'offer':action)+'<h3>'+clubEsc(c.title)+'</h3><p>'+clubEsc(c.message)+'</p>'+
      '<strong class="festival-reward">'+rewards(c)+(d?.cap?' · تا سقف '+clubMoney(d.cap):'')+'</strong>'+
      (d?'<section>خدمات مشمول <strong>'+clubEsc(clubServices[d.service]??'همه خدمات')+'</strong></section>':'')+
      (codeDetails?'<section>مهلت استفاده <strong>'+clubDate(d.to)+'</strong></section><section>دفعات استفاده برای هر بیمار <strong>'+clinicNumber(d.perPatient)+'</strong></section><section>'+
        (clubRule(state,'spend').stack?'قابل ترکیب با امتیاز':'مصرف جداگانه از امتیاز')+'</section>':
        (c.festivalUntil?'<section>مهلت شرکت <strong>'+clubDate(c.festivalUntil)+'</strong></section>':'')+
        (action==='offer'&&c.link&&/^https?:\/\//i.test(c.link)?'<a href="'+clubEsc(c.link)+'">مشاهده برنامه</a>':'')+
        (action==='education'?(progress?.status==='started'&&c.id==='demo-education'?'<section>راهنمای برنامه آزمایشی<strong>مدارک مراجعه را آماده کنید، روز و ساعت نوبت را بررسی کنید و دستورهای اختصاصی پزشک را مرور کنید.</strong></section>':'')+
          (progress?.status==='started'&&c.id!=='demo-education'?
            '<section>پس از شرکت در برنامه، مسئول برنامه تکمیل آن را تأیید می‌کند.</section>'+
            (c.link&&/^https?:\/\//i.test(c.link)?'<a href="'+clubEsc(c.link)+'">ورود به برنامه آموزشی</a>':''):
            actionButton(progress?.status==='started'?'ثبت تکمیل برنامه آزمایشی':'شروع برنامه','festival-progress',c.id,true)):
          action==='membership'?'<section>امتیاز خوش‌آمدگویی یک‌بار برای هر حساب ثبت می‌شود.</section><label class="festival-consent"><input type="checkbox" name="clubConsent"> مایل به دریافت پیام‌های باشگاه هستم</label>'+
          actionButton('تأیید عضویت','festival-progress',c.id,true):''))+
      '<p role="alert"></p></div>');
  }

  dialog.addEventListener('click',event=>{
    const id=event.target.closest('[data-festival-progress]')?.dataset.festivalProgress;
    if(!id)return;
    const state=clubRead(),c=festivals(state).find(row=>row.id===id);
    if(!c||clubFestivalEnded(c)){dialog.querySelector('[role=alert]').textContent='مهلت این جشنواره پایان یافته است.';return;}
    const action=clubFestivalAction(c);
    try{
      if(action==='education'&&!clubParticipation(state,c,patient)){
        state.participation.push({patient,campaign:c.id,status:'started',date:clubToday()});clubSave(state);dialog.close();render();showFestival(c);return;
      }
      if(action==='education'&&c.id!=='demo-education')return;
      const points=clubCompleteFestival(state,c,patient,action,action==='membership'?{clubConsent:dialog.querySelector('[name=clubConsent]').checked}:{});
      dialog.close();
      tab=c.discount?'codes':'points';
      render(c.discount?'کد تخفیف شما آماده است.':clinicNumber(points)+' امتیاز به حساب شما اضافه شد.');
    }catch(error){dialog.querySelector('[role=alert]').textContent=error.message;}
  });

  view.onclick=async event=>{
    const control=event.target.closest('button');
    if(!control)return;
    const data=control.dataset;
    if(data.festivalTab){tab=data.festivalTab;render();view.querySelector('.festival-tabs [aria-current]').focus();return;}
    if(data.festivalRules!==undefined){
      const rule=clubRule(clubRead(),'spend');
      clinicThreadDialog(dialog,'شرایط مصرف امتیاز','<div class="festival-details"><section>'+clinicNumber(rule.unit)+' امتیاز برابر با '+clubMoney(rule.value)+'</section>'+
        '<section>حداقل مصرف <strong>'+clinicNumber(rule.min)+' امتیاز</strong></section><section>سقف تخفیف <strong>'+clinicNumber(rule.cap)+'٪ مبلغ خدمت</strong></section>'+
        '<section>خدمات مشمول <strong>'+clubEsc(clubServices[rule.service]??'همه خدمات')+'</strong></section><section>'+
        (rule.stack?'قابل ترکیب با کد تخفیف':'مصرف جداگانه از کد تخفیف')+'</section></div>');
      return;
    }
    if(data.festivalOpen||data.festivalCodeDetails){
      const c=festivals(clubRead()).find(row=>row.id===(data.festivalOpen??data.festivalCodeDetails));
      if(!c)return;
      if(data.festivalOpen&&clubFestivalAction(c)==='survey'){
        const surveyDialog=document.createElement('dialog');
        surveyDialog.className='doctor-dialog';
        view.after(surveyDialog);
        surveyDialog.addEventListener('close',()=>surveyDialog.remove(),{once:true});
        const trigger=document.createElement('button');
        bindPatientSurvey(trigger,surveyDialog,survey=>{
          const points=clubAward(c.id,patient,survey);
          render(points?'نظرسنجی ثبت شد. '+clinicNumber(points)+' امتیاز به حساب شما اضافه شد.':'نظرسنجی ثبت شد.');
          return points?clinicNumber(points)+' امتیاز به حساب شما اضافه شد.':'';
        },{backLabel:'بازگشت به جشنواره‌ها'});
        trigger.click();
      }else showFestival(c,Boolean(data.festivalCodeDetails));
      return;
    }
    const code=data.code;
    if(code){
      try{await navigator.clipboard.writeText(code);view.querySelector('[data-patient-club-note]').textContent='کد کپی شد.';}
      catch{view.querySelector('[data-patient-club-note]').textContent='کد: '+code;}
      return;
    }
    const reverse=event.target.closest('[data-reverse]')?.dataset.reverse;
    if(reverse&&window.confirm('این پرداخت آزمایشی ابطال شود؟')){
      const state=clubRead(),payment=state.payments.find(row=>row.id===reverse&&row.patient===patient&&!row.reversed);
      if(!payment)return;
      payment.reversed=true;
      for(const allocation of payment.allocations){
        const lot=state.ledger.find(row=>row.id===allocation.id&&row.patient===patient);
        if(lot)lot.remaining+=allocation.amount;
      }
      if(payment.points)state.ledger.push({id:crypto.randomUUID(),patient,kind:'return',amount:payment.points,payment:reverse,date:clubToday()});
      clubSave(state);render();
    }
    if(data.clubPay===undefined)return;
    clinicThreadDialog(dialog,'ثبت پرداخت آزمایشی','<form class="clinic-account-form">'+clubSelect('service','خدمت',clubServices,'visit')+
      '<h3>اعمال تخفیف</h3><div class="club-payment-options">'+
      '<label><input type="radio" name="benefit" value="code"'+(data.clubPay?' checked':'')+'> کد تخفیف</label>'+
      '<label><input type="radio" name="benefit" value="points"'+(!data.clubPay?' checked':'')+'> مصرف امتیاز</label>'+
      (clubRule(clubRead(),'spend').stack?'<label><input type="radio" name="benefit" value="both"> کد و امتیاز</label>':'')+'</div>'+
      '<div class="club-grid">'+clubField('code','کد تخفیف',data.clubPay)+clubField('points','مصرف امتیاز',Math.min(clubBalance(clubRead(),patient),clubRule(clubRead(),'spend').unit),'type="number" min="0"')+'</div>'+
      '<div class="clinic-account-card" data-quote></div><p role="alert" class="doctor-error"></p>'+
      '<footer><button type="button" data-thread-exit>انصراف</button><button class="solid">تأیید پرداخت آزمایشی</button></footer></form>');
    const form=dialog.querySelector('form'),output=form.querySelector('[data-quote]'),error=form.querySelector('[role=alert]');
    let shown;
    const calculate=state=>{
      const service=form.elements.service.value,amount=fees[service];
      const mode=form.elements.benefit.value;
      const code=mode==='points'?'':form.elements.code.value.trim().toUpperCase(),points=mode==='code'?0:Number(form.elements.points.value);
      if(mode!=='points'&&!code)throw Error('کد تخفیف را وارد کنید.');
      if(mode!=='code'&&points<1)throw Error('تعداد امتیاز مصرفی را وارد کنید.');
      if(!Number.isSafeInteger(points)||points<0)throw Error('مقدار امتیاز معتبر نیست.');
      return {service,amount,code,points,...clubQuote(state,patient,service,amount,code,points)};
    };
    const preview=()=>{
      const mode=form.elements.benefit.value;
      form.elements.code.closest('label').hidden=mode==='points';
      form.elements.points.closest('label').hidden=mode==='code';
      try{
        const quote=calculate(clubRead());shown=JSON.stringify(quote);
        output.innerHTML='<p>مبلغ خدمت · '+clubMoney(quote.amount)+'</p><p>تخفیف کد · '+clubMoney(quote.discount)+
          '</p><p>تخفیف امتیاز · '+clubMoney(quote.pointDiscount)+'</p><strong>مبلغ قابل پرداخت · '+clubMoney(quote.total)+'</strong>';
        error.textContent='';
      }catch(failure){shown='';output.textContent='';error.textContent=failure.message;}
    };
    form.oninput=preview;preview();
    const id=crypto.randomUUID();
    form.onsubmit=async event=>{
      event.preventDefault();
      const commit=()=>{
        const state=clubRead(),quote=calculate(state);
        if(JSON.stringify(quote)!==shown){preview();error.textContent='مبلغ تغییر کرد. دوباره تأیید کنید.';return;}
        if(state.payments.some(row=>row.id===id))return;
        const allocations=[];
        let remaining=quote.points;
        for(const lot of clubLots(state,patient)){
          if(!remaining)break;
          const amount=Math.min(remaining,lot.remaining);
          lot.remaining-=amount;remaining-=amount;allocations.push({id:lot.id,amount});
        }
        state.payments.push({id,patient,...quote,allocations,date:clubToday()});
        if(quote.points)state.ledger.push({id:crypto.randomUUID(),patient,kind:'spend',amount:quote.points,payment:id,date:clubToday()});
        clubSave(state);dialog.close();render('پرداخت آزمایشی ثبت شد.');
      };
      try{
        if(navigator.locks)await navigator.locks.request(clubKey,commit);
        else commit();
      }catch(failure){error.textContent=failure.message;}
    };
  };
  render();
}
