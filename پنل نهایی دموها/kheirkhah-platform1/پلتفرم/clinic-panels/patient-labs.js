const patientLabSamples=[
  {id:'blood',name:'آزمایش خون',date:'2026-11-25',ready:'2026-11-26',pdf:'sample-lab-result.pdf'},
  {id:'urine',name:'آزمایش ادرار',date:'2026-11-26'},
  {id:'glucose',name:'قند خون (نمونه)',date:'2026-11-24',ready:'2026-11-25',pdf:'sample-lab-result.pdf'},
  {id:'thyroid',name:'آزمایش تیروئید (نمونه)',date:'2026-11-26'},
  {id:'vitamin',name:'ویتامین D (نمونه)',date:'2026-11-27'}
];
const patientLabDate=value=>new Intl.DateTimeFormat('fa-IR-u-ca-persian',{month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(value+'T12:00:00Z'));
const patientLabStatus=row=>'<span class="patient-test-status '+(row.ready?'ready':'waiting')+'">'+
  (row.ready?'آماده مشاهده':'در حال آماده‌سازی')+'</span>';
const patientLabLink=row=>row.ready?'<a class="patient-lab-button" href="#patient-tests/'+row.id+'">مشاهده نتیجه</a>':'';

function openPatientLabResult(dialog,result,trigger){
  dialog.innerHTML='<header><h2 id="patient-dialog-title">نتیجه '+result.name+'</h2>'+
    '<button type="button" class="reception-close" aria-label="بستن">×</button></header>'+
    '<dl class="reception-info"><div><dt>تاریخ آزمایش</dt><dd>'+patientLabDate(result.date)+
    '</dd></div><div><dt>تاریخ آماده‌شدن جواب</dt><dd>'+patientLabDate(result.ready)+'</dd></div></dl>'+
    '<div class="patient-pdf-preview"><strong dir="ltr">PDF</strong><span>فایل نمونهٔ جواب آزمایش</span></div>'+
    '<div class="patient-lab-actions"><a class="patient-lab-button" href="'+result.pdf+'" target="_blank" rel="noopener">مشاهده PDF</a>'+
    '<a class="patient-lab-button" href="'+result.pdf+'" download>دانلود جواب آزمایش</a></div>';
  dialog.querySelector('button').onclick=()=>dialog.close();
  if(trigger)dialog.addEventListener('close',()=>trigger.focus(),{once:true});
  dialog.showModal();
}

function mountPatientLabs(view){
  view.innerHTML='<section class="patient-card"><label class="patient-lab-filter">وضعیت آزمایش<select><option value="all">همه وضعیت‌ها</option>'+
    '<option value="ready">آماده مشاهده</option><option value="waiting">در حال آماده‌سازی</option></select></label>'+
    '<div class="patient-lab-list" aria-live="polite"></div></section>';
  const filter=view.querySelector('select');
  const list=view.querySelector('.patient-lab-list');
  function render(){
    const rows=patientLabSamples.filter(row=>filter.value==='all'||Boolean(row.ready)===(filter.value==='ready'));
    list.innerHTML='<div class="patient-lab-table"><table><thead><tr><th scope="col">نام آزمایش</th><th scope="col">تاریخ آزمایش</th>'+
      '<th scope="col">وضعیت</th><th scope="col">عملیات</th></tr></thead><tbody>'+rows.map(row=>'<tr><td><strong>'+row.name+
      '</strong></td><td>'+patientLabDate(row.date)+'</td><td>'+patientLabStatus(row)+'</td><td>'+(patientLabLink(row)||'—')+'</td></tr>').join('')+
      '</tbody></table></div><div class="patient-lab-cards">'+rows.map(row=>'<article class="'+(row.ready?'ready':'')+'"><h2>'+row.name+
      '</h2><p>تاریخ آزمایش · '+patientLabDate(row.date)+'</p>'+patientLabStatus(row)+patientLabLink(row)+'</article>').join('')+'</div>';
  }
  filter.addEventListener('change',render);
  render();
}
