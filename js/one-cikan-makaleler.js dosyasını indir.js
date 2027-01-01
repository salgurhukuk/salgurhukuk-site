/* Salgür Hukuk: anasayfa öne çıkan makaleler, mevcut HTML bölümünü korur. */
(() => {
  'use strict';
  const heading = [...document.querySelectorAll('h2,h3')].find(el => el.textContent.trim().toLocaleLowerCase('tr-TR').includes('öne çıkan makaleler'));
  if (!heading) return;
  const section = heading.closest('section');
  if (!section) return;
  const existing = [...section.querySelectorAll('a[href*="/makaleler/"]')];
  const fallback = existing.map(a => ({url:a.getAttribute('href'),title:(a.querySelector('h3,h4')?.textContent || a.textContent).trim(),category:'Hukuki Makale',summary:'',published:null}));
  const safe = v => String(v ?? '').trim();
  const date = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v+'T00:00:00Z')) ? v : null;
  const candidates = ['/data/makaleler.json','/makaleler.json','/makaleler/makaleler.json'];
  const valid = a => a && safe(a.title) && /^\/(?!\/)[^\s]*\.html$/.test(safe(a.url));
  async function load() {
    for (const path of candidates) {
      try {
        const response = await fetch(path, {cache:'no-store'});
        if (!response.ok) continue;
        const json = await response.json();
        const list = Array.isArray(json) ? json : json.makaleler;
        if (Array.isArray(list) && list.some(valid)) return list.filter(valid);
      } catch (err) { console.warn('Makale kaynağı okunamadı:', path, err); }
    }
    return null;
  }
  function draw(list) {
    const holder = document.createElement('div');
    holder.className = 'featured-articles-dynamic';
    holder.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:20px;margin-top:24px';
    for (const item of list) {
      const a = document.createElement('a');
      a.href = item.url;
      a.style.cssText = 'display:flex;flex-direction:column;gap:9px;padding:24px;background:#fff;border:1px solid #dce1e0;color:#152e3b;text-decoration:none;min-width:0';
      const category = document.createElement('span');
      category.textContent = safe(item.category) || 'Hukuki Makale';
      category.style.cssText = 'color:#98733f;font-size:12px;font-weight:700';
      const title = document.createElement('strong');
      title.textContent = item.title;
      title.style.cssText = 'font:normal 23px/1.3 Georgia,serif';
      a.append(category,title);
      if (date(item.published)) {
        const t = document.createElement('time');
        t.dateTime = item.published;
        t.textContent = new Intl.DateTimeFormat('tr-TR',{day:'2-digit',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(item.published+'T00:00:00Z'));
        t.style.cssText = 'color:#5e6b70;font-size:12px';
        a.append(t);
      }
      if (safe(item.summary)) {
        const p = document.createElement('span');
        p.textContent = item.summary;
        p.style.cssText = 'color:#5e6b70;font-size:14px';
        a.append(p);
      }
      holder.append(a);
    }
    // Mevcut kartların yerini yalnızca başarılı veri yüklemesinde değiştir.
    const oldCards = existing.map(a => a.closest('article') || a.closest('.card') || a);
    const unique = [...new Set(oldCards)];
    const parent = unique[0]?.parentElement;
    if (!parent || !unique.every(n => n.parentElement === parent)) return;
    parent.insertBefore(holder,unique[0]);
    unique.forEach(n => n.remove());
  }
  load().then(items => {
    if (!items) return;
    const sorted = [...items].sort((a,b) => (date(b.published)||'').localeCompare(date(a.published)||''));
    const selected = sorted.slice(0,4);
    if (selected.length < 4) {
      const seen = new Set(selected.map(a => a.url));
      for (const item of fallback) if (valid(item) && !seen.has(item.url)) { selected.push(item); seen.add(item.url); if (selected.length === 4) break; }
    }
    draw(selected);
  });
})();
