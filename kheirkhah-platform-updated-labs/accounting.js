const accountingShareKey = 'kheirkhah-v2-accounting-shares';
const accountingCases = [
  ['دکتر تبرایی','علی رضایی','لاپاراسکوپی کیسه صفرا','2026-11-12'],
  ['دکتر تبرایی','مریم احمدی','ترمیم فتق شکمی','2026-11-12'],
  ['دکتر تبرایی','رضا کاظمی','آرتروسکوپی زانو','2026-11-13'],
  ['دکتر تبرایی','زهرا موسوی','برداشت کیست تخمدان','2026-11-14'],
  ['دکتر حسینی','آوا قاسمی','آب‌مروارید','2026-11-12'],
  ['دکتر حسینی','ندا احمدی','جراحی پلک','2026-11-13'],
  ['دکتر حسینی','کیان رحیمی','ترمیم فتق','2026-11-14'],
  ['دکتر مرادی','سارا محمدی','جراحی بینی','2026-11-14'],
  ['دکتر مرادی','امیر کارگر','جراحی گوش','2026-11-15']
].map(([doctor,patient,type,date],index)=>({id:'ج-'+officeFa(14826+index),doctor,patient,type,date}));

const accountingReviewSamples = [
  ['دکتر تبرایی','آرزو زمانی','ترمیم فتق شکمی','2026-11-25'],
  ['دکتر تبرایی','علی هاشمی','لاپاراسکوپی کیسه صفرا','2026-11-28'],
  ['دکتر حسینی','سحر رستمی','آب‌مروارید','2026-11-26'],
  ['دکتر حسینی','وحید امینی','جراحی پلک','2026-11-29'],
  ['دکتر مرادی','مینا کریمی','جراحی گوش','2026-11-26'],
  ['دکتر مرادی','حامد کاظمی','جراحی بینی','2026-11-29'],
  ['دکتر شریفی','نگار رضایی','آرتروسکوپی زانو','2026-11-24'],
  ['دکتر شریفی','سامان نوری','ترمیم رباط زانو','2026-11-27'],
  ['دکتر شریفی','مهتاب صادقی','آرتروسکوپی شانه','2026-11-29']
].map(([doctor,patient,type,date],index)=>({id:'ج-'+officeFa(14901+index),doctor,patient,type,date}));

const accountingReviewCases = [...accountingCases,...accountingReviewSamples]
  .map((row,index)=>({...row,nationalId:String(900001+index).padStart(10,'0')}));

function readAccountingCases(){
  const completed=readReceptionAppointments(readClinicSurgeryAppointments()).filter(row=>row.status==='confirmed'&&row.completedAt);
  return [...accountingReviewCases,...completed.map(row=>({id:row.id,doctor:row.doctor,doctorId:row.doctorId,
    patient:row.name,type:row.type||'جراحی',date:row.d,nationalId:row.nationalId??''}))];
}

function accountingDemoDueDate(offset=7) {
  const day = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date());
  const due = new Date(day+'T12:00:00Z');
  due.setUTCDate(due.getUTCDate()+offset);
  return due.toISOString().slice(0,10);
}

function readAccountingShares() {
  const sampleCases = doctor=>accountingCases.filter(row=>row.doctor===doctor)
    .map(row=>({...row,id:'نمونه-'+row.id,date:'2026-11-12'}));
  const samples = [
    {doctor:'دکتر تبرایی',mode:'total',date:'2026-11-12',total:28000000,dueDate:'2026-11-25',cases:sampleCases('دکتر تبرایی'),
      payments:[{id:'sample-transfer',method:'حواله',status:'paid',amount:10000000,date:'2026-11-12',reference:'۷۸۴۵۲۰'},
        {id:'sample-review-overdue',method:'چک',status:'planned',amount:5000000,date:accountingDemoDueDate(-3),reference:'۷۸۴۵۲۱'},
        {id:'sample-review-today',method:'حواله',status:'planned',amount:4000000,date:accountingDemoDueDate(0),reference:''},
        {id:'sample-review-upcoming',method:'چک',status:'planned',amount:3000000,date:accountingDemoDueDate(5),reference:'۷۸۴۵۲۲'}]},
    {doctor:'دکتر حسینی',mode:'total',date:'2026-11-12',total:12000000,dueDate:accountingDemoDueDate(),cases:sampleCases('دکتر حسینی')},
    {doctor:'دکتر مرادی',mode:'total',date:'2026-11-12',total:16000000,cases:sampleCases('دکتر مرادی'),
      payments:[{id:'sample-settlement',method:'حواله',status:'paid',amount:16000000,date:'2026-11-15',reference:'۷۸۴۵۳۱'}]}
  ];
  const rows = JSON.parse(localStorage.getItem(accountingShareKey) ?? 'null') ?? samples;
  if (!Array.isArray(rows)) throw Error('Invalid accounting records');
  return rows;
}

function accountingAmount(value) {
  const digits = value.trim().replace(/[۰-۹٠-٩]/g,digit=>String('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩'.indexOf(digit)%10)).replace(/[,٬]/g,'');
  if (!/^\d+$/.test(digits)) return 0;
  const amount = Number(digits);
  return Number.isSafeInteger(amount) ? amount : 0;
}

