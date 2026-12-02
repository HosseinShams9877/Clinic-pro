const officeStorageKey = 'kheirkhah-v2-office-bookings';
const officeDate = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  year:'numeric', month:'2-digit', day:'2-digit', timeZone:'Asia/Tehran'
});
const officeTime = new Intl.DateTimeFormat('fa-IR', {
  hour:'2-digit', minute:'2-digit', hourCycle:'h23', timeZone:'Asia/Tehran'
});
const officeDigits = '۰۱۲۳۴۵۶۷۸۹';
const officeFa = n => String(n).replace(/[0-9]/g, digit => officeDigits[digit]);
const officeEsc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
}[c]));
const officeSampleBookings = [
  {id:'ج-۴۲۸۷',voiceId:'1024',name:'مریم احمدی',type:'آب‌مروارید',date:'2025-02-23',status:'waiting',doctor:'دکتر حسینی'},
  {id:'ج-۴۲۸۸',voiceId:'1024',name:'علی رضایی',type:'ترمیم فتق',date:'2025-02-28',status:'confirmed',doctor:'دکتر حسینی'}
];

function readOfficeBookings() {
  const saved = JSON.parse(localStorage.getItem(officeStorageKey) ?? 'null');
  return mergeClinicDemoAppointments(Array.isArray(saved) ? saved : officeSampleBookings,clinicDemoAppointments);
}

function officeBookingTable(rows) {
  rows = readReceptionAppointments(rows);
  if (!rows.length) return '<p class="office-empty">هنوز نوبتی ثبت نشده است.</p>';
  return '<div class="doctor-table-wrap" tabindex="0" role="region" aria-label="نوبت‌های جراحی"><table><thead><tr>' +
    ['کد نوبت','نام بیمار','روز پیشنهادی','وضعیت']
      .map(label => '<th scope="col">' + label + '</th>').join('') +
    '</tr></thead><tbody>' + rows.map(row => '<tr>' + [
      row.id,row.name,
      officeDate.format(new Date(row.date + 'T12:00:00Z'))
    ].map(value => '<td>' + officeEsc(value) + '</td>').join('') + '<td><span class="office-status ' +
      officeEsc(row.status) + '">' + receptionLabels[row.status] + (row.reason ? '<small class="office-reason">'+officeEsc(row.reason)+'</small>' : '') +
      '</span></td></tr>').join('') + '</tbody></table></div>';
}

