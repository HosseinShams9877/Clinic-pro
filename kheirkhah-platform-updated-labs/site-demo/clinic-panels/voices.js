function mountDoctorVoices(view,{today,dateAt,offset,esc,fa,open,dialog,records,doctorId,appointment}){
const clock=new Intl.DateTimeFormat('fa-IR',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Tehran'});
const dayLabel=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{dateStyle:'medium',timeZone:'Asia/Tehran'});
const isoDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'});
const dateText=d=>dayLabel.format(new Date(d));
const then=(offsetDays,time)=>dateAt(offset-offsetDays)+'T'+time+':00+03:30';
const demo=[
{id:'V-101',at:then(0,'10:24'),note:'',links:[]},
{id:'V-102',at:then(1,'14:08'),note:'شماره تماس بیمار دوم ناقص است.',links:['demo-2']},
{id:'V-103',at:then(3,'10:24'),resolved:then(2,'17:32'),by:'مریم احمدی',note:'روز پیشنهادی با بیمار هماهنگ شد.',links:['demo-3','demo-4']},
{id:'V-104',at:then(4,'09:20'),resolved:then(3,'12:15'),by:'مریم احمدی',note:'',links:['demo-6']},
{id:'V-105',at:then(2,'11:30'),note:'در انتظار هماهنگی زمان پیشنهادی.',links:[]}
].map(v=>({...v,audio:'voice-sample.mp3'}));
const all=()=>{
let saved;
try{saved=JSON.parse(localStorage.getItem('kheirkhah-v2-doctor-voices'))}catch{}
const archive=new Map(JSON.parse(localStorage.getItem('kheirkhah-v2-office-voice-archive')??'[]'));
const bookings=readOfficeBookings();
const owned=(Array.isArray(saved)?saved:[]).filter(voice=>(voice.doctorId??clinicDemoDoctor)===doctorId);
return [...(doctorId===clinicDemoDoctor?demo:[]),...owned.map((voice,index)=>({...voice,id:voice.id??'local-'+index,
  resolved:archive.get(voice.id)??voice.resolved,
  links:[...new Set([...(voice.links??[]),...bookings.filter(row=>row.voiceId===voice.id).map(row=>row.id)])]}))];
};
let tab='pending',activeAudio;
const wave=[7,11,18,10,21,13,25,17,30,22,34,19,24,11,19,13,8];
const waveform='<span class="voice-wave" aria-hidden="true">'+wave.map(h=>'<i style="height:'+h+'px"></i>').join('')+'</span>';
const validAudio=v=>v.audio==='voice-sample.mp3'||/^data:audio\/[\w.+-]+(?:;[\w=.-]+)*;base64,/i.test(v.audio||'')?v.audio:'';
const player=v=>'<div class="voice-player"><button type="button" data-play aria-label="پخش ویس">▶</button><span class="voice-duration" dir="ltr">—</span>'+waveform+'<audio preload="metadata" src="'+esc(validAudio(v))+'"></audio></div>';
const showStamp=at=>at?dateText(at)+'<br><small>'+clock.format(new Date(at))+'</small>':'—';
const code=v=>v.id.length>12?'V-'+v.id.slice(0,8):v.id;
const related=v=>v.links.map(id=>records.find(r=>r.id===id)).filter(Boolean);
const chip=v=>'<span class="voice-status '+(v.resolved?'resolved':'waiting')+'">'+(v.resolved?'تعیین‌شده':'تعیین‌نشده')+'</span>';
view.innerHTML='<section class="voice-panel"><div class="doctor-tabs voice-tabs" role="group" aria-label="وضعیت ویس"><button type="button" data-voice-tab="pending">در انتظار تعیین</button><button type="button" data-voice-tab="archive">بایگانی‌شده</button></div><form class="voice-filters"><label>جست‌وجو<input name="q" type="search" placeholder="نام بیمار یا کد ویس"></label>'+persianCalendar.field('from','از تاریخ')+persianCalendar.field('to','تا تاریخ')+'<div class="voice-filter-actions"><button class="solid">اعمال فیلتر</button><button type="reset">پاک‌کردن فیلترها</button></div><p class="doctor-error" role="alert"></p></form><div class="voice-results"></div></section>';
const form=view.querySelector('form'),results=view.querySelector('.voice-results');
function bindPlayers(container){
for(const p of container.querySelectorAll('.voice-player')){
const audio=p.querySelector('audio'),play=p.querySelector('button'),duration=p.querySelector('.voice-duration');
const fmt=s=>String(Math.floor(s/60)).padStart(2,'0').replace(/\d/g,n=>'۰۱۲۳۴۵۶۷۸۹'[n])+':'+String(Math.floor(s%60)).padStart(2,'0').replace(/\d/g,n=>'۰۱۲۳۴۵۶۷۸۹'[n]);
audio.addEventListener('loadedmetadata',()=>{if(Number.isFinite(audio.duration))duration.textContent=fmt(audio.duration)});
audio.addEventListener('play',()=>{if(activeAudio&&activeAudio!==audio)activeAudio.pause();activeAudio=audio;play.textContent='Ⅱ';play.setAttribute('aria-label','توقف ویس')});
const stop=()=>{play.textContent='▶';play.setAttribute('aria-label','پخش ویس')};
audio.addEventListener('pause',stop);audio.addEventListener('ended',stop);
play.addEventListener('click',()=>{if(audio.paused)audio.play().catch(()=>{duration.textContent='خطا در پخش'});else audio.pause()});
}
}
function render(x=Object.fromEntries(new FormData(form))){
activeAudio?.pause();
for(const b of view.querySelectorAll('[data-voice-tab]')){const selected=b.dataset.voiceTab===tab;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected))}
const q=(x.q||'').trim().toLowerCase();
const dateKey=v=>tab==='archive'?v.resolved:v.at;
const rows=all().filter(v=>Boolean(v.resolved)===(tab==='archive')&&(!q||[code(v),v.id,...related(v).map(r=>r.name)].join(' ').toLowerCase().includes(q))).filter(v=>{
const date=isoDay.format(new Date(dateKey(v)));return (!x.from||date>=x.from)&&(!x.to||date<=x.to);
}).sort((a,b)=>Date.parse(dateKey(b))-Date.parse(dateKey(a)));
results.innerHTML=rows.length?'<div class="doctor-table-wrap"><table class="voice-table"><thead><tr><th scope="col">ویس</th><th scope="col">'+(tab==='archive'?'زمان تعیین':'زمان ارسال')+'</th><th scope="col">توضیح کوتاه</th><th scope="col">جراحی‌های متصل</th><th scope="col">وضعیت</th><th scope="col">عملیات</th></tr></thead><tbody>'+rows.map(v=>'<tr><td>'+player(v)+'<small class="voice-code" dir="ltr">'+esc(code(v))+'</small></td><td>'+showStamp(dateKey(v))+'</td><td class="voice-note-cell">'+esc(v.note||'—')+'</td><td>'+fa(related(v).length)+' جراحی</td><td>'+chip(v)+'</td><td><button type="button" data-voice-detail="'+esc(v.id)+'">جزئیات</button></td></tr>').join('')+'</tbody></table></div>':'<p class="voice-empty" role="status">ویسی برای نمایش وجود ندارد.</p>';
bindPlayers(results);
}
function detail(v){
activeAudio?.pause();
const rows=related(v);
open('جزئیات ویس','<div class="voice-detail">'+chip(v)+player(v)+'<dl class="doctor-definition"><dt>کد ویس</dt><dd><bdi dir="ltr">'+esc(code(v))+'</bdi></dd><dt>زمان ارسال</dt><dd>'+showStamp(v.at)+'</dd><dt>زمان تعیین</dt><dd>'+showStamp(v.resolved)+'</dd><dt>ثبت‌کننده (منشی)</dt><dd>'+esc(v.by||'—')+'</dd><dt>توضیح کوتاه</dt><dd>'+esc(v.note||'—')+'</dd></dl><h3>جراحی‌های متصل</h3>'+
(rows.length?'<div class="doctor-table-wrap"><table><thead><tr><th>بیمار</th><th>روز پیشنهادی</th><th>وضعیت</th><th>عملیات</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r.name)+'</td><td>'+dateText(r.d+'T12:00:00+03:30')+'</td><td><span class="voice-status '+(r.time?'resolved':'waiting')+'">'+(r.time?'تأیید شده':'در انتظار پذیرش')+'</span></td><td><button type="button" data-voice-surgery="'+esc(r.id)+'">مشاهده جراحی</button></td></tr>').join('')+'</tbody></table></div>':'<p class="voice-empty">جراحی‌ای به این ویس متصل نشده است.</p>')+'</div>');
bindPlayers(dialog);
}
view.addEventListener('click',e=>{
const b=e.target.closest('button');if(!b)return;
if(b.dataset.voiceTab){tab=b.dataset.voiceTab;form.reset();return}
if(b.dataset.voiceDetail){const v=all().find(x=>x.id===b.dataset.voiceDetail);if(v)detail(v)}
});
dialog.addEventListener('click',e=>{
const id=e.target.closest('button')?.dataset.voiceSurgery;if(id){activeAudio?.pause();appointment(id)}
});
dialog.addEventListener('close',()=>{if(activeAudio&&dialog.contains(activeAudio))activeAudio.pause()});
form.addEventListener('submit',e=>{e.preventDefault();const x=Object.fromEntries(new FormData(form));const error=form.querySelector('.doctor-error');if(x.from&&x.to&&x.from>x.to){error.textContent='بازه تاریخ را بررسی کنید.';return}error.textContent='';render(x)});
form.addEventListener('reset',()=>{form.querySelector('.doctor-error').textContent='';render({})});
const cleanup=new MutationObserver(()=>{if(!view.isConnected){activeAudio?.pause();cleanup.disconnect()}});
cleanup.observe(view.closest('main'),{childList:true});
render({});
return ()=>{tab='pending';form.reset()};
}