function accountingOutstanding(entry) {
  const payments = entry.payments ?? [];
  const scheduled = payments.filter(row=>row.status==='planned').map(row=>({amount:row.amount,date:row.date}));
  const unallocated = entry.total-payments.reduce((sum,row)=>sum+(['paid','planned'].includes(row.status)?row.amount:0),0);
  return unallocated>0?[...scheduled,{amount:unallocated,date:entry.dueDate||''}]:scheduled;
}

function accountingFlowStatus(row,today){
  if(row.status==='paid')return 'paid';
  if(!row.date||row.date>today)return 'upcoming';
  return row.date===today?'today':'overdue';
}

function mountAccounting(root,section) {
  const loans = section==='loans';
  const archive = section==='history';
  const payable = section!=='review';
  const esc = officeEsc;
  const fa = clinicNumber;
  const money = n => fa(n)+' تومان';
  const date = d => officeDate.format(new Date(d+'T12:00:00Z'));
  const table = (heads,rows) => '<div class="doctor-table-wrap"><table><thead><tr>'+heads.map(title=>'<th scope="col">'+title+'</th>').join('')+
    '</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  const link = (path,label,active) => '<a href="'+path+'"'+(active?' aria-current="page"':'')+'>'+label+'</a>';
  let doctor = '', query = '', mode = 'total', selected = new Set(), amounts = {};
  let shares = [];
  let terms = [];
  let dueTab = 'upcoming', dueDate = '';
  const title = loans?'وام‌ها':archive?'سوابق پرداخت':payable?'حساب‌های پرداختنی':'بررسی حساب‌ها';
  root.innerHTML = '<section class="doctor-shell office-shell accounting-shell"><div class="office-layout"><aside class="reception-sidebar">'+
    '<a class="reception-brand" href="#"><span><strong>کلینیک خیرخواه</strong><small>پنل حسابداری</small></span></a>'+
    '<div class="reception-nav accounting-nav" role="navigation" aria-label="منوی حسابداری"><span aria-disabled="true">داشبورد</span>'+
    link('#accounting/review','بررسی حساب‌ها',!payable)+'<div class="accounting-subnav"><strong>حسابداری</strong>'+
    link('#accounting/payables','حساب‌های پرداختنی',payable&&!archive&&!loans)+link('#accounting/history','سوابق پرداخت',archive)+'</div>'+
    link('#accounting/loans','وام‌ها',loans)+'</div></aside><div class="office-main"><header class="office-title"><h1 tabindex="-1">'+title+'</h1></header>'+
    '<section class="office-board"><p class="accounting-message" role="status"></p>'+
    (loans?'':'<label class="accounting-search">جست‌وجوی پزشک<input type="search" placeholder="نام پزشک"></label>')+(payable?'':'<div class="accounting-cards"></div>')+
    '<div class="accounting-work"></div></section></div></div><dialog class="doctor-dialog reception-dialog" aria-labelledby="accounting-dialog-title"></dialog></section>';
  const shell = root.querySelector('.accounting-shell');
  const work = shell.querySelector('.accounting-work');
  const dialog = shell.querySelector('dialog');
  const message = shell.querySelector('[role=status]');
  if(loans){mountAccountingLoans(work,dialog);return;}
  const pending = () => {
    const posted = new Set(shares.flatMap(entry=>entry.cases.map(row=>row.id)));
    return readAccountingCases().filter(row=>!posted.has(row.id));
  };
  const doctorKey=row=>row.doctorId??row.doctor;
  const doctorRows=()=>pending().filter(row=>doctorKey(row)===doctor);
  function drawCards() {
    const rows = pending();
    const doctors=[...new Map(rows.map(row=>[doctorKey(row),row.doctor])).entries()].filter(([,name])=>name.includes(query));
    shell.querySelector('.accounting-cards').innerHTML=doctors.length?doctors.map(([key,name])=>'<button type="button" data-account-doctor="'+esc(key)+'" aria-pressed="'+(doctor===key)+'">'+
      '<strong>'+esc(name)+'</strong><span>'+fa(rows.filter(row=>doctorKey(row)===key).length)+' عمل بررسی‌نشده</span></button>').join(''):
      '<p class="office-empty">'+(rows.length?'پزشکی با این نام پیدا نشد.':'همهٔ عمل‌ها بررسی شده‌اند.')+'</p>';
  }
  function drawWork() {
    if (payable) {
      const accounts = shares.map((entry,index)=>({entry,index})).filter(({entry})=>entry.doctor.includes(query));
      if(archive){
        work.innerHTML=renderHistoryList(accounts);
        return;
      }
      const currentDay=today();
      const items=accounts.filter(({entry})=>balance(entry)>0)
        .map(row=>({...row,amounts:accountingOutstanding(row.entry).filter(item=>
          (item.date&&item.date<currentDay?'overdue':'upcoming')===dueTab)}))
        .filter(row=>row.amounts.length);
      const tabs='<div class="office-voice-tabs accounting-history-tabs" role="group" aria-label="سررسید حساب‌های پرداختنی">'+
        [['upcoming','در انتظار سررسید'],['overdue','از سررسید گذشته']].map(([value,label])=>
          '<button type="button" data-due-tab="'+value+'" aria-pressed="'+(value===dueTab)+'" class="'+(value===dueTab?'solid':'')+'">'+label+'</button>').join('')+'</div>';
      work.innerHTML=tabs+(items.length?table(['پزشک','حساب جراحی','ماندهٔ این تب','سررسید','عملیات'],items.map(({entry,index,amounts})=>{
        const dates=[...new Set(amounts.map(row=>row.date).filter(Boolean))].sort();
        return [esc(entry.doctor),surgeryPeriod(shareCases(entry)),money(amounts.reduce((sum,row)=>sum+row.amount,0)),
          dates.length?dates.map(date).join('، ')+(amounts.some(row=>!row.date)?'، تعیین نشده':''):'تعیین نشده',
          '<div class="accounting-account-actions"><button type="button" class="solid" data-account-payment="'+index+'">ثبت پرداخت</button>'+
          '<button type="button" data-account-flow="'+index+'">بررسی</button></div>'];
      })):'<p class="office-empty">'+(query?'حسابی مطابق جست‌وجو پیدا نشد.':'در این وضعیت مانده‌ای وجود ندارد.')+'</p>');
      return;
    }
    const rows=doctorRows();
    if(!rows.length){work.innerHTML='';return;}
    const chosen=rows.filter(row=>selected.has(row.id));
    const input = (key,label,disabled=false) => '<input aria-label="'+esc(label)+'" data-share="'+esc(key)+'" data-grouped-number inputmode="numeric" maxlength="22" value="'+esc(clinicGroupedDigits(amounts[key]||''))+'" placeholder="مبلغ به تومان"'+(disabled?' disabled':'')+'>';
    const headers=['<input type="checkbox" data-select-all aria-label="انتخاب همه عمل‌ها" '+(chosen.length===rows.length?'checked':'')+'>',
      'نام و نام خانوادگی بیمار','کد ملی','نوع عمل','پزشک','تاریخ عمل'];
    if(mode==='each')headers.push('سهم پزشک (تومان)');
    work.innerHTML='<form class="accounting-form"><h2>عمل‌های بررسی‌نشدهٔ '+esc(rows[0].doctor)+' <small>('+fa(rows.length)+' مورد)</small></h2>'+
      '<fieldset><legend>روش ثبت سهم</legend><div class="accounting-modes">'+
      [['total','مبلغ یکجا'],['each','مبلغ هر عمل']].map(([key,label])=>'<label><input type="radio" name="mode" value="'+key+'" '+(mode===key?'checked':'')+'>'+label+'</label>').join('')+
      '</div><div class="accounting-share-table">'+table(headers,rows.map(row=>[
        '<input type="checkbox" data-select-case="'+esc(row.id)+'" aria-label="انتخاب '+esc(row.patient)+'" '+(selected.has(row.id)?'checked':'')+'>',
        esc(row.patient),'<bdi>'+officeFa(row.nationalId)+'</bdi>',esc(row.type),esc(row.doctor),date(row.date),
        ...(mode==='each'?[input(row.id,'سهم پزشک برای '+row.patient,!selected.has(row.id))]:[])
      ]))+'</div>'+
      (mode==='total'?'<div class="accounting-amounts"><label>مبلغ یکجا برای '+fa(chosen.length)+' عمل'+input('total','مبلغ یکجا به تومان',!chosen.length)+'</label></div>':'')+
      '</fieldset>'+
      paymentTerms()+'<div data-share-due>'+persianCalendar.field('share-due','سررسید ماندهٔ بدون برنامه',dueDate,false)+'</div><p class="doctor-error" role="alert"></p><button class="solid" '+(chosen.length?'':'disabled')+'>مرور ثبت</button></form>';
    updateTotal();
  }
  function total() {
    return mode==='total'?accountingAmount(amounts.total||''):[...selected].reduce((sum,id)=>sum+accountingAmount(amounts[id]||''),0);
  }
  function termDate(row){
    return row.method==='نقد'?'<span class="accounting-cash-date">امروز · پرداخت‌شده</span>':
      persianCalendar.field('date',row.method==='چک'?'سررسید چک':'تاریخ حواله',row.date,false);
  }
  function paymentTerms() {
    const options = (items,current)=>items.map(([value,label])=>'<option value="'+value+'"'+(value===current?' selected':'')+'>'+label+'</option>').join('');
    const field = (name,label,value,attrs='')=>'<label>'+label+'<input name="'+name+'" value="'+esc(value)+'" '+attrs+'></label>';
    return '<fieldset><legend>شرایط پرداخت</legend>'+ (terms.length?
      '<div class="accounting-term-grid"><div class="accounting-term-head" aria-hidden="true">'+
      ['روش پرداخت','مبلغ (تومان)','تاریخ پرداخت یا سررسید','مرجع پرداخت',''].map(label=>'<span>'+label+'</span>').join('')+'</div>'+
      terms.map((row,index)=>
        '<div class="accounting-term" role="group" aria-label="پرداخت '+fa(index+1)+'" data-term="'+index+'">'+
        '<label><span>روش پرداخت</span><select name="method">'+options(methods.map(method=>[method,method]),row.method)+'</select></label>'+
        field('amount','<span>مبلغ (تومان)</span>',clinicGroupedDigits(row.amount),'data-grouped-number inputmode="numeric" maxlength="22" placeholder="مبلغ"')+
        '<div data-term-date>'+termDate(row)+'</div>'+
        '<div data-term-reference>'+referenceField(row.method,row.reference,false)+'</div>'+
        '<button type="button" data-remove-term="'+index+'" aria-label="حذف پرداخت '+fa(index+1)+'">×</button></div>').join('')+
      '</div>':'')+
      '<div class="accounting-term-actions"><button type="button" data-add-term>＋ افزودن ردیف پرداخت</button></div>'+
      '<details class="accounting-check-builder"><summary>تولید چند چک</summary><div class="accounting-payment-fields">'+
      field('check-count','تعداد چک','3','inputmode="numeric" maxlength="2"')+
      field('check-gap','فاصله بین چک‌ها','1','inputmode="numeric" maxlength="3"')+
      '<label>واحد فاصله<select name="check-unit"><option value="month">ماه شمسی</option><option value="day">روز</option></select></label>'+
      persianCalendar.field('check-first','اولین سررسید','',false)+
      field('check-total','مبلغ کل چک‌ها (تومان)','','data-grouped-number inputmode="numeric" maxlength="22" placeholder="پیش‌فرض: مانده بدون برنامه"')+
      '</div><p class="doctor-error" role="alert" data-check-error></p><button type="button" class="solid" data-generate-checks>تولید چک‌ها</button></details>'+
      '<div class="accounting-term-summary" data-term-summary></div></fieldset>';
  }
  function updateTotal(){
    const sum = status=>terms.filter(row=>row.status===status).reduce((amount,row)=>amount+accountingAmount(row.amount),0);
    const done=sum('paid'), scheduled=sum('planned'), remaining=total()-done-scheduled;
    work.querySelector('[data-share-due]').hidden=remaining<=0;
    const dated=terms.filter(row=>row.status==='planned'&&row.date).reduce((amount,row)=>amount+accountingAmount(row.amount),0);
    const covered=dated+(dueDate?Math.max(0,remaining):0);
    const uncovered=Math.max(0,total()-done-covered);
    const summary=work.querySelector('[data-term-summary]');
    summary.dataset.coverage=!total()?'empty':remaining<0||uncovered>0?'incomplete':'complete';
    summary.innerHTML=[
      ['سهم پزشک',total(),'share'],['پرداخت‌شده',done,'paid'],['برنامه‌ریزی‌شده',covered,'planned'],
      ['ماندهٔ بدون برنامه',uncovered,uncovered>0?'missing':'covered']
    ].map(([label,amount,kind])=>'<span class="accounting-summary-'+kind+'">'+label+'<strong>'+money(amount)+'</strong></span>').join('')+
      (remaining<0?'<strong class="doctor-error">جمع ردیف‌های پرداخت از سهم بیشتر است.</strong>':'');
  }
  function refresh(){if(!payable)drawCards();drawWork();}
  function persist(entry) {
    const current=readAccountingShares();
    const posted=new Set(current.flatMap(item=>item.cases.map(row=>row.id)));
    if(entry.cases.some(row=>posted.has(row.id))) return false;
    const next=[...current,entry];
    localStorage.setItem(accountingShareKey,JSON.stringify(next));
    shares=next;
    return true;
  }

  const payments = entry => entry.payments ?? [];
  const sumPayments = (entry,status)=>payments(entry).filter(row=>row.status===status).reduce((sum,row)=>sum+row.amount,0);
  const paid = entry => sumPayments(entry,'paid');
  const planned = entry => sumPayments(entry,'planned');
  const balance = entry => entry.total-paid(entry);
  const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date());
  const methods = ['نقد','حواله','چک'];
  const referenceLabel = method=>method==='چک'?'شماره چک':'شماره پیگیری حواله';
  const referenceField = (method,value='',requireCheck=true)=>method==='نقد'?'':
    '<label>'+referenceLabel(method)+'<input name="reference" maxlength="80" value="'+esc(value)+'"'+(method==='چک'&&requireCheck?' required':'')+'></label>';


  function paymentReference(row){
    return row.method==='نقد'||!row.reference?'—':referenceLabel(row.method)+' · '+esc(row.reference);
  }

  const shareCases=clinicShareCases;

  function surgeryPeriod(cases){
    const dates=[...new Set(cases.map(row=>row.date).filter(Boolean))].sort();
    if(!dates.length)return 'تاریخ عمل ثبت نشده';
    return dates.length===1?date(dates[0]):date(dates[0])+' تا '+date(dates.at(-1));
  }

  function surgeryTable(cases){
    return table(['کد عمل','بیمار','نوع عمل','تاریخ عمل'],
      cases.map(row=>[esc(row.id),esc(row.patient||'—'),esc(row.type||'—'),row.date?date(row.date):'—']));
  }

  function renderHistoryList(accounts){
    const rows=accounts.flatMap(({entry})=>payments(entry).filter(row=>row.status==='paid')
      .map(row=>({row,entry,actual:row.paidDate||row.date}))).sort((a,b)=>b.actual.localeCompare(a.actual));
    return rows.length?table(['تاریخ پرداخت','پزشک','مبلغ','روش','بابت سهم جراحی','مرجع پرداخت'],
      rows.map(({row,entry,actual})=>[date(actual),esc(entry.doctor),money(row.amount),esc(row.method),
        surgeryPeriod(shareCases(entry)),paymentReference(row)])):
      '<p class="office-empty">پرداخت انجام‌شده‌ای برای نمایش وجود ندارد.</p>';
  }

  function openAccountFlow(index){
    const entry=shares[index];
    const currentDay=today();
    const available=balance(entry)-planned(entry);
    const cases=shareCases(entry);
    const rows=[...payments(entry).map(row=>({...row,kind:accountingFlowStatus(row,currentDay)})),
      ...(available>0?[{kind:accountingFlowStatus({date:entry.dueDate},currentDay),amount:available,date:entry.dueDate,method:'تعیین نشده'}]:[])];
    const statuses={
      overdue:'از سررسید گذشته',today:'سررسید امروز',upcoming:'در انتظار سررسید',paid:'پرداخت‌شده'
    };
    const priority=Object.keys(statuses);
    rows.sort((a,b)=>priority.indexOf(a.kind)-priority.indexOf(b.kind)||
      (a.paidDate||a.date||'').localeCompare(b.paidDate||b.date||''));
    const movement=rows.length?table(['وضعیت','روش پرداخت','مبلغ (تومان)','تاریخ پرداخت / سررسید','مرجع پرداخت','عملیات'],
      rows.map(row=>[
        '<span class="accounting-flow-status" data-status="'+row.kind+'">'+statuses[row.kind]+'</span>',
        esc(row.method),fa(row.amount),row.method==='نقد'&&row.kind!=='paid'?'—':row.paidDate||row.date?date(row.paidDate||row.date):'تعیین نشده',
        paymentReference(row),row.kind==='paid'?'—':
          '<button type="button" class="solid" data-flow-pay="'+esc(row.id||'')+'">پرداخت</button>'
      ])):'<p class="office-empty">پرداختی برای این حساب ثبت نشده است.</p>';
    dialog.classList.remove('accounting-payment-dialog','accounting-compact-payment');
    dialog.classList.add('accounting-flow-dialog');
    dialog.innerHTML='<header><h2 id="accounting-dialog-title">بررسی حساب · '+esc(entry.doctor)+'</h2>'+
      '<button type="button" class="reception-close" data-flow-close aria-label="بستن">×</button></header>'+
      '<div class="accounting-flow-period"><div><span>بازهٔ انجام جراحی</span><strong>'+surgeryPeriod(cases)+'</strong></div>'+
      '<span class="accounting-flow-count">'+fa(cases.length)+' عمل</span></div>'+
      '<dl class="accounting-ledger-totals">'+[['کل سهم',entry.total],['پرداخت‌شده',paid(entry)],['مانده',balance(entry)]]
        .map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+money(value)+'</dd></div>').join('')+'</dl>'+
      '<div class="accounting-flow-table">'+movement+'</div><details><summary>عمل‌های مشمول همین حساب</summary>'+surgeryTable(cases)+'</details>';
    if(!dialog.open)dialog.showModal();
    dialog.querySelector('[data-flow-close]').onclick=()=>dialog.close();
    for(const button of dialog.querySelectorAll('[data-flow-pay]'))button.onclick=()=>{
      if(button.dataset.flowPay)openScheduledPayment(index,button.dataset.flowPay,()=>openAccountFlow(index));
      else openPayments(index,()=>openAccountFlow(index));
    };
  }

  function openScheduledPayment(index,id,back){
    const entry=shares[index];
    const row=payments(entry).find(item=>item.id===id&&item.status==='planned');
    if(!row){back();return;}
    dialog.classList.remove('accounting-flow-dialog');
    dialog.classList.add('accounting-payment-dialog','accounting-compact-payment');
    dialog.innerHTML='<header><h2 id="accounting-dialog-title">ثبت پرداخت · '+esc(entry.doctor)+'</h2>'+
      '<button type="button" class="reception-close" data-back aria-label="بازگشت">×</button></header>'+
      '<div class="accounting-payment-context"><div><span>مبلغ '+esc(row.method)+'</span><strong>'+money(row.amount)+'</strong></div>'+
      (row.method!=='نقد'&&row.date?'<div><span>سررسید ثبت‌شده</span><strong>'+date(row.date)+'</strong></div>':'')+'</div>'+
      '<form class="accounting-payment-form">'+(row.method==='نقد'?'':persianCalendar.field('date','تاریخ انجام پرداخت',today(),false))+
      referenceField(row.method,row.reference||'')+
      '<p class="doctor-error" role="alert"></p><footer><button type="button" data-back>بازگشت</button><button class="solid">تأیید پرداخت</button></footer></form>';
    for(const button of dialog.querySelectorAll('[data-back]'))button.onclick=back;
    dialog.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      const data=new FormData(event.target);
      const paidDate=row.method==='نقد'?today():data.get('date');
      const reference=String(data.get('reference')||'').trim();
      const error=event.target.querySelector('[role=alert]');
      if(!paidDate||paidDate>today()||(row.method==='چک'&&!reference)){
        error.textContent='تاریخ معتبر و برای چک، شمارهٔ چک را وارد کن.';
        return;
      }
      try {
        updatePayments(index,record=>{
          if(!payments(record).some(item=>item.id===id&&item.status==='planned'))throw new Error();
          return payments(record).map(item=>item.id===id?{...item,status:'paid',paidDate,reference}:item);
        });
        message.textContent='پرداخت ثبت شد و در سوابق پرداخت قابل مشاهده است.';
        back();
      } catch {error.textContent='ثبت پرداخت انجام نشد. ممکن است این ردیف قبلاً پرداخت شده باشد.';}
    };
  }

  function updatePayments(index,change) {
    const current=readAccountingShares();
    const entry=current[index];
    current[index]={...entry,payments:change(entry)};
    localStorage.setItem(accountingShareKey,JSON.stringify(current));
    shares=current;
    refresh();
  }

  function openPayments(index,back) {
    const entry=shares[index];
    const available=balance(entry)-planned(entry);
    const rows=payments(entry).filter(row=>row.status==='planned');
    dialog.classList.remove('accounting-flow-dialog');
    dialog.classList.add('accounting-payment-dialog','accounting-compact-payment');
    dialog.innerHTML='<header><h2 id="accounting-dialog-title">'+(balance(entry)>0?'ثبت پرداخت':'جزئیات پرداخت')+' · '+esc(entry.doctor)+'</h2>'+
      '<button type="button" class="reception-close" data-payment-close aria-label="بستن">×</button></header>'+
      '<dl class="reception-info">'+[['مانده حساب',balance(entry)],['مانده بدون برنامه',available]]
        .map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+money(value)+'</dd></div>').join('')+'</dl>'+
      (rows.length?'<h3>پرداخت‌های برنامه‌ریزی‌شده</h3>'+table(['روش','مبلغ','سررسید','عملیات'],rows.map(row=>[
        esc(row.method),money(row.amount),row.method==='نقد'?'—':row.date?date(row.date):'تعیین نشده',
        '<button type="button" data-complete-payment="'+esc(row.id)+'">پرداخت</button>'
      ])):'')+
      '<p class="doctor-error" data-payment-error role="alert"></p>'+
      (available>0?'<form class="accounting-payment-form"><h3>اطلاعات پرداخت</h3><p class="accounting-total"><span>مانده پس از پرداخت</span><strong data-after-payment>'+money(balance(entry))+'</strong></p><div class="accounting-payment-fields">'+

        '<label>روش پرداخت<select name="method">'+methods.map(method=>'<option>'+method+'</option>').join('')+'</select></label>'+
        '<label>مبلغ (تومان)<input name="amount" data-grouped-number inputmode="numeric" maxlength="22" required></label>'+
        '<div data-payment-date></div><div data-payment-reference hidden></div></div>'+
        '<footer><button type="button" data-payment-close>انصراف</button><button class="solid">تأیید پرداخت</button></footer></form>':'');
    if(!dialog.open)dialog.showModal();
    const error=dialog.querySelector('[data-payment-error]');
    for(const button of dialog.querySelectorAll('[data-payment-close]'))button.onclick=()=>back?back():dialog.close();
    for(const button of dialog.querySelectorAll('[data-complete-payment]'))button.onclick=()=>
      openScheduledPayment(index,button.dataset.completePayment,()=>openPayments(index,back));
    const form=dialog.querySelector('form');
    if(!form)return;
    const showBalance=()=>{
      const amount=accountingAmount(form.elements.amount.value);
      form.querySelector('[data-after-payment]').textContent=amount>available?'مبلغ بیش از ماندهٔ بدون برنامه است':
        money(balance(entry)-(form.elements.method.value==='نقد'?amount:0));
    };
    function syncFields(){
      const method=form.elements.method.value;
      const cash=method==='نقد';
      const dateArea=form.querySelector('[data-payment-date]');
      dateArea.hidden=cash;
      dateArea.innerHTML=cash?'':persianCalendar.field('date',method==='چک'?'سررسید چک':'تاریخ حواله','',false);
      const refArea=form.querySelector('[data-payment-reference]');
      refArea.innerHTML=referenceField(method,'',false);
      refArea.hidden=cash;
      form.querySelector('button.solid').textContent=cash?'تأیید پرداخت':'ثبت برنامه پرداخت';
      showBalance();
    }
    form.elements.method.onchange=syncFields;
    form.addEventListener('input',showBalance);
    syncFields();
    form.onsubmit=event=>{
      event.preventDefault();
      const data=Object.fromEntries(new FormData(form));
      const amount=accountingAmount(data.amount);
      const reference=(data.reference||'').trim();
      const cash=data.method==='نقد';
      const status=cash?'paid':'planned';
      const paymentDate=cash?today():data.date;
      if(!amount||!paymentDate){
        error.textContent=cash?'مبلغ معتبر وارد کن.':'مبلغ و تاریخ معتبر وارد کن.';
        return;
      }
      try {
        updatePayments(index,record=>{
          if(amount>balance(record)-planned(record))throw new RangeError();
          return [...payments(record),{id:crypto.randomUUID(),method:data.method,status,date:paymentDate,amount,reference}];
        });
        if(back)back();else openPayments(index);
        message.textContent=balance(shares[index])===0?'حساب تسویه شد و به سوابق پرداخت منتقل شد.':'اطلاعات پرداخت ثبت شد.';
      } catch(failure) {error.textContent=failure instanceof RangeError?'مبلغ از ماندهٔ بدون برنامه بیشتر است.':'ذخیره انجام نشد. دوباره تلاش کن.';}
    };
  }

  shell.querySelector('input[type=search]')?.addEventListener('input',event=>{
    query=event.target.value.trim();
    if(payable)drawWork();else drawCards();
  });
  shell.addEventListener('click',event=>{
    const tabButton=event.target.closest('[data-due-tab]');
    if(tabButton){
      dueTab=tabButton.dataset.dueTab;
      drawWork();
      work.querySelector('[data-due-tab="'+dueTab+'"]')?.focus();
      return;
    }
    const flowButton=event.target.closest('[data-account-flow]');
    if(flowButton){openAccountFlow(Number(flowButton.dataset.accountFlow));return;}
    const paymentButton=event.target.closest('[data-account-payment]');
    if(paymentButton){openPayments(Number(paymentButton.dataset.accountPayment));return;}
    const button=event.target.closest('[data-account-doctor]');
    if(!button)return;
    doctor=button.dataset.accountDoctor;
    selected=new Set(doctorRows().map(row=>row.id));
    mode='total';
    amounts={};
    terms=[];
    dueDate='';
    message.textContent='';
    refresh();
    work.querySelector('h2').setAttribute('tabindex','-1');
    work.querySelector('h2').focus();
  });
  function generateChecks(builder) {
    const get = name=>builder.querySelector('[name="'+name+'"]').value;
    const count=accountingAmount(get('check-count'));
    const gap=accountingAmount(get('check-gap'));
    const monthly=get('check-unit')==='month';
    const first=get('check-first');
    const remaining=total()-terms.reduce((sum,row)=>sum+accountingAmount(row.amount),0);
    const amount=get('check-total').trim()?accountingAmount(get('check-total')):remaining;
    const error=builder.querySelector('[data-check-error]');
    if(count<1||count>60||gap<1||gap>(monthly?24:365)||!first){
      error.textContent='تعداد ۱ تا ۶۰، فاصله معتبر (تا ۲۴ ماه یا ۳۶۵ روز) و اولین سررسید را وارد کن.';
      return;
    }
    if(!Number.isSafeInteger(amount)||amount<count||amount>remaining){
      error.textContent='مبلغ کل چک‌ها باید برای تقسیم کافی باشد و از مانده بدون برنامه بیشتر نباشد.';
      return;
    }
    const part=Math.floor(amount/count);
    const remainder=amount%count;
    const start=terms.length;
    const firstTime=Date.parse(first+'T12:00:00Z');
    for(let i=0;i<count;i++){
      const date=monthly?persianCalendar.addMonths(first,i*gap):new Date(firstTime+i*gap*86400000).toISOString().slice(0,10);
      terms.push({method:'چک',status:'planned',amount:String(part+(i===count-1?remainder:0)),date,reference:''});
    }
    drawWork();
    work.querySelector('[data-term="'+start+'"] [name=amount]').focus();
  }
  work.addEventListener('click',event=>{
    const generate=event.target.closest('[data-generate-checks]');
    if(generate){generateChecks(generate.closest('details'));return;}
    const add=event.target.closest('[data-add-term]');
    const remove=event.target.closest('[data-remove-term]');
    if(!add&&!remove)return;
    if(add)terms.push({status:'paid',method:'نقد',amount:'',date:today(),reference:''});
    else terms.splice(Number(remove.dataset.removeTerm),1);
    drawWork();
    (add?work.querySelector('[data-term="'+(terms.length-1)+'"] [name=method]'):work.querySelector('[data-add-term]'))?.focus();
  });
  function captureTerm(field){
    const row=field.closest('[data-term]');
    if(!row)return false;
    const term=terms[Number(row.dataset.term)];
    if(field.name==='method'){
      if(term.method===field.value)return true;
      term.method=field.value;
      term.status=term.method==='نقد'?'paid':'planned';
      term.date=term.status==='paid'?today():'';
      term.reference='';
      row.querySelector('[data-term-date]').innerHTML=termDate(term);
      row.querySelector('[data-term-reference]').innerHTML=referenceField(term.method,'',false);
    }else term[field.name]=field.value;
    updateTotal();
    return true;
  }
  work.addEventListener('keydown',event=>{
    const builder=event.target.closest('.accounting-check-builder');
    if(builder&&event.key==='Enter'&&event.target.matches('input')){event.preventDefault();generateChecks(builder);}
  });
  work.addEventListener('input',event=>{
    if(captureTerm(event.target))return;
    const key=event.target.dataset.share;
    if(key){amounts[key]=event.target.value;updateTotal();}
  });
  work.addEventListener('change',event=>{
    const field=event.target;
    if(captureTerm(field))return;
    if(field.name==='share-due'){dueDate=field.value;updateTotal();return;}
    if(field.name==='mode')mode=field.value;
    else if(field.hasAttribute('data-select-all'))selected=new Set(field.checked?doctorRows().map(row=>row.id):[]);
    else if(field.dataset.selectCase){
      if(field.checked)selected.add(field.dataset.selectCase);
      else selected.delete(field.dataset.selectCase);
    } else return;
    const selector = field.name==='mode'?'[name=mode][value="'+field.value+'"]':field.dataset.selectCase?
      '[data-select-case="'+field.dataset.selectCase+'"]':'[data-select-all]';
    drawWork();
    work.querySelector(selector)?.focus();
  });
  work.addEventListener('submit',event=>{
    event.preventDefault();
    const doctorName=doctorRows()[0]?.doctor;
    const cases=doctorRows().filter(row=>selected.has(row.id)).map(row=>({id:row.id,...(mode==='each'?{amount:accountingAmount(amounts[row.id]||'')}:{})}));
    const sum=total();
    if(!cases.length||!Number.isSafeInteger(sum)||!sum||(mode==='each'&&cases.some(row=>!row.amount))){
      work.querySelector('[role=alert]').textContent='برای سهم انتخاب‌شده مبلغ صحیح و بزرگ‌تر از صفر وارد کن.';
      return;
    }
    const paymentRows=terms.map(row=>{
      const cash=row.method==='نقد';
      return {...row,amount:accountingAmount(row.amount),status:cash?'paid':'planned',
        date:cash?today():row.date,reference:cash?'':row.reference.trim()};
    });
    const error=work.querySelector('[role=alert]');
    if(paymentRows.some(row=>!row.amount||!row.date)){
      error.textContent='برای هر ردیف مبلغ معتبر و برای حواله یا چک تاریخ را وارد کن.';
      return;
    }
    const unallocated=sum-paymentRows.reduce((amount,row)=>amount+row.amount,0);
    if(unallocated<0){
      error.textContent='جمع ردیف‌های پرداخت از سهم ثبت‌شده بیشتر است.';
      return;
    }
    if(unallocated>0&&!dueDate){
      error.textContent='سررسید ماندهٔ بدون برنامه را مشخص کن.';
      work.querySelector('[data-share-due] button').focus();
      return;
    }
    const entryDueDate=unallocated>0?dueDate:'';
    error.textContent='';
    dialog.classList.remove('accounting-flow-dialog','accounting-compact-payment');
    dialog.classList.toggle('accounting-payment-dialog',paymentRows.length>0);
    dialog.innerHTML='<header><h2 id="accounting-dialog-title">تأیید سهم جراحی</h2><button type="button" class="reception-close" aria-label="بستن">×</button></header>'+
      '<form><dl class="reception-info"><div><dt>پزشک</dt><dd>'+esc(doctorName)+'</dd></div><div><dt>تعداد عمل</dt><dd>'+fa(cases.length)+'</dd></div></dl>'+
      '<p class="accounting-total"><span>مبلغ کل</span><strong>'+money(sum)+'</strong></p>'+
      (entryDueDate?'<p>سررسید ماندهٔ بدون برنامه: '+date(entryDueDate)+'</p>':'')+
      (paymentRows.length?table(['روش','مبلغ','وضعیت','تاریخ','مرجع پرداخت'],paymentRows.map(row=>[
        esc(row.method),money(row.amount),row.status==='paid'?'پرداخت‌شده':'برنامه‌ریزی‌شده',date(row.date),paymentReference(row)
      ])):'')+
      '<p class="doctor-error" role="alert"></p><footer><button type="button">انصراف</button><button class="solid">ثبت سهم و شرایط پرداخت</button></footer></form>';
    for(const button of dialog.querySelectorAll('[type=button]'))button.onclick=()=>dialog.close();
    dialog.querySelector('form').onsubmit=submit=>{
      submit.preventDefault();
      try {
        const entry={doctor:doctorName,mode,cases:cases.map(row=>({...readAccountingCases().find(item=>item.id===row.id),...row})),total:sum,date:today(),dueDate:entryDueDate,payments:paymentRows.map(row=>({...row,id:crypto.randomUUID()}))};
        const saved=persist(entry);
        if(!saved)shares=readAccountingShares();
        selected.clear();
        amounts={};
        terms=[];
        dueDate='';
        if(!doctorRows().length)doctor='';
        dialog.close();
        refresh();
        message.textContent=saved?fa(cases.length)+' عمل و شرایط پرداخت ثبت شد. '+(balance(entry)===0?'حساب در سوابق پرداخت قرار گرفت.':'مانده در حساب‌های پرداختنی قرار گرفت.'):'بعضی از عمل‌های انتخاب‌شده قبلاً ثبت شده‌اند.';
      } catch {dialog.querySelector('[role=alert]').textContent='ذخیره انجام نشد. دوباره تلاش کن.';}
    };
    dialog.showModal();
  });
  try {shares=readAccountingShares();refresh();}
  catch {message.textContent='خواندن حساب‌های ذخیره‌شده ممکن نیست.';}
}
