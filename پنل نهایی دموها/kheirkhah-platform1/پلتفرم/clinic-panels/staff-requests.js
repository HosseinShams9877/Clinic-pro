const staffFinancialRequest=type=>type==='مساعده'||type==='مساعدت و کمک';

const staffRequestSamples=[
  {id:'1058',type:'مرخصی',date:'2026-11-26',from:'2026-11-28',to:'2026-11-30'},
  {id:'1049',type:'مساعده',date:'2026-11-25',amount:5000000,status:'confirmed',response:'مبلغ درخواستی تأیید شد.'},
  {id:'1032',type:'جابه‌جایی شیفت',date:'2026-11-24',from:'2026-11-27',to:'2026-11-27',summary:'شیفت عصر ۶ آذر',
    status:'rejected',response:'برای شیفت جایگزین نیروی کافی در دسترس نبود.'},
  {id:'1060',type:'مساعدت و کمک',date:'2026-11-25',amount:2500000},
  {id:'1061',type:'اصلاح اطلاعات',date:'2026-11-25',summary:'به‌روزرسانی اطلاعات تماس',status:'confirmed'}
];

const staffRequestCode=row=>row.id.length>12?'ST-'+row.id.slice(0,8).toUpperCase():officeFa(row.id);

function mountStaffRequests(content,getState,open){
  const types=['مرخصی','جابه‌جایی شیفت','مساعده','مساعدت و کمک','اصلاح اطلاعات'];
  const statuses={waiting:'در انتظار بررسی',confirmed:'تأییدشده',rejected:'ردشده'};
  const status=row=>row.status||'waiting';
  const date=value=>value?officeDate.format(new Date(value+'T12:00:00Z')):'—';
  const summary=row=>row.summary||(staffFinancialRequest(row.type)?clinicNumber(row.amount)+' تومان':
    row.from===row.to?date(row.from):date(row.from)+' تا '+date(row.to));
  const chip=row=>'<span class="office-status '+status(row)+'">'+statuses[status(row)]+'</span>';
  const options=(values)=>values.map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join('');
  content.innerHTML='<section class="office-board"><form class="loan-filters staff-request-filters">'+
    '<label>نوع درخواست<select name="type"><option value="">همه نوع‌ها</option>'+options(types.map(type=>[type,type]))+'</select></label>'+
    '<label>وضعیت<select name="status"><option value="">همه وضعیت‌ها</option>'+options(Object.entries(statuses))+'</select></label>'+
    persianCalendar.field('from','از تاریخ ثبت')+persianCalendar.field('to','تا تاریخ ثبت')+
    '<button type="reset">پاک‌کردن فیلترها</button></form><div data-staff-request-results aria-live="polite"></div></section>';
  const filters=content.querySelector('form');
  const results=content.querySelector('[data-staff-request-results]');
  let visibleRows=[];
  function render(){
    const {type,status:filterStatus,from,to}=Object.fromEntries(new FormData(filters));
    if(from&&to&&from>to){
      results.innerHTML='<p class="doctor-error" role="alert">تاریخ پایان باید برابر یا بعد از تاریخ شروع باشد.</p>';
      return;
    }
    visibleRows=[...(getState().requests??[]),...staffRequestSamples].filter(row=>
      (!type||row.type===type)&&(!filterStatus||status(row)===filterStatus)&&
      (!from&&!to||row.date&&(!from||row.date>=from)&&(!to||row.date<=to)));
    const control=index=>'<button type="button" data-request-detail="'+index+'">مشاهده</button>';
    results.innerHTML=visibleRows.length?'<div class="patient-lab-table doctor-table-wrap"><table><thead><tr>'+
      ['کد پیگیری','نوع درخواست','تاریخ ثبت','خلاصه درخواست','وضعیت','جزئیات'].map(label=>'<th scope="col">'+label+'</th>').join('')+
      '</tr></thead><tbody>'+visibleRows.map((row,index)=>'<tr>'+[
        '<bdi>'+officeEsc(staffRequestCode(row))+'</bdi>',officeEsc(row.type),date(row.date),officeEsc(summary(row)),chip(row),control(index)
      ].map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+
      '<div class="patient-lab-cards">'+visibleRows.map((row,index)=>'<article class="staff-request-card"><header><bdi>'+
        officeEsc(staffRequestCode(row))+'</bdi>'+chip(row)+'</header><h2>'+officeEsc(row.type)+'</h2><p>'+date(row.date)+
        ' · '+officeEsc(summary(row))+'</p>'+control(index)+'</article>').join('')+'</div>':
      '<p class="office-empty">درخواستی مطابق فیلترها پیدا نشد.</p>';
  }
  filters.addEventListener('change',render);
  filters.addEventListener('reset',()=>queueMicrotask(render));
  filters.addEventListener('submit',event=>event.preventDefault());
  results.addEventListener('click',event=>{
    const button=event.target.closest('[data-request-detail]');
    if(!button)return;
    const row=visibleRows[Number(button.dataset.requestDetail)];
    const fields=[['کد پیگیری','<bdi>'+officeEsc(staffRequestCode(row))+'</bdi>'],['تاریخ ثبت',date(row.date)],
      [staffFinancialRequest(row.type)?'مبلغ درخواست':row.type==='مرخصی'?'بازه مرخصی':row.type==='اصلاح اطلاعات'?'اطلاعات نیازمند اصلاح':'شیفت موردنظر',officeEsc(summary(row))],['وضعیت',chip(row)]];
    if(row.note)fields.push(['توضیحات',officeEsc(row.note)]);
    open('جزئیات درخواست','<h3>'+officeEsc(row.type)+'</h3><dl class="reception-info">'+fields.map(([label,value])=>
      '<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('')+'</dl><section class="staff-request-response"><h3>پاسخ مسئول بررسی</h3>'+
      '<p>'+officeEsc(row.response||'هنوز پاسخی ثبت نشده است.')+'</p></section>'+
      '<button type="button" data-staff="close">بازگشت به درخواست‌ها</button>');
  });
  render();
  return render;
}
