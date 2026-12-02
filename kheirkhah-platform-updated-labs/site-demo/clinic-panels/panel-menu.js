function clinicPanelBackLink() {
  return '<a href="../platform.html#panel-picker"><span aria-hidden="true">↩</span><span>بازگشت به پنل اصلی</span></a>';
}

function clinicPanelMenu(role,links,active) {
  const paths={
    home:'M3 10.5 12 3l9 7.5M5 9v11h5v-6h4v6h5V9',
    calendar:'M3 6h18v15H3zM7 3v5m10-5v5M3 11h18m-13 5h2m4 0h2',
    mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0m-7 7v4m-4 0h8',
    wallet:'M3 5h18v14H3zM3 10h18m-14 5h4',
    mail:'M3 5h18v14H3zM3 6l9 7 9-7',
    document:'M5 3h10l4 4v14H5zM9 10h6m-6 4h6',
    person:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 8a8 8 0 0 1 16 0z',
    folder:'M3 6h7l2 2h9v12H3z',
    clinic:'M9 4h6v5h5v6h-5v5H9v-5H4V9h5z'
  };
  const icon=key=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>';
  return '<aside class="reception-sidebar clinic-panel-sidebar"><a class="reception-brand" href="#" aria-label="مرکز جراحی خیرخواه، بازگشت به انتخاب پنل‌ها">'+
    '<span class="reception-brand-mark">'+icon('clinic')+'</span><span><strong>کلینیک خیرخواه</strong><small>'+role+'</small></span></a>'+
    '<div class="reception-nav" role="navigation" aria-label="منوی '+role+'">'+links.map(([key,label,path])=>
      path?'<a href="'+path+'"'+(path===active?' aria-current="page"':'')+'>'+icon(key)+'<span>'+label+'</span></a>':'<span class="clinic-menu-disabled" aria-disabled="true">'+icon(key)+'<span>'+label+'</span></span>').join('')+clinicPanelBackLink()+'</div></aside>';
}
