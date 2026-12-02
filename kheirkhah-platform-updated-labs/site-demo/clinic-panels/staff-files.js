const staffFileSizes={"sample-staff-contract.pdf": 1674, "staff-leave-form.pdf": 1684, "staff-request-guide.pdf": 1715, "staff-shift-notice.pdf": 1661};

function mountStaffFiles(content,getState,save,open){
  const files=[
    {name:'فرم درخواست مرخصی',date:'2026-11-26',file:'staff-leave-form.pdf'},
    {name:'راهنمای ثبت درخواست',date:'2026-11-24',file:'staff-request-guide.pdf'},
    {name:'نمونه اعلان شیفت',date:'2026-11-23',file:'staff-shift-notice.pdf'},
    {name:'نمونه قرارداد همکاری',date:'2026-11-22',file:'sample-staff-contract.pdf'},
    {name:'نمونه راهنمای تکمیل درخواست پرسنلی',date:'2026-11-21',file:'staff-request-guide.pdf'}
  ];
  const circulars=[
    {name:'نحوه ثبت درخواست مرخصی',id:'1042',unit:'منابع انسانی',date:'2026-11-26',file:'staff-leave-form.pdf',
      text:'برای ثبت مرخصی، از بخش درخواست‌های من نوع «مرخصی» را انتخاب کنید. بازه تاریخ را وارد و درخواست را برای بررسی ارسال کنید.'},
    {name:'به‌روزرسانی برنامه شیفت',id:'1038',unit:'امور پرسنل',date:'2026-11-24',file:'staff-shift-notice.pdf',
      text:'برنامه هفتگی شیفت‌ها به‌روزرسانی شده است. جزئیات روز و ساعت را در بخش برنامه شیفت بررسی کنید.'},
    {name:'مهلت ثبت ناهار',id:'1037',unit:'امور پرسنل',date:'2026-11-23',file:'staff-shift-notice.pdf',text:'ثبت ناهار از ساعت ۱۰ تا ۱۴ انجام می‌شود.'},
    {name:'ثبت درخواست تغییر شیفت',id:'1036',unit:'منابع انسانی',date:'2026-11-22',file:'staff-request-guide.pdf',text:'پیش از تغییر شیفت، درخواست خود را ثبت کنید.'},
    {name:'تکمیل پرونده پرسنلی',id:'1035',unit:'منابع انسانی',date:'2026-11-21',file:'staff-request-guide.pdf',text:'اطلاعات پرونده پرسنلی را بررسی کنید.'}
  ];
  let active='circulars';
  let read=new Set(getState().readCirculars??['1038']);
  const date=value=>officeDate.format(new Date(value+'T12:00:00Z'));
  const metadata=row=>'PDF · '+new Intl.NumberFormat('fa-IR',{maximumFractionDigits:1}).format(staffFileSizes[row.file]/1024)+' کیلوبایت';
  const download=(row,label='دانلود')=>'<a class="patient-message-link" href="'+row.file+'" download>'+label+'</a>';
  const show=row=>'<button type="button" data-read-circular="'+row.id+'">مشاهده</button>';
  const normalize=value=>clinicLoanDigits(value.trim()).replace(/ي/g,'ی').replace(/ك/g,'ک');
  content.innerHTML='<div class="staff-profile-tabs staff-files-tabs" role="group" aria-label="نوع سند">'+
    '<button type="button" data-files-tab="circulars">بخشنامه‌ها</button><button type="button" data-files-tab="files">فایل‌ها</button></div>'+
    '<section class="office-board"><div class="loan-filters staff-files-filters"><label>جست‌وجو<input type="search" placeholder="عنوان یا شماره بخشنامه"></label>'+
    '<label data-files-unit>واحد منتشرکننده<select><option value="">همه واحدها</option>'+
    circulars.map(row=>'<option>'+row.unit+'</option>').join('')+'</select></label></div><div data-files-results aria-live="polite"></div></section>';
  const search=content.querySelector('input[type=search]');
  const unit=content.querySelector('select');
  const results=content.querySelector('[data-files-results]');
  function render(){
    const isCircular=active==='circulars';
    const query=normalize(search.value);
    content.querySelector('[data-files-unit]').hidden=!isCircular;
    search.placeholder=isCircular?'عنوان یا شماره بخشنامه':'عنوان فایل';
    for(const tab of content.querySelectorAll('[data-files-tab]'))tab.setAttribute('aria-pressed',tab.dataset.filesTab===active);
    const rows=(isCircular?circulars:files).filter(row=>normalize(row.name).includes(query)||(isCircular&&row.id.includes(query)))
      .filter(row=>!isCircular||!unit.value||row.unit===unit.value);
    if(!rows.length){results.innerHTML='<p class="office-empty">موردی مطابق جست‌وجو پیدا نشد.</p>';return;}
    const title=row=>(isCircular&&!read.has(row.id)?'<span class="patient-unread" aria-label="خوانده‌نشده"></span>':'')+row.name;
    const actions=row=>isCircular?show(row)+download(row,'دانلود پیوست'):download(row);
    const heads=isCircular?['عنوان','شماره بخشنامه','واحد منتشرکننده','تاریخ انتشار','عملیات']:['عنوان فایل','تاریخ انتشار','نوع و حجم','عملیات'];
    results.innerHTML='<div class="patient-lab-table doctor-table-wrap"><table><thead><tr>'+
      heads.map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>{
      const values=isCircular?[title(row),officeFa(row.id),row.unit,date(row.date),actions(row)]:
        [title(row),date(row.date),metadata(row),actions(row)];
      return '<tr>'+values.map(value=>'<td>'+value+'</td>').join('')+'</tr>';
    }).join('')+'</tbody></table></div><div class="patient-lab-cards">'+rows.map(row=>
      '<article><h2>'+title(row)+'</h2><p>'+date(row.date)+' · '+(isCircular?row.unit+' · '+officeFa(row.id):metadata(row))+
      '</p><div class="staff-file-actions">'+actions(row)+'</div></article>').join('')+'</div>';
  }
  search.addEventListener('input',render);
  unit.addEventListener('change',render);
  content.addEventListener('click',event=>{
    const tab=event.target.closest('[data-files-tab]');
    if(tab){active=tab.dataset.filesTab;search.value='';render();return;}
    const details=event.target.closest('[data-read-circular]');
    if(!details)return;
    const row=circulars.find(item=>item.id===details.dataset.readCircular);
    if(!row)return;
    read.add(row.id);
    try {save({...getState(),readCirculars:[...read]});} catch {}
    open('جزئیات بخشنامه','<section class="staff-profile-fields"><h3 class="staff-file-detail-heading">'+row.name+'</h3>'+
      '<dl class="reception-info"><div><dt>شماره بخشنامه</dt><dd>'+officeFa(row.id)+'</dd></div>'+
      '<div><dt>واحد منتشرکننده</dt><dd>'+row.unit+'</dd></div><div><dt>تاریخ انتشار</dt><dd>'+date(row.date)+
      '</dd></div></dl><p class="staff-message-body">'+row.text+'</p></section><h3>پیوست بخشنامه</h3><p>'+metadata(row)+'</p>'+download(row,'دانلود پیوست'));
    render();
  });
  render();
}
