const doctorFinanceDates = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  day: 'numeric', month: 'long', timeZone: 'UTC'
});
const doctorFinanceDate = iso => doctorFinanceDates.format(new Date(iso + 'T12:00:00Z'));
const doctorFinanceRecords = [
  ['آبان-۲۱','2026-11-12',28000000,
    ['مریم احمدی','مهسا باقری','علی رضایی','زهرا کریمی'],
    ['آب‌مروارید','جراحی پلک','ترمیم فتق','آب‌مروارید'],
    [0,0,0,0], [['حواله',10000000,'2026-11-12','۷۸۴۳۲۱']]],
  ['آبان-۱۸','2026-11-09',24000000,
    ['آرش بهرامی','مینا رستمی','کیان صفاری'],
    ['آب‌مروارید','جراحی پلک','ترمیم فتق'],
    [0,1,2], []],
  ['آبان-۱۵','2026-11-06',28000000,
    ['نرگس اسدی','حسن وفایی','مریم صادقی','فرهاد محمدی'],
    ['جراحی پلک','ترمیم فتق','آب‌مروارید','آب‌مروارید'],
    [0,0,0,0], [['حواله',8000000,'2026-11-07','۷۸۴۳۰۱'],['حواله',20000000,'2026-11-13','۷۸۴۳۲۳']]],
  ['آبان-۱۰','2026-11-01',35000000,
    ['سارا نوری','علی اکبری','رضا موسوی','آوا شریفی','مهدی جعفری'],
    ['آب‌مروارید','جراحی پلک','ترمیم فتق','جراحی پلک','آب‌مروارید'],
    [0,0,1,2,2], [['حواله',35000000,'2026-11-04','۷۸۴۲۹۰']]]
].map(([id,start,total,names,types,days,payments], index) => {
  const rows = names.map((name, i) => {
    const date = new Date(start + 'T12:00:00Z');
    date.setUTCDate(date.getUTCDate() + days[i]);
    return {name, type:types[i], d:date.toISOString().slice(0,10), code:'ج-' + (10440 + index * 20 + i).toLocaleString('fa-IR',{useGrouping:false})};
  });
  const end = rows.at(-1).d;
  const range = start === end ? doctorFinanceDate(start) : doctorFinanceDate(start) + ' تا ' + doctorFinanceDate(end);
  const paid = payments.reduce((sum, [,value]) => sum + value, 0);
  return {id, range, label:start === end ? 'جمع یک روز' : 'جمع چند روز', total, paid, rows, payments};
});