function mountOfficeDashboard(root, tab) {
  const archiveKey = 'kheirkhah-v2-office-voice-archive';
  const archived = tab === 'archive';
  const demoArchiveTime = new Date(Date.now() - 86400000).toISOString();
  const archive = new Map([['1023','2025-02-24T06:10:00Z'],['1032',demoArchiveTime]]);
  try { for (const [id,date] of JSON.parse(localStorage.getItem(archiveKey) ?? '[]')) archive.set(id,date); } catch {}
  const samples = [
    {id:'1024', doctor:'دکتر حسینی', at:'2025-02-16T06:53:00Z', audio:'voice-sample.mp3'},
    {id:'1025', doctor:'دکتر مرادی', at:'2025-02-16T08:17:00Z', audio:'voice-sample.mp3'},
    {id:'1023', doctor:'دکتر مرادی', at:'2025-02-15T10:48:00Z', audio:'voice-sample.mp3', note:'نوبت جراحی برای بررسی به پذیرش ارجاع شد.'}
  ];
  samples.push(...['1031','1032','1033'].map((id,index) => ({
    id, doctor:'پزشک پنل', audio:'voice-sample.mp3', note:'ویس آزمایشی',
    at:new Date(Date.now() - (index+2)*86400000).toISOString()
  })));
  let received = [], bookings = [], readError = '';
  try {
    const saved = JSON.parse(localStorage.getItem('kheirkhah-v2-doctor-voices') ?? '[]');
    if (Array.isArray(saved)) received = saved.filter(voice => typeof voice.id === 'string' &&
      /^data:audio\/[\w.+-]+(?:;[\w=.-]+)*;base64,/i.test(voice.audio || '') &&
      Number.isFinite(Date.parse(voice.at))).reverse().map(voice => ({...voice, doctor:voice.doctor??'دکتر '+clinicAccountProfiles.doctor[2],doctorId:voice.doctorId??clinicDemoDoctor}));
    bookings = readOfficeBookings();
  } catch { readError = 'خواندن اطلاعات ذخیره‌شده ممکن نیست.'; }
  const voices = [...received,...samples].filter(voice => archive.has(voice.id) === archived);
  const code = id => officeFa(/^\d+$/.test(id) ? id : id.slice(0,8).toUpperCase());
  const voiceLabel = voice => 'ویس ' + code(voice.id);
  const linked = voice => bookings.filter(row => row.voiceId === voice.id);
  const types = ['آب‌مروارید','جراحی پلک','ترمیم فتق','گوش، حلق و بینی','ارتوپدی','جراحی زنان','اورولوژی','سایر'];
  const headers = ['کد ویس و پزشک','زمان ارسال','پخش ویس','نوبت‌های متصل','عملیات'];

  root.innerHTML = officeLayoutStart(tab ? 'voices' : 'dashboard',tab ? 'ویس‌های پزشکان' : 'داشبورد منشی مطب') +
    '<section class="office-board"><h2>ویس‌های پزشکان</h2><p role="alert">' + readError + '</p>' +
    (tab ? officeVoiceTabs(archived) : '') +
    (archived ? officeArchiveFilters(voices) : '') +
    '<p class="office-empty" data-no-voices' + (voices.length ? ' hidden' : '') + '>ویسی برای نمایش وجود ندارد.</p>' +
    '<div class="office-column-head" aria-hidden="true">' + (archived ? ['کد ویس و پزشک','ارسال و بایگانی','پخش ویس','نوبت‌های متصل','جزئیات'] : headers).map(h => '<span>' + h + '</span>').join('') + '</div>' +
    voices.map((voice, index) => {
      const stamp = new Date(voice.at);
      const expanded = index === 0;
      return '<article class="office-voice" data-office-voice="' + index + '"><div class="office-voice-row">' +
        '<div class="office-voice-name"><strong>' + officeEsc(voiceLabel(voice)) + '</strong><span>' + officeEsc(voice.doctor) + '</span></div>' +
        '<div class="office-stamp"><span>' + officeDate.format(stamp) + '</span><small>ساعت ' + officeTime.format(stamp) + '</small>' + (archived ? '<small>بایگانی '+officeDate.format(new Date(archive.get(voice.id)))+'</small>' : '') + '</div>' +
        '<audio controls preload="metadata" aria-label="پخش ' + officeEsc(voiceLabel(voice)) + '" src="' + officeEsc(voice.audio) + '"></audio>' +
        '<span class="office-count">' + officeFa(linked(voice).length) + ' نوبت</span>' +
        '<div class="office-actions"><button class="solid" type="button" data-open-booking aria-expanded="' + expanded + '" aria-controls="office-voice-' + index + '">رزرو نوبت جراحی</button>' +
        '<button type="button" data-toggle-booking aria-label="باز یا بسته کردن جزئیات ' + officeEsc(voiceLabel(voice)) + '" aria-expanded="' + expanded + '" aria-controls="office-voice-' + index + '">⌄</button></div></div>' +
        '<section class="office-detail" id="office-voice-' + index + '"' + (expanded ? '' : ' hidden') + '>' +
        '<header><h3>' + officeEsc(voiceLabel(voice) + ' · ' + voice.doctor) + '</h3><button type="button" data-play-voice>پخش / مکث ویس</button></header>' +
        (voice.note ? '<p class="office-note">' + officeEsc(voice.note) + '</p>' : '') +
        '<div class="office-detail-grid">' + (archived ? '<section class="office-card"><h4>اطلاعات ویس بایگانی‌شده</h4><dl class="doctor-definition"><dt>پزشک</dt><dd>'+officeEsc(voice.doctor)+'</dd><dt>زمان بایگانی</dt><dd>'+officeDate.format(new Date(archive.get(voice.id)))+'، '+officeTime.format(new Date(archive.get(voice.id)))+'</dd><dt>رسیدگی توسط</dt><dd>منشی مطب</dd></dl></section>' : '<form class="office-card"><h4>رزرو نوبت جراحی</h4>' +
        '<label>نام بیمار<input name="name" required maxlength="100" placeholder="نام و نام خانوادگی بیمار"></label>' +
        '<label>شماره همراه<input type="tel" name="phone" inputmode="tel" required maxlength="16" placeholder="۰۹۱۲۳۴۵۶۷۸۹" dir="ltr"></label>' +
        '<label>نوع جراحی<select name="type" required><option value="">انتخاب نوع جراحی</option>' +
        types.map(type => '<option>' + type + '</option>').join('') + '</select></label>' +
        persianCalendar.field('date','روز پیشنهادی', '', false) +
        '<p class="office-message" role="status"></p><button class="solid office-submit" type="submit">ثبت و ارسال به پذیرش</button></form>') +
        '<section class="office-card"><h4 data-linked-title>نوبت‌های متصل به همین ویس (' + officeFa(linked(voice).length) + ')</h4>' +
        '<div data-linked-table>' + officeBookingTable(linked(voice)) + '</div>' +
        (archived ? '' : '<button class="office-next" type="button" data-next-patient>ثبت بیمار بعدی</button>' +
          (tab ? '<button type="button" data-archive-voice'+(linked(voice).length ? '' : ' disabled')+'>پایان رسیدگی و بایگانی</button>' : '')) +
        '<p class="office-message" data-archive-message role="status"></p></section></div></section></article>';
    }).join('') + '</section></div></div></section>';

  const shell = root.querySelector('.office-shell');
  bindClinicPatientRegistration(shell,'office');
  if (archived) bindOfficeArchiveFilters(shell,voices,archive,linked,code);
  function expand(card, show) {
    card.querySelector('.office-detail').hidden = !show;
    for (const button of card.querySelectorAll('[aria-controls]')) button.setAttribute('aria-expanded', show);
  }
  shell.addEventListener('click', event => {
    const button = event.target.closest('button');
    const card = button?.closest('.office-voice');
    if (!card) return;
    const form = card.querySelector('form');
    if (button.hasAttribute('data-open-booking')) {
      expand(card, true);
      if (form) form.elements.name.focus();
      else card.querySelector('[data-play-voice]').focus();
    } else if (button.hasAttribute('data-archive-voice')) {
      const voice = voices[Number(card.dataset.officeVoice)];
      if (!linked(voice).length) return;
      try {
        const current = new Map(JSON.parse(localStorage.getItem(archiveKey) ?? '[]'));
        current.set(voice.id,new Date().toISOString());
        localStorage.setItem(archiveKey,JSON.stringify([...current]));
        location.hash = '#office/voices/archive';
      } catch { card.querySelector('[data-archive-message]').textContent = 'بایگانی انجام نشد. دوباره تلاش کن.'; }
    } else if (button.hasAttribute('data-toggle-booking')) {
      expand(card, card.querySelector('.office-detail').hidden);
    } else if (button.hasAttribute('data-next-patient')) {
      form.elements.name.focus();
    } else if (button.hasAttribute('data-play-voice')) {
      const audio = card.querySelector('audio');
      if (audio.paused) audio.play().catch(() => {
        card.querySelector('[data-archive-message]').textContent = 'پخش ویس ممکن نیست.';
      });
      else audio.pause();
    }
  });
  shell.addEventListener('play', event => {
    for (const audio of shell.querySelectorAll('audio')) if (audio !== event.target) audio.pause();
  }, true);
  shell.addEventListener('submit', event => {
    const form = event.target;
    const card = form.closest('.office-voice');
    if (!card) return;
    event.preventDefault();
    const voice = voices[Number(card.dataset.officeVoice)];
    const data = Object.fromEntries(new FormData(form));
    const name = data.name.trim();
    const phone = data.phone.trim().replace(/[۰-۹٠-٩]/g, digit => String('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩'.indexOf(digit) % 10));
    const message = form.querySelector('.office-message');
    message.classList.remove('success');
    if (!name || !/^09\d{9}$/.test(phone) || !types.includes(data.type) || !data.date) {
      message.textContent = 'نام، شماره همراه معتبر، نوع جراحی و روز پیشنهادی را وارد کن.';
      return;
    }
    try {
      const current = readOfficeBookings();
      if (current.some(row => row.voiceId === voice.id && row.phone === phone && row.date === data.date && row.type === data.type)) {
        message.textContent = 'این نوبت قبلاً برای همین ویس ثبت شده است.';
        return;
      }
      const id = 'ج-' + officeFa(crypto.randomUUID().slice(0,8).toUpperCase());
      const next = [...current,{...data,name,phone,id,voiceId:voice.id,doctor:voice.doctor,doctorId:voice.doctorId,status:'waiting'}];
      localStorage.setItem(officeStorageKey, JSON.stringify(next));
      bookings = next;
    } catch {
      message.textContent = 'ذخیره نوبت انجام نشد. دوباره تلاش کن.';
      return;
    }
    const rows = linked(voice);
    const archiveButton = card.querySelector('[data-archive-voice]');
    if (archiveButton) archiveButton.disabled = false;
    card.querySelector('.office-count').textContent = officeFa(rows.length) + ' نوبت';
    card.querySelector('[data-linked-title]').textContent = 'نوبت‌های متصل به همین ویس (' + officeFa(rows.length) + ')';
    card.querySelector('[data-linked-table]').innerHTML = officeBookingTable(rows);
    form.reset();
    message.classList.add('success');
    message.textContent = 'نوبت در صف پذیرش ثبت شد.';
    form.elements.name.focus();
  });
}

