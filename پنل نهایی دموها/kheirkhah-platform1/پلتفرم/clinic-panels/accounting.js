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

function readAccountingShares() {
  const sampleCases = doctor=>accountingCases.filter(row=>row.doctor===doctor)
    .map(row=>({...row,id:'نمونه-'+row.id,date:'2026-11-12'}));
  const samples = [
    {doctor:'دکتر تبرایی',mode:'total',date:'2026-11-12',total:28000000,cases:sampleCases('دکتر تبرایی'),
      payments:[{id:'sample-transfer',method:'حواله',status:'paid',amount:10000000,date:'2026-11-12',reference:'۷۸۴۵۲۰'}]},
    {doctor:'دکتر حسینی',mode:'total',date:'2026-11-12',total:12000000,cases:sampleCases('دکتر حسینی')},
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
  let ledger = '';
  let historyTab = 'settled';
  const title = loans?'وام‌ها':archive?'سوابق پرداخت':payable?'حساب‌های پرداختنی':'بررسی حساب‌ها';
  root.innerHTML = '<section class="doctor-shell office-shell accounting-shell"><div class="office-layout"><aside class="reception-sidebar">'+
    '<a class="reception-brand" href="#"><span><strong>کلینیک خیرخواه</strong><small>پنل حسابداری</small></span></a>'+
    '<div class="reception-nav accounting-nav" role="navigation" aria-label="منوی حسابداری"><span aria-disabled="true">داشبورد</span>'+
    link('#accounting/review','بررسی حساب‌ها',!payable)+'<div class="accounting-subnav"><strong>حسابداری</strong>'+
    link('#accounting/payables','حساب‌های پرداختنی',payable&&!archive&&!loans)+link('#accounting/history','سوابق پرداخت',archive)+'</div>'+
    link('#accounting/loans','وام‌ها',loans)+clinicPanelBackLink()+'</div></aside><div class="office-main"><header class="office-title"><h1 tabindex="-1">'+title+'</h1></header>'+
    '<section class="office-board"><p class="accounting-message" role="status"></p>'+
    (loans?'':'<label class="accounting-search">جست‌وجوی پزشک<input type="search" placeholder="نام پزشک"></label>')+(payable?'':'<div class="accounting-cards"></div>')+
    '<div class="accounting-work"></div></section></div></div><dialog class="doctor-dialog reception-dialog" aria-labelledby="accounting-dialog-title"></dialog></section>';
  const shell = root.querySelector('.accounting-shell');
  const work = shell.querySelector('.accounting-work');
  const dialog = shell.querySelector('dialog');
  const message = shell.querySelector('[role=status]');
  if(loans){mountAccountingLoans(work,dialog,table);return;}
  const pending = () => {
    const posted = new Set(shares.flatMap(entry=>entry.cases.map(row=>row.id)));
    return accountingCases.filter(row=>!posted.has(row.id));
  };
  const doctorRows = () => pending().filter(row=>row.doctor===doctor);
  function drawCards() {
    const rows = pending();
    const doctors = [...new Set(rows.map(row=>row.doctor))].filter(name=>name.includes(query));
    shell.querySelector('.accounting-cards').innerHTML = doctors.length?doctors.map(name=>'<button type="button" data-account-doctor="'+esc(name)+'" aria-pressed="'+(doctor===name)+'">'+
      '<strong>'+esc(name)+'</strong><span>'+fa(rows.filter(row=>row.doctor===name).length)+' عمل بررسی‌نشده</span></button>').join(''):
      '<p class="office-empty">'+(rows.length?'پزشکی با این نام پیدا نشد.':'همهٔ عمل‌ها بررسی شده‌اند.')+'</p>';
  }
  function drawWork() {
    if (payable) {
      const accounts = shares.map((entry,index)=>({entry,index})).filter(({entry})=>
        entry.doctor.includes(query)&&(archive||balance(entry)>0));
      if(!archive&&ledger){
        work.innerHTML='<header class="accounting-ledger-title"><h2>گردش حساب '+esc(ledger)+'</h2>'+
          '<button type="button" data-ledger-back>بازگشت به فهرست</button></header>'+
          shares.map((entry,index)=>({entry,index})).filter(({entry})=>entry.doctor===ledger)
            .map(({entry,index})=>ledgerCard(entry,index)).join('');
        return;
      }
      const names = [...new Set(accounts.map(({entry})=>entry.doctor))];
      work.innerHTML = archive
        ? renderHistoryList(accounts)
        : (names.length?table(['پزشک','سهم تأییدشده','پرداخت‌شده','مانده قابل پرداخت','وضعیت','عملیات'],names.map(name=>{
          const entries=accounts.filter(({entry})=>entry.doctor===name).map(({entry})=>entry);
          const sum=key=>entries.reduce((value,entry)=>value+key(entry),0);
          const done=sum(paid);
          return [esc(name),money(sum(entry=>entry.total)),money(done),money(sum(balance)),
            '<span class="office-status '+(done?'confirmed':'waiting')+'">'+(done?'بخشی پرداخت‌شده':'پرداخت‌نشده')+'</span>',
            '<button type="button" data-ledger="'+esc(name)+'">گردش حساب</button>'];
        })):'<p class="office-empty">'+(query?'حسابی مطابق جست‌وجو پیدا نشد.':'حسابی با ماندهٔ پرداخت وجود ندارد.')+'</p>');
      return;
    }
    const rows=doctorRows();
    if(!rows.length){work.innerHTML='';return;}
    const chosen=rows.filter(row=>selected.has(row.id));
    const input = (key,label) => '<label>'+label+'<input data-share="'+esc(key)+'" data-grouped-number inputmode="numeric" maxlength="22" value="'+esc(clinicGroupedDigits(amounts[key]||''))+'" placeholder="مبلغ به تومان"></label>';
    work.innerHTML='<form class="accounting-form"><h2>عمل‌های بررسی‌نشدهٔ '+esc(doctor)+' <small>('+fa(rows.length)+' مورد)</small></h2>'+
      table(['<input type="checkbox" data-select-all aria-label="انتخاب همه عمل‌ها" '+(chosen.length===rows.length?'checked':'')+'>','کد عمل','بیمار','نوع عمل','تاریخ واقعی عمل'],rows.map(row=>[
        '<input type="checkbox" data-select-case="'+esc(row.id)+'" aria-label="انتخاب عمل '+esc(row.id)+'" '+(selected.has(row.id)?'checked':'')+'>',
        esc(row.id),esc(row.patient),esc(row.type),date(row.date)
      ]))+'<fieldset><legend>روش ثبت سهم</legend><div class="accounting-modes">'+
      [['total','مبلغ یکجا'],['each','مبلغ هر عمل']].map(([key,label])=>'<label><input type="radio" name="mode" value="'+key+'" '+(mode===key?'checked':'')+'>'+label+'</label>').join('')+
      '</div><div class="accounting-amounts">'+(chosen.length?(mode==='total'?input('total','سهم کل '+fa(chosen.length)+' عمل'):chosen.map(row=>input(row.id,esc(row.id)+' · '+esc(row.patient))).join('')):'<p>حداقل یک عمل انتخاب کن.</p>')+
      '</div><p class="accounting-total"><span>جمع سهم انتخاب‌شده</span><strong data-account-total></strong></p></fieldset>'+
      paymentTerms()+'<p class="doctor-error" role="alert"></p><button class="solid" '+(chosen.length?'':'disabled')+'>مرور ثبت</button></form>';
    updateTotal();
  }
  function total() {
    return mode==='total'?accountingAmount(amounts.total||''):[...selected].reduce((sum,id)=>sum+accountingAmount(amounts[id]||''),0);
  }
  function paymentTerms() {
    const options = (items,current)=>items.map(([value,label])=>'<option value="'+value+'"'+(value===current?' selected':'')+'>'+label+'</option>').join('');
    const field = (name,label,value,attrs='')=>'<label>'+label+'<input name="'+name+'" value="'+esc(value)+'" '+attrs+'></label>';
    return '<fieldset><legend>شرایط پرداخت</legend>'+ (terms.length?
      '<div class="accounting-term-grid"><div class="accounting-term-head" aria-hidden="true">'+
      ['روش پرداخت','مبلغ (تومان)','وضعیت','تاریخ پرداخت یا سررسید','شماره پیگیری / چک',''].map(label=>'<span>'+label+'</span>').join('')+'</div>'+
      terms.map((row,index)=>
        '<div class="accounting-term" role="group" aria-label="پرداخت '+fa(index+1)+'" data-term="'+index+'">'+
        '<label><span>روش پرداخت</span><select name="method">'+options(methods.map(method=>[method,method]),row.method)+'</select></label>'+
        field('amount','<span>مبلغ (تومان)</span>',clinicGroupedDigits(row.amount),'data-grouped-number inputmode="numeric" maxlength="22" placeholder="مبلغ"')+
        '<label><span>وضعیت</span><select name="status">'+
        options([['planned','برنامه‌ریزی‌شده'],['paid','پرداخت‌شده']],row.status)+'</select></label>'+
        persianCalendar.field('date','تاریخ پرداخت یا سررسید',row.date,false)+
        field('reference','<span>شماره پیگیری / چک</span>',row.reference,'maxlength="80" placeholder="در صورت وجود"')+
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
    work.querySelector('[data-account-total]').textContent=money(total());
    const sum = status=>terms.filter(row=>row.status===status).reduce((amount,row)=>amount+accountingAmount(row.amount),0);
    const done=sum('paid'), scheduled=sum('planned'), remaining=total()-done-scheduled;
    work.querySelector('[data-term-summary]').innerHTML=[
      ['پرداخت‌شده',done],['برنامه‌ریزی‌شده',scheduled],['مانده قابل پرداخت',Math.max(0,total()-done)],['مانده بدون برنامه',Math.max(0,remaining)]
    ].map(([label,amount])=>'<span>'+label+' <strong>'+money(amount)+'</strong></span>').join('')+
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

  function shareCases(entry){
    return entry.cases.map(row=>({...accountingCases.find(item=>item.id===row.id),...row}));
  }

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
    const settled = historyTab==='settled';
    const matches = ({entry})=>settled?balance(entry)===0:balance(entry)>0;
    const rows = accounts.filter(matches);
    const tabs='<div class="office-voice-tabs accounting-history-tabs" role="group" aria-label="وضعیت حساب">'+
      [['settled','پرداخت‌های تکمیل‌شده'],['open','حساب‌های دارای مانده']].map(([value,label])=>
        '<button type="button" data-history-list-tab="'+value+'" aria-pressed="'+(value===historyTab)+'" class="'+
        (value===historyTab?'solid':'')+'">'+label+'</button>').join('')+'</div>';
    return tabs+(rows.length?table(['پزشک','تاریخ یا بازه عمل','تعداد عمل','جمع سهم','پرداخت‌شده','مانده','عملیات'],
      rows.map(({entry})=>[
        esc(entry.doctor),surgeryPeriod(shareCases(entry)),fa(entry.cases.length),money(entry.total),money(paid(entry)),money(balance(entry)),
        '<button type="button" data-history-doctor="'+esc(entry.doctor)+'">گردش حساب</button>'
      ])):'<p class="office-empty">'+(settled?'حساب کاملاً تسویه‌شده‌ای پیدا نشد.':'حساب دارای مانده‌ای پیدا نشد.')+'</p>');
  }

  function openPaymentHistory(name,initialTab){
    const entries=shares.filter(entry=>entry.doctor===name).map(entry=>{
      const cases=shareCases(entry);
      return {entry,cases,period:surgeryPeriod(cases)};
    });
    const sum=key=>entries.reduce((value,{entry})=>value+key(entry),0);
    const filters={paid:{from:'',to:''},open:{from:'',to:''}};
    let tab=initialTab;
    let detail=-1;
    dialog.classList.add('accounting-history-dialog');
    dialog.innerHTML='<header><h2 id="accounting-dialog-title">گردش حساب '+esc(name)+'</h2>'+
      '<button type="button" class="reception-close" data-history-close aria-label="بستن">×</button></header>'+
      '<dl class="accounting-ledger-totals accounting-history-totals">'+
      [['جمع سهم',sum(entry=>entry.total)],['پرداخت‌شده',sum(paid)],['مانده کل',sum(balance)]]
        .map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+money(value)+'</dd></div>').join('')+'</dl>'+
      '<div class="accounting-history-filters"></div><div class="office-voice-tabs accounting-history-tabs" role="group" aria-label="نوع گردش حساب">'+
      '<button type="button" data-history-tab="paid">پرداخت‌شده‌ها</button>'+
      '<button type="button" data-history-tab="open">حساب‌های دارای مانده</button></div><div data-history-results aria-live="polite"></div>';
    const filterArea=dialog.querySelector('.accounting-history-filters');
    const results=dialog.querySelector('[data-history-results]');
    const inRange=(value,from,to)=>Boolean(value)&&(!from||value>=from)&&(!to||value<=to);
    const actualDate=row=>row.paidDate||row.date;

    function renderResults(){
      const {from,to}=filters[tab];
      if(from&&to&&from>to){
        results.innerHTML='<p class="doctor-error" role="alert">تاریخ پایان باید برابر یا بعد از تاریخ شروع باشد.</p>';
        return;
      }
      if(tab==='paid'){
        const rows=entries.flatMap(({entry,period})=>payments(entry).filter(row=>row.status==='paid')
          .map(row=>({...row,period}))).filter(row=>inRange(actualDate(row),from,to))
          .sort((a,b)=>actualDate(b).localeCompare(actualDate(a)));
        results.innerHTML=rows.length?table(['تاریخ پرداخت','مبلغ','روش','بابت سهم جراحی','شماره پیگیری / چک'],
          rows.map(row=>[date(actualDate(row)),money(row.amount),esc(row.method),row.period,esc(row.reference||'—')])):
          '<p class="office-empty">پرداخت قطعی در این بازه وجود ندارد.</p>';
        return;
      }
      const rows=entries.map((item,index)=>({...item,index})).filter(({entry,cases})=>
        balance(entry)>0&&((!from&&!to)||cases.some(row=>inRange(row.date,from,to))));
      const current=rows.find(row=>row.index===detail);
      results.innerHTML=rows.length?table(['تاریخ یا بازه عمل','تعداد عمل','سهم','پرداخت‌شده','مانده','وضعیت','عملیات'],rows.map(({entry,cases,period,index})=>[
        period,fa(cases.length),money(entry.total),money(paid(entry)),money(balance(entry)),
        '<span class="office-status waiting">'+(paid(entry)?'بخشی پرداخت‌شده':'پرداخت‌نشده')+'</span>',
        '<button type="button" data-history-details="'+index+'" aria-expanded="'+(detail===index)+'">جزئیات</button>'
      ])):'<p class="office-empty">سهم دارای مانده در این بازه وجود ندارد.</p>';
      if(current){
        const rows=payments(current.entry);
        results.insertAdjacentHTML('beforeend','<section class="accounting-ledger-card accounting-history-detail"><h3>جزئیات سهم · '+current.period+
          '</h3><h4>عمل‌های مشمول</h4>'+surgeryTable(current.cases)+'<h4>پرداخت‌های مربوط</h4>'+
          (rows.length?table(['تاریخ پرداخت یا سررسید','روش','مبلغ','وضعیت','شماره پیگیری / چک'],rows.map(row=>[
            date(actualDate(row)),esc(row.method),money(row.amount),row.status==='paid'?'پرداخت‌شده':'برنامه‌ریزی‌شده',esc(row.reference||'—')
          ])):'<p class="office-empty">پرداختی برای این سهم ثبت نشده است.</p>')+'</section>');
      }
    }

    function renderTab(){
      const {from,to}=filters[tab];
      const kind=tab==='paid'?'پرداخت':'عمل';
      filterArea.innerHTML=persianCalendar.field('from','از تاریخ '+kind,from)+persianCalendar.field('to','تا تاریخ '+kind,to);
      for(const button of dialog.querySelectorAll('[data-history-tab]')){
        const active=button.dataset.historyTab===tab;
        button.setAttribute('aria-pressed',active);
        button.classList.toggle('solid',active);
      }
      renderResults();
    }

    filterArea.onchange=event=>{
      filters[tab][event.target.name]=event.target.value;
      detail=-1;
      renderResults();
    };
    dialog.querySelector('[data-history-close]').onclick=()=>dialog.close();
    for(const button of dialog.querySelectorAll('[data-history-tab]'))button.onclick=()=>{
      tab=button.dataset.historyTab;
      detail=-1;
      renderTab();
    };
    results.onclick=event=>{
      const button=event.target.closest('[data-history-details]');
      if(!button)return;
      const index=Number(button.dataset.historyDetails);
      detail=detail===index?-1:index;
      renderResults();
      results.querySelector('[data-history-details="'+index+'"]').focus();
    };
    renderTab();
    dialog.showModal();
  }

  function ledgerCard(entry,index){
    const cases=shareCases(entry);
    const dates=[...new Set(cases.map(row=>row.date).filter(Boolean))];
    const period=dates.length?(dates.length===1?'جمع یک روز · ':'جمع چند روز · ')+surgeryPeriod(cases):
      'سهم ثبت‌شده · '+date(entry.date);
    return '<article class="accounting-ledger-card"><header><strong>'+period+'</strong><span>'+fa(cases.length)+' عمل</span></header>'+
      '<dl class="accounting-ledger-totals">'+[['سهم تأییدشده',entry.total],['پرداخت‌شده',paid(entry)],['مانده قابل پرداخت',balance(entry)]]
        .map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+money(value)+'</dd></div>').join('')+'</dl>'+
      '<details><summary>عمل‌های مشمول</summary>'+surgeryTable(cases)+'</details>'+
      payments(entry).map(row=>'<div class="accounting-ledger-payment '+(row.status==='paid'?'confirmed':'waiting')+'">'+
        '<span>'+(row.status==='paid'?'پرداخت قبلی':'پرداخت برنامه‌ریزی‌شده')+' · '+esc(row.method)+'</span><strong>'+money(row.amount)+'</strong>'+
        '<span>'+date(row.paidDate||row.date)+'</span></div>').join('')+
      '<button type="button" class="'+(balance(entry)>0?'solid':'')+'" data-account-payment="'+index+'">'+
      (balance(entry)>0?'ثبت پرداخت':'جزئیات پرداخت')+'</button></article>';
  }

  function updatePayments(index,change) {
    const current=readAccountingShares();
    const entry=current[index];
    current[index]={...entry,payments:change(entry)};
    localStorage.setItem(accountingShareKey,JSON.stringify(current));
    shares=current;
    refresh();
  }

  function openPayments(index) {
    const entry=shares[index];
    const available=balance(entry)-planned(entry);
    const rows=payments(entry);
    dialog.classList.add('accounting-payment-dialog');
    dialog.innerHTML='<header><h2 id="accounting-dialog-title">'+(balance(entry)>0?'ثبت پرداخت':'جزئیات پرداخت')+' · '+esc(entry.doctor)+'</h2>'+
      '<button type="button" class="reception-close" data-payment-close aria-label="بستن">×</button></header>'+
      '<dl class="reception-info">'+[['کل سهم',entry.total],['پرداخت‌شده',paid(entry)],['مانده',balance(entry)],['مانده بدون برنامه',available]]
        .map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+money(value)+'</dd></div>').join('')+'</dl>'+
      (rows.length?table(['روش','مبلغ','تاریخ','وضعیت','شماره پیگیری / چک','عملیات'],rows.map(row=>[
        esc(row.method),money(row.amount),date(row.date)+(row.paidDate?' / پرداخت '+date(row.paidDate):''),
        row.status==='paid'?'پرداخت‌شده':'برنامه‌ریزی‌شده',esc(row.reference||'—'),
        row.status==='planned'?'<button type="button" data-complete-payment="'+esc(row.id)+'">ثبت پرداخت</button>':'—'
      ])):'<p class="office-empty">هنوز پرداخت یا برنامه‌ای ثبت نشده است.</p>')+
      '<p class="doctor-error" data-payment-error role="alert"></p>'+
      (available>0?'<form class="accounting-payment-form"><h3>اطلاعات پرداخت</h3><p class="accounting-total"><span>مانده پس از پرداخت</span><strong data-after-payment>'+money(balance(entry))+'</strong></p><div class="accounting-payment-fields">'+
        '<label>وضعیت<select name="status"><option value="paid">پرداخت‌شده</option><option value="planned">برنامه‌ریزی‌شده</option></select></label>'+
        '<label>روش پرداخت<select name="method">'+methods.map(method=>'<option>'+method+'</option>').join('')+'</select></label>'+
        '<label>مبلغ (تومان)<input name="amount" data-grouped-number inputmode="numeric" maxlength="22" required></label>'+
        persianCalendar.field('date','تاریخ پرداخت یا سررسید',today(),false)+
        '<label>شماره پیگیری / چک<input name="reference" maxlength="80"></label></div><p>تخصیص به سهم '+date(entry.date)+' · '+fa(entry.cases.length)+' عمل</p>'+
        '<footer><button type="button" data-payment-close>انصراف</button><button class="solid">تأیید پرداخت</button></footer></form>':'');
    if(!dialog.open)dialog.showModal();
    const error=dialog.querySelector('[data-payment-error]');
    for(const button of dialog.querySelectorAll('[data-payment-close]'))button.onclick=()=>dialog.close();
    for(const button of dialog.querySelectorAll('[data-complete-payment]'))button.onclick=()=>{
      const rowId=button.dataset.completePayment;
      try {
        updatePayments(index,record=>payments(record).map(row=>row.id===rowId&&row.status==='planned'?
          {...row,status:'paid',paidDate:today()}:row));
        openPayments(index);
        message.textContent=balance(shares[index])===0?'حساب تسویه شد و به سوابق پرداخت منتقل شد.':'پرداخت و مانده به‌روز شدند.';
      } catch {error.textContent='ثبت پرداخت انجام نشد.';}
    };
    const form=dialog.querySelector('form');
    if(!form)return;
    form.addEventListener('input',()=>{
      const amount=accountingAmount(form.elements.amount.value);
      form.querySelector('[data-after-payment]').textContent=amount>available?'مبلغ بیش از ماندهٔ بدون برنامه است':
        money(balance(entry)-(form.elements.status.value==='paid'?amount:0));
    });
    form.elements.method.onchange=()=>{form.elements.reference.required=form.elements.method.value==='چک';};
    form.onsubmit=event=>{
      event.preventDefault();
      const data=Object.fromEntries(new FormData(form));
      const amount=accountingAmount(data.amount);
      const reference=data.reference.trim();
      if(!amount||!data.date||(data.method==='چک'&&!reference)||(data.status==='paid'&&data.date>today())){
        error.textContent='مبلغ و تاریخ معتبر وارد کن. برای چک پرداخت‌شده شماره چک لازم است. تاریخ پرداخت انجام‌شده نمی‌تواند در آینده باشد.';
        return;
      }
      try {
        updatePayments(index,record=>{
          if(amount>balance(record)-planned(record))throw new RangeError();
          return [...payments(record),{id:crypto.randomUUID(),method:data.method,status:data.status,date:data.date,amount,reference}];
        });
        openPayments(index);
        message.textContent=balance(shares[index])===0?'حساب تسویه شد و به سوابق پرداخت منتقل شد.':'اطلاعات پرداخت ثبت شد.';
      } catch(failure) {error.textContent=failure instanceof RangeError?'مبلغ از ماندهٔ بدون برنامه بیشتر است.':'ذخیره انجام نشد. دوباره تلاش کن.';}
    };
  }

  shell.querySelector('input[type=search]')?.addEventListener('input',event=>{
    query=event.target.value.trim();
    if(payable)drawWork();else drawCards();
  });
  shell.addEventListener('click',event=>{
    const tabButton=event.target.closest('[data-history-list-tab]');
    if(tabButton){
      historyTab=tabButton.dataset.historyListTab;
      drawWork();
      work.querySelector('[data-history-list-tab="'+historyTab+'"]').focus();
      return;
    }
    const historyButton=event.target.closest('[data-history-doctor]');
    if(historyButton){openPaymentHistory(historyButton.dataset.historyDoctor,historyTab==='settled'?'paid':'open');return;}
    const ledgerButton=event.target.closest('[data-ledger],[data-ledger-back]');
    if(ledgerButton){
      ledger=ledgerButton.dataset.ledger||'';
      shell.querySelector('.accounting-search').hidden=Boolean(ledger);
      drawWork();
      const target=ledger?work.querySelector('h2'):work.querySelector('[data-ledger]');
      if(target){target.setAttribute('tabindex','-1');target.focus();}
      return;
    }
    const paymentButton=event.target.closest('[data-account-payment]');
    if(paymentButton){openPayments(Number(paymentButton.dataset.accountPayment));return;}
    const button=event.target.closest('[data-account-doctor]');
    if(!button)return;
    doctor=button.dataset.accountDoctor;
    selected=new Set(doctorRows().map(row=>row.id));
    mode='total';
    amounts={};
    terms=[];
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
    if(add)terms.push({status:'planned',method:'نقد',amount:'',date:'',reference:''});
    else terms.splice(Number(remove.dataset.removeTerm),1);
    drawWork();
    (add?work.querySelector('[data-term="'+(terms.length-1)+'"] [name=method]'):work.querySelector('[data-add-term]'))?.focus();
  });
  function captureTerm(field){
    const row=field.closest('[data-term]');
    if(!row)return false;
    terms[Number(row.dataset.term)][field.name]=field.value;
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
    const cases=doctorRows().filter(row=>selected.has(row.id)).map(row=>({id:row.id,...(mode==='each'?{amount:accountingAmount(amounts[row.id]||'')}:{})}));
    const sum=total();
    if(!cases.length||!Number.isSafeInteger(sum)||!sum||(mode==='each'&&cases.some(row=>!row.amount))){
      work.querySelector('[role=alert]').textContent='برای سهم انتخاب‌شده مبلغ صحیح و بزرگ‌تر از صفر وارد کن.';
      return;
    }
    const paymentRows=terms.map(row=>({...row,amount:accountingAmount(row.amount),reference:row.reference.trim()}));
    const error=work.querySelector('[role=alert]');
    if(paymentRows.some(row=>!row.amount||!row.date||(row.method==='چک'&&row.status==='paid'&&!row.reference)||(row.status==='paid'&&row.date>today()))){
      error.textContent='برای هر ردیف مبلغ و تاریخ معتبر وارد کن. برای چک پرداخت‌شده شماره چک لازم است. تاریخ پرداخت انجام‌شده نمی‌تواند در آینده باشد.';
      return;
    }
    if(paymentRows.reduce((amount,row)=>amount+row.amount,0)>sum){
      error.textContent='جمع ردیف‌های پرداخت از سهم ثبت‌شده بیشتر است.';
      return;
    }
    error.textContent='';
    dialog.classList.toggle('accounting-payment-dialog',paymentRows.length>0);
    dialog.innerHTML='<header><h2 id="accounting-dialog-title">تأیید سهم جراحی</h2><button type="button" class="reception-close" aria-label="بستن">×</button></header>'+
      '<form><dl class="reception-info"><div><dt>پزشک</dt><dd>'+esc(doctor)+'</dd></div><div><dt>تعداد عمل</dt><dd>'+fa(cases.length)+'</dd></div></dl>'+
      '<p class="accounting-total"><span>مبلغ کل</span><strong>'+money(sum)+'</strong></p>'+
      (paymentRows.length?table(['روش','مبلغ','وضعیت','تاریخ','شماره پیگیری / چک'],paymentRows.map(row=>[
        esc(row.method),money(row.amount),row.status==='paid'?'پرداخت‌شده':'برنامه‌ریزی‌شده',date(row.date),esc(row.reference||'—')
      ])):'')+
      '<p class="doctor-error" role="alert"></p><footer><button type="button">انصراف</button><button class="solid">ثبت سهم و شرایط پرداخت</button></footer></form>';
    for(const button of dialog.querySelectorAll('[type=button]'))button.onclick=()=>dialog.close();
    dialog.querySelector('form').onsubmit=submit=>{
      submit.preventDefault();
      try {
        const entry={doctor,mode,cases,total:sum,date:today(),payments:paymentRows.map(row=>({...row,id:crypto.randomUUID()}))};
        const saved=persist(entry);
        if(!saved)shares=readAccountingShares();
        selected.clear();
        amounts={};
        terms=[];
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
