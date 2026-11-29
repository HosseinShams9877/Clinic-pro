function mountDoctorSurgeries(view,{pending,shares,today,dateAt,offset,esc,fa,open}){
const dateLabel=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{dateStyle:'medium',timeZone:'Asia/Tehran'});
const dateText=d=>dateLabel.format(new Date(d+'T12:00:00Z'));
const previous=n=>dateAt(offset-n);
const normalize=s=>String(s).trim().toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹]/g,n=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(n)).replace(/[\s‌]+/g,' ');
const demoNames=['نرگس نوری','حمید یوسفی','ریحانه حسینی','علی رضایی','سارا حیدری','رضا کریمی','زهرا محمودی','حسین محمدی','نازنین صادقی','مهدی رحیمی','فاطمه امینی','کیان معتمدی','ندا اکبری','امیر رستمی','لیلا مرادی','آرمان جعفری','آوا نصیری','سامان صالحی','سحر احمدی','نوید صفری','آتنا شریفی'];
const sampleRows=[
...pending.map(([name,type,date])=>({name,type,date,financial:'در انتظار محاسبه'})),
...shares.flatMap((g,i)=>g.rows.map(([type],j)=>({name:demoNames[i*4+j],type,date:'2026-11-'+String(i===0?12:9+j).padStart(2,'0'),financial:'دارای مانده'}))),
...demoNames.slice(7).map((name,i)=>({name,type:['آب‌مروارید','جراحی پلک','ترمیم فتق'][i%3],date:previous(13+i*3),financial:'تسویه‌شده'}))
].map((s,i)=>({...s,id:'SUR-'+String(101+i),status:'done'}));
const completed=sampleRows.filter(s=>s.status==='done'&&s.date<=today);
const types=[...new Set(completed.map(s=>s.type))].sort((a,b)=>a.localeCompare(b,'fa'));
const opts=(list,label)=>'<option value="">'+label+'</option>'+list.map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('');
const pageSize=10;
let page=1,filters={};
view.innerHTML='<section class="surgery-panel"><form class="surgery-filters"><label>نام بیمار یا شناسه<input type="search" name="q" placeholder="مثلاً آرش یا SUR-101"></label><label>نوع عمل<select name="type">'+opts(types.map(t=>[t,t]),'همه عمل‌ها')+'</select></label>'+persianCalendar.field('from','از تاریخ عمل')+persianCalendar.field('to','تا تاریخ عمل')+'<div class="surgery-filter-actions"><button class="solid">اعمال فیلتر</button><button type="reset">پاک‌کردن</button></div><p class="doctor-error" role="alert"></p></form></section><section class="surgery-panel surgery-results"></section>';
const form=view.querySelector('form'),results=view.querySelector('.surgery-results');
function render(){
const q=normalize(filters.q||'');
const rows=completed.filter(s=>(!q||normalize(s.name+' '+s.id).includes(q))&&(!filters.type||s.type===filters.type)&&(!filters.from||s.date>=filters.from)&&(!filters.to||s.date<=filters.to)).sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
const max=Math.max(1,Math.ceil(rows.length/pageSize));
const visible=rows.slice((page-1)*pageSize,page*pageSize);
const headers=['بیمار','نوع عمل','تاریخ واقعی جراحی','وضعیت سهم','پرونده'];
results.innerHTML='<header><h2>فهرست عمل‌های انجام‌شده</h2><span role="status">'+fa(rows.length)+' جراحی</span></header>'+
(!rows.length?'<p class="surgery-empty">جراحی‌ای با فیلترهای انتخاب‌شده پیدا نشد.</p>':
'<div class="doctor-table-wrap"><table class="surgery-table"><thead><tr>'+headers.map(t=>'<th scope="col">'+t+'</th>').join('')+'</tr></thead><tbody>'+
visible.map(s=>'<tr>'+['<strong>'+esc(s.name)+'</strong><small dir="ltr">'+s.id+'</small>',esc(s.type),dateText(s.date),'<span class="surgery-status '+(s.financial==='تسویه‌شده'?'settled':s.financial==='دارای مانده'?'balance':'')+'">'+s.financial+'</span>','<button type="button" data-surgery="'+s.id+'">جزئیات</button>'].map((v,i)=>'<td data-label="'+headers[i]+'">'+v+'</td>').join('')+'</tr>').join('')+
'</tbody></table></div>'+
'<footer><span>نمایش '+fa((page-1)*pageSize+1)+' تا '+fa(Math.min(page*pageSize,rows.length))+' از '+fa(rows.length)+'</span><div><button type="button" data-page="-1" '+(page===1?'disabled':'')+'>قبلی</button><span>صفحه '+fa(page)+' از '+fa(max)+'</span><button type="button" data-page="1" '+(page===max?'disabled':'')+'>بعدی</button></div></footer>');
}
form.addEventListener('submit',e=>{
e.preventDefault();
const next=Object.fromEntries(new FormData(form));const error=form.querySelector('.doctor-error');
if(next.from&&next.to&&next.from>next.to){error.textContent='تاریخ شروع باید قبل از تاریخ پایان یا برابر آن باشد.';return}
error.textContent='';filters=next;page=1;render();
});
form.addEventListener('reset',()=>{form.querySelector('.doctor-error').textContent='';filters={};page=1;render()});
results.addEventListener('click',e=>{
const button=e.target.closest('button');
if(!button||button.disabled)return;
if(button.dataset.page){page+=Number(button.dataset.page);render();(results.querySelector('[data-page="'+button.dataset.page+'"]:not(:disabled)')||results.querySelector('[data-page]:not(:disabled)'))?.focus();return}
const s=completed.find(row=>row.id===button.dataset.surgery);
if(s)open('جزئیات جراحی انجام‌شده','<dl class="doctor-definition"><dt>بیمار</dt><dd>'+esc(s.name)+'</dd><dt>شناسه جراحی</dt><dd><bdi dir="ltr">'+s.id+'</bdi></dd><dt>نوع عمل</dt><dd>'+esc(s.type)+'</dd><dt>تاریخ واقعی جراحی</dt><dd>'+dateText(s.date)+'</dd><dt>وضعیت سهم</dt><dd>'+s.financial+'</dd></dl>');
});
render();
}
