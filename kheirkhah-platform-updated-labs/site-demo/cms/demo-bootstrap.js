'use strict';
(async()=>{
  try {
    const {entries,focus}=await window.KHDemoCMS.publicState();
    window.KHPublicContent=entries;
    if(focus){
      const marker=document.createElement('meta');
      marker.name='cms-preview-focus';
      marker.content=focus;
      document.head.append(marker);
    }
  } catch {window.KHPublicContent=[];}
  for(const entry of document.querySelectorAll('script[data-source]')){
    await new Promise(resolve=>{
      const script=document.createElement('script');
      script.src=entry.dataset.source;
      script.onload=script.onerror=resolve;
      entry.after(script);
    });
  }
  document.dispatchEvent(new Event('kh:cms-ready'));
})();