function officeLayoutStart(active, title) {
  const menu=[['home','داشبورد','#office'],['calendar','نوبت‌ها','#office/appointments'],['mic','ویس‌ها','#office/voices']];
  const current={dashboard:'#office',appointments:'#office/appointments',voices:'#office/voices'}[active];
  return '<section class="doctor-shell office-shell"><div class="office-layout">'+clinicPanelMenu('منشی مطب',menu,current)+
    '<div class="office-main"><header class="office-title">'+
    '<div><h1 tabindex="-1">' + title + '</h1><p>مرکز جراحی خیرخواه</p></div>' +
    (active==='dashboard'?'<button type="button" class="solid" data-register-patient>＋ ثبت بیمار</button>':'')+'</header>';
}

function mountOfficeAppointments(root) {
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date());
  const base = new Date(today + 'T12:00:00Z');
  const saturday = (base.getUTCDay() + 1) % 7;
  const dateAt = offset => new Date(base.getTime() + (offset - saturday)*86400000).toISOString().slice(0,10);
  const shortDate = new Intl.DateTimeFormat('fa-IR-u-ca-persian',{month:'long',day:'numeric',timeZone:'UTC'});
  const dateFa = date => shortDate.format(new Date(date + 'T12:00:00Z'));
  let week = 0, bookings = [];
  const btn = (label, action, value='') => '<button type="button" data-office-week="' + action +
    '" data-value="' + officeEsc(value) + '">' + label + '</button>';
  root.innerHTML = officeLayoutStart('appointments','نوبت‌ها') + clinicWeekLayout(btn) +
    '<p class="doctor-error" role="status"></p></div></div><dialog class="doctor-dialog" aria-labelledby="office-dialog-title"></dialog></section>';
  const shell = root.querySelector('.office-shell');
  const dialog = shell.querySelector('dialog');
  const status = shell.querySelector('[role=status]');
  function render() {
    const records = readReceptionAppointments(bookings).map(row => ({...row,d:row.date,confirmed:row.status==='confirmed'}));
    renderClinicWeek(shell.querySelector('#doctor-week'),{records,week,today,dateAt,dateFa,btn,esc:officeEsc});
  }
  function open(title, body) {
    dialog.innerHTML = '<header><h2 id="office-dialog-title">' + title + '</h2>' + btn('بستن','close') + '</header>' + body;
    dialog.showModal();
  }
  try { bookings = readOfficeBookings(); }
  catch { status.textContent = 'خواندن نوبت‌های ذخیره‌شده ممکن نیست.'; }
  render();
  shell.addEventListener('click', event => {
    const button = event.target.closest('[data-office-week]');
    if (!button) return;
    const {officeWeek:action,value} = button.dataset;
    if (action === 'week') {
      week = Number(value) ? week + Number(value) : 0;
      render();
    } else if (action === 'close') dialog.close();
    else if (action === 'appointment') {
      const row = readReceptionAppointments(bookings).find(item => item.id === value);
      const fields = [['بیمار',row.name],['پزشک',row.doctor],['نوع جراحی',row.type],['روز پیشنهادی',dateFa(row.date)],
        ['وضعیت',receptionLabels[row.status]],...(row.reason?[['دلیل رد',row.reason]]:[]),...(row.time?[['ساعت حضور',officeFa(row.time)]]:[])];
      open('جزئیات نوبت','<dl class="doctor-definition">' +
        fields.map(([key,text]) => '<dt>'+key+'</dt><dd>'+officeEsc(text)+'</dd>').join('')+'</dl>');
    } else if (action === 'add') {
      open('ثبت نوبت جراحی','<form><label>نام و نام خانوادگی بیمار<input name="name" required maxlength="90"></label>' +
        '<label>شماره تماس<input name="phone" required inputmode="tel" maxlength="15"></label>' +
        '<label>پزشک<input name="doctor" required maxlength="80"></label><label>نوع جراحی<input name="type" required maxlength="80"></label>' +
        persianCalendar.field('date','روز پیشنهادی',value,false) +
        '<p class="doctor-error" role="alert"></p><button class="solid">ارسال برای پذیرش</button></form>');
    }
  });
  dialog.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target;
    const error = form.querySelector('.doctor-error');
    const row = Object.fromEntries([...new FormData(form)].map(([key,value]) => [key,value.trim()]));
    row.phone = row.phone.replace(/[۰-۹٠-٩]/g,digit => String('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩'.indexOf(digit)%10));
    if (!row.name || !row.doctor || !row.type || !row.date || !/^09\d{9}$/.test(row.phone)) {
      error.textContent = 'اطلاعات نوبت و شماره همراه معتبر را وارد کن.';
      return;
    }
    try {
      const current = readOfficeBookings();
      const next = [...current,{...row,id:'ج-'+officeFa(crypto.randomUUID().slice(0,8).toUpperCase()),status:'waiting'}];
      localStorage.setItem(officeStorageKey,JSON.stringify(next));
      bookings = next;
    } catch {
      error.textContent = 'ذخیره نوبت انجام نشد. دوباره تلاش کن.';
      return;
    }
    week = Math.floor((Date.parse(row.date)-Date.parse(dateAt(0)))/604800000);
    render();
    dialog.close();
    status.textContent = 'نوبت در صف پذیرش ثبت شد.';
  });
}

