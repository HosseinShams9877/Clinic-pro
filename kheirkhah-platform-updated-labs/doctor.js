function doctorDashboard(root,section,financeTab){
const showSurgeries=section==='surgeries',showVoices=section==='voices',showFinance=section==='finance';
let refreshVoices;
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date());
const base=new Date(today+'T12:00:00Z');
const offset=(base.getUTCDay()+1)%7;
const dateAt=n=>{const d=new Date(base);d.setUTCDate(d.getUTCDate()+n-offset);return d.toISOString().slice(0,10)};
const dateFa=d=>new Intl.DateTimeFormat('fa-IR-u-ca-persian',{month:'long',day:'numeric',timeZone:'Asia/Tehran'}).format(new Date(d+'T12:00:00Z'));
const fa=clinicNumber;
const amount=clinicNumber;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={home:'M3 11l9-8 9 8v10h-6v-6H9v6H3z', scissors:'M6 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm0 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM6 8l14 12M6 16 20 4',mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0m-7 7v4m-4 0h8',wallet:'M3 5h18v14H3zM3 10h18m-14 5h4',doctor:'M5 3H3v6a6 6 0 0 0 12 0V3h-2M9 15v2a4 4 0 0 0 8 0v-3m4-2a2 2 0 1 1-4 0 2 2 0 0 1 4 0',coins:'M3 6c0 4 18 4 18 0S3 2 3 6v12c0 4 18 4 18 0V6m-18 6c0 4 18 4 18 0'};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
const key='kheirkhah-v2-doctor-appointments';
let records;
try{records=JSON.parse(localStorage.getItem(key))}catch{}
if(!Array.isArray(records))records=[
 ['آرش بهرامی',4,'آب‌مروارید','۰۷:۳۰'],['مینا رستمی',4,'آب‌مروارید','۱۰:۰۰'],['احدیان',4,'',''],['مریم احمدی',5,'آب‌مروارید','۰۸:۳۰'],['مهسا باقری',5,'جراحی پلک','۰۹:۳۰'],['پویان باقری',5,'جراحی پلک','۰۹:۳۰'],['کیان صفاری',6,'ترمیم فتق',''],['یلدا صفاری',6,'ترمیم فتق','']
].map(([name,n,type,time],i)=>({id:'demo-'+i,name,d:dateAt(n),type,time}));
records=mergeClinicDemoAppointments(records,clinicDemoAppointments.map(row=>({...row,d:row.date})));
const doctorAccount=clinicDemoSession('doctor');
const doctorId=doctorAccount?.id??clinicDemoDoctor;
const doctorName='دکتر '+(doctorAccount?.lastName??clinicAccountProfiles.doctor[2]);
const finance=readDoctorFinancials(doctorId,doctorName);
const pending=finance.pending;
const shares=finance.records.filter(g=>g.total>g.paid).map(g=>({...g,rows:g.rows.map(row=>[row.type,doctorFinanceDate(row.d)])}));
let tab='pending',week=0,stream,recorder,recorded,url,captureToken=0;
const btn=(label,action,value='',cls='')=>'<button type="button" class="'+cls+'" data-doctor="'+action+'" data-value="'+esc(value)+'">'+label+'</button>';
const table=(heads,rows)=>'<div class="doctor-table-wrap"><table><thead><tr>'+heads.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const title=showFinance?'مالی':showVoices?'ویس‌ها':showSurgeries?'جراحی‌های انجام‌شده':'داشبورد پزشک';
const menu=[['home','داشبورد','#doctor'],['calendar','جراحی‌ها','#doctor/surgeries'],['mic','ویس‌ها','#doctor/voices'],['wallet','مالی','#doctor/finance']];
const navigation=clinicPanelMenu('پزشک',menu,menu[showFinance?3:showVoices?2:Number(showSurgeries)][2]);
const dashboard=clinicWeekLayout(btn)+'<section id="doctor-shares" class="doctor-shares"></section>';
root.innerHTML='<section class="doctor-shell"><div class="office-layout">'+navigation+'<div class="doctor-content"><header class="doctor-top"><h1 tabindex="-1"><span>'+icon(showFinance?'wallet':showVoices?'mic':showSurgeries?'scissors':'doctor')+'</span>'+title+'</h1>'+(showFinance||showSurgeries?'':'<div>'+btn(icon('mic')+' ارسال ویس','voice')+(showVoices?'':btn('＋ ثبت سریع جراحی','add','','solid'))+'</div>')+'</header>'+(showFinance?'<div id="doctor-finance" class="doctor-finance"></div>':showVoices?'<div id="doctor-voices"></div>':showSurgeries?'<div id="doctor-surgeries"></div>':dashboard)+'</div></div><dialog class="doctor-dialog" aria-labelledby="doctor-dialog-title"></dialog><p class="doctor-toast" role="status" hidden></p></section>';
const dialog=root.querySelector('dialog');
function doctorAppointments(){
  const linked=readClinicSurgeryAppointments().filter(row=>row.doctorId?row.doctorId===doctorId:row.doctor===doctorName);
  return readReceptionAppointments([...records.filter(row=>row.id.startsWith('demo-')||row.doctorId===doctorId||
    (!row.doctorId&&doctorId===clinicDemoDoctor&&!row.doctor)),...linked.filter(row=>!records.some(item=>item.id===row.id))]);
}
function renderWeek(){renderClinicWeek(root.querySelector('#doctor-week'),{today,dateAt,dateFa,week,records:doctorAppointments().map(r=>({...r,confirmed:r.status ? r.status==='confirmed' : undefined})),btn,esc})}
function renderShares(){
root.querySelector('#doctor-shares').innerHTML='<header><h2>'+icon('coins')+' سهم جراحی‌های باز</h2><div class="doctor-tabs" role="group" aria-label="وضعیت سهم">'+btn('در انتظار محاسبه','tab','pending',tab==='pending'?'active':'')+btn('محاسبه‌شده، دارای مانده','tab','open',tab==='open'?'active':'')+'</div><a class="finance-dashboard-link" href="#doctor/finance/'+(tab==='pending'?'pending':'balance')+'">مشاهده بخش مالی</a></header>'+
(tab==='pending'?table(['بیمار','عمل جراحی','تاریخ واقعی','وضعیت','مبلغ سهم (تومان)'],pending.map(row=>['<strong>'+esc(row.patient)+'</strong>',esc(row.type),dateFa(row.date),'<span class="doctor-chip neutral">در انتظار محاسبه</span>','—'])):
table(['شرح','تاریخ / بازه','عمل‌های مشمول','سهم (تومان)','پرداخت‌شده','مانده'],shares.filter(g=>g.total>g.paid).map(g=>[btn(g.label,'share',shares.indexOf(g),'doctor-chip'),g.range,fa(g.rows.length)+' عمل',amount(g.total),amount(g.paid),'<span class="doctor-chip">'+amount(g.total-g.paid)+'</span>'])));
root.querySelectorAll('[data-doctor="tab"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===tab)));
}
function open(title,body){dialog.innerHTML='<header><h2 id="doctor-dialog-title">'+title+'</h2>'+btn('بستن','close')+'</header>'+body;if(!dialog.open)dialog.showModal()}
function notify(message){const t=root.querySelector('.doctor-toast');t.textContent=message;t.hidden=false;clearTimeout(t.timer);t.timer=setTimeout(()=>{t.hidden=true},3500)}
function resetAudio(){captureToken++;if(recorder?.state==='recording')recorder.stop();stream?.getTracks().forEach(t=>t.stop());stream=null;recorder=null;recorded=null;if(url)URL.revokeObjectURL(url);url=null}
dialog.addEventListener('close',resetAudio);
const cleanup=new MutationObserver(()=>{if(!root.contains(dialog)){resetAudio();cleanup.disconnect()}});
cleanup.observe(root,{childList:true});
const actions={
week:v=>{week=+v?week+Number(v):0;renderWeek()},
tab:v=>{tab=v;renderShares();root.querySelector('[data-doctor="tab"][data-value="'+tab+'"]').focus()},
close:()=>dialog.close(),
add:d=>{open('ثبت نوبت جراحی','<form data-doctor-form="add"><label>نام و نام خانوادگی بیمار<input name="name" required maxlength="90"></label><label>شماره تماس<input name="phone" required inputmode="tel" maxlength="15"></label><label>نوع جراحی<input name="type" maxlength="80"></label>'+persianCalendar.field('d','روز پیشنهادی',d||today,false)+'<p class="doctor-error" role="alert"></p><button class="solid">ارسال برای پذیرش</button></form>')},
appointment:id=>{const r=doctorAppointments().find(x=>x.id===id);open('جزئیات نوبت','<dl class="doctor-definition"><dt>بیمار</dt><dd>'+esc(r.name)+'</dd><dt>روز جراحی</dt><dd>'+dateFa(r.d)+'</dd><dt>نوع جراحی</dt><dd>'+esc(r.type||'—')+'</dd><dt>ساعت حضور</dt><dd>'+esc(r.time||'تعیین نشده')+'</dd><dt>وضعیت</dt><dd>'+(receptionLabels[r.status] || (r.time?'تأیید شده':'در انتظار تأیید پذیرش'))+'</dd>'+(r.reason?'<dt>دلیل رد</dt><dd>'+esc(r.reason)+'</dd>':'')+'</dl>')},
share:index=>{const g=shares[index];open(g.label==='جمع یک روز'?'جزئیات جمع روزانه':'جزئیات جمع چند روز','<p class="doctor-chip">مبلغ سهم کل: '+amount(g.total)+' تومان</p>'+table(['ردیف','نام عمل جراحی','تاریخ واقعی'],g.rows.map(([t,d],i)=>[fa(i+1),esc(t),d])))},
voice:()=>open('ارسال ویس','<div class="doctor-audio-actions">'+btn('شروع ضبط','record')+btn('انتخاب ویس','chooseVoice')+'<input id="doctor-voice-file" type="file" accept="audio/*" hidden></div><div class="doctor-audio-preview"></div><label class="doctor-voice-note">توضیح کوتاه (اختیاری)<textarea name="voice-note" rows="3" maxlength="250" placeholder="توضیح کوتاهی درباره ویس بنویسید"></textarea></label><p class="doctor-error" role="alert"></p><div class="doctor-voice-footer">'+btn('ارسال ویس','saveVoice','','solid')+'</div>'),
chooseVoice:()=>dialog.querySelector('#doctor-voice-file').click(),
record:async()=>{const b=dialog.querySelector('[data-doctor="record"]'),error=dialog.querySelector('.doctor-error');if(recorder?.state==='recording'){recorder.stop();b.textContent='شروع ضبط';return}const token=++captureToken;b.disabled=true;try{const next=await navigator.mediaDevices.getUserMedia({audio:true});if(token!==captureToken||!dialog.open){next.getTracks().forEach(t=>t.stop());return}stream=next;recorder=new MediaRecorder(stream);const parts=[];recorder.ondataavailable=e=>parts.push(e.data);recorder.onstop=()=>{next.getTracks().forEach(t=>t.stop());if(token===captureToken&&dialog.open)preview(new Blob(parts,{type:parts[0]?.type||'audio/webm'}))};recorder.start();b.textContent='پایان ضبط';error.textContent=''}catch{error.textContent='دسترسی به میکروفون ممکن نیست. می‌توانی فایل صوتی انتخاب کنی.'}finally{b.disabled=false}},
saveVoice:()=>{const error=dialog.querySelector('.doctor-error');if(!recorded?.size){error.textContent='ابتدا صدا را ضبط کن یا فایل صوتی انتخاب کن.';return}const blob=recorded;const note=dialog.querySelector('[name="voice-note"]').value.trim();if(blob.size>1500000){error.textContent='حجم فایل بیشتر از ۱٫۵ مگابایت است.';return}const reader=new FileReader();reader.onload=()=>{if(!dialog.open||blob!==recorded)return;try{const archive=JSON.parse(localStorage.getItem('kheirkhah-v2-doctor-voices')||'[]');archive.push({id:crypto.randomUUID(),audio:reader.result,note,doctor:doctorName,doctorId,at:new Date().toISOString()});localStorage.setItem('kheirkhah-v2-doctor-voices',JSON.stringify(archive));dialog.close();refreshVoices?.();notify('ویس ثبت شد.')}catch{error.textContent='فضای ذخیره‌سازی مرورگر کافی نیست.'}};reader.readAsDataURL(blob)}
};
function preview(blob){if(!blob)return;recorded=blob;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);const audio=document.createElement('audio');audio.controls=true;audio.src=url;dialog.querySelector('.doctor-audio-preview').replaceChildren(audio)}
root.querySelector('.doctor-shell').addEventListener('change',e=>{if(e.target.type==='file')preview(e.target.files[0])});
root.querySelector('.doctor-shell').addEventListener('click',e=>{const b=e.target.closest('[data-doctor]');if(b)actions[b.dataset.doctor]?.(b.dataset.value)});
dialog.addEventListener('submit',e=>{
if(e.target.dataset.doctorForm!=='add')return;
e.preventDefault();const x=Object.fromEntries(new FormData(e.target));x.name=x.name.trim();x.type=x.type.trim();x.phone=x.phone.trim().replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c));
const error=e.target.querySelector('.doctor-error');
if(!x.name||!/^09\d{9}$/.test(x.phone)){error.textContent='نام بیمار و شماره موبایل معتبر وارد کن.';return}
const next=[...records,{...x,id:crypto.randomUUID(),doctor:doctorName,doctorId,time:''}];
try{localStorage.setItem(key,JSON.stringify(next))}catch{error.textContent='ذخیره نوبت در مرورگر انجام نشد.';return}
records=next;week=Math.floor((Date.parse(x.d)-Date.parse(dateAt(0)))/604800000);renderWeek();dialog.close();notify('نوبت در انتظار تأیید پذیرش ثبت شد.');
});
if(showFinance){
mountDoctorFinance(root.querySelector('#doctor-finance'),{...finance,fa,esc,open},financeTab);
}else if(showVoices){
refreshVoices=mountDoctorVoices(root.querySelector('#doctor-voices'),{today,dateAt,offset,esc,fa,open,dialog,records:doctorAppointments(),doctorId,appointment:actions.appointment});
}else if(showSurgeries){
mountDoctorSurgeries(root.querySelector('#doctor-surgeries'),{...finance,today,esc,fa,open});
}else{renderWeek();renderShares()}
}
