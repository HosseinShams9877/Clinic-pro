const staffLunchKey='kheirkhah-v2-staff-lunch';
const staffLunchMenu={
  chicken:'زرشک‌پلو با مرغ',
  stew:'چلو خورش قیمه',
  vegetable:'عدس‌پلو (بدون گوشت)',
};
const staffLunchClock=new Intl.DateTimeFormat('en-CA',{
  timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23',
});

function staffLunchWindow(now=new Date()){
  const parts=Object.fromEntries(staffLunchClock.formatToParts(now).map(part=>[part.type,part.value]));
  return {day:parts.year+'-'+parts.month+'-'+parts.day,open:Number(parts.hour)>=10&&Number(parts.hour)<14,before:Number(parts.hour)<10};
}

function mountStaffLunch(view){
  let windowState;
  function render(){
    windowState=staffLunchWindow();
    const {day,open,before}=windowState;
    let saved;
    try {saved=JSON.parse(localStorage.getItem(staffLunchKey+':'+day)??'null');} catch {}
    const summary=saved?.attendance==='yes'&&Object.hasOwn(staffLunchMenu,saved.meal)?
      'حضور برای ناهار · '+staffLunchMenu[saved.meal]:saved?.attendance==='no'?'عدم حضور برای ناهار':'انتخابی ثبت نشده است.';
    view.innerHTML='<section class="office-board staff-lunch"><header><div><h2>ناهار امروز</h2><time datetime="'+day+'">'+patientLabDate(day)+'</time></div>'+
      '<span class="staff-lunch-status'+(open?' is-open':'')+'">'+(open?'ثبت باز است':'ثبت بسته است')+'</span></header>'+
      '<p>مهلت ثبت و تغییر انتخاب: ۱۰:۰۰ تا ۱۴:۰۰ به وقت تهران</p>'+
      '<p class="staff-lunch-summary"><strong>انتخاب ثبت‌شده</strong><span>'+summary+'</span></p>'+
      (open?'<form><fieldset><legend>برای ناهار حضور دارید؟</legend><div class="staff-lunch-choices">'+
        '<label><input type="radio" name="attendance" value="yes" required '+(saved?.attendance==='yes'?'checked':'')+'> حضور دارم</label>'+
        '<label><input type="radio" name="attendance" value="no" '+(saved?.attendance==='no'?'checked':'')+'> حضور ندارم</label></div></fieldset>'+
        '<fieldset class="staff-lunch-meals" data-lunch-meal hidden disabled><legend>غذایتان را انتخاب کنید</legend><div>'+
        Object.entries(staffLunchMenu).map(([id,label])=>'<label class="staff-lunch-meal"><input type="radio" name="meal" value="'+id+'" required '+(saved?.meal===id?'checked':'')+'><span>'+label+'</span></label>').join('')+
        '</div></fieldset><button class="solid" type="submit">ثبت انتخاب</button></form>':
        '<p>'+(before?'ثبت انتخاب امروز از ساعت ۱۰:۰۰ شروع می‌شود.':'مهلت ثبت و تغییر انتخاب امروز تمام شده است.')+'</p>')+
      '<p role="status"></p></section>'+
      '<details class="office-board staff-lunch"><summary>نمونه‌های تست ناهار</summary><ul>'+
      ['حضور · زرشک‌پلو با مرغ','عدم حضور','حضور · چلو خورش قیمه','حضور · عدس‌پلو (بدون گوشت)','انتخاب ثبت نشده'].map(label=>'<li>'+label+'</li>').join('')+
      '</ul></details>';
    syncMeal();
  }
  function syncMeal(){
    const form=view.querySelector('form');
    if(!form)return;
    const present=form.elements.attendance.value==='yes';
    const meals=form.querySelector('[data-lunch-meal]');
    meals.hidden=!present;
    meals.disabled=!present;
  }

  view.addEventListener('change',syncMeal);
  view.addEventListener('submit',event=>{
    event.preventDefault();
    const current=staffLunchWindow();
    if(!current.open||current.day!==windowState.day){render();return;}
    const data=new FormData(event.target);
    const attendance=data.get('attendance');
    const meal=data.get('meal');
    if(attendance!=='no'&&(attendance!=='yes'||!Object.hasOwn(staffLunchMenu,meal)))return;
    try {
      localStorage.setItem(staffLunchKey+':'+current.day,JSON.stringify({attendance,meal:attendance==='yes'?meal:null}));
    } catch {
      view.querySelector('[role=status]').textContent='ذخیرهٔ انتخاب ممکن نبود. دوباره تلاش کنید.';
      return;
    }
    render();
    view.querySelector('[role=status]').textContent='انتخاب ناهار ذخیره شد.';
    view.querySelector('button').focus();
  });
  render();
  const interval=setInterval(()=>{
    if(!view.isConnected){clearInterval(interval);return;}
    const current=staffLunchWindow();
    if(current.day!==windowState.day||current.open!==windowState.open)render();
  },1000);
}