function officeVoiceTabs(archived) {
  return '<div class="office-voice-tabs" role="group" aria-label="وضعیت ویس">' +
    '<a href="#office/voices"' + (archived ? '' : ' aria-current="page"') + '>در انتظار ثبت نوبت</a>' +
    '<a href="#office/voices/archive"' + (archived ? ' aria-current="page"' : '') + '>بایگانی‌شده</a></div>';
}

function officeArchiveFilters(voices) {
  const doctors = [...new Set(voices.map(voice => voice.doctor))];
  return '<form class="finance-filters office-archive-filters"><label>پزشک<select name="doctor"><option value="">همه پزشکان</option>' +
    doctors.map(doctor => '<option>'+officeEsc(doctor)+'</option>').join('') +
    '</select></label><label>نام بیمار یا کد ویس<input name="query" type="search"></label>' +
    persianCalendar.field('sentFrom','از تاریخ ارسال') + persianCalendar.field('sentTo','تا تاریخ ارسال') +
    persianCalendar.field('archiveFrom','از تاریخ بایگانی') + persianCalendar.field('archiveTo','تا تاریخ بایگانی') +
    '<button type="reset">پاک‌کردن فیلترها</button><p class="office-message" role="alert"></p></form>';
}

function bindOfficeArchiveFilters(shell, voices, archive, linked, code) {
  const form = shell.querySelector('.office-archive-filters');
  const dateKey = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'});
  const cards = [...shell.querySelectorAll('.office-voice')];
  const matches = (value,from,to) => (!from || value >= from) && (!to || value <= to);
  function filter() {
    const {doctor,query,sentFrom,sentTo,archiveFrom,archiveTo} = Object.fromEntries(new FormData(form));
    const invalid = (sentFrom && sentTo && sentFrom > sentTo) || (archiveFrom && archiveTo && archiveFrom > archiveTo);
    form.querySelector('[role=alert]').textContent = invalid ? 'تاریخ پایان باید برابر یا بعد از تاریخ شروع باشد.' : '';
    const needle = officeFa(query.trim()).toLocaleLowerCase();
    cards.forEach((card,index) => {
      const voice = voices[index];
      card.hidden = Boolean(invalid || (doctor && doctor !== voice.doctor) ||
        (needle && ![code(voice.id),...linked(voice).map(row=>row.name)].some(value=>value.toLocaleLowerCase().includes(needle))) ||
        !matches(dateKey.format(new Date(voice.at)),sentFrom,sentTo) ||
        !matches(dateKey.format(new Date(archive.get(voice.id))),archiveFrom,archiveTo));
      if (card.hidden) card.querySelector('audio').pause();
    });
    shell.querySelector('[data-no-voices]').hidden = Boolean(invalid || cards.some(card => !card.hidden));
  }
  form.addEventListener('input',filter);
  form.addEventListener('change',filter);
  form.addEventListener('reset',()=>queueMicrotask(filter));
  form.addEventListener('submit',event=>{event.preventDefault();filter()});
}
