const clinicLoanStatuses = {
  review:'در دست بررسی', approved:'تأییدشده', rejected:'ردشده', deposited:'واریزشده'
};
const clinicLoanRequests = [
  {id:'LN-1024',patient:'مریم احمدی',nationalId:'0000001234',date:'2026-11-13',amount:52000000,status:'review'},
  {id:'LN-1025',patient:'علی رضایی',nationalId:'0000001235',date:'2026-11-14',amount:38000000,status:'review'},
  {id:'LN-1023',patient:'رضا صادقی',nationalId:'0000001236',date:'2026-11-12',amount:44000000,status:'approved',approved:40000000},
  {id:'LN-1022',patient:'سارا محمدی',nationalId:'0000001237',date:'2026-11-11',amount:38000000,status:'rejected'},
  {id:'LN-1021',patient:'احسان کاظمی',nationalId:'0000001238',date:'2026-11-10',amount:60000000,status:'deposited',
    approved:60000000,deposited:60000000,depositDate:'2026-11-14',reference:'TR-784531',record:'PR-5873'}
];

function clinicLoanDigits(value) {
  return value.replace(/[۰-۹٠-٩]/g,digit=>String('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩'.indexOf(digit)%10));
}

function clinicCanAdminLoans(){
  const state=readClinicUsers();
  const user=state.users.find(row=>row.id===clinicThreadActor('admin')&&row.status==='active'&&row.role==='admin');
  return Boolean(user&&clinicUserAllows(state,user,'مدیریت وام‌ها'));
}

function mountAdminLoans(content){
  if(!clinicCanAdminLoans()){
    content.textContent='دسترسی مدیریت وام‌ها در دسترس نیست.';
    return;
  }
  content.innerHTML='<header class="office-title"><h1 tabindex="-1">وام‌ها</h1></header>'+
    '<section class="office-board" data-admin-loans></section>'+
    '<dialog class="doctor-dialog reception-dialog" aria-labelledby="accounting-dialog-title"></dialog>';
  mountAccountingLoans(content.querySelector('[data-admin-loans]'),content.querySelector('dialog'),clinicCanAdminLoans);
}

