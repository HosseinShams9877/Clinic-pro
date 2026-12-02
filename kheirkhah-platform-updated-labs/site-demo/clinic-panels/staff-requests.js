const staffFinancialRequest=type=>type==='مساعده'||type==='مساعدت و کمک';

const staffRequestSamples=[
  {id:'1058',type:'مرخصی',date:'2026-11-26',from:'2026-11-28',to:'2026-11-30'},
  {id:'1049',type:'مساعده',date:'2026-11-25',amount:5000000,status:'confirmed',response:'مبلغ درخواستی تأیید شد.'},
  {id:'1032',type:'جابه‌جایی شیفت',date:'2026-11-24',from:'2026-11-27',to:'2026-11-27',summary:'شیفت عصر ۶ آذر',
    status:'rejected',response:'برای شیفت جایگزین نیروی کافی در دسترس نبود.'}
];

const staffRequestCode=row=>row.id.length>12?'ST-'+row.id.slice(0,8).toUpperCase():officeFa(row.id);

const clinicStaffRequestStore='kheirkhah-v2-staff-demo';
const clinicStaffRequestState=()=>JSON.parse(localStorage.getItem(clinicStaffRequestStore)??'{}')??{};
const clinicStaffRequestRows=state=>{
  const saved=state.requests??[];
  return [...saved,...staffRequestSamples.filter(row=>!saved.some(item=>item.id===row.id))];
};
const clinicStaffRequestOwner=row=>row.staffId??'role:staff';
const clinicStaffRequestStatus={waiting:'در انتظار بررسی',confirmed:'تأییدشده',rejected:'ردشده'};

function renderClinicStaffReview(list,dialog,refresh){
  const rows=clinicStaffRequestRows(clinicStaffRequestState());
  const users=readClinicUsers().users;
  const esc=officeEsc;
  const who=row=>{const user=users.find(user=>user.id===clinicStaffRequestOwner(row));return user?clinicUserName(user):'پرسنل';};
  const date=value=>value?officeDate.format(new Date(value+'T12:00:00Z')):'—';
  const status=row=>clinicStaffRequestStatus[row.status??'waiting'];
  const columns=['پرسنل','نوع درخواست','تاریخ ثبت','وضعیت','عملیات'];
  let active='waiting',visible=[];
  function render(){
    visible=rows.filter(row=>(row.status??'waiting')===active);
    const tabs=Object.entries(clinicStaffRequestStatus).map(([key,title])=>'<button type="button" data-review-status="'+key+
      '" aria-pressed="'+(key===active)+'">'+(key==='waiting'?'در حال بررسی':title)+' <small>'+
      clinicNumber(rows.filter(row=>(row.status??'waiting')===key).length)+'</small></button>').join('');
    list.innerHTML='<div class="clinic-user-tabs" role="group" aria-label="وضعیت درخواست">'+tabs+'</div>'+
      '<table class="clinic-user-table"><thead><tr>'+columns.map(title=>'<th scope="col">'+title+'</th>').join('')+
      '</tr></thead><tbody>'+(visible.length?visible.map((row,index)=>'<tr>'+[esc(who(row)),esc(row.type),date(row.date),esc(status(row)),
      '<button type="button" data-staff-review="'+index+'">'+(active==='waiting'?'بررسی':'جزئیات')+'</button>']
      .map((cell,index)=>'<td data-label="'+columns[index]+'">'+cell+'</td>').join('')+'</tr>').join(''):
      '<tr class="clinic-table-empty"><td colspan="5">درخواستی در این وضعیت نیست.</td></tr>')+'</tbody></table>';
  }
  render();
  list.onclick=event=>{
    const tab=event.target.closest('[data-review-status]');
    if(tab){active=tab.dataset.reviewStatus;render();list.querySelector('[aria-pressed=true]')?.focus();return;}
    const button=event.target.closest('[data-staff-review]');
    if(!button)return;
    const row=visible[Number(button.dataset.staffReview)];
    const pending=!row.status||row.status==='waiting';
    const details=staffFinancialRequest(row.type)?clinicNumber(row.amount)+' تومان':
      row.summary??(row.from?date(row.from)+' تا '+date(row.to):'—');
    clinicThreadDialog(dialog,'بررسی درخواست پرسنل','<p><strong>'+esc(who(row))+'</strong> · '+esc(row.type)+' · '+esc(status(row))+'</p>'+
      '<p>'+esc(details)+'</p>'+(row.note?'<p>'+esc(row.note)+'</p>':'')+(row.response?'<p>'+esc(row.response)+'</p>':'')+
      (pending?'<form class="clinic-account-form"><label>توضیح برای پرسنل<textarea name="response" maxlength="500" rows="3"></textarea></label>'+
      '<p class="doctor-error" role="alert"></p><footer><button class="solid" value="confirmed">تأیید درخواست</button><button value="rejected">رد درخواست</button></footer></form>':''));
    const form=dialog.querySelector('form');
    if(!form)return;
    form.onsubmit=event=>{
      event.preventDefault();
      const decision=event.submitter?.value,error=form.querySelector('[role=alert]');
      if(!['confirmed','rejected'].includes(decision))return;
      const response=form.elements.response.value.trim();
      if(decision==='rejected'&&!response){error.textContent='علت رد درخواست را بنویسید.';return;}
      try{
        if(!clinicCanAdminMessage())throw Error('دسترسی بررسی درخواست در دسترس نیست.');
        const state=clinicStaffRequestState(),latest=clinicStaffRequestRows(state).find(item=>item.id===row.id);
        if(!latest||latest.status&&latest.status!=='waiting')throw Error('این درخواست قبلاً بررسی شده است.');
        const next={...latest,status:decision,response,reviewedAt:new Date().toISOString()};
        state.requests=[next,...(state.requests??[]).filter(item=>item.id!==row.id)];
        localStorage.setItem(clinicStaffRequestStore,JSON.stringify(state));
        dialog.close();refresh();
      }catch(failure){error.textContent=failure.message;}
    };
  };
}

function mountStaffRequests(content,getState,open,staffId){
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
    visibleRows=clinicStaffRequestRows(getState()).filter(row=>clinicStaffRequestOwner(row)===staffId&&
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
