const patientLoanKey='kheirkhah-v2-patient-loans';
const patientLoanSession='kheirkhah-v2-patient-loan-code';
const patientLoanSampleCode='0000001239';
const readPatientLoans=()=>JSON.parse(localStorage.getItem(patientLoanKey)??'[]');
const writePatientLoans=rows=>localStorage.setItem(patientLoanKey,JSON.stringify(rows));
const patientLoanToday=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date());

function mountPatientLoans(view,heading){
  let code=sessionStorage.getItem(patientLoanSession)||'';
  const date=value=>officeDate.format(new Date(value+'T12:00:00Z'));
  const money=value=>clinicNumber(value)+' تومان';
  function render(){
    const row=[...readPatientLoans(),...clinicLoanRequests].find(item=>item.nationalId===code);
    heading.textContent=row?(row.status==='review'?'درخواست ثبت شد':'پیگیری درخواست وام'):'درخواست وام من';
    if(row){
      const status=row.status==='deposited'?'approved':row.status;
      const deposit=row.status==='deposited'?'واریزشده':row.status==='approved'?'در انتظار واریز':'واریز نشده';
      view.innerHTML='<section class="patient-card patient-loan-track"><div class="patient-loan-code"><span>کد پیگیری</span><strong><bdi>'+officeEsc(officeFa(row.id))+'</bdi></strong></div>'+
        '<dl class="reception-info"><div><dt>وضعیت درخواست</dt><dd><span class="loan-chip '+status+'">'+clinicLoanStatuses[status]+'</span></dd></div>'+
        '<div><dt>وضعیت واریز</dt><dd><span class="loan-chip '+(row.status==='deposited'?'deposited':row.status==='approved'?'review':'loan-unpaid')+'">'+deposit+'</span></dd></div>'+
        (row.status==='deposited'?'<div class="patient-loan-deposit-date"><dt>تاریخ واریز</dt><dd>'+date(row.depositDate)+'</dd></div>'+
          '<div class="patient-loan-deposit"><dt>مبلغ واریز</dt><dd>'+money(row.deposited)+'</dd></div>'+
          '<div class="patient-loan-destination"><dt>مقصد واریز</dt><dd>حساب کلینیک</dd></div>':'')+
        '</dl><button type="button" data-loan-reset>بررسی کد دیگر</button></section>';
      return;
    }
    const checked=code===patientLoanSampleCode;
    const samples=[['ثبت درخواست جدید',patientLoanSampleCode],['در دست بررسی','0000001234'],
      ['در انتظار واریز','0000001236'],['ردشده','0000001237'],['واریزشده','0000001238']];
    view.innerHTML='<section class="patient-card patient-loan-check"><form class="patient-request-form" data-loan-check><h2>بررسی امکان درخواست وام</h2>'+
      '<label>کد ملی بیمار<input name="nationalId" dir="ltr" inputmode="numeric" maxlength="10" autocomplete="off" required'+
      (checked?' placeholder="•••••••۱۲۳۹"':'')+'></label>'+
      '<p class="doctor-error" role="alert"></p><button class="solid">بررسی امکان درخواست</button></form>'+
      (checked?'<div class="patient-loan-eligible"><h2><span aria-hidden="true">✓</span> امکان ثبت درخواست دارید</h2>'+
      '<button class="solid" type="button" data-loan-apply>ارسال درخواست وام</button><p role="alert"></p></div>'+
      '<p class="patient-loan-explanation">نتیجه نهایی پس از بررسی حسابداری اعلام می‌شود.</p>':'')+'</section>'+
      '<details class="patient-loan-samples"><summary>داده‌های تست</summary><div>'+samples.map(([label,value])=>
        '<button type="button" data-loan-sample="'+value+'">'+label+' <bdi>'+officeFa(value)+'</bdi></button>').join('')+'</div></details>';
  }
  view.addEventListener('submit',event=>{
    event.preventDefault();
    const input=event.target.elements.nationalId;
    const value=clinicLoanDigits(input.value.trim());
    const error=event.target.querySelector('[role=alert]');
    if(!/^\d{10}$/.test(value)){error.textContent='کد ملی باید ۱۰ رقم باشد.';return;}
    if(value!==patientLoanSampleCode&&!clinicLoanRequests.some(row=>row.nationalId===value)){
      code='';sessionStorage.removeItem(patientLoanSession);
      view.querySelector('.patient-loan-eligible')?.remove();
      view.querySelector('.patient-loan-explanation')?.remove();
      error.textContent='برای این کد، امکان ثبت درخواست در محیط آزمایشی وجود ندارد.';return;
    }
    code=value;
    sessionStorage.setItem(patientLoanSession,code);
    render();
  });
  view.addEventListener('click',event=>{
    const sample=event.target.closest('[data-loan-sample]');
    if(sample){
      const form=view.querySelector('[data-loan-check]');
      form.elements.nationalId.value=sample.dataset.loanSample;
      form.requestSubmit();
      return;
    }
    if(event.target.closest('[data-loan-reset]')){
      code='';sessionStorage.removeItem(patientLoanSession);render();return;
    }
    if(!event.target.closest('[data-loan-apply]')||code!==patientLoanSampleCode)return;
    try {
      const rows=readPatientLoans();
      if(!rows.some(row=>row.nationalId===code)){
        writePatientLoans([...rows,{id:'LN-'+crypto.randomUUID().slice(0,8).toUpperCase(),nationalId:code,
          patient:'مریم احمدی (نمونه)',date:patientLoanToday(),amount:30000000,status:'review'}]);
      }
      render();
    } catch {view.querySelector('.patient-loan-eligible [role=alert]').textContent='ذخیره درخواست انجام نشد.';}
  });
  function sync(event){if(event.key===patientLoanKey&&view.isConnected)render();}
  window.addEventListener('storage',sync);
  window.addEventListener('hashchange',()=>window.removeEventListener('storage',sync),{once:true});
  render();
}