function mountDoctorFinance(view, {pending, fa, esc, open}, initial) {
  const sections = {
    pending: 'در انتظار محاسبه',
    balance: 'دارای مانده',
    settled: 'تسویه‌شده‌ها'
  };
  let active = Object.hasOwn(sections, initial) ? initial : 'pending';
  let openTab = active === 'balance' ? 'balance' : 'pending';
  const surgeryRows = pending.map(([name,type,d], i) => ({
    name, type, d, code:'ج-' + (10452 + i).toLocaleString('fa-IR',{useGrouping:false})
  }));
  const balance = doctorFinanceRecords.filter(group => group.total > group.paid);
  const settled = doctorFinanceRecords.filter(group => group.total === group.paid);
  const money = n => '<span class="finance-money"><b>' + fa(n) + '</b> <small>تومان</small></span>';
  const chip = (label, kind) => '<span class="finance-chip ' + kind + '">' + label + '</span>';
  const table = (heads, rows, label) => '<div class="doctor-table-wrap finance-table" tabindex="0" role="region" aria-label="' + label +
    '"><table><thead><tr>' + heads.map(h => '<th scope="col">' + h + '</th>').join('') +
    '</tr></thead><tbody>' + rows.map(row => '<tr>' + row.map(cell => '<td>' + cell + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div>';
  const tabs = (items, selected, label, kind) => '<div class="finance-tabs ' + kind + '" role="group" aria-label="' + label + '">' +
    items.map(([key, title, count]) => '<button type="button" data-finance-tab="' + key + '" aria-pressed="' + (selected === key) +
      '">' + title + '<span>' + fa(count) + '</span></button>').join('') + '</div>';
  const details = group => '<button type="button" data-finance-detail="' + group.id + '" aria-label="جزئیات ' +
    group.label + '، ' + group.range + '">جزئیات</button>';
  const inRange = (date, from, to) => (!from || date >= from) && (!to || date <= to);

  function showDetails(group) {
    const metrics = [['سهم پزشک',group.total],['پرداخت‌شده',group.paid],['مانده',group.total - group.paid]];
    open('جزئیات ثبت سهم', '<div class="finance-detail"><p class="finance-detail-period"><strong>' + group.label + '</strong> · ' +
      group.range + ' · ' + fa(group.rows.length) + ' عمل</p><div class="finance-metrics">' +
      metrics.map(([label, value]) => '<div><span>' + label + '</span>' + money(value) + '</div>').join('') +
      '</div><div class="finance-detail-tables"><section><h3>عمل‌های مشمول</h3>' +
      table(['ردیف','کد جراحی','بیمار','نوع عمل','تاریخ واقعی'], group.rows.map((row, i) =>
        [fa(i+1),row.code,row.name,row.type,doctorFinanceDate(row.d)]), 'عمل‌های مشمول') +
      '</section><section><h3>پرداخت‌های مرتبط</h3>' + (group.payments.length ?
        table(['نوع پرداخت','مبلغ','تاریخ پرداخت','شماره پیگیری'], group.payments.map(([type, value, date, ref]) =>
          [type,money(value),doctorFinanceDate(date),ref]), 'پرداخت‌های مرتبط') :
        '<p class="finance-empty">هنوز پرداختی برای این ثبت سهم انجام نشده است.</p>') + '</section></div></div>');
  }

  function renderResults() {
    const data = Object.fromEntries(new FormData(view.querySelector('form')));
    const error = (data.from && data.to && data.from > data.to) ||
      (data.paidFrom && data.paidTo && data.paidFrom > data.paidTo);
    const results = view.querySelector('.finance-results');
    if (error) {
      results.innerHTML = '<p class="finance-empty">تاریخ پایان باید برابر یا بعد از تاریخ شروع باشد.</p>';
      return;
    }
    const matchesSurgery = row => (!data.type || row.type === data.type) && inRange(row.d,data.from,data.to);
    const rows = (active === 'pending' ? surgeryRows : active === 'balance' ? balance : settled).filter(row =>
      active === 'pending' ? matchesSurgery(row) : row.rows.some(matchesSurgery) &&
      (active !== 'settled' || inRange(row.payments.at(-1)[2], data.paidFrom, data.paidTo)));
    let heads, cells;
    if (active === 'pending') {
      heads = ['کد جراحی','بیمار','نوع عمل','تاریخ واقعی عمل','وضعیت'];
      cells = rows.map(row => [row.code,'<strong>' + esc(row.name) + '</strong>',esc(row.type),doctorFinanceDate(row.d),chip(sections.pending,'pending')]);
    } else {
      heads = ['ثبت سهم','روز / بازه عمل','تعداد عمل','سهم پزشک','پرداخت‌شده',...(active === 'balance' ? ['مانده'] : ['آخرین پرداخت','وضعیت']),'جزئیات'];
      cells = rows.map(row => [row.label,row.range,fa(row.rows.length) + ' عمل',money(row.total),money(row.paid),
        ...(active === 'balance' ? ['<span class="finance-balance">' + money(row.total - row.paid) + '</span>'] :
          [doctorFinanceDate(row.payments.at(-1)[2]),chip('تسویه‌شده','settled')]), details(row)]);
    }
    results.innerHTML = '<p class="finance-count">' + fa(rows.length) + ' مورد</p>' + (rows.length ? table(heads,cells,sections[active]) :
      '<p class="finance-empty">موردی با این فیلترها پیدا نشد.</p>');
  }

  function render() {
    const types = [...new Set([...surgeryRows, ...doctorFinanceRecords.flatMap(group => group.rows)].map(row => row.type))];
    view.innerHTML = tabs([['outstanding','در انتظار پرداخت',surgeryRows.length + balance.length],['settled',sections.settled,settled.length]],
      active === 'settled' ? 'settled' : 'outstanding', 'وضعیت پرداخت','primary') +
      '<section class="finance-panel">' + (active === 'settled' ? '' : tabs([
        ['pending',sections.pending,surgeryRows.length],['balance',sections.balance,balance.length]], active,'وضعیت محاسبه سهم','secondary')) +
      '<div class="finance-heading"><h2>' + sections[active] + '</h2><p>' +
      {pending:'جراحی‌های انجام‌شده‌ای که حسابداری هنوز سهم پزشک را برایشان ثبت نکرده است.',
       balance:'سهم‌های ثبت‌شده‌ای که هنوز بخشی یا تمام مبلغشان باقی مانده است.',
       settled:'ثبت‌های سهمی که مبلغشان به‌طور کامل پرداخت شده است.'}[active] + '</p></div>' +
      '<form class="finance-filters" aria-label="فیلترهای مالی"><label>نوع عمل<select name="type"><option value="">همه عمل‌ها</option>' +
      types.map(type => '<option>' + esc(type) + '</option>').join('') + '</select></label>' +
      persianCalendar.field('from','از تاریخ عمل') + persianCalendar.field('to','تا تاریخ عمل') +
      (active === 'settled' ? persianCalendar.field('paidFrom','از تاریخ آخرین پرداخت') +
        persianCalendar.field('paidTo','تا تاریخ آخرین پرداخت') : '') +
      '<button type="reset">پاک‌کردن فیلترها</button></form><div class="finance-results" aria-live="polite"></div></section>';
    renderResults();
  }

  view.addEventListener('click', event => {
    const tab = event.target.closest('[data-finance-tab]');
    if (tab) {
      const key = tab.dataset.financeTab;
      if (key === 'pending' || key === 'balance') openTab = key;
      const next = key === 'outstanding' ? openTab : key;
      if (next === active) return;
      active = next;
      render();
      view.querySelector('[data-finance-tab="' + key + '"]').focus();
    }
    const detail = event.target.closest('[data-finance-detail]');
    if (detail) showDetails(doctorFinanceRecords.find(group => group.id === detail.dataset.financeDetail));
  });
  view.addEventListener('change', renderResults);
  view.addEventListener('reset', () => queueMicrotask(renderResults));
  view.addEventListener('submit', event => event.preventDefault());
  render();
}
