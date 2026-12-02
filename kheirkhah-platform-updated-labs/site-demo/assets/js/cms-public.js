window.KHContent = (() => {
  const records = window.KHPublicContent || [];
  const file = location.pathname.split('/').pop() || 'index.html';
  const lang = () => document.documentElement.lang || 'fa';
  const originals = new WeakMap();
  function apply() {
    for (const {slot, value} of records) {
      if (!slot.selector || slot.url !== file) continue;
      const element = document.querySelector(slot.selector);
      if (!element || slot.kind === 'text' && slot.lang && slot.lang !== lang()) continue;
      if (slot.kind === 'image') {
        element.src = value.src;
        element.alt = value.alt;
      } else {
        if (slot.lang && !element.hasAttribute('data-i18n')) {
          if (!originals.has(element)) originals.set(element, element.textContent);
          element.dataset.cmsLocalized = 'true';
        }
        element.textContent = value;
      }
    }
  }
  document.addEventListener('kh:cms-ready', () => {
    apply();
    const focus = document.querySelector('meta[name=cms-preview-focus]')?.content;
    if (focus) requestAnimationFrame(() => document.querySelector(focus)?.scrollIntoView({block:'center'}));
  });
  document.addEventListener('kh:lang', () => {
    document.querySelectorAll('[data-cms-localized]').forEach(el => { el.textContent = originals.get(el); });
    queueMicrotask(apply);
  });
  function doctors(list, profiles) {
    for (const {slot, value} of records) {
      if (!slot.entity) continue;
      const doctor = list.find(d => d.id === slot.entity);
      if (!doctor) continue;
      const profile = profiles[slot.entity];
      if (slot.field === 'photo') { doctor.photo = value.src; doctor.cmsAlt = value.alt; }
      else if (slot.field === 'hero' && profile) profile.hero = value.src;
      else if (slot.field === 'about' && profile) profile.about[slot.lang] = value;
      else if (['name', 'spec'].includes(slot.field)) doctor[slot.field][slot.lang] = value;
    }
  }
  function guide(box, tab) {
    const cards = [...box.children];
    for (const {slot, value} of records) {
      if (slot.kind !== 'video' || slot.tab !== tab || !cards[slot.index]) continue;
      const card = cards[slot.index];
      if (value === null) { card.remove(); continue; }
      const wrapper = document.createElement('article');
      wrapper.className = 'gvid';
      const player = document.createElement('video');
      player.controls = true;
      player.preload = 'metadata';
      player.src = value.src;
      player.poster = slot.poster;
      player.style.width = '100%';
      player.setAttribute('aria-label', slot.label);
      const description = card.querySelector('.gv-b');
      wrapper.append(player, description);
      card.replaceWith(wrapper);
    }
  }
  function services(categories) {
    for (const {slot, value} of records) {
      if (!slot.service) continue;
      const category = categories.find(row => row.id === slot.service);
      const target = slot.item === undefined ? category : category?.items[slot.item];
      if (!target) continue;
      if (slot.kind === 'image') { target.img = value.src; target.cmsAlt = value.alt; }
      else if (slot.kind === 'text') target[slot.field][slot.lang] = value;
    }
  }
  function videoSlot(button, key) {
    const record = records.find(({slot}) => slot.videoKey === key);
    const name = 'cms-video';
    const old = button.nextElementSibling;
    if (old?.classList.contains(name)) old.remove();
    button.hidden = Boolean(record);
    button.style.display = record ? 'none' : '';
    if (!record?.value) return;
    const video = document.createElement('video');
    video.className = name;
    video.controls = true;
    video.preload = 'metadata';
    video.src = record.value.src;
    video.poster = record.slot.poster || '';
    video.style.width = '100%';
    video.setAttribute('aria-label', record.slot.label);
    button.after(video);
  }
  function escape(value) {
    return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  return {doctors, guide, services, videoSlot, escape};
})();
