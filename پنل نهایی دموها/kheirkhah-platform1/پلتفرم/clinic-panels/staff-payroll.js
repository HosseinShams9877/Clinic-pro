const staffPaySlips=[
  {id:'aban-1405',year:1405,month:'آبان',date:'2026-11-26',income:[18000000,4000000,2000000],deductions:[2000000,1000000,1000000]},
  {id:'mehr-1405',year:1405,month:'مهر',date:'2026-10-27',income:[18000000,3000000,2000000],deductions:[2000000,1000000,1000000]},
  {id:'shahrivar-1405',year:1405,month:'شهریور',date:'2026-09-20',income:[18000000,2700000,1800000],deductions:[1900000,950000,900000]},
  {id:'mordad-1405',year:1405,month:'مرداد',date:'2026-08-20',income:[18000000,2400000,1900000],deductions:[1900000,920000,850000]},
  {id:'tir-1405',year:1405,month:'تیر',date:'2026-07-20',income:[18000000,2600000,1700000],deductions:[1900000,900000,850000]},
  {id:'esfand-1404',year:1404,month:'اسفند',date:'2026-03-18',income:[16000000,3000000,2000000],deductions:[1800000,800000,1000000]},
  {id:'dey-1404',year:1404,month:'دی',date:'2026-01-19',income:[16000000,2600000,1700000],deductions:[1700000,750000,800000]},
  {id:'bahman-1404',year:1404,month:'بهمن',date:'2026-02-17',income:[16000000,2900000,1800000],deductions:[1750000,780000,850000]}
];

function mountStaffPayroll(content,dialog,getState,save,open){
  const money=value=>clinicNumber(value)+' تومان';
  const date=value=>officeDate.format(new Date(value+'T12:00:00Z'));
  const total=values=>values.reduce((sum,value)=>sum+value,0);
  const period=row=>row.month+' '+officeFa(row.year);
  const amounts=row=>[total(row.income),total(row.deductions),total(row.income)-total(row.deductions)];
  const section=(heading,labels,values)=>'<section class="staff-payroll-items"><h3>'+heading+'</h3><dl>'+
    labels.map((label,index)=>'<div><dt>'+label+'</dt><dd>'+money(values[index])+'</dd></div>').join('')+'</dl></section>';
  const breakdown=row=>section('دریافتی‌ها',['حقوق پایه','اضافه‌کاری','فوق‌العاده شیفت'],row.income)+
    section('کسورات',['بیمه','مالیات','قسط مساعده'],row.deductions)+
    section('خلاصه',['جمع دریافتی‌ها','جمع کسورات','خالص پرداختی'],amounts(row));
  const advances=()=> [...(getState().requests??[]),...staffRequestSamples].filter(row=>row.type==='مساعده');

  content.innerHTML='<section class="office-board"><div class="staff-payroll-filters">'+
    '<label>سال<select name="year"><option value="">همه سال‌ها</option>'+[1405,1404].map(year=>'<option value="'+year+'">'+officeFa(year)+'</option>').join('')+
    '</select></label><label>ماه<select name="month"><option value="">همه ماه‌ها</option>'+staffPaySlips.map(row=>'<option>'+row.month+'</option>').join('')+
    '</select></label></div><div class="staff-payroll-actions"><button class="solid" type="button" data-advance-new>درخواست مساعده</button>'+
    '<button type="button" data-advance-track>پیگیری مساعده</button></div><div class="staff-payroll-list" aria-live="polite"></div></section>';
  const year=content.querySelector('[name=year]');
  const month=content.querySelector('[name=month]');
  const list=content.querySelector('.staff-payroll-list');
  year.value='1405';
  function render(){
    const rows=staffPaySlips.filter(row=>(!year.value||row.year===Number(year.value))&&(!month.value||row.month===month.value));
    const control=row=>'<button type="button" data-payslip="'+row.id+'">مشاهده</button>';
    if(!rows.length){list.innerHTML='<p class="office-empty">فیشی برای این دوره وجود ندارد.</p>';return;}
    const heads=['ماه','جمع دریافتی‌ها','جمع کسورات','خالص پرداختی','تاریخ پرداخت','جزئیات'];
    list.innerHTML='<div class="patient-lab-table doctor-table-wrap"><table><thead><tr>'+
      heads.map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>
      '<tr>'+[period(row),...amounts(row).map(money),date(row.date),control(row)].map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')+
      '</tbody></table></div><div class="patient-lab-cards">'+rows.map(row=>'<article><h2>'+period(row)+'</h2><dl class="staff-payroll-mobile">'+
      [...amounts(row).map(money),date(row.date)].map((value,index)=>'<div><dt>'+heads[index+1]+'</dt><dd>'+value+'</dd></div>').join('')+
      '</dl>'+control(row)+'</article>').join('')+'</div>';
  }
  function track(){
    const rows=advances();
    open('پیگیری مساعده',rows.length?rows.map(row=>'<article class="staff-request-row"><div><strong>'+money(row.amount)+
      '</strong><p>تاریخ ثبت: '+date(row.date)+'</p></div><span class="office-status waiting">در انتظار بررسی</span></article>').join('')+
      '<a class="patient-lab-back" href="#staff/requests">مشاهده در درخواست‌های من</a>':'<p class="office-empty">درخواست مساعده‌ای ثبت نشده است.</p>');
  }
  content.addEventListener('change',render);
  content.addEventListener('click',event=>{
    const slip=event.target.closest('[data-payslip]');
    if(slip){
      const row=staffPaySlips.find(item=>item.id===slip.dataset.payslip);
      const body=breakdown(row)+'<p>تاریخ پرداخت: '+date(row.date)+'</p>';
      open('فیش حقوقی '+period(row),body+'<button type="button" class="solid" data-download-payslip>دانلود فیش</button>');
      dialog.querySelector('[data-download-payslip]').onclick=()=>{
        const html='<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>فیش حقوقی '+period(row)+
          '</title><style>body{font:16px Tahoma,sans-serif;max-width:650px;margin:32px auto;padding:16px}dl div{display:flex;justify-content:space-between;padding:8px;border-bottom:1px solid #ddd}</style>'+
          '<h1>فیش حقوقی '+period(row)+'</h1><p>کلینیک خیرخواه · فیش آزمایشی</p>'+body+'</html>';
        const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
        const anchor=document.createElement('a');
        anchor.href=url;
        anchor.download='payslip-'+row.id+'.html';
        anchor.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
      };
    }
    if(event.target.closest('[data-advance-track]'))track();
    if(event.target.closest('[data-advance-new]')){
      open('درخواست مساعده','<form><label>مبلغ درخواستی (تومان)<input name="amount" inputmode="numeric" data-grouped-number maxlength="22" required></label>'+
        '<label>توضیحات (اختیاری)<textarea name="note" rows="3" maxlength="400"></textarea></label>'+
        '<p class="doctor-error" role="alert"></p><footer><button class="solid">ارسال درخواست</button></footer></form>');
      const form=dialog.querySelector('form');
      form.onsubmit=event=>{
        event.preventDefault();
        const data=Object.fromEntries(new FormData(form));
        const amount=accountingAmount(data.amount);
        const error=form.querySelector('[role=alert]');
        if(!amount){error.textContent='مبلغ معتبر و بیشتر از صفر وارد کنید.';return;}
        try {
          const current=getState();
          save({...current,requests:[{id:crypto.randomUUID(),type:'مساعده',amount,note:data.note.trim(),date:patientLoanToday()},...(current.requests??[])]});
        } catch {error.textContent='ذخیره درخواست انجام نشد.';return;}
        track();
      };
    }
  });
  render();
}
