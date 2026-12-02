function clinicWeekLayout(btn){return '<div class="doctor-week-wrap"><div id="doctor-week"></div></div><div class="doctor-week-controls" aria-label="جابه‌جایی هفته">'+btn('هفته قبل','week',-1)+btn('هفته جاری','week',0)+btn('هفته بعد','week',1)+'</div>';}
function renderClinicWeek(view,{today,dateAt,dateFa,week,records,btn,esc,card,add=!card}){
const days=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
view.innerHTML=days.map((day,i)=>{
const d=dateAt(week*7+i),rows=records.filter(r=>r.d===d);
return '<section class="doctor-day'+(d===today?' is-today':'')+'"><header><strong>'+day+'</strong><span>'+dateFa(d)+(d===today?' · امروز':'')+'</span>'+(add?btn('＋ ثبت نوبت','add',d):'')+'</header><div class="doctor-slots">'+(rows.length?rows.map(r=>{if(card)return card(r);const confirmed=r.confirmed ?? Boolean(r.time);return '<article class="doctor-slot '+(r.status==='rejected'?'rejected':confirmed?'confirmed':'waiting')+'"><strong>'+esc(r.name)+'</strong>'+(r.type?'<small>'+esc(r.type)+'</small>':'')+(r.time?'<small>ساعت حضور '+esc(r.time)+'</small>':'')+'<b>'+(r.status==='rejected'?'رد شده':confirmed?'تأیید شده':'در انتظار تأیید پذیرش')+'</b>'+btn('جزئیات','appointment',r.id)+'</article>'}).join(''):'<p>بدون نوبت</p>')+'</div></section>';
}).join('');
}
