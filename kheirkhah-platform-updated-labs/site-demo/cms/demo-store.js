'use strict';
window.KHDemoCMS=(()=>{
  const base='/site-demo/';
  const database=new Promise((resolve,reject)=>{
    const request=indexedDB.open('kh-site-settings-demo',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('data');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
  const actor='ادمین آزمایشی';
  const catalog=fetch(base+'cms/catalog.json').then(response=>{
    if(!response.ok)throw Error('دریافت فهرست محتوا ممکن نبود.');
    return response.json();
  });
  const mediaURLs=new Map();
  async function read(key){
    const db=await database;
    return new Promise((resolve,reject)=>{
      const request=db.transaction('data').objectStore('data').get(key);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
  }
  async function change(key,update){
    const db=await database;
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('data','readwrite');
      const store=tx.objectStore('data');
      const request=store.get(key);
      let result,error;
      request.onsuccess=()=>{
        try {
          result=update(request.result);
          store.put(result.record,key);
        } catch(failure){error=failure;tx.abort();}
      };
      tx.oncomplete=()=>resolve(result.answer);
      tx.onabort=()=>reject(error||tx.error||Error('ذخیره انجام نشد.'));
    });
  }
  const start=slot=>({seq:0,value:slot.initial,actor:'نسخه اولیه',time:null});
  function error(message,status=400,extra={}){
    return Object.assign(Error(message),{status,...extra});
  }
  function mediaURL(source){return mediaURLs.get(source)||source;}
  async function hydrate(value){
    if(!value?.src?.startsWith('kh-media:')||mediaURLs.has(value.src))return;
    const file=await read(value.src);
    if(file)mediaURLs.set(value.src,URL.createObjectURL(file));
  }
  async function upload(file){
    const image=['image/jpeg','image/png','image/webp'].includes(file.type);
    const video=['video/mp4','video/webm'].includes(file.type);
    if(!(image||video)||!file.size||file.size>(image?8:40)*1024**2)throw error('نوع یا حجم فایل مجاز نیست.');
    const url=URL.createObjectURL(file);
    try {
      await new Promise((resolve,reject)=>{
        const element=document.createElement(image?'img':'video');
        const timer=setTimeout(()=>reject(error('آماده‌سازی فایل بیش از حد طول کشید.')),12000);
        const done=callback=>()=>{clearTimeout(timer);callback();};
        element[image?'onload':'onloadedmetadata']=done(resolve);
        element.onerror=done(()=>reject(error('مرورگر نمی‌تواند این فایل را نمایش دهد.')));
        if(video)element.preload='metadata';
        element.src=url;
      });
    } finally {URL.revokeObjectURL(url);}
    const src='kh-media:'+crypto.randomUUID();
    await change(src,()=>({record:file,answer:null}));
    await hydrate({src});
    return {src};
  }
  async function validate(slot,value){
    if(slot.kind==='text'){
      if(typeof value!=='string'||!value.trim()||value.length>(slot.style==='long'?8000:300))throw error('متن را کامل و در محدودهٔ مجاز وارد کنید.');
    } else if(value!==null||!slot.optional){
      if(!value?.src)throw error('یک فایل معتبر انتخاب کنید.');
      if(value.src!==slot.initial?.src){
        const file=value.src.startsWith('kh-media:')&&await read(value.src);
        if(!file?.type?.startsWith(slot.kind+'/'))throw error('فایل در این مرورگر آماده نیست.');
      }
      if(slot.kind==='image'&&(!value.alt?.trim()||value.alt.length>300))throw error('متن جایگزین تصویر را وارد کنید.');
    }
  }
  async function api(path,payload){
    const slots=await catalog;
    const url=new URL(path,location.origin);
    const action=url.pathname.split('/').pop();
    if(action==='upload')return upload(payload);
    const records=await read('content')||{};
    if(action==='catalog'){
      await Promise.all(Object.values(records).map(record=>hydrate(record.current.value)));
      return {actor,slots:Object.values(slots).map(slot=>({...slot,current:(records[slot.id]?.current||start(slot)).value}))};
    }
    const slot=slots[payload?.slot||url.searchParams.get('slot')];
    if(!slot)throw error('جایگاه محتوا پیدا نشد.',404);
    const current=records[slot.id]||{current:start(slot),history:[],draft:null};
    if(action==='item'){
      await Promise.all([current.current,current.draft,...current.history].filter(Boolean).map(row=>hydrate(row.value)));
      return current;
    }
    const restored=payload.restored;
    let value=payload.value;
    if(restored!==undefined){
      const version=restored===0?start(slot):current.history.find(row=>row.seq===restored);
      if(!version)throw error('نسخه پیدا نشد.',404);
      value=version.value;
    }
    const now=new Date().toISOString();
    if(action==='preview'){
      if(restored!==0)await validate(slot,value);
      const ticket=crypto.randomUUID();
      sessionStorage.setItem('kh-cms-preview',JSON.stringify({ticket,slot:slot.id,value}));
      const page=new URL(base+slot.url,location.origin);
      page.searchParams.set('preview',ticket);
      if(slot.lang)page.searchParams.set('lang',slot.lang);
      return {url:page.pathname+page.search+page.hash};
    }
    if(action!=='draft'&&action!=='publish')throw error('مسیر نامعتبر است.',404);
    if(action==='publish'&&restored!==0)await validate(slot,value);
    const result=await change('content',stored=>{
      const record=stored||{};
      const item=record[slot.id]||{current:start(slot),history:[],draft:null};
      const draft={value,base:payload.base,actor,time:now};
      if(action==='draft'||payload.base!==item.current.seq){
        record[slot.id]={...item,draft};
        return {record,answer:action==='draft'?{saved:true}:{conflict:item.current}};
      }
      const next={seq:item.current.seq+1,value,actor,time:now,restored};
      record[slot.id]={current:next,history:[next,...item.history],draft:restored===undefined?null:item.draft};
      return {record,answer:{seq:next.seq}};
    });
    if(result.conflict){await hydrate(result.conflict.value);throw error('نسخهٔ عمومی در زمان ویرایش تغییر کرده است.',409,{current:result.conflict});}
    return result;
  }
  async function publicState(){
    const slots=await catalog;
    const stored=await read('content')||{};
    const values=Object.fromEntries(Object.entries(stored).filter(([,row])=>row.current.seq>0).map(([key,row])=>[key,row.current.value]));
    const ticket=new URLSearchParams(location.search).get('preview');
    let focus;
    if(ticket&&window.parent!==window){
      const preview=JSON.parse(sessionStorage.getItem('kh-cms-preview')||'null');
      if(preview?.ticket===ticket&&slots[preview.slot]){
        values[preview.slot]=preview.value;
        focus=slots[preview.slot].selector;
      }
    }
    const entries=await Promise.all(Object.entries(values).map(async ([key,value])=>{
      await hydrate(value);
      return {slot:slots[key],value:value?.src?{...value,src:mediaURL(value.src)}:value};
    }));
    return {entries:entries.filter(row=>row.slot),focus};
  }
  return {api,publicState,mediaURL};
})();