function mountAccountingLoans(view,dialog,canUpdate=()=>true) {
  const table=(heads,rows)=>'<div class="doctor-table-wrap"><table class="clinic-loan-table"><thead><tr>'+
    heads.map(title=>'<th scope="col">'+title+'</th>').join('')+'</tr></thead><tbody>'+
    (rows.length?rows.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join(''):'<tr class="clinic-table-empty"><td colspan="'+heads.length+'">درخواستی مطابق فیلترها پیدا نشد.</td></tr>')+'</tbody></table></div>';
  let active='review';
  const allRequests=()=>{
    const saved=readPatientLoans();
    const ids=new Set(saved.map(row=>row.id));
    return [...saved,...clinicLoanRequests.filter(row=>!ids.has(row.id))];
  };
  const date=value=>officeDate.format(new Date(value+'T12:00:00Z'));
  const money=value=>clinicNumber(value)+' تومان';
  const chip=status=>'<span class="loan-chip '+status+'">'+clinicLoanStatuses[status]+'</span>';
  const info=fields=>'<dl class="reception-info">'+fields.map(([label,value])=>
    '<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>';
  const idLabel=row=>'<bdi>'+officeFa(row.id)+'</bdi>';
  const detailButton=(row,label)=>'<button type="button" data-loan-detail="'+row.id+'">'+label+'</button>';
  view.innerHTML='<form class="loan-lookup"><div><h2>بررسی وام با کد ملی</h2><small>استعلام آزمایشی · کد نمونه ۰۰۰۰۰۰۱۲۳۴</small></div>'+
    '<input name="nationalId" inputmode="numeric" maxlength="10" aria-label="کد ملی بیمار" placeholder="کد ملی ۱۰ رقمی" autocomplete="off" dir="ltr">'+
    '<button class="solid">بررسی</button><p class="doctor-error" role="alert"></p></form>'+
    '<div class="loan-tabs" role="group" aria-label="وضعیت درخواست">'+Object.entries(clinicLoanStatuses).map(([key,label])=>
    '<button type="button" data-loan-tab="'+key+'">'+label+' <span>'+
    clinicNumber(allRequests().filter(row=>row.status===key).length)+'</span></button>').join('')+'</div>'+
    '<form class="loan-filters"><label>جست‌وجوی درخواست<input name="query" type="search" placeholder="نام بیمار یا شناسه درخواست"></label>'+
    persianCalendar.field('from','از تاریخ درخواست')+persianCalendar.field('to','تا تاریخ درخواست')+
    '<button type="reset">پاک‌کردن فیلترها</button></form><div class="loan-results" aria-live="polite"></div>';
  const filters=view.querySelector('.loan-filters');
  const result=view.querySelector('.loan-results');

  function render(){
    const {query,from,to}=Object.fromEntries(new FormData(filters));
    const search=clinicLoanDigits(query.trim()).toLowerCase();
    for(const button of view.querySelectorAll('[data-loan-tab]')){
      const selected=button.dataset.loanTab===active;
      button.setAttribute('aria-pressed',selected);
      button.classList.toggle('solid',selected);
      button.querySelector('span').textContent=clinicNumber(allRequests().filter(row=>row.status===button.dataset.loanTab).length);
    }
    if(from&&to&&from>to){
      result.innerHTML='<p class="doctor-error" role="alert">تاریخ پایان باید برابر یا بعد از تاریخ شروع باشد.</p>';
      return;
    }
    const rows=allRequests().filter(row=>row.status===active&&(!from||row.date>=from)&&(!to||row.date<=to)&&
      (!search||row.patient.includes(search)||row.id.toLowerCase().includes(search)));
    result.innerHTML=table(['نام بیمار','شناسه درخواست','تاریخ درخواست','مبلغ درخواستی (تومان)','وضعیت','عملیات'],
      rows.map(row=>[officeEsc(row.patient),idLabel(row),date(row.date),clinicNumber(row.amount),chip(row.status),'<div class="accounting-account-actions">'+detailButton(row,'جزئیات')+
        (row.status==='approved'?'<button type="button" class="solid" data-loan-deposit="'+row.id+'">ثبت واریز</button>':'')+'</div>']));
  }

  function open(title,content){
    dialog.innerHTML='<header><h2 id="accounting-dialog-title">'+title+'</h2>'+
      '<button type="button" class="reception-close" data-loan-close aria-label="بستن">×</button></header>'+content;
    if(!dialog.open)dialog.showModal();
    else dialog.querySelector('[data-loan-close]').focus();
  }
  function details(row,depositOnly=false){
    if(!row)return;
    const fields=[['نام بیمار',officeEsc(row.patient)],['وضعیت',chip(row.status)],['شناسه درخواست',idLabel(row)],
      ['تاریخ درخواست',date(row.date)],['مبلغ درخواستی',money(row.amount)]];
    if(row.approved)fields.push(['مبلغ مصوب',money(row.approved)]);
    if(row.status==='deposited')fields.push(['مبلغ واریزشده',money(row.deposited)],['تاریخ واریز',date(row.depositDate)],
      ['مرجع بانکی','بانک تجارت · <bdi>'+officeEsc(row.reference)+'</bdi>'],['پرونده بیمار','<bdi>'+officeEsc(row.record)+'</bdi>']);
    const editable=row.status==='approved'||readPatientLoans().some(item=>item.id===row.id);
    const controls=!editable?'':row.status==='review'?
      '<form data-loan-update="'+row.id+'"><label>مبلغ مصوب (تومان)<input name="amount" inputmode="numeric" data-grouped-number value="'+clinicNumber(row.amount)+'"></label>'+
      '<p role="alert" class="doctor-error"></p><footer><button name="decision" value="rejected">رد درخواست</button><button class="solid" name="decision" value="approved">تأیید درخواست</button></footer></form>':
      row.status==='approved'?'<form data-loan-update="'+row.id+'"><label>مبلغ واقعی واریز (تومان)<input required name="amount" inputmode="numeric" data-grouped-number value="'+clinicNumber(row.approved)+'"></label>'+
      persianCalendar.field('depositDate','تاریخ واریز',patientLoanToday(),false)+'<label>مرجع بانکی<input name="reference" required maxlength="80"></label>'+
      '<label>شماره پرونده بیمار (اختیاری)<input name="record" maxlength="80"></label><p>مقصد واریز: حساب کلینیک</p><p role="alert" class="doctor-error"></p><footer><button class="solid" name="decision" value="deposited">تأیید ثبت واریز</button></footer></form>':'';
    open(row.status==='deposited'?'جزئیات واریز':depositOnly?'ثبت دستی واریز وام':'جزئیات درخواست',info(fields)+controls);
    const form=dialog.querySelector('[data-loan-update]');
    if(form)form.onsubmit=event=>{
      event.preventDefault();
      const decision=event.submitter?.value;
      const rows=readPatientLoans();
      const current=rows.find(item=>item.id===row.id)||clinicLoanRequests.find(item=>item.id===row.id);
      const error=form.querySelector('[role=alert]');
      if(!canUpdate()){error.textContent='دسترسی مدیریت وام‌ها در دسترس نیست.';return;}
      if(!current||current.status!==row.status){error.textContent='وضعیت درخواست تغییر کرده است.';return;}
      const amount=accountingAmount(form.elements.amount.value);
      const depositDate=form.elements.depositDate?.value;
      const reference=form.elements.reference?.value.trim();
      if(decision==='approved'&&(!amount||amount>current.amount)){
        error.textContent='مبلغ مصوب باید بیشتر از صفر و حداکثر برابر مبلغ درخواست باشد.';return;
      }
      if(decision==='deposited'&&(!amount||amount>current.approved||!depositDate||depositDate>patientLoanToday()||!reference)){
        error.textContent='مبلغ واقعی باید بیشتر از صفر و حداکثر برابر مبلغ مصوب باشد. تاریخ معتبر و مرجع بانکی را هم وارد کنید.';return;
      }
      if(!['approved','rejected','deposited'].includes(decision))return;
      const next={...current,status:decision,...(decision==='approved'?{approved:amount}:decision==='deposited'?
        {deposited:amount,depositDate,reference,record:form.elements.record.value.trim()||'ثبت نشده'}:{})};
      try {writePatientLoans([...rows.filter(item=>item.id!==next.id),next]);}
      catch {error.textContent='ذخیره وضعیت انجام نشد.';return;}
      active=decision;
      render();
      details(next);
    };
  }

  view.querySelector('.loan-lookup').onsubmit=event=>{
    event.preventDefault();
    const form=event.target;
    const input=form.elements.nationalId;
    const number=clinicLoanDigits(input.value.trim());
    const error=form.querySelector('[role=alert]');
    if(!/^\d{10}$/.test(number)){
      error.textContent='کد ملی باید دقیقاً ۱۰ رقم باشد.';
      return;
    }
    error.textContent='';
    const row=allRequests().find(item=>item.nationalId===number);
    const fields=[['کد ملی','<bdi>'+officeFa(number.slice(0,3))+'••••'+officeFa(number.slice(-3))+'</bdi>'],
      ['وضعیت استعلام',row?'درخواست یافت شد':'درخواستی یافت نشد']];
    if(row)fields.push(['نام بیمار',officeEsc(row.patient)],['شناسه درخواست',idLabel(row)],['وضعیت درخواست',chip(row.status)]);
    input.value='';
    open('نتیجه بررسی کد ملی',info(fields)+(row?detailButton(row,'مشاهده درخواست'):''));
  };
  filters.addEventListener('input',render);
  filters.addEventListener('change',render);
  filters.addEventListener('reset',()=>queueMicrotask(render));
  filters.addEventListener('submit',event=>{event.preventDefault();render();});
  view.addEventListener('click',event=>{
    const tab=event.target.closest('[data-loan-tab]');
    if(tab){active=tab.dataset.loanTab;render();return;}
    const deposit=event.target.closest('[data-loan-deposit]');
    if(deposit){details(allRequests().find(row=>row.id===deposit.dataset.loanDeposit&&row.status==='approved'),true);return;}
    const detail=event.target.closest('[data-loan-detail]');
    if(detail)details(allRequests().find(row=>row.id===detail.dataset.loanDetail));
  });
  dialog.onclick=event=>{
    if(event.target.closest('[data-loan-close]'))dialog.close();
    const detail=event.target.closest('[data-loan-detail]');
    if(detail)details(allRequests().find(row=>row.id===detail.dataset.loanDetail));
  };
  render();
}
