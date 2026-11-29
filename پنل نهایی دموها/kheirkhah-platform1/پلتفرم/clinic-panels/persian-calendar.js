const persianCalendar = (() => {
  const locale = 'fa-IR-u-ca-persian';
  const format = new Intl.DateTimeFormat(locale, {dateStyle:'long',timeZone:'UTC'});
  const monthFormat = new Intl.DateTimeFormat(locale, {month:'long',year:'numeric',timeZone:'UTC'});
  const dayFormat = new Intl.DateTimeFormat(locale+'-nu-latn', {day:'numeric',timeZone:'UTC'});
  const iso = d => d.toISOString().slice(0,10);
  const parse = s => new Date(s+'T12:00:00Z');
  const shift = (d,n) => new Date(d.getTime()+n*86400000);
  const monthStart = d => shift(d,1-Number(dayFormat.format(d)));
  const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date());
  const digit = n => n.toLocaleString('fa-IR');
  let current;
  function field(name,label,value='',optional=true){
    return '<div class="persian-date" data-placeholder="'+(optional?'انتخاب تاریخ':'انتخاب روز')+'" data-optional="'+optional+'"><span class="persian-date-label">'+label+'</span><input type="hidden" name="'+name+'" value="'+value+'"><button type="button" class="persian-date-trigger" aria-label="'+label+'" aria-expanded="false">'+(value?format.format(parse(value)):'انتخاب تاریخ')+'</button></div>';
  }
  function close(focus=false){
    if(!current)return;
    const {popup,trigger}=current;
    popup.remove();
    trigger.setAttribute('aria-expanded','false');
    current=null;
    if(focus)trigger.focus();
  }
  function draw(focus){
    const {popup,month,input,wrapper}=current;
    const next=monthStart(shift(month,32)), length=Math.round((next-month)/86400000);
    const lead=(month.getUTCDay()+1)%7;
    const btn=(action,text,aria='')=>'<button type="button" data-calendar="'+action+'"'+(aria?' aria-label="'+aria+'"':'')+'>'+text+'</button>';
    popup.innerHTML='<div class="calendar-heading">'+btn('prev','‹','ماه قبل')+'<strong aria-live="polite">'+monthFormat.format(month)+'</strong>'+btn('next','›','ماه بعد')+'</div><div class="calendar-grid">'+
      ['ش','ی','د','س','چ','پ','ج'].map(s=>'<span>'+s+'</span>').join('')+'<span></span>'.repeat(lead)+Array.from({length},(_,i)=>{
      const d=shift(month,i),s=iso(d);
      return '<button type="button" data-calendar="'+s+'" aria-label="'+format.format(d)+'" aria-pressed="'+(s===input.value)+'"'+(s===today()?' aria-current="date"':'')+'>'+digit(i+1)+'</button>';
      }).join('')+'</div><div class="calendar-footer">'+btn('today','امروز')+(wrapper.dataset.optional==='true'?btn('clear','پاک‌کردن'):'')+btn('close','بستن')+'</div>';
    if(focus) (popup.querySelector('[data-calendar="'+focus+'"]')||popup.querySelector('[aria-pressed="true"]')||popup.querySelector('[aria-current="date"]')||popup.querySelector('[aria-pressed]')).focus();
  }
  function set(value){
    const {input,trigger,wrapper}=current;
    input.value=value;
    trigger.textContent=value?format.format(parse(value)):wrapper.dataset.placeholder;
    input.dispatchEvent(new Event('change',{bubbles:true}));
    close(true);
  }
  document.addEventListener('click',e=>{
    const trigger=e.target.closest('.persian-date-trigger');
    if(trigger){
      const same=current?.trigger===trigger;close();if(same)return;
      const wrapper=trigger.closest('.persian-date'),input=wrapper.querySelector('input'),popup=document.createElement('div');
      popup.className='persian-calendar-popup';popup.setAttribute('role','group');popup.setAttribute('aria-label','تقویم شمسی');
      wrapper.append(popup);trigger.setAttribute('aria-expanded','true');
      current={trigger,wrapper,input,popup,month:monthStart(parse(input.value||today()))};
      draw('selected');return;
    }
    const action=e.target.closest('[data-calendar]')?.dataset.calendar;
    if(!current)return;
    if(action==='prev'||action==='next'){current.month=monthStart(shift(current.month,action==='prev'?-1:32));draw(action)}
    else if(action==='today')set(today());
    else if(action==='clear')set('');
    else if(action==='close')close(true);
    else if(action)set(action);
    else if(!current.popup.contains(e.target))close();
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&current){close(true);e.preventDefault()}});
  document.addEventListener('reset',e=>{
    if(current&&e.target.contains(current.wrapper))close();
    for(const wrapper of e.target.querySelectorAll('.persian-date')){
      const input=wrapper.querySelector('input');input.value='';
      wrapper.querySelector('button').textContent=wrapper.dataset.placeholder;
    }
  },true);
  addEventListener('hashchange',()=>close());
  document.addEventListener('close',e=>{if(current&&e.target.contains(current.wrapper))close()},true);
  function addMonths(value, count) {
    const date = parse(value);
    const day = Number(dayFormat.format(date));
    let month = monthStart(date);
    for (let i=0;i<count;i++) month = monthStart(shift(month,32));
    const next = monthStart(shift(month,32));
    const length = Math.round((next-month)/86400000);
    return iso(shift(month,Math.min(day,length)-1));
  }
  return {field,addMonths};
})();
