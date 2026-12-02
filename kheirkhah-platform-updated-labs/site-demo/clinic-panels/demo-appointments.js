const clinicDemoAppointments = (() => {
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date());
  const base = new Date(today + 'T12:00:00Z');
  const weekday = (base.getUTCDay() + 1) % 7;
  const day = offset => new Date(base.getTime() + offset * 86400000).toISOString().slice(0,10);
  return [
    ['آوا یوسفی','آب‌مروارید',0,'۰۸:۳۰','1031'],
    ['سامان بهشتی','ترمیم فتق',1,'','1031'],
    ['نیلوفر فرهمند','جراحی پلک',2,'۱۰:۰۰','1032'],
    ['پارسا سهرابی','گوش، حلق و بینی',3,'',null],
    ['رها امینی','ارتوپدی',4,'۱۱:۱۵','1032'],
    ['کاوه نادری','اورولوژی',5,'','1033'],
    ['سارا شایان','جراحی زنان',6,'۰۹:۰۰',null],
    ['نوید رستگار','آب‌مروارید',8,'','1033']
  ].map(([name,type,offset,time,voiceId],index) => ({
    id:'ج-آزمایشی-'+(index+1),name,type,date:day(offset-weekday),time,voiceId,
    doctor:'پزشک پنل',status:time?'confirmed':'waiting'
  }));
})();

function mergeClinicDemoAppointments(records, samples) {
  const ids = new Set(samples.map(row => row.id));
  return [...records.filter(row => !ids.has(row.id)), ...samples];
}
