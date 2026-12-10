window.I18N_RERENDER_HOOKS = [];

/* ---------- 00a · Año del copyright ---------- */
(function(){
  const el = document.getElementById('copyright-year');
  if(el) el.textContent = new Date().getFullYear();
})();

/* ---------- 00a1 · Menú desplegable (Herramientas) y botón de menú en pantallas angostas ----------
   Un solo panel (#nav-mega): en escritorio lo abre «Herramientas» (al pasar el mouse o con clic) y
   muestra las herramientas privadas; en celular lo abre ☰ y muestra todo el menú. Se cierra con
   Esc, clic fuera, al elegir un enlace o al cerrar sesión. */
(function(){
  const bar = document.getElementById('topnav'), panel = document.getElementById('nav-mega');
  const space = document.getElementById('nav-space'), burger = document.getElementById('nav-burger'), scrim = document.getElementById('nav-scrim');
  if(!bar || !panel) return;
  const isMobile = () => window.matchMedia('(max-width:820px)').matches;
  let timer = null;
  function setOpen(open){
    clearTimeout(timer);
    panel.hidden = !open; if(scrim) scrim.hidden = !open;
    [space, burger].forEach(b => b && b.setAttribute('aria-expanded', String(open)));
  }
  const toggle = () => setOpen(panel.hidden);
  if(space) space.addEventListener('click', toggle);
  if(burger) burger.addEventListener('click', toggle);
  // Escritorio con mouse: abre al pasar sobre «Herramientas» y cierra al salir de la barra
  if(window.matchMedia('(hover:hover)').matches){
    if(space) space.addEventListener('mouseenter', () => { if(!isMobile()){ clearTimeout(timer); setOpen(true); } });
    bar.addEventListener('mouseleave', () => { if(!isMobile() && !panel.hidden){ timer = setTimeout(() => setOpen(false), 180); } });
    bar.addEventListener('mouseenter', () => clearTimeout(timer));
    document.querySelectorAll('#main-nav a').forEach(a => a.addEventListener('mouseenter', () => { if(!isMobile() && !panel.hidden) setOpen(false); }));
  }
  panel.addEventListener('click', e => { if(e.target.closest('a')) setOpen(false); });
  if(scrim) scrim.addEventListener('click', () => setOpen(false));
  document.addEventListener('click', e => { if(!panel.hidden && !bar.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && !panel.hidden){ setOpen(false); (isMobile() ? burger : space)?.focus(); } });
  window.addEventListener('auth-logout', () => setOpen(false));
  window.matchMedia('(max-width:820px)').addEventListener('change', () => setOpen(false));
})();

/* ---------- 00a2 · Resaltar sección activa en el menú al hacer scroll ---------- */
(function(){
  const navLinks = [...document.querySelectorAll('.topnav nav a')];
  const sections = navLinks
    .map(a => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);
  if(!sections.length) return;

  function setActive(id){
    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + id));
  }

  let ticking = false;
  function updateActive(){
    ticking = false;
    const triggerY = window.innerHeight * 0.35;
    let current = null;
    for(const sec of sections){
      if(sec.getBoundingClientRect().top <= triggerY) current = sec.id;
    }
    setActive(current);
  }

  window.addEventListener('scroll', ()=>{
    if(ticking) return;
    ticking = true;
    requestAnimationFrame(updateActive);
  }, { passive: true });
  window.addEventListener('hashchange', updateActive);
  window.addEventListener('load', updateActive);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(updateActive);

  navLinks.forEach(a=>{
    a.addEventListener('click', ()=> setActive(a.getAttribute('href').slice(1)));
  });

  updateActive();
})();

/* ---------- 00 · Modo claro / oscuro ---------- */
(function(){
  const btn = document.getElementById('theme-toggle');
  if(!btn) return;
  const root = document.documentElement;

  function syncButton(theme){
    const isDark = theme === 'dark';
    btn.setAttribute('aria-pressed', String(isDark));
    const label = isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
  }

  syncButton(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  btn.addEventListener('click', ()=>{
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch(e) {}
    syncButton(next);
  });

  if(window.matchMedia){
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = (e)=>{
      let stored = null;
      try { stored = localStorage.getItem('theme'); } catch(err) {}
      if(stored === 'light' || stored === 'dark') return;
      const theme = e.matches ? 'dark' : 'light';
      root.setAttribute('data-theme', theme);
      syncButton(theme);
    };
    if(mq.addEventListener) mq.addEventListener('change', onSystemChange);
    else if(mq.addListener) mq.addListener(onSystemChange);
  }
})();

/* ---------- Utilidades compartidas de fecha/hora (ES/EN) ---------- */
const MESES_ES = {enero:0,febrero:1,marzo:2,abril:3,mayo:4,junio:5,julio:6,agosto:7,septiembre:8,octubre:9,noviembre:10,diciembre:11};
const MESES_EN = {january:0,february:1,march:2,april:3,may:4,june:5,july:6,august:7,september:8,october:9,november:10,december:11};
const MESES_ES_ARR = Object.keys(MESES_ES);
const MESES_EN_ARR = Object.keys(MESES_EN).map(m => m[0].toUpperCase() + m.slice(1));
const DIAS_ES = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const DIAS_EN = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

function parseFecha(text){
  if(!text) return null;
  let m = text.match(/(\d{1,2}) de (\p{L}+) de (\d{4})/iu);
  if(m){
    const month = MESES_ES[m[2].toLowerCase()];
    if(month !== undefined) return {day:+m[1], month, year:+m[3]};
  }
  m = text.match(/(\p{L}+) (\d{1,2}),\s*(\d{4})/iu);
  if(m){
    const month = MESES_EN[m[1].toLowerCase()];
    if(month !== undefined) return {day:+m[2], month, year:+m[3]};
  }
  return null;
}

function parseHoraRango(text){
  if(!text) return null;
  const parts = text.split(/[–-]/).map(s=>s.trim());
  if(parts.length < 2) return null;
  function parseUna(s){
    const m = s.match(/(\d{1,2}):(\d{2})\s*(a\.m\.|p\.m\.|am|pm)/i);
    if(!m) return null;
    let h = parseInt(m[1],10);
    const min = parseInt(m[2],10);
    const ampm = m[3].toLowerCase().replace(/\./g,'');
    if(ampm === 'pm' && h !== 12) h += 12;
    if(ampm === 'am' && h === 12) h = 0;
    return {h, min};
  }
  const ini = parseUna(parts[0]);
  const fin = parseUna(parts[1]);
  if(!ini || !fin) return null;
  return [ini, fin];
}

function pad2(n){ return String(n).padStart(2,'0'); }
// Qué dato es un .pm-item, según su ícono (no según su posición: a algunas fichas les falta la materia)
function pmItemKind(it){
  const h = it.querySelector('svg')?.innerHTML || '';
  if(h.includes('M3.5 9.5h17')) return 'fecha';
  if(h.includes('cx="14.3"')) return 'salon';
  if(h.includes('cx="9" cy="8"')) return 'estudiantes';
  if(h.includes('M4 11.2')) return 'hogar';
  if(h.includes('M3.5 5.8')) return 'materia';
  if(h.includes('y="4" width="17" height="12"')) return 'clase';
  return '';
}
// Texto de un dato de la ficha (.pm-item)
function pmItemText(it){ return it.textContent.trim(); }

function fadeIn(el){
  el.style.opacity = '0';
  el.style.transition = 'none';
  el.hidden = false;
  requestAnimationFrame(()=>{
    requestAnimationFrame(()=>{
      el.style.transition = 'opacity .4s ease';
      el.style.opacity = '1';
    });
  });
}

function fmtHora12(h, min, lang){
  const ampmEs = h >= 12 ? 'p.m.' : 'a.m.';
  const ampmEn = h >= 12 ? 'PM' : 'AM';
  let h12 = h % 12; if(h12 === 0) h12 = 12;
  return `${h12}:${pad2(min)} ${lang === 'en' ? ampmEn : ampmEs}`;
}

function fmtHora12ConSegundos(h, min, sec, lang){
  const ampmEs = h >= 12 ? 'p.m.' : 'a.m.';
  const ampmEn = h >= 12 ? 'PM' : 'AM';
  let h12 = h % 12; if(h12 === 0) h12 = 12;
  return `${h12}:${pad2(min)}:${pad2(sec)} ${lang === 'en' ? ampmEn : ampmEs}`;
}

function fmtFechaLarga(year, month, day, lang){
  const dow = new Date(year, month, day).getDay();
  if(lang === 'en') return `${DIAS_EN[dow]}, ${MESES_EN_ARR[month]} ${day}`;
  return `${DIAS_ES[dow]}, ${day} de ${MESES_ES_ARR[month]}`;
}

/* ---------- 00c · Exportar talleres a .ics (Google Calendar / Outlook / Apple) ---------- */
(function(){
  const ICS_LABEL = { es: 'Agregar al calendario (.ics)', en: 'Add to calendar (.ics)' };
  const ICS_PREFIX = { es: 'Taller de Alfabetización Digital', en: 'Digital Literacy Workshop' };

  function fmtICSDateTime(year, month, day, h, min){
    return `${year}${pad2(month+1)}${pad2(day)}T${pad2(h)}${pad2(min)}00`;
  }
  function icsEscape(s){
    return String(s || '').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n');
  }
  function foldLine(line){
    let out = '';
    let i = 0;
    while(line.length - i > 74){
      out += line.slice(i, i+74) + '\r\n ';
      i += 74;
    }
    return out + line.slice(i);
  }
  function slugify(s){
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'') || 'talleres';
  }

  function exportPanelToICS(panel){
    const lang = typeof i18nGetLang === 'function' ? i18nGetLang() : 'es';
    const gradeName = panel.querySelector('.panel-head h3');
    const gradeText = gradeName ? gradeName.textContent.trim() : 'Calendario';
    const now = new Date();
    const dtstamp = fmtICSDateTime(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes());
    const rows = [...panel.querySelectorAll('.grade-table tbody tr')];
    const events = [];

    rows.forEach((row, idx)=>{
      const fechaCell = row.querySelector('.col-fecha');
      const fechaText = fechaCell ? fechaCell.childNodes[0].textContent.trim() : '';
      const horaText = row.querySelector('.col-hora')?.textContent.trim();
      const tituloEl = row.querySelector('.col-tema strong');
      const descEl = row.querySelector('.col-tema .desc');
      const titulo = tituloEl ? tituloEl.childNodes[0].textContent.trim() : '';
      const desc = descEl ? descEl.textContent.trim() : '';
      const fecha = parseFecha(fechaText);
      const horas = parseHoraRango(horaText);
      if(!fecha || !horas) return;

      const dtstart = fmtICSDateTime(fecha.year, fecha.month, fecha.day, horas[0].h, horas[0].min);
      const dtend = fmtICSDateTime(fecha.year, fecha.month, fecha.day, horas[1].h, horas[1].min);
      const uid = `${panel.id}-${idx+1}-${fecha.year}${pad2(fecha.month+1)}${pad2(fecha.day)}@calendario-anrl`;
      const summary = `${ICS_PREFIX[lang]} — ${gradeText}: ${titulo}`;

      events.push(
        'BEGIN:VEVENT',
        `UID:${uid}`,
        `DTSTAMP:${dtstamp}`,
        `DTSTART:${dtstart}`,
        `DTEND:${dtend}`,
        foldLine(`SUMMARY:${icsEscape(summary)}`),
        foldLine(`DESCRIPTION:${icsEscape(desc)}`),
        'LOCATION:Escuela Arianys Nicole Rosa Luquis',
        'END:VEVENT'
      );
    });

    if(!events.length) return;

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ANRL//Calendario de Talleres de Alfabetizacion Digital//ES',
      'CALSCALE:GREGORIAN',
      ...events,
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([ics], {type:'text/calendar;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `talleres-${slugify(gradeText)}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(()=>URL.revokeObjectURL(url), 1000);
  }

  const buttons = [];
  document.querySelectorAll('.tab-panel').forEach(panel=>{
    const head = panel.querySelector('.panel-head');
    if(!head || !panel.querySelector('.grade-table')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ics-btn';
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3.5" y="5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span class="ics-btn-label"></span>';
    head.appendChild(btn);
    btn.addEventListener('click', ()=> exportPanelToICS(panel));
    buttons.push(btn);
  });

  function syncLabels(){
    const lang = typeof i18nGetLang === 'function' ? i18nGetLang() : 'es';
    buttons.forEach(b=>{ b.querySelector('.ics-btn-label').textContent = ICS_LABEL[lang]; });
  }
  syncLabels();
  window.I18N_RERENDER_HOOKS.push(syncLabels);
})();

/* ---------- 00f · Código QR por grado/grupo ---------- */
(function(){
  const modal = document.getElementById('qr-modal');
  const closeBtn = document.getElementById('qr-modal-close');
  const printBtn = document.getElementById('qr-modal-print');
  const canvasEl = document.getElementById('qr-modal-canvas');
  const gradeEl = document.getElementById('qr-modal-grade');
  const urlEl = document.getElementById('qr-modal-url');
  if(!modal || typeof qrcode !== 'function') return;

  const QR_LABEL = { es: 'Código QR', en: 'QR code' };
  const PRINT_LABEL = { es: 'Imprimir', en: 'Print' };
  let currentPanelId = null;

  function openQrModal(panel){
    currentPanelId = panel.id;
    const gradeHead = panel.querySelector('.panel-head h3');
    const gradeText = gradeHead ? gradeHead.textContent.trim() : '';
    const url = location.origin + '/#' + panel.id;

    gradeEl.textContent = gradeText;
    urlEl.textContent = url;
    canvasEl.innerHTML = '';
    const qr = qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    canvasEl.innerHTML = qr.createSvgTag(6, 4);

    modal.hidden = false;
    document.body.classList.add('qr-print-mode');
  }

  function closeQrModal(){
    modal.hidden = true;
    document.body.classList.remove('qr-print-mode');
    currentPanelId = null;
  }

  function syncLabels(){
    const lang = typeof i18nGetLang === 'function' ? i18nGetLang() : 'es';
    printBtn.textContent = PRINT_LABEL[lang];
    buttons.forEach(b=>{ b.querySelector('.qr-btn-label').textContent = QR_LABEL[lang]; });
    if(currentPanelId){
      const panel = document.getElementById(currentPanelId);
      const gradeHead = panel && panel.querySelector('.panel-head h3');
      if(gradeHead) gradeEl.textContent = gradeHead.textContent.trim();
    }
  }

  const buttons = [];
  document.querySelectorAll('.tab-panel').forEach(panel=>{
    const head = panel.querySelector('.panel-head');
    if(!head || !panel.querySelector('.grade-table')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'qr-btn';
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="3" width="7" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="14" y="3" width="7" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="3" y="14" width="7" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20v.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span class="qr-btn-label"></span>';
    head.appendChild(btn);
    btn.addEventListener('click', ()=> openQrModal(panel));
    buttons.push(btn);
  });

  closeBtn.addEventListener('click', closeQrModal);
  printBtn.addEventListener('click', ()=> window.print());
  modal.addEventListener('click', e=>{ if(e.target === modal) closeQrModal(); });
  document.addEventListener('keydown', e=>{ if(e.key === 'Escape' && !modal.hidden) closeQrModal(); });

  syncLabels();
  window.I18N_RERENDER_HOOKS.push(syncLabels);
})();

/* ---------- 00g · Generar e imprimir los códigos QR de todos los salones ---------- */
(function(){
  const openBtn = document.getElementById('qr-all-btn');
  const modal2 = document.getElementById('qr-all-modal');
  const grid = document.getElementById('qr-all-grid');
  const closeBtn2 = document.getElementById('qr-all-close');
  const printBtn2 = document.getElementById('qr-all-print');
  const titleEl = document.getElementById('qr-all-title');
  if(!openBtn || !modal2 || !grid || typeof qrcode !== 'function' || typeof SEARCH_INDEX === 'undefined') return;

  const BTN_LABEL = { es: 'Generar todos los códigos QR', en: 'Generate all QR codes' };
  const TITLE_LABEL = { es: 'Códigos QR — todos los salones', en: 'QR codes — all classrooms' };
  const PRINT_LABEL_ALL = { es: 'Imprimir', en: 'Print' };
  let built = false;

  function construirGrid(){
    const lang = typeof i18nGetLang === 'function' ? i18nGetLang() : 'es';
    const t = s => (lang === 'en' && typeof i18nTranslateText === 'function') ? i18nTranslateText(s) : s;
    const frag = document.createDocumentFragment();
    SEARCH_INDEX.forEach(entry=>{
      const url = location.origin + '/#' + entry.tabId;
      const qr = qrcode(0, 'M');
      qr.addData(url);
      qr.make();
      const card = document.createElement('div');
      card.className = 'qr-all-card';
      const canvas = document.createElement('div');
      canvas.className = 'qr-all-card-canvas';
      canvas.innerHTML = qr.createSvgTag(4, 2);
      const gradeEl = document.createElement('div');
      gradeEl.className = 'qr-all-card-grade';
      gradeEl.textContent = t(entry.title);
      const teacherEl = document.createElement('div');
      teacherEl.className = 'qr-all-card-teacher';
      teacherEl.textContent = entry.labels[2] || '';
      card.append(canvas, gradeEl, teacherEl);
      frag.appendChild(card);
    });
    grid.innerHTML = '';
    grid.appendChild(frag);
    built = true;
  }

  function syncLabelsAll(){
    const lang = typeof i18nGetLang === 'function' ? i18nGetLang() : 'es';
    openBtn.querySelector('.qr-all-btn-label').textContent = BTN_LABEL[lang];
    titleEl.textContent = TITLE_LABEL[lang];
    printBtn2.textContent = PRINT_LABEL_ALL[lang];
    if(built) construirGrid();
  }

  function abrirTodos(){
    if(!built) construirGrid();
    modal2.hidden = false;
    document.body.classList.add('qr-all-print-mode');
  }
  function cerrarTodos(){
    modal2.hidden = true;
    document.body.classList.remove('qr-all-print-mode');
  }

  openBtn.addEventListener('click', abrirTodos);
  closeBtn2.addEventListener('click', cerrarTodos);
  printBtn2.addEventListener('click', ()=> window.print());
  modal2.addEventListener('click', e=>{ if(e.target === modal2) cerrarTodos(); });
  document.addEventListener('keydown', e=>{ if(e.key === 'Escape' && !modal2.hidden) cerrarTodos(); });

  syncLabelsAll();
  window.I18N_RERENDER_HOOKS.push(syncLabelsAll);
})();

/* ---------- Sesiones del día (compartido por el aviso y el modo pizarra) ---------- */
function getAllSessions(applyOverrides){
  const sessions = [];
  document.querySelectorAll('.tab-panel').forEach(panel=>{
    const gradeEl = panel.querySelector('.panel-head h3');
    const gradeFull = gradeEl ? gradeEl.textContent.trim() : '';
    // Para salones con formato "código · Grado" (ej. "8-1 · 8vo Grado") basta el código;
    // los nombres de rutas de EE no tienen ese separador y se muestran completos.
    const gradeText = gradeFull.includes(' · ') ? gradeFull.split(' · ')[0] : gradeFull;
    // La ficha usa una fila de íconos; el 2º dato (ícono de puerta) es siempre
    // el salón del taller. Orden fijo: fecha/hora · salón · nº estudiantes ·
    // maestro/a salón hogar · materia · maestro/a que da la clase.
    const metaItems = panel.querySelectorAll('.panel-meta .pm-item');
    let room = metaItems.length > 1 ? metaItems[1].textContent.trim() : '';
    if(!room){
      // Compatibilidad con el formato viejo de texto ("… salón X …").
      const metaText = panel.querySelector('.panel-meta')?.textContent || '';
      const roomMatches = [...metaText.matchAll(/(?:^|\s)(?:salón|room)\s+(\S+)/gi)];
      room = roomMatches.length ? roomMatches[roomMatches.length - 1][1] : '';
    }
    const titleByNum = {};
    panel.querySelectorAll('.grade-table tbody tr').forEach(row=>{
      const numText = row.querySelector('.col-num')?.textContent.trim();
      const tituloRow = row.querySelector('.col-tema strong');
      if(numText && tituloRow) titleByNum[numText] = tituloRow.childNodes[0].textContent.trim();
      const fechaCell = row.querySelector('.col-fecha');
      const fechaText = fechaCell ? fechaCell.childNodes[0].textContent.trim() : '';
      const horaText = row.querySelector('.col-hora')?.textContent.trim();
      const tituloEl = row.querySelector('.col-tema strong');
      const titulo = tituloEl ? tituloEl.childNodes[0].textContent.trim() : '';
      const fecha = parseFecha(fechaText);
      const horas = parseHoraRango(horaText);
      if(!fecha || !horas) return;
      sessions.push({
        start: new Date(fecha.year, fecha.month, fecha.day, horas[0].h, horas[0].min),
        end: new Date(fecha.year, fecha.month, fecha.day, horas[1].h, horas[1].min),
        grade: gradeText, room, title: titulo,
      });
    });
    // Talleres extra de un día puntual (reposiciones): mismo salón y tema que el taller indicado.
    EXTRA_SESSIONS.filter(x => x.grade === gradeText).forEach(x=>{
      sessions.push({
        start: new Date(x.date[0], x.date[1], x.date[2], x.from[0], x.from[1]),
        end: new Date(x.date[0], x.date[1], x.date[2], x.to[0], x.to[1]),
        grade: gradeText, room, title: titleByNum[x.num] || '',
      });
    });
  });
  if(applyOverrides){
    sessions.forEach(s=>{
      const o = PIZARRA_OVERRIDES[`${dayKey(s.start)}|${s.grade}`];
      if(!o) return;
      s.start = new Date(s.start.getFullYear(), s.start.getMonth(), s.start.getDate(), o[0][0], o[0][1]);
      s.end = new Date(s.end.getFullYear(), s.end.getMonth(), s.end.getDate(), o[1][0], o[1][1]);
    });
  }
  sessions.sort((a,b)=> a.start - b.start);
  return sessions;
}

/* Talleres de reposición en un día puntual: se ven en el aviso de la portada y en
   la Pizarra, y desaparecen solas al terminar. date = [año, mes(0-11), día];
   num = número del taller del grupo cuyo tema se dicta. */
const EXTRA_SESSIONS = [
  { date: [2026, 8, 25], grade: '8-2', from: [12, 50], to: [13, 40], num: '2' },
  { date: [2026, 8, 25], grade: '8-3', from: [13, 40], to: [14, 30], num: '2' },
];

/* Cambios de horario puntuales que solo se ven en el modo Pizarra. Clave:
   'AAAA-MM-DD|grupo' -> [[hora, min] inicio, [hora, min] fin]. */
const PIZARRA_OVERRIDES = {
  '2026-09-24|5-1': [[13, 30], [14, 30]],
};

/* Días con los talleres cancelados (formato 'AAAA-MM-DD'). Solo afecta el modo
   Pizarra y el aviso de la portada: ese día muestran un aviso de cancelación
   en vez de la lista de talleres. Agrega la fecha para activarlo (con un
   `rescheduleDate` opcional: [año, mes(0-11), día] del día en que se reponen
   esos talleres; si se omite, el aviso usa un texto genérico) y quítala
   cuando el horario ya esté reacomodado — el horario y los datos de los
   talleres no cambian. Vacío: la semana del 28 de sept. de 2026 se aplazó de
   forma permanente en el propio calendario (index.html), así que ya no
   necesita este aviso temporal. */
const CANCELLED_DAYS = {
  '2026-10-05': { rescheduleDate: [2026, 9, 9] },
};

const CANCEL_ICON_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3.2 22.3 21H1.7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 9.6v5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><circle cx="12" cy="17.6" r="1.15" fill="currentColor"/></svg>';

function cancelledTexts(lang, info){
  const rd = info && info.rescheduleDate;
  let sub;
  if(rd){
    const dateStr = fmtFechaLarga(rd[0], rd[1], rd[2], lang);
    sub = lang === 'en' ? `They will be held on ${dateStr}.` : `Se darán el ${dateStr}.`;
  } else {
    sub = lang === 'en' ? 'They will be rescheduled over the coming days.' : 'Se estarán reacomodando en los próximos días.';
  }
  return {
    title: lang === 'en' ? 'TODAY’S WORKSHOPS ARE CANCELLED' : 'LOS TALLERES DE HOY QUEDAN CANCELADOS',
    sub,
  };
}

function cancelledNoticeHTML(lang, info){
  const { title, sub } = cancelledTexts(lang, info);
  return `<div class="pizarra-cancel">${CANCEL_ICON_SVG.replace('<svg ', '<svg class="pizarra-cancel-icon" ')}
    <div class="pizarra-cancel-title">${title}</div>
    <div class="pizarra-cancel-sub">${sub}</div>
  </div>`;
}

function cancelledBannerHTML(lang, info){
  const { title, sub } = cancelledTexts(lang, info);
  return `<div class="today-banner-cancel">${CANCEL_ICON_SVG.replace('<svg ', '<svg class="today-banner-cancel-icon" ')}<div><strong class="today-banner-cancel-title">${title}</strong><p class="today-banner-cancel-sub">${sub}</p></div></div>`;
}

function dayKey(d){ return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`; }

function getTargetDaySessions(applyOverrides){
  const sessions = getAllSessions(applyOverrides);
  const now = new Date();
  const todayKey = dayKey(now);
  let todaySessions = sessions.filter(s => dayKey(s.start) === todayKey);
  const allTodayDone = todaySessions.length > 0 && todaySessions.every(s => s.end <= now);

  let targetSessions = todaySessions;
  let isToday = true;
  if(!todaySessions.length || allTodayDone){
    const future = sessions.filter(s => s.start > now);
    if(!future.length) return null;
    const nextKey = dayKey(future[0].start);
    targetSessions = future.filter(s => dayKey(s.start) === nextKey);
    isToday = false;
  }
  return { targetSessions, isToday };
}

function sessionItemsHTML(targetSessions, lang, prefix){
  const now = new Date();
  const nowLabel = lang === 'en' ? 'NOW' : 'AHORA';
  const nextLabel = lang === 'en' ? 'NEXT' : 'PRÓXIMO';
  let nextMarked = false;
  return targetSessions.map(s=>{
    const isDone = s.end <= now;
    const isCurrent = s.start <= now && now < s.end;
    let cls, badge = '';
    if(isDone){
      cls = 'is-done';
    } else if(isCurrent){
      cls = 'is-current';
      badge = `<span class="${prefix}-now">${nowLabel}</span>`;
    } else if(!nextMarked){
      cls = 'is-next';
      badge = `<span class="${prefix}-next-badge">${nextLabel}</span>`;
      nextMarked = true;
    } else {
      cls = 'is-later';
    }
    const roomLabel = lang === 'en' ? 'classroom' : 'salón';
    const roomTag = prefix === 'pz' ? `<small class="${prefix}-room-label">(${roomLabel})</small>` : '';
    const roomHTML = s.room ? `<span class="${prefix}-room">${s.room}${roomTag}</span>` : '';
    return `<li class="${cls}"><span class="${prefix}-time">${fmtHora12(s.start.getHours(), s.start.getMinutes(), lang)}</span><span class="${prefix}-grade">${s.grade}</span>${roomHTML}<span class="${prefix}-title">${s.title}</span>${badge}</li>`;
  }).join('');
}

/* ---------- 00d · Hoy / próximo taller + resaltar hoy en el almanaque ---------- */
(function(){
  function renderBanner(){
    const el = document.getElementById('today-banner');
    if(!el) return;
    const pzBtn = document.getElementById('pizarra-open');
    const firstReveal = el.hidden || (pzBtn && pzBtn.hidden);
    const lang = typeof i18nGetLang === 'function' ? i18nGetLang() : 'es';

    if(CANCELLED_DAYS[dayKey(new Date())]){
      el.innerHTML = cancelledBannerHTML(lang, CANCELLED_DAYS[dayKey(new Date())]);
      el.classList.remove('is-today');
      el.classList.add('is-cancelled');
      if(firstReveal){
        fadeIn(el);
        if(pzBtn) fadeIn(pzBtn);
      } else {
        el.hidden = false;
        if(pzBtn) pzBtn.hidden = false;
      }
      return;
    }
    el.classList.remove('is-cancelled');

    const info = getTargetDaySessions();
    if(!info){ el.hidden = true; el.innerHTML = ''; return; }
    const { targetSessions, isToday } = info;

    const label = isToday
      ? (lang === 'en' ? 'Today’s workshops' : 'Talleres de hoy')
      : (lang === 'en' ? 'Upcoming workshops' : 'Próximos talleres');
    const dateStr = fmtFechaLarga(targetSessions[0].start.getFullYear(), targetSessions[0].start.getMonth(), targetSessions[0].start.getDate(), lang);
    const items = sessionItemsHTML(targetSessions, lang, 'tb');

    el.innerHTML = `<div class="today-banner-head"><span class="today-banner-dot"></span><strong>${label} — ${dateStr}</strong></div><ul class="today-banner-list">${items}</ul>`;
    el.classList.toggle('is-today', isToday);
    if(firstReveal){
      fadeIn(el);
      if(pzBtn) fadeIn(pzBtn);
    } else {
      el.hidden = false;
      if(pzBtn) pzBtn.hidden = false;
    }
  }

  renderBanner();
  window.I18N_RERENDER_HOOKS.push(renderBanner);
  setInterval(renderBanner, 60000);

  const now = new Date();
  const monthId = `mes-${now.getFullYear()}-${pad2(now.getMonth()+1)}`;
  const monthBlock = document.getElementById(monthId);
  if(monthBlock){
    const dayNum = String(now.getDate());
    monthBlock.querySelectorAll('td.cal-day:not(.out-month)').forEach(td=>{
      const daynum = td.querySelector('.daynum');
      if(daynum && daynum.textContent.trim() === dayNum){
        td.classList.add('is-today');
        td.setAttribute('aria-label', typeof i18nGetLang === 'function' && i18nGetLang() === 'en' ? 'Today' : 'Hoy');
      }
    });
  }
})();

/* ---------- 00d2 · Resaltar el próximo taller dentro de cada tabla de grado ---------- */
(function(){
  const NEXT_LABEL = { es: 'PRÓXIMO', en: 'NEXT' };
  const NOW_LABEL = { es: 'AHORA', en: 'NOW' };

  function markNextSessions(){
    const lang = typeof i18nGetLang === 'function' ? i18nGetLang() : 'es';
    const now = new Date();
    document.querySelectorAll('.grade-table tbody').forEach(tbody=>{
      let marked = false;
      tbody.querySelectorAll('tr').forEach(row=>{
        row.classList.remove('session-past', 'session-next', 'session-current');
        const oldBadge = row.querySelector('.session-badge');
        if(oldBadge) oldBadge.remove();

        const fechaCell = row.querySelector('.col-fecha');
        const fechaText = fechaCell ? fechaCell.childNodes[0].textContent.trim() : '';
        const horaText = row.querySelector('.col-hora')?.textContent.trim();
        const fecha = parseFecha(fechaText);
        const horas = parseHoraRango(horaText);
        if(!fecha || !horas) return;
        const start = new Date(fecha.year, fecha.month, fecha.day, horas[0].h, horas[0].min);
        const end = new Date(fecha.year, fecha.month, fecha.day, horas[1].h, horas[1].min);

        if(end <= now){
          row.classList.add('session-past');
          return;
        }
        if(marked) return;

        const tituloEl = row.querySelector('.col-tema strong');
        const badge = document.createElement('span');
        badge.className = 'session-badge';
        if(start <= now && now < end){
          row.classList.add('session-current');
          badge.classList.add('current');
          badge.textContent = NOW_LABEL[lang];
        } else {
          row.classList.add('session-next');
          badge.classList.add('next');
          badge.textContent = NEXT_LABEL[lang];
        }
        if(tituloEl) tituloEl.appendChild(badge);
        marked = true;
      });
    });
  }

  markNextSessions();
  window.I18N_RERENDER_HOOKS.push(markNextSessions);
  setInterval(markNextSessions, 60000);
})();

/* ---------- 00e · Modo pizarra (vista de proyector) ---------- */
(function(){
  const overlay = document.getElementById('pizarra');
  const openBtn = document.getElementById('pizarra-open');
  const closeBtn = document.getElementById('pizarra-close');
  if(!overlay || !openBtn || !closeBtn) return;

  let clockInterval = null;
  let contentInterval = null;

  function renderClock(){
    const el = document.getElementById('pizarra-clock');
    if(!el) return;
    const lang = typeof i18nGetLang === 'function' ? i18nGetLang() : 'es';
    const now = new Date();
    el.textContent = fmtHora12ConSegundos(now.getHours(), now.getMinutes(), now.getSeconds(), lang);
  }

  function renderPizarra(){
    const content = document.getElementById('pizarra-content');
    if(!content) return;
    const lang = typeof i18nGetLang === 'function' ? i18nGetLang() : 'es';
    if(CANCELLED_DAYS[dayKey(new Date())]){
      content.innerHTML = cancelledNoticeHTML(lang, CANCELLED_DAYS[dayKey(new Date())]);
      return;
    }
    const info = getTargetDaySessions(true);
    if(!info){
      content.innerHTML = `<div class="pizarra-date">${lang === 'en' ? 'No more workshops this school year' : 'No quedan más talleres este año escolar'}</div>`;
      return;
    }
    const { targetSessions, isToday } = info;
    const label = isToday
      ? (lang === 'en' ? 'Today’s workshops' : 'Talleres de hoy')
      : (lang === 'en' ? 'Upcoming workshops' : 'Próximos talleres');
    const dateStr = fmtFechaLarga(targetSessions[0].start.getFullYear(), targetSessions[0].start.getMonth(), targetSessions[0].start.getDate(), lang);
    const items = sessionItemsHTML(targetSessions, lang, 'pz');
    content.innerHTML = `<div class="pizarra-date">${label} — ${dateStr}</div><ul class="pizarra-list">${items}</ul>`;
  }

  function syncOpenLabel(){
    const lang = typeof i18nGetLang === 'function' ? i18nGetLang() : 'es';
    const label = lang === 'en' ? 'Projector mode' : 'Modo pizarra';
    openBtn.setAttribute('aria-label', label);
    openBtn.setAttribute('title', label);
    closeBtn.setAttribute('aria-label', lang === 'en' ? 'Exit projector mode' : 'Salir del modo pizarra');
  }

  function openPizarra(){
    overlay.hidden = false;
    renderPizarra();
    renderClock();
    if(clockInterval) clearInterval(clockInterval);
    clockInterval = setInterval(renderClock, 1000);
    if(contentInterval) clearInterval(contentInterval);
    contentInterval = setInterval(renderPizarra, 15000);
    if(overlay.requestFullscreen){ overlay.requestFullscreen().catch(()=>{}); }
  }
  function closePizarra(){
    overlay.hidden = true;
    if(clockInterval){ clearInterval(clockInterval); clockInterval = null; }
    if(contentInterval){ clearInterval(contentInterval); contentInterval = null; }
    if(document.fullscreenElement){ document.exitFullscreen().catch(()=>{}); }
  }

  openBtn.addEventListener('click', openPizarra);
  closeBtn.addEventListener('click', closePizarra);
  document.addEventListener('keydown', e=>{ if(e.key === 'Escape' && !overlay.hidden) closePizarra(); });
  document.addEventListener('fullscreenchange', ()=>{ if(!document.fullscreenElement && !overlay.hidden) closePizarra(); });

  syncOpenLabel();
  window.I18N_RERENDER_HOOKS.push(()=>{
    syncOpenLabel();
    if(!overlay.hidden){ renderPizarra(); renderClock(); }
  });
})();

/* ---------- 00e2 · Aviso emergente: talleres suspendidos esta semana ----------
   Aviso temporal que se muestra CADA VEZ que se carga o recarga el sitio,
   mientras la fecha de hoy caiga dentro de [from, until) — a propósito
   vuelve a salir aunque ya se haya cerrado antes, para que se vea todas las
   veces que haga falta esta semana. Se cierra con el botón (o Escape). Al
   llegar `until` deja de mostrarse para todos, automáticamente. Para
   retirarlo antes de tiempo, basta con borrar el <div id="announce-overlay">
   del HTML o dejar `until` en el pasado. */
(function(){
  const overlay = document.getElementById('announce-overlay');
  if(!overlay) return;

  const WINDOW_FROM = [2026, 8, 28];  // 28 de septiembre de 2026
  const WINDOW_UNTIL = [2026, 9, 6];  // 6 de octubre de 2026 (ya no se muestra)

  function inWindow(){
    const now = new Date();
    const from = new Date(...WINDOW_FROM);
    const until = new Date(...WINDOW_UNTIL);
    return now >= from && now < until;
  }

  if(!inWindow()) return;

  const TEXTS = {
    es: {
      kicker: 'Aviso importante',
      title: 'Talleres suspendidos',
      body: [
        'Estimada comunidad escolar,',
        'Por motivos de salud, los talleres de Alfabetización Digital estuvieron suspendidos la semana del 28 de septiembre y también hoy, lunes 5 de octubre.',
        'Los talleres se retoman mañana, <strong>martes 6 de octubre</strong>. Los que correspondían a hoy (4to grado: 4-1, 4-2 y 4-3) se darán el <strong>viernes 9 de octubre</strong>.',
        'Disculpen las molestias que esto pueda ocasionar. Gracias por su comprensión.',
      ],
      role: 'Maestro Recurso — Uso de la Computadora',
      close: 'Quitar',
    },
    en: {
      kicker: 'Important notice',
      title: 'Workshops suspended',
      body: [
        'Dear school community,',
        'For health reasons, the Digital Literacy workshops were suspended the week of September 28 and also today, Monday, October 5.',
        'Workshops resume tomorrow, <strong>Tuesday, October 6</strong>. Today’s workshops (4th grade: 4-1, 4-2 and 4-3) will be held on <strong>Friday, October 9</strong>.',
        'We apologize for any inconvenience this may cause. Thank you for your understanding.',
      ],
      role: 'Resource Teacher — Computer Use',
      close: 'Dismiss',
    },
  };

  function render(){
    const lang = typeof i18nGetLang === 'function' ? i18nGetLang() : 'es';
    const t = TEXTS[lang];
    document.getElementById('announce-kicker').textContent = t.kicker;
    document.getElementById('announce-title').textContent = t.title;
    document.getElementById('announce-body').innerHTML = t.body.map(p => `<p>${p}</p>`).join('');
    document.getElementById('announce-role').textContent = t.role;
    document.getElementById('announce-close').textContent = t.close;
  }

  function onKeydown(e){ if(e.key === 'Escape') close(); }
  function close(){
    overlay.hidden = true;
    document.documentElement.style.removeProperty('overflow');
    document.removeEventListener('keydown', onKeydown);
  }

  render();
  window.I18N_RERENDER_HOOKS.push(render);
  overlay.hidden = false;
  document.documentElement.style.overflow = 'hidden';
  document.addEventListener('keydown', onKeydown);
  document.getElementById('announce-close').addEventListener('click', close);
})();

/* ---------- 00f · Inicio de sesión: opciones extra solo con sesión iniciada ----------
   El sitio es estático (sin servidor), así que el "inicio de sesión" es el mismo
   PIN de 4 dígitos que ya protege /groups: se valida intentando descifrar el
   contenido cifrado de groups.html (PBKDF2 + AES-GCM). Si descifra, se guarda la
   clave derivada en localStorage y se muestran los elementos marcados con
   `data-auth-only`. OJO: esos elementos solo se OCULTAN en la página; todo lo
   que sea realmente privado debe ir cifrado, no solo con `data-auth-only`. */
(function(){
  const btn = document.getElementById('auth-toggle');
  const overlay = document.getElementById('auth-overlay');
  if(!btn || !overlay) return;
  const KEY_STORAGE = 'auth-key-v1';
  const PAYLOAD_URL = 'groups.html';
  const digits = [...overlay.querySelectorAll('.auth-digit')];
  const form = document.getElementById('auth-form');
  const errorEl = document.getElementById('auth-error');
  let loggedIn = false;

  const TEXTS = {
    es: {
      login: 'Iniciar sesión', logout: 'Cerrar sesión',
      title: 'Iniciar sesión', text: 'Ingresa tu PIN para ver las opciones adicionales.',
      submit: 'Entrar', cancel: 'Cancelar',
      needDigits: 'Ingresa los 4 dígitos.', bad: 'PIN incorrecto.', fail: 'No se pudo verificar. Intenta de nuevo.',
    },
    en: {
      login: 'Log in', logout: 'Log out',
      title: 'Log in', text: 'Enter your PIN to see the additional options.',
      submit: 'Enter', cancel: 'Cancel',
      needDigits: 'Enter all 4 digits.', bad: 'Incorrect PIN.', fail: 'Could not verify. Please try again.',
    },
  };
  const T = () => TEXTS[typeof i18nGetLang === 'function' && i18nGetLang() === 'en' ? 'en' : 'es'];

  const b64ToBytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const bytesToB64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));

  let payloadPromise = null;
  function getPayload(){
    if(!payloadPromise){
      payloadPromise = fetch(PAYLOAD_URL, { cache: 'no-cache' })
        .then(r => r.text())
        .then(html => {
          const m = html.match(/id="enc-payload">([\s\S]*?)<\/script>/);
          if(!m) throw new Error('payload');
          return JSON.parse(m[1]);
        });
    }
    return payloadPromise;
  }
  async function deriveKey(pin, payload){
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), { name: 'PBKDF2' }, false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: b64ToBytes(payload.salt), iterations: payload.iterations, hash: 'SHA-256' },
      material, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
  }
  async function canDecrypt(key, payload){
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64ToBytes(payload.iv) }, key, b64ToBytes(payload.cipher));
  }

  function renderUI(){
    const t = T();
    btn.classList.toggle('is-on', loggedIn);
    btn.setAttribute('aria-pressed', String(loggedIn));
    const label = loggedIn ? t.logout : t.login;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
    document.querySelectorAll('[data-auth-only]').forEach(el => { el.hidden = !loggedIn; });
    document.documentElement.classList.toggle('is-auth', loggedIn);
    document.getElementById('auth-title').textContent = t.title;
    document.getElementById('auth-text').textContent = t.text;
    document.getElementById('auth-submit').textContent = t.submit;
    document.getElementById('auth-cancel').textContent = t.cancel;
  }

  function openDialog(){
    errorEl.textContent = '';
    digits.forEach(d => { d.value = ''; });
    overlay.hidden = false;
    document.addEventListener('keydown', onKey);
    digits[0].focus();
  }
  function closeDialog(){
    overlay.hidden = true;
    document.removeEventListener('keydown', onKey);
  }
  function onKey(e){ if(e.key === 'Escape') closeDialog(); }

  function logout(){
    try { localStorage.removeItem(KEY_STORAGE); } catch(e) {}
    loggedIn = false;
    renderUI();
    window.dispatchEvent(new Event('auth-logout'));
  }

  btn.addEventListener('click', () => { loggedIn ? logout() : openDialog(); });
  document.getElementById('auth-cancel').addEventListener('click', closeDialog);

  digits.forEach((input, idx) => {
    input.addEventListener('input', () => {
      input.value = input.value.replace(/[^0-9]/g, '');
      if(input.value && idx < digits.length - 1) digits[idx + 1].focus();
    });
    input.addEventListener('keydown', e => {
      if(e.key === 'Backspace' && !input.value && idx > 0) digits[idx - 1].focus();
    });
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const t = T();
    const pin = digits.map(d => d.value).join('');
    errorEl.textContent = '';
    if(pin.length !== 4){ errorEl.textContent = t.needDigits; return; }
    let payload;
    try { payload = await getPayload(); } catch(err){ errorEl.textContent = t.fail; return; }
    try {
      const key = await deriveKey(pin, payload);
      await canDecrypt(key, payload);
      try { localStorage.setItem(KEY_STORAGE, bytesToB64(await crypto.subtle.exportKey('raw', key))); } catch(err) {}
      loggedIn = true;
      closeDialog();
      renderUI();
    } catch(err){
      errorEl.textContent = t.bad;
      digits.forEach(d => { d.value = ''; });
      digits[0].focus();
    }
  });

  // Sesión guardada: se vuelve a verificar la clave contra el contenido cifrado.
  async function restore(){
    let stored = null;
    try { stored = localStorage.getItem(KEY_STORAGE); } catch(e) {}
    if(!stored) return;
    try {
      const payload = await getPayload();
      const key = await crypto.subtle.importKey('raw', b64ToBytes(stored), { name: 'AES-GCM' }, false, ['decrypt']);
      await canDecrypt(key, payload);
      loggedIn = true;
    } catch(e) {
      try { localStorage.removeItem(KEY_STORAGE); } catch(err) {}
    }
    renderUI();
  }

  renderUI();
  window.I18N_RERENDER_HOOKS.push(renderUI);
  restore();
})();

/* ---------- 00h · Lista de estudiantes (ventana emergente, solo con sesión iniciada) ----------
   La lista (nombre, SIE, grado) va CIFRADA en data/lista.enc.json (PBKDF2 600 000 + AES-GCM)
   con una contraseña larga propia, distinta del PIN: el repositorio es público y un PIN de
   4 dígitos se adivina en minutos. La contraseña se pide una sola vez por navegador; se guarda
   la clave derivada (no la contraseña) y se borra al cerrar sesión. La lista descifrada solo
   vive en memoria. Formato descifrado:
   { "<id de grupo>": { "salonHogar": "214", "estudiantes": [ { "nombre": "...", "sie": "...", "grado": "..." } ] } }
   Se abre al tocar "N estudiantes" en la ficha de un grupo o en la tarjeta del horario.
   Para actualizar la lista hay que volver a cifrarla con la misma contraseña. */
(function(){
  const KEY_STORE = 'students-key-v1';
  const DATA_URL = 'data/lista.enc.json';
  try { localStorage.removeItem('students-data-v1'); } catch(e) {}   // versión anterior (lista importada sin cifrar)
  const TXT = {
    es: { title: 'Estudiantes', n: 'estudiantes', name: 'Nombre', sie: 'SIE', grade: 'Grado', room: 'Salón hogar',
          copy: 'Copiar lista', copied: 'Copiado ✓', print: 'Imprimir lista', close: 'Cerrar', copySie: 'Copiar SIE',
          filter: 'Buscar por nombre o SIE…', none: 'Este grupo no tiene estudiantes en la lista.',
          ask: 'La lista de estudiantes está protegida. Escribe la contraseña de la lista (solo se pide una vez en este navegador).',
          pass: 'Contraseña de la lista', unlock: 'Ver lista', bad: 'Contraseña incorrecta.', fail: 'No se pudo cargar la lista. Revisa la conexión e intenta de nuevo.',
          wait: 'Abriendo…', attend: 'Asistencia', date: 'Fecha',
          priv: 'Datos confidenciales de estudiantes. No los compartas. Se dejan de ver en este navegador al cerrar sesión.' },
    en: { title: 'Students', n: 'students', name: 'Name', sie: 'SIE', grade: 'Grade', room: 'Home room',
          copy: 'Copy list', copied: 'Copied ✓', print: 'Print list', close: 'Close', copySie: 'Copy SIE',
          filter: 'Search by name or SIE…', none: 'This group has no students in the list.',
          ask: 'The student list is protected. Enter the list password (asked only once in this browser).',
          pass: 'List password', unlock: 'View list', bad: 'Incorrect password.', fail: 'Could not load the list. Check the connection and try again.',
          wait: 'Opening…', attend: 'Attendance', date: 'Date',
          priv: 'Confidential student data. Do not share it. It stops being visible in this browser when you log out.' },
  };
  const T = () => TXT[typeof i18nGetLang === 'function' && i18nGetLang() === 'en' ? 'en' : 'es'];
  const b64ToBytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const bytesToB64 = bytes => { let s = ''; new Uint8Array(bytes).forEach(b => { s += String.fromCharCode(b); }); return btoa(s); };

  let data = null;           // lista descifrada (solo en memoria)
  let payloadPromise = null;
  function getPayload(){
    if(!payloadPromise){
      payloadPromise = fetch(DATA_URL, { cache: 'no-cache' }).then(r => { if(!r.ok) throw new Error('http'); return r.json(); });
      payloadPromise.catch(() => { payloadPromise = null; });
    }
    return payloadPromise;
  }
  async function decryptWith(key){
    const p = await getPayload();
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64ToBytes(p.iv) }, key, b64ToBytes(p.cipher));
    return JSON.parse(new TextDecoder().decode(plain));
  }
  async function unlockWithPassword(pass){
    const p = await getPayload();
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), { name: 'PBKDF2' }, false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64ToBytes(p.salt), iterations: p.iterations, hash: 'SHA-256' },
      material, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
    let d;
    try { d = await decryptWith(key); } catch(e) { const err = new Error('bad'); err.bad = true; throw err; }
    try { localStorage.setItem(KEY_STORE, bytesToB64(await crypto.subtle.exportKey('raw', key))); } catch(e) {}
    data = d; announce(); return d;
  }
  async function unlockFromStore(){
    if(data) return data;
    let raw = null; try { raw = localStorage.getItem(KEY_STORE); } catch(e) {}
    if(!raw) return null;
    try {
      const key = await crypto.subtle.importKey('raw', b64ToBytes(raw), { name: 'AES-GCM' }, false, ['decrypt']);
      data = await decryptWith(key); announce(); return data;
    } catch(e) {
      if(e instanceof DOMException && e.name === 'OperationError'){ try { localStorage.removeItem(KEY_STORE); } catch(_) {} }   // la lista se volvió a cifrar con otra clave
      return null;
    }
  }
  // Avisa a otros bloques (teléfonos de maestros) que la lista está abierta
  function announce(){ window.dispatchEvent(new CustomEvent('lista-unlocked', { detail: data })); }
  const wipe = () => { data = null; try { localStorage.removeItem(KEY_STORE); } catch(e) {} };
  window.addEventListener('auth-logout', wipe);
  // Con sesión iniciada y la clave ya guardada, se abre sola al cargar la página
  const isAuth = () => document.documentElement.classList.contains('is-auth');
  if(isAuth()) unlockFromStore();
  new MutationObserver(() => { if(isAuth() && !data) unlockFromStore(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  const isStudentsItem = el => /estudiante|student/i.test(el.textContent);
  function mark(){
    document.querySelectorAll('.tab-panel[id^="tab-s-"] .panel-meta').forEach(meta => {
      const it = meta.querySelectorAll('.pm-item')[2];
      if(it && isStudentsItem(it) && !it.classList.contains('pm-students')){
        it.classList.add('pm-students'); it.setAttribute('role', 'button'); it.tabIndex = 0;
      }
    });
  }
  function el(tag, cls, text){ const e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }

  let overlay = null, currentPanel = null, lastFocus = null;
  function close(){
    if(!overlay) return;
    overlay.remove(); overlay = null; currentPanel = null;
    document.removeEventListener('keydown', onKey);
    if(lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function onKey(e){ if(e.key === 'Escape') close(); }

  async function open(panel){
    currentPanel = panel;
    lastFocus = document.activeElement;
    document.addEventListener('keydown', onKey);
    const d = await unlockFromStore();
    if(currentPanel !== panel) return;
    d ? render(panel) : renderAsk(panelTitle(panel), () => { if(currentPanel === panel) render(panel); });
  }

  const panelTitle = panel => { const h = panel.querySelector('h2, h3'); return h ? h.textContent.trim() : panel.id.slice(6); };
  function shell(panelOrTitle){
    if(overlay) overlay.remove();
    overlay = el('div', 'stu-overlay');
    const card = el('div', 'stu-card'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true');
    overlay.appendChild(card);
    overlay.addEventListener('click', e => { if(e.target === overlay) close(); });
    const title = el('h2', 'stu-title', typeof panelOrTitle === 'string' ? panelOrTitle : panelTitle(panelOrTitle));
    title.id = 'stu-title'; card.setAttribute('aria-labelledby', 'stu-title');
    card.appendChild(title);
    return card;
  }
  function metaChips(panel, grp){
    const t = T();
    const items = [...panel.querySelectorAll('.panel-meta .pm-item')].map(pmItemText);
    const meta = el('p', 'stu-meta');
    [items[0], items[1], items[3]].filter(Boolean).forEach(x => meta.appendChild(el('span', 'stu-chip', x)));
    if(grp && grp.salonHogar) meta.appendChild(el('span', 'stu-chip', t.room + ': ' + grp.salonHogar));
    return meta;
  }

  function renderAsk(titleText, onDone){
    const t = T();
    const card = shell(titleText);
    card.appendChild(el('p', 'stu-sub', t.title));
    card.appendChild(el('p', 'stu-empty', t.ask));
    const form = el('form', 'stu-ask');
    const user = el('input'); user.type = 'text'; user.name = 'username'; user.value = 'lista-estudiantes'; user.autocomplete = 'username'; user.hidden = true;
    const lbl = el('label', 'stu-ask-lbl', t.pass); lbl.htmlFor = 'stu-pass';
    const inp = el('input', 'stu-ask-input'); inp.type = 'password'; inp.id = 'stu-pass'; inp.name = 'password'; inp.autocomplete = 'current-password'; inp.required = true; inp.spellcheck = false;
    const msg = el('p', 'stu-msg stu-err'); msg.setAttribute('role', 'alert');
    const bar = el('div', 'stu-actions');
    const go = el('button', 'stu-btn', t.unlock); go.type = 'submit';
    const cl = el('button', 'stu-btn stu-btn-alt', t.close); cl.type = 'button'; cl.addEventListener('click', close);
    bar.append(go, cl);
    form.append(user, lbl, inp, msg, bar);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const pass = inp.value.trim(); if(!pass) return;
      go.disabled = true; msg.textContent = ''; go.textContent = t.wait;
      try { await unlockWithPassword(pass); onDone(); }
      catch(err){ msg.textContent = err.bad ? t.bad : t.fail; go.disabled = false; go.textContent = t.unlock; inp.select(); }
    });
    card.appendChild(form);
    card.appendChild(el('p', 'stu-priv', t.priv));
    document.body.appendChild(overlay);
    inp.focus();
  }

  function render(panel){
    const t = T();
    const card = shell(panel);
    const grp = data && data[panel.id.slice(6)];
    const list = grp && Array.isArray(grp.estudiantes) ? grp.estudiantes : [];
    card.appendChild(el('p', 'stu-sub', t.title + ' · ' + list.length + ' ' + t.n));
    card.appendChild(metaChips(panel, grp));

    const msg = el('p', 'stu-msg'); msg.setAttribute('role', 'status');
    if(list.length){
      const q = el('input', 'stu-filter'); q.type = 'search'; q.placeholder = t.filter; q.setAttribute('aria-label', t.filter);
      if(list.length > 8) card.appendChild(q);
      const wrap = el('div', 'stu-scroll'); const tb = el('table', 'stu-table');
      const hr = el('tr'); ['#', t.name, t.sie, t.grade].forEach(h => hr.appendChild(el('th', null, h)));
      const th = el('thead'); th.appendChild(hr); tb.appendChild(th);
      const body = el('tbody');
      const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      list.forEach((s, i) => {
        const r = el('tr'); r.dataset.q = norm(s.nombre) + ' ' + (s.sie || '');
        r.appendChild(el('td', 'stu-num', String(i + 1)));
        r.appendChild(el('td', 'stu-name', s.nombre || ''));
        const sie = el('td', 'stu-sie');
        const b = el('button', 'stu-sie-btn', s.sie || ''); b.type = 'button'; b.title = t.copySie;
        b.addEventListener('click', () => { if(navigator.clipboard) navigator.clipboard.writeText(s.sie || '').then(() => { msg.textContent = t.copied + ' ' + (s.sie || ''); }); });
        sie.appendChild(b); r.appendChild(sie);
        r.appendChild(el('td', null, s.grado || ''));
        body.appendChild(r);
      });
      q.addEventListener('input', () => { const v = norm(q.value.trim()); body.querySelectorAll('tr').forEach(r => { r.hidden = !!v && !r.dataset.q.includes(v); }); });
      tb.appendChild(body); wrap.appendChild(tb); card.appendChild(wrap);
    } else {
      card.appendChild(el('p', 'stu-empty', t.none));
    }
    card.appendChild(msg);

    const bar = el('div', 'stu-actions');
    if(list.length){
      const cp = el('button', 'stu-btn', t.copy); cp.type = 'button';
      cp.addEventListener('click', () => {
        const txt = [['#', t.name, t.sie, t.grade].join('\t')].concat(list.map((s, i) => [i + 1, s.nombre, s.sie, s.grado || ''].join('\t'))).join('\n');
        if(navigator.clipboard) navigator.clipboard.writeText(txt).then(() => { msg.textContent = t.copied; });
      });
      const pr = el('button', 'stu-btn stu-btn-alt', t.print); pr.type = 'button';
      pr.addEventListener('click', () => printList(panel, grp, list));
      bar.append(cp, pr);
    }
    const cl = el('button', 'stu-btn stu-btn-alt', t.close); cl.type = 'button'; cl.addEventListener('click', close);
    bar.appendChild(cl);
    card.appendChild(bar);
    card.appendChild(el('p', 'stu-priv', t.priv));
    document.body.appendChild(overlay);
    cl.focus();
  }

  // Hoja para imprimir: lista con columna de asistencia en blanco
  function printList(panel, grp, list){
    const t = T();
    const w = window.open('', '_blank'); if(!w) return;
    const doc = w.document;
    doc.title = (panel.querySelector('h2, h3')?.textContent.trim() || '') + ' — ' + t.title;
    const st = doc.createElement('style');
    st.textContent = 'body{font-family:Arial,sans-serif;margin:28px;color:#111}h1{font-size:20px;margin:0 0 4px}p{margin:0 0 14px;color:#444;font-size:13px}table{border-collapse:collapse;width:100%;font-size:13px}th,td{border:1px solid #999;padding:6px 8px;text-align:left}th{background:#eee}td.c{width:22%}';
    doc.head.appendChild(st);
    const h = doc.createElement('h1'); h.textContent = doc.title; doc.body.appendChild(h);
    const items = [...panel.querySelectorAll('.panel-meta .pm-item')].map(pmItemText);
    const p = doc.createElement('p');
    p.textContent = [items[0], items[1], items[3], grp && grp.salonHogar ? t.room + ': ' + grp.salonHogar : '', list.length + ' ' + t.n, t.date + ': ____________'].filter(Boolean).join(' · ');
    doc.body.appendChild(p);
    const tb = doc.createElement('table');
    const hr = tb.insertRow(); ['#', t.name, t.sie, t.grade, t.attend].forEach(x => { const c = doc.createElement('th'); c.textContent = x; hr.appendChild(c); });
    list.forEach((s, i) => { const r = tb.insertRow(); [String(i + 1), s.nombre || '', s.sie || '', s.grado || '', ''].forEach((x, j) => { const c = r.insertCell(); c.textContent = x; if(j === 4) c.className = 'c'; }); });
    doc.body.appendChild(tb);
    w.focus(); setTimeout(() => w.print(), 200);
  }

  function activate(target){
    if(!document.documentElement.classList.contains('is-auth')) return;
    const it = target.closest('.pm-students'); if(!it) return;
    const panel = it.closest('.tab-panel'); if(panel) open(panel);
  }
  // Para otros bloques (ficha de contacto del maestro): datos abiertos o pedir la contraseña
  window.listaPrivada = {
    get: () => data,
    unlock: () => unlockFromStore(),
    ask: (titleText, onDone) => { lastFocus = document.activeElement; currentPanel = null; document.addEventListener('keydown', onKey); renderAsk(titleText, () => { close(); onDone(); }); },
  };
  window.abrirListaEstudiantes = tabId => {
    if(!document.documentElement.classList.contains('is-auth')) return;
    const panel = document.getElementById(tabId); if(panel) open(panel);
  };
  document.addEventListener('click', e => activate(e.target));
  document.addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('pm-students')){ e.preventDefault(); activate(e.target); } });
  window.addEventListener('auth-logout', close);
  mark();
  window.I18N_RERENDER_HOOKS.push(() => { mark(); });
})();

/* ---------- 00j · Ficha de contacto del maestro (solo con sesión iniciada) ----------
   Con la sesión iniciada, el nombre de cada maestro/a en las fichas y en la tarjeta del horario
   abre una ventana con su contacto: teléfono (llamar, mensaje, WhatsApp), correo institucional
   (de + número de empleado @miescuela.pr), guardar contacto (.vcf), dónde está ahora, sus grupos
   en los talleres y su horario según la Organización Escolar. Todo eso va dentro de la lista
   cifrada (claves "_maestros": { nombre: { tel, empleado } } y "_escuela": { nombre: { materia,
   salon, periodos } }); si aún no se abrió, se pide la contraseña de la lista. Con la lista
   abierta, los maestros sin teléfono salen en rojo. Al cerrar sesión se quita todo. */
(function(){
  const TXT = {
    es: { phone: 'Teléfono', mail: 'Correo institucional', call: 'Llamar', sms: 'Mensaje', wa: 'WhatsApp', write: 'Escribir', copy: 'Copiar', copied: 'Copiado ✓',
          vcf: 'Guardar contacto', close: 'Cerrar', noPhone: 'Falta su número de teléfono', noMail: 'Falta su número de empleado (el correo es de + número @miescuela.pr)',
          now: 'Ahora', nowFree: 'Fuera del horario de clases', groups: 'Sus grupos en los talleres', homeroom: 'Maestro/a de salón hogar', teaches: 'Da la clase',
          next: 'Próximo taller', noNext: 'Ya se dieron todos los talleres', sched: 'Horario en la escuela (Organización Escolar)', per: 'Período', hour: 'Hora', act: 'Clase o tarea',
          room: 'Salón', priv: 'Información de contacto del personal. No la compartas.', missing: 'Falta su número de teléfono',
          dirTitle: 'Directorio de maestros', dirCount: n => n + ' maestros · toca uno para ver su ficha', dirFilter: 'Buscar por nombre o número', dirCopy: 'Copiar lista', dirPrint: 'Imprimir', dirNone: 'Nadie coincide con la búsqueda', dirNoPhone: 'Sin teléfono', dirCol: 'Maestro/a', dirMails: 'Copiar correos', dirMailCol: 'Correo' },
    en: { phone: 'Phone', mail: 'School email', call: 'Call', sms: 'Text', wa: 'WhatsApp', write: 'Write', copy: 'Copy', copied: 'Copied ✓',
          vcf: 'Save contact', close: 'Close', noPhone: 'Phone number missing', noMail: 'Employee number missing (the email is de + number @miescuela.pr)',
          now: 'Now', nowFree: 'Outside class hours', groups: 'Their workshop groups', homeroom: 'Homeroom teacher', teaches: 'Teaches the class',
          next: 'Next workshop', noNext: 'All workshops have been given', sched: 'School schedule (School Organization)', per: 'Period', hour: 'Time', act: 'Class or duty',
          room: 'Room', priv: 'Staff contact information. Do not share it.', missing: 'Phone number missing',
          dirTitle: 'Teacher directory', dirCount: n => n + ' teachers · tap one to see their card', dirFilter: 'Search by name or number', dirCopy: 'Copy list', dirPrint: 'Print', dirNone: 'No one matches your search', dirNoPhone: 'No phone', dirCol: 'Teacher', dirMails: 'Copy emails', dirMailCol: 'Email' },
  };
  const lang = () => (typeof i18nGetLang === 'function' && i18nGetLang() === 'en') ? 'en' : 'es';
  const T = () => TXT[lang()];
  let backToDir = false;
  const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const isAuth = () => document.documentElement.classList.contains('is-auth');
  const CODES = { ESPA: 'Español', MATE: 'Matemáticas', CIEN: 'Ciencias', ESSO: 'Estudios Sociales', INGL: 'Inglés', 'INGLÉS': 'Inglés', EDFI: 'Educación Física',
                  BA: 'Bellas Artes', DANZ: 'Danza', SALUD: 'Salud', EE: 'Educación Especial', ALM: 'Almuerzo', TADO: 'Tareas administrativas', TEATRO: 'Teatro', 'Integr. Curr.': 'Integración Curricular' };
  const expand = txt => String(txt || '').split(' ').map(w => CODES[w] || w).join(' ').replace(/Integr\. Curr\./g, 'Integración Curricular');
  function el(tag, cls, text){ const e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }

  function lookup(name){
    const d = window.listaPrivada && window.listaPrivada.get(); if(!d) return null;
    const find = obj => { if(!obj) return null; const k = Object.keys(obj).find(n => norm(n) === norm(name)); return k ? obj[k] : null; };
    const c = find(d._maestros);
    const contact = typeof c === 'string' ? { tel: c } : (c || {});
    return { tel: contact.tel || null, empleado: contact.empleado || null, escuela: find(d._escuela) };
  }

  // Nombres de maestros en las fichas: tocables con sesión; en rojo si falta el teléfono (con la lista abierta)
  function teacherItems(){ return [...document.querySelectorAll('.tab-panel[id^="tab-s-"] .panel-meta .pm-item')].filter(it => { const k = pmItemKind(it); return (k === 'hogar' || k === 'clase') && !/^vacante$/i.test(pmItemText(it)); }); }
  function undo(){
    document.querySelectorAll('.pm-teacher').forEach(it => { it.classList.remove('pm-teacher', 'pm-nophone'); it.removeAttribute('role'); it.removeAttribute('tabindex'); it.removeAttribute('title'); });
  }
  function apply(){
    undo(); if(!isAuth()) return;
    const unlocked = !!(window.listaPrivada && window.listaPrivada.get());
    teacherItems().forEach(it => {
      it.classList.add('pm-teacher'); it.setAttribute('role', 'button'); it.tabIndex = 0;
      const info = unlocked ? lookup(pmItemText(it)) : null;
      if(unlocked && !(info && info.tel)){ it.classList.add('pm-nophone'); it.title = T().missing; }
    });
  }
  window.addEventListener('lista-unlocked', apply);
  window.addEventListener('auth-logout', () => { backToDir = false; undo(); close(); });
  new MutationObserver(apply).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  window.I18N_RERENDER_HOOKS.push(apply);
  apply();

  // Grupos de los talleres en los que aparece el maestro/a, leídos de las fichas
  function groupsOf(name){
    const out = [];
    document.querySelectorAll('.tab-panel[id^="tab-s-"]').forEach(panel => {
      const items = [...panel.querySelectorAll('.panel-meta .pm-item')];
      const roles = items.filter(it => { const k = pmItemKind(it); return (k === 'hogar' || k === 'clase') && norm(pmItemText(it)) === norm(name); }).map(pmItemKind);
      if(!roles.length) return;
      const get = k => { const it = items.find(i => pmItemKind(i) === k); return it ? pmItemText(it) : ''; };
      const now = new Date();
      let next = null;
      panel.querySelectorAll('.grade-table tbody tr').forEach(r => {
        if(next) return;
        const fc = r.querySelector('.col-fecha'); const f = fc && parseFecha(fc.firstChild ? fc.firstChild.textContent : fc.textContent);
        const hr = parseHoraRango(r.querySelector('.col-hora')?.textContent || ''); if(!f) return;
        const end = new Date(f.year, f.month, f.day, hr ? hr[1].h : 23, hr ? hr[1].min : 59);
        if(end >= now && !CANCELLED_DAYS[`${f.year}-${pad2(f.month + 1)}-${pad2(f.day)}`]) next = f;
      });
      out.push({ tabId: panel.id, title: panel.querySelector('.panel-head h3')?.textContent.trim() || panel.id, roles, cuando: get('fecha'), salon: get('salon'), materia: get('materia'), next });
    });
    return out;
  }

  // Período en que está ahora, según su horario de la Organización Escolar
  function toMin(h){ const m = String(h).match(/(\d{1,2}):(\d{2})/); if(!m) return null; let x = +m[1]; if(x < 7) x += 12; return x * 60 + +m[2]; }
  function currentPeriod(periodos){
    const now = new Date(); const wd = now.getDay(); if(wd < 1 || wd > 5) return null;
    const m = now.getHours() * 60 + now.getMinutes();
    return (periodos || []).find(p => { if(!p.hora) return false; const [a, b] = p.hora.split('-').map(toMin); return a != null && b != null && m >= a && m < b; }) || null;
  }

  function vcard(name, info){
    const esc = v => String(v).replace(/([,;\\])/g, '\\$1');
    const parts = name.split(' ');
    const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${esc(name)}`, `N:${esc(parts.slice(1).join(' '))};${esc(parts[0])};;;`, 'ORG:Escuela Arianys Nicole Rosa Luquis'];
    if(info.escuela && info.escuela.materia) lines.push(`TITLE:${esc(expand(info.escuela.materia))}`);
    if(info.tel) lines.push(`TEL;TYPE=CELL:+1${info.tel.replace(/\D/g, '')}`);
    if(info.empleado) lines.push(`EMAIL;TYPE=WORK:de${info.empleado}@miescuela.pr`);
    lines.push('END:VCARD');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/vcard' }));
    a.download = name.replace(/[^\p{L}\p{N} .-]/gu, '').trim() + '.vcf';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  let overlay = null, lastFocus = null;
  function close(){
    if(!overlay) return; overlay.remove(); overlay = null; document.removeEventListener('keydown', onKey);
    if(backToDir){ backToDir = false; renderDirectory(); return; }
    if(lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function onKey(e){ if(e.key === 'Escape') close(); }

  async function openContact(name){
    if(!isAuth() || !window.listaPrivada) return;
    lastFocus = document.activeElement;
    if(!window.listaPrivada.get()) await window.listaPrivada.unlock();
    if(!window.listaPrivada.get()){ window.listaPrivada.ask(name, () => render(name)); return; }
    render(name);
  }
  window.abrirContactoMaestro = openContact;

  // Directorio: todos los maestros con su teléfono, en una sola ventana
  function allTeachers(){
    const d = window.listaPrivada && window.listaPrivada.get(); if(!d) return [];
    const names = new Set([...Object.keys(d._maestros || {}), ...Object.keys(d._escuela || {})]);
    return [...names].map(n => { const i = lookup(n) || {}; return { name: n, tel: i.tel, mail: i.empleado ? `de${i.empleado}@miescuela.pr` : '', escuela: i.escuela }; })
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }
  async function openDirectory(){
    if(!isAuth() || !window.listaPrivada) return;
    lastFocus = document.activeElement;
    if(!window.listaPrivada.get()) await window.listaPrivada.unlock();
    if(!window.listaPrivada.get()){ window.listaPrivada.ask(T().dirTitle, renderDirectory); return; }
    renderDirectory();
  }
  window.abrirDirectorioMaestros = openDirectory;

  function renderDirectory(){
    const t = T();
    const list = allTeachers();
    if(overlay) overlay.remove();
    overlay = el('div', 'stu-overlay');
    const card = el('div', 'stu-card tch-card dir-card'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'dir-title');
    overlay.appendChild(card);
    overlay.addEventListener('click', e => { if(e.target === overlay) close(); });
    const h = el('h2', 'stu-title', t.dirTitle); h.id = 'dir-title'; card.appendChild(h);
    card.appendChild(el('p', 'stu-sub', t.dirCount(list.length)));
    const q = el('input', 'stu-filter'); q.type = 'search'; q.placeholder = t.dirFilter; q.setAttribute('aria-label', t.dirFilter); card.appendChild(q);
    const msg = el('p', 'stu-msg'); msg.setAttribute('role', 'status');
    const scroll = el('div', 'stu-scroll dir-scroll'); const ul = el('ul', 'dir-list'); scroll.appendChild(ul); card.appendChild(scroll);
    const none = el('p', 'dir-none', t.dirNone); none.hidden = true; card.appendChild(none);

    const rows = list.map(m => {
      const li = el('li', 'dir-row');
      const open = el('button', 'dir-main'); open.type = 'button';
      open.appendChild(el('strong', null, m.name));
      const sub = [m.escuela && m.escuela.materia ? expand(m.escuela.materia) : '', m.escuela && m.escuela.salon ? t.room + ' ' + m.escuela.salon : ''].filter(Boolean).join(' · ');
      if(sub) open.appendChild(el('span', 'dir-sub', sub));
      open.appendChild(el('span', m.tel ? 'dir-tel' : 'dir-tel tch-miss', m.tel || t.dirNoPhone));
      if(m.mail) open.appendChild(el('span', 'dir-mail', m.mail));
      open.addEventListener('click', () => { backToDir = true; render(m.name); });
      li.appendChild(open);
      if(m.tel){ const c = el('a', 'tch-act dir-call', '☎'); c.href = 'tel:+1' + m.tel.replace(/\D/g, ''); c.setAttribute('aria-label', t.call + ' ' + m.name); c.title = t.call; li.appendChild(c); }
      ul.appendChild(li);
      return { li, key: norm(m.name + ' ' + (m.tel || '') + ' ' + (m.tel || '').replace(/\D/g, '') + ' ' + m.mail) };
    });
    q.addEventListener('input', () => {
      const v = norm(q.value); let n = 0;
      rows.forEach(r => { const show = !v || r.key.includes(v); r.li.hidden = !show; if(show) n++; });
      none.hidden = n > 0;
    });

    card.appendChild(msg);
    const bar = el('div', 'stu-actions');
    const cp = el('button', 'stu-btn', t.dirCopy); cp.type = 'button';
    cp.addEventListener('click', () => { const txt = list.map(m => [m.name, m.tel, m.mail].filter(Boolean).join(' — ')).join('\n'); if(navigator.clipboard) navigator.clipboard.writeText(txt).then(() => { msg.textContent = t.copied; }); });
    const cm = el('button', 'stu-btn', t.dirMails); cm.type = 'button';
    cm.addEventListener('click', () => { const txt = list.map(m => m.mail).filter(Boolean).join('; '); if(navigator.clipboard) navigator.clipboard.writeText(txt).then(() => { msg.textContent = t.copied + ' (' + list.filter(m => m.mail).length + ')'; }); });
    const pr = el('button', 'stu-btn stu-btn-alt', t.dirPrint); pr.type = 'button';
    pr.addEventListener('click', () => {
      const w = window.open('', '_blank'); if(!w) return;
      const e = x => String(x).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
      w.document.write('<!doctype html><meta charset="utf-8"><title>' + e(t.dirTitle) + '</title><style>body{font-family:Arial,sans-serif;margin:24px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:5px 8px;text-align:left;font-size:13px}th{background:#eee}</style><h2>' + e(t.dirTitle) + '</h2><table><tr><th>#</th><th>' + e(t.dirCol) + '</th><th>' + e(t.phone) + '</th><th>' + e(t.dirMailCol) + '</th></tr>' +
        list.map((m, i) => '<tr><td>' + (i + 1) + '</td><td>' + e(m.name) + '</td><td>' + e(m.tel || '') + '</td><td>' + e(m.mail) + '</td></tr>').join('') + '</table>');
      w.document.close(); w.focus(); w.print();
    });
    const cl = el('button', 'stu-btn stu-btn-alt', t.close); cl.type = 'button'; cl.addEventListener('click', close);
    bar.append(cp, cm, pr, cl); card.appendChild(bar);
    card.appendChild(el('p', 'stu-priv', t.priv));
    document.body.appendChild(overlay);
    document.addEventListener('keydown', onKey);
    q.focus();
  }
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('#nav-maestros'); if(a){ e.preventDefault(); openDirectory(); } });

  const ICONS = {
    phone: '<path d="M5 4h4l2 5l-2.5 1.5a11 11 0 0 0 5 5l1.5 -2.5l5 2v4a2 2 0 0 1 -2 2a16 16 0 0 1 -15 -15a2 2 0 0 1 2 -2"/>',
    call: '<path d="M5 4h4l2 5l-2.5 1.5a11 11 0 0 0 5 5l1.5 -2.5l5 2v4a2 2 0 0 1 -2 2a16 16 0 0 1 -15 -15a2 2 0 0 1 2 -2"/>',
    sms: '<path d="M8 9h8"/><path d="M8 13h6"/><path d="M18 4a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-5l-5 3v-3h-2a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3h12"/>',
    wa: '<path d="M3 21l1.65 -3.8a9 9 0 1 1 3.4 2.9l-5.05 .9"/><path d="M9 10a.5 .5 0 0 0 1 0v-1a.5 .5 0 0 0 -1 0v1a5 5 0 0 0 5 5h1a.5 .5 0 0 0 0 -1h-1a.5 .5 0 0 0 0 1"/>',
    copy: '<path d="M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667z"/><path d="M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1"/>',
    mail: '<path d="M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10z"/><path d="M3 7l9 6l9 -6"/>',
    ok: '<path d="M5 12l5 5l10 -10"/>',
    x: '<path d="M18 6l-12 12"/><path d="M6 6l12 12"/>',
    dl: '<path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2"/><path d="M7 11l5 5l5 -5"/><path d="M12 4v12"/>',
    lock: '<path d="M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2z"/><path d="M8 11v-4a4 4 0 1 1 8 0v4"/>',
  };
  function icon(k, cls){ const e = el('span', cls || 'tch-ic'); e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICONS[k] + '</svg>'; return e; }

  function render(name){
    const t = T(), L = lang();
    const info = lookup(name) || {};
    const esc = info.escuela || {};
    if(overlay) overlay.remove();
    overlay = el('div', 'stu-overlay');
    const card = el('div', 'stu-card tch-card'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'tch-title');
    overlay.appendChild(card);
    overlay.addEventListener('click', e => { if(e.target === overlay) close(); });

    const initials = name.split(' ').filter(w => /^[A-ZÁÉÍÓÚÑ]/.test(w));
    const head = el('div', 'tch-head');
    head.appendChild(el('div', 'tch-avatar', ((initials[0] || '?')[0] + (initials.length > 1 ? initials[initials.length - 1][0] : '')).toUpperCase()));
    const hb = el('div', 'tch-hbody');
    const h = el('h2', 'stu-title', name); h.id = 'tch-title'; hb.appendChild(h);
    const chips = el('div', 'tch-chips');
    if(esc.materia) chips.appendChild(el('span', 'tch-chip', expand(esc.materia)));
    if(esc.salon) chips.appendChild(el('span', 'tch-chip', t.room + ' ' + esc.salon));
    if(chips.children.length) hb.appendChild(chips);
    head.appendChild(hb);
    const closeX = el('button', 'tch-x'); closeX.type = 'button'; closeX.setAttribute('aria-label', t.close); closeX.title = t.close;
    closeX.appendChild(icon('x')); closeX.addEventListener('click', close); head.appendChild(closeX);
    card.appendChild(head);
    const msg = el('p', 'stu-msg'); msg.setAttribute('role', 'status');
    const ibtn = (ic, label, variant, href, ext) => {
      const b = el(href ? 'a' : 'button', 'tch-ib tch-ib-' + variant);
      if(href){ b.href = href; if(ext){ b.target = '_blank'; b.rel = 'noopener'; } } else b.type = 'button';
      b.setAttribute('aria-label', label); b.title = label; b.appendChild(icon(ic)); return b;
    };
    const copyBtn = txt => {
      const b = ibtn('copy', t.copy, 'copy');
      b.addEventListener('click', () => { if(navigator.clipboard) navigator.clipboard.writeText(txt).then(() => {
        msg.textContent = t.copied + ' ' + txt; b.classList.add('is-ok'); b.replaceChildren(icon('ok'));
        setTimeout(() => { b.classList.remove('is-ok'); b.replaceChildren(icon('copy')); }, 1400);
      }); });
      return b;
    };
    const row = (ic, label, value, actions, miss) => {
      const r = el('div', 'tch-row'); r.appendChild(icon(ic, 'tch-rowic'));
      const m = el('div', 'tch-rowm'); m.appendChild(el('div', 'tch-lbl', label)); m.appendChild(el('div', 'tch-val' + (miss ? ' tch-miss' : ''), value)); r.appendChild(m);
      if(actions){ const a = el('div', 'tch-acts'); a.append(...actions); r.appendChild(a); }
      return r;
    };

    // Contacto: solo íconos en los botones (el nombre sale al dejar el dedo o el mouse encima)
    const box = el('div', 'tch-contact');
    if(info.tel){
      const digits = info.tel.replace(/\D/g, '');
      box.appendChild(row('phone', t.phone, info.tel, [ibtn('call', t.call, 'call', 'tel:+1' + digits), ibtn('sms', t.sms, 'sms', 'sms:+1' + digits), ibtn('wa', t.wa, 'wa', 'https://wa.me/1' + digits, true), copyBtn(info.tel)]));
    } else box.appendChild(row('phone', t.phone, t.noPhone, null, true));
    if(info.empleado){
      const mail = `de${info.empleado}@miescuela.pr`;
      const r = row('mail', t.mail, mail, [ibtn('mail', t.write, 'call', 'mailto:' + mail), copyBtn(mail)]); r.querySelector('.tch-val').classList.add('tch-mail'); box.appendChild(r);
    } else box.appendChild(row('mail', t.mail, t.noMail, null, true));
    card.appendChild(box);

    // Ahora
    if(esc.periodos && esc.periodos.length){
      const cur = currentPeriod(esc.periodos);
      const now = el('p', 'tch-now');
      now.appendChild(el('span', 'tch-now-badge', t.now));
      now.appendChild(document.createTextNode(cur ? ` ${t.per} ${cur.p} (${cur.hora}): ${expand(cur.act)}` : ' ' + t.nowFree));
      card.appendChild(now);
    }

    // Grupos en los talleres
    const gs = groupsOf(name);
    if(gs.length){
      card.appendChild(el('h3', 'tch-h', t.groups));
      const ul = el('ul', 'tch-groups');
      gs.forEach(g => {
        const li = el('li'); const b = el('button', 'tch-group', null); b.type = 'button';
        b.appendChild(el('strong', null, g.title));
        const role = g.roles.map(r => r === 'hogar' ? t.homeroom : t.teaches + (g.materia ? ' (' + g.materia + ')' : '')).join(' · ');
        b.appendChild(el('span', 'tch-g-role', role));
        b.appendChild(el('span', 'tch-g-when', [g.cuando, g.salon].filter(Boolean).join(' · ')));
        b.appendChild(el('span', 'tch-g-next', g.next ? t.next + ': ' + fmtFechaLarga(g.next.year, g.next.month, g.next.day, L) : t.noNext));
        b.addEventListener('click', () => {
          backToDir = false; close();
          const sec = document.getElementById('grados'); if(sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          setTimeout(() => { if(typeof mostrarSalonPorId === 'function') mostrarSalonPorId(g.tabId, { scroll: true }); }, 300);
        });
        li.appendChild(b); ul.appendChild(li);
      });
      card.appendChild(ul);
    }

    // Horario de la escuela
    if(esc.periodos && esc.periodos.length){
      const det = el('details', 'tch-sched'); det.appendChild(el('summary', null, t.sched));
      const tb = el('table', 'stu-table'); const hr = el('tr'); [t.per, t.hour, t.act].forEach(x => hr.appendChild(el('th', null, x)));
      const th = el('thead'); th.appendChild(hr); tb.appendChild(th);
      const body = el('tbody'); const cur = currentPeriod(esc.periodos);
      esc.periodos.forEach(p => { const r = el('tr', cur === p ? 'tch-cur' : null); [String(p.p), p.hora || '—', expand(p.act)].forEach(x => r.appendChild(el('td', null, x))); body.appendChild(r); });
      tb.appendChild(body); det.appendChild(tb); card.appendChild(det);
    }

    card.appendChild(msg);
    if(info.tel || info.empleado){
      const bar = el('div', 'stu-actions');
      const v = el('button', 'stu-btn tch-save'); v.type = 'button'; v.appendChild(icon('dl')); v.appendChild(document.createTextNode(t.vcf));
      v.addEventListener('click', () => vcard(name, info)); bar.appendChild(v); card.appendChild(bar);
    }
    const priv = el('p', 'stu-priv tch-priv'); priv.appendChild(icon('lock')); priv.appendChild(document.createTextNode(t.priv)); card.appendChild(priv);
    document.body.appendChild(overlay);
    document.addEventListener('keydown', onKey);
    closeX.focus();
  }

  document.addEventListener('click', e => { const it = e.target.closest && e.target.closest('.pm-teacher'); if(it) openContact(pmItemText(it)); });
  document.addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('pm-teacher')){ e.preventDefault(); openContact(pmItemText(e.target)); } });
})();

/* ---------- 00i · Tarjeta del curso al tocar un grupo en el horario semanal ----------
   Toma los datos de la ficha del grupo (#tab-s-...): curso, día y hora, salón, estudiantes,
   maestro, materia, el próximo taller (fecha, hora y tema) y el avance (taller n de N). */
(function(){
  const TXT = {
    es: { next: 'Próximo taller', today: 'Hoy', none: 'Ya se dieron todos los talleres de este grupo.', last: 'Último taller',
          progress: (a, b) => `Taller ${a} de ${b}`, done: (a, b) => `${a} de ${b} talleres dados`,
          all: 'Ver todos los talleres', students: 'Ver estudiantes', close: 'Cerrar', unit: 'Unidad',
          labels: { fecha: 'Día y hora', salon: 'Salón del taller', estudiantes: 'Estudiantes', hogar: 'Maestro/a de salón hogar', materia: 'Materia en ese período', clase: 'Maestro/a que da la clase' } },
    en: { next: 'Next workshop', today: 'Today', none: 'All workshops for this group have been given.', last: 'Last workshop',
          progress: (a, b) => `Workshop ${a} of ${b}`, done: (a, b) => `${a} of ${b} workshops given`,
          all: 'See all workshops', students: 'See students', close: 'Close', unit: 'Unit',
          labels: { fecha: 'Day and time', salon: 'Workshop room', estudiantes: 'Students', hogar: 'Homeroom teacher', materia: 'Subject in that period', clase: 'Teacher of that class' } },
  };
  const lang = () => (typeof i18nGetLang === 'function' && i18nGetLang() === 'en') ? 'en' : 'es';
  function el(tag, cls, text){ const e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }

  function sessions(panel){
    return [...panel.querySelectorAll('.grade-table tbody tr')].map(r => {
      const fc = r.querySelector('.col-fecha');
      const f = fc ? parseFecha(fc.firstChild ? fc.firstChild.textContent : fc.textContent) : null;
      const hr = parseHoraRango(r.querySelector('.col-hora')?.textContent || '');
      const st = r.querySelector('.col-tema strong');
      const tema = st ? [...st.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() : '';
      const desc = r.querySelector('.col-tema .desc')?.textContent.trim() || '';
      return { num: r.querySelector('.col-num')?.textContent.trim(), f, hr, hora: r.querySelector('.col-hora')?.textContent.trim() || '',
               unidad: r.querySelector('.col-unidad')?.textContent.trim() || '', tema, desc };
    }).filter(s => s.f);
  }

  let overlay = null, lastFocus = null;
  function close(){ if(!overlay) return; overlay.remove(); overlay = null; document.removeEventListener('keydown', onKey); if(lastFocus && lastFocus.focus) lastFocus.focus(); }
  function onKey(e){ if(e.key === 'Escape') close(); }

  function open(tabId){
    const panel = document.getElementById(tabId); if(!panel) return;
    const L = lang(), t = TXT[L];
    lastFocus = document.activeElement;
    if(overlay) overlay.remove();
    overlay = el('div', 'stu-overlay');
    const card = el('div', 'stu-card crs-card'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true');
    overlay.appendChild(card);
    overlay.addEventListener('click', e => { if(e.target === overlay) close(); });

    const head = panel.querySelector('.panel-head');
    const band = el('div', 'crs-head');
    if(head) band.setAttribute('style', head.getAttribute('style') || '');
    band.appendChild(el('h2', 'crs-title', head?.querySelector('h3')?.textContent.trim() || tabId));
    const sub = head?.querySelector('p:not(.panel-meta)'); if(sub) band.appendChild(el('p', 'crs-course', sub.textContent.trim()));
    card.appendChild(band);

    // Datos de la ficha, con sus mismos iconos
    const auth = document.documentElement.classList.contains('is-auth') && typeof window.abrirListaEstudiantes === 'function';
    const meta = el('ul', 'crs-meta');
    panel.querySelectorAll('.panel-meta .pm-item').forEach((it, i) => {
      const li = el('li'); const svg = it.querySelector('svg'); if(svg) li.appendChild(svg.cloneNode(true));
      const tx = el('span', 'crs-meta-txt');
      const lbl = t.labels[pmItemKind(it)]; if(lbl) tx.appendChild(el('span', 'crs-meta-lbl', lbl));
      const val = el('span', 'crs-meta-val', pmItemText(it));
      tx.appendChild(val);
      if(it.classList.contains('pm-teacher')){
        val.classList.add('crs-teacher'); val.setAttribute('role', 'button'); val.tabIndex = 0;
        if(it.classList.contains('pm-nophone')){ val.classList.add('crs-nophone'); val.title = it.title; }
        const name = pmItemText(it);
        const go = () => { close(); window.abrirContactoMaestro(name); };
        val.addEventListener('click', go);
        val.addEventListener('keydown', e => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); go(); } });
      }
      li.appendChild(tx); meta.appendChild(li);
      if(auth && it.classList.contains('pm-students')){
        li.classList.add('crs-students'); li.setAttribute('role', 'button'); li.tabIndex = 0; li.title = t.students;
        const go = () => { close(); window.abrirListaEstudiantes(tabId); };
        li.addEventListener('click', go);
        li.addEventListener('keydown', e => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); go(); } });
      }
    });
    card.appendChild(meta);

    // Próximo taller
    const ss = sessions(panel);
    const now = new Date();
    const endOf = s => new Date(s.f.year, s.f.month, s.f.day, s.hr ? s.hr[1].h : 23, s.hr ? s.hr[1].min : 59);
    const cancelled = s => typeof CANCELLED_DAYS !== 'undefined' && CANCELLED_DAYS[`${s.f.year}-${pad2(s.f.month + 1)}-${pad2(s.f.day)}`];
    const nextIdx = ss.findIndex(s => endOf(s) >= now && !cancelled(s));
    const given = nextIdx === -1 ? ss.length : nextIdx;
    const box = el('div', 'crs-next');
    if(nextIdx !== -1){
      const s = ss[nextIdx];
      const isToday = s.f.year === now.getFullYear() && s.f.month === now.getMonth() && s.f.day === now.getDate();
      box.appendChild(el('div', 'crs-next-label', t.next + ' · ' + t.progress(nextIdx + 1, ss.length)));
      const when = el('div', 'crs-next-when');
      if(isToday) when.appendChild(el('span', 'crs-today', t.today));
      when.appendChild(el('span', null, fmtFechaLarga(s.f.year, s.f.month, s.f.day, L) + ' · ' + (s.hr ? fmtHora12(s.hr[0].h, s.hr[0].min, L) + ' – ' + fmtHora12(s.hr[1].h, s.hr[1].min, L) : s.hora)));
      box.appendChild(when);
      box.appendChild(el('div', 'crs-next-topic', (s.unidad ? s.unidad + ' · ' : '') + s.tema));
      if(s.desc) box.appendChild(el('div', 'crs-next-desc', s.desc));
    } else {
      box.appendChild(el('div', 'crs-next-label', t.last));
      box.appendChild(el('div', 'crs-next-desc', t.none));
    }
    card.appendChild(box);

    // Avance
    const prog = el('div', 'crs-progress');
    const bar = el('div', 'crs-bar'); const fill = el('span'); fill.style.width = (ss.length ? Math.round(given / ss.length * 100) : 0) + '%';
    bar.appendChild(fill); prog.appendChild(bar); prog.appendChild(el('span', 'crs-progress-txt', t.done(given, ss.length)));
    card.appendChild(prog);

    const actions = el('div', 'stu-actions');
    const all = el('button', 'stu-btn', t.all); all.type = 'button';
    all.addEventListener('click', () => {
      close();
      const g = document.getElementById('grados'); if(g) g.scrollIntoView({behavior: 'smooth', block: 'start'});
      setTimeout(() => { if(typeof mostrarSalonPorId === 'function') mostrarSalonPorId(tabId, {scroll: true}); }, 300);
    });
    actions.appendChild(all);
    if(auth && panel.querySelector('.pm-students')){
      const b = el('button', 'stu-btn stu-btn-alt', t.students); b.type = 'button';
      b.addEventListener('click', () => { close(); window.abrirListaEstudiantes(tabId); });
      actions.appendChild(b);
    }
    const cl = el('button', 'stu-btn stu-btn-alt', t.close); cl.type = 'button'; cl.addEventListener('click', close);
    actions.appendChild(cl);
    card.appendChild(actions);

    document.body.appendChild(overlay);
    document.addEventListener('keydown', onKey);
    cl.focus();
  }

  const tabOf = cell => {
    const chip = cell.querySelector('.wk-rot-chip'); if(!chip) return null;
    const c = [...chip.classList].find(x => x.startsWith('c-s-'));
    return c ? 'tab-s-' + c.slice(4) : null;
  };
  function mark(){
    document.querySelectorAll('.weekly-table .wk-rotation').forEach(cell => {
      if(cell.dataset.crs) return;
      const id = tabOf(cell); if(!id || !document.getElementById(id)) return;
      cell.dataset.crs = id; cell.classList.add('crs-link'); cell.tabIndex = 0; cell.setAttribute('role', 'button');
    });
  }
  document.addEventListener('click', e => { const c = e.target.closest && e.target.closest('.wk-rotation.crs-link'); if(c) open(c.dataset.crs); });
  document.addEventListener('keydown', e => {
    if((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('crs-link')){ e.preventDefault(); open(e.target.dataset.crs); }
  });
  mark();
})();

/* ---------- 00b · Idioma ES / EN ---------- */
(function(){
  const btn = document.getElementById('lang-toggle');
  if(!btn || typeof i18nSetLang !== 'function') return;
  btn.addEventListener('click', ()=>{
    i18nSetLang(i18nGetLang() === 'en' ? 'es' : 'en');
    window.I18N_RERENDER_HOOKS.forEach(fn=>fn());
  });
})();

document.querySelectorAll('.tabs-group').forEach(group=>{
  const groupName = group.dataset.group;
  const panelsContainer = document.querySelector(`[data-panels="${groupName}"]`);
  const buttons = group.querySelectorAll('.grade-tab');
  const panels = panelsContainer.querySelectorAll('.tab-panel');
  buttons.forEach((btn, i)=>{
    btn.addEventListener('click', ()=>{
      buttons.forEach(b=>b.classList.remove('active'));
      panels.forEach(p=>p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
      history.replaceState(null, '', '#' + btn.dataset.tab);
    });
  });
  if(buttons.length){ buttons[0].classList.add('active'); }
  if(panels.length){ panels[0].classList.add('active'); }
});

/* ---------- 01b · Horario semanal: abrir en la semana del ciclo (A-D) en curso ----------
   Se deduce de los datos: se miran los talleres de la semana actual (lunes a viernes) y se
   ve en qué tabla semanal está cada grupo; gana la semana con más talleres (así una
   reposición en viernes no confunde). Si esta semana no hay talleres (vacaciones), se usa
   la próxima semana que tenga. */
(function(){
  const group = document.querySelector('.tabs-group[data-group="horario"]');
  if(!group) return;
  const weekOf = {};   // 'tab-s-6-2' -> 'tab-week-a'
  document.querySelectorAll('[id^="tab-week-"] .wk-rot-chip').forEach(ch => {
    const c = [...ch.classList].find(x => x.startsWith('c-s-'));
    if(c) weekOf['tab-s-' + c.slice(4)] = ch.closest('[id^="tab-week-"]').id;
  });
  const byWeek = {};   // lunes (yyyy-mm-dd) -> { 'tab-week-a': n, ... }
  document.querySelectorAll('.tab-panel[id^="tab-s-"]').forEach(p => {
    const w = weekOf[p.id]; if(!w) return;
    p.querySelectorAll('.grade-table .col-fecha').forEach(td => {
      const f = parseFecha(td.firstChild ? td.firstChild.textContent : td.textContent); if(!f) return;
      const d = new Date(f.year, f.month, f.day); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      const k = dayKey(d); (byWeek[k] = byWeek[k] || {})[w] = (byWeek[k][w] || 0) + 1;
    });
  });
  const now = new Date(); const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate()); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const key = Object.keys(byWeek).sort().find(k => k >= dayKey(mon));
  if(!key) return;
  const counts = byWeek[key];
  const current = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  const btn = group.querySelector(`.grade-tab[data-tab="${current}"]`);
  if(!btn) return;
  btn.classList.add('is-current');
  const hash = location.hash.slice(1);
  if(hash.startsWith('tab-week-') && document.getElementById(hash)) return;   // un enlace directo a otra semana manda
  group.querySelectorAll('.grade-tab').forEach(b => b.classList.toggle('active', b === btn));
  document.querySelectorAll('[data-panels="horario"] > .tab-panel').forEach(p => p.classList.toggle('active', p.id === current));
})();

/* ---------- 01c · Horario semanal: resaltar el taller que se está dando ahora ----------
   Sale de los datos de cada grupo (fecha y hora de cada sesión): si hoy hay una sesión cuya
   hora incluye este momento, se resalta la celda de ese grupo en la columna del día de hoy.
   Los días cancelados no se resaltan. Se revisa cada 30 segundos. */
(function(){
  const tables = document.querySelectorAll('[id^="tab-week-"] .weekly-table');
  if(!tables.length) return;
  const sesiones = [];   // { grupo: 'ee-r1-kinder', key: 'yyyy-mm-dd', ini: min, fin: min }
  document.querySelectorAll('.tab-panel[id^="tab-s-"]').forEach(p => {
    const grupo = p.id.slice(6);
    p.querySelectorAll('.grade-table tbody tr').forEach(r => {
      const fc = r.querySelector('.col-fecha');
      const f = fc && parseFecha(fc.firstChild ? fc.firstChild.textContent : fc.textContent);
      const hr = parseHoraRango(r.querySelector('.col-hora')?.textContent || '');
      if(!f || !hr) return;
      sesiones.push({ grupo, key: dayKey(new Date(f.year, f.month, f.day)), ini: hr[0].h*60 + hr[0].min, fin: hr[1].h*60 + hr[1].min });
    });
  });
  function badgeText(){ return (window.i18nGetLang && i18nGetLang() === 'en') ? 'Now' : 'Ahora'; }
  function update(){
    document.querySelectorAll('.wk-rotation.is-now').forEach(c => { c.classList.remove('is-now'); c.querySelector('.wk-now-badge')?.remove(); });
    const now = new Date(); const key = dayKey(now); const wd = now.getDay();
    if(wd < 1 || wd > 5 || CANCELLED_DAYS[key]) return;
    const m = now.getHours()*60 + now.getMinutes();
    const ahora = sesiones.filter(s => s.key === key && m >= s.ini && m < s.fin).map(s => s.grupo);
    if(!ahora.length) return;
    tables.forEach(t => t.querySelectorAll('tbody tr').forEach(tr => {
      const cell = [...tr.children].filter(td => !td.classList.contains('wk-slotlabel'))[wd - 1];
      if(!cell || !cell.classList.contains('wk-rotation')) return;
      if(!ahora.some(g => cell.querySelector('.wk-rot-chip.c-s-' + g))) return;
      cell.classList.add('is-now');
      const b = document.createElement('span'); b.className = 'wk-now-badge'; b.textContent = badgeText();
      cell.prepend(b);
    }));
  }
  update();
  setInterval(update, 30000);
  document.addEventListener('visibilitychange', () => { if(!document.hidden) update(); });
  window.I18N_RERENDER_HOOKS.push(() => document.querySelectorAll('.wk-now-badge').forEach(b => { b.textContent = badgeText(); }));
})();

function activarTab(tabId, grupo){
  const group = document.querySelector(`.tabs-group[data-group="${grupo}"]`);
  const panelsContainer = document.querySelector(`[data-panels="${grupo}"]`);
  if(!group || !panelsContainer) return;
  group.querySelectorAll('.grade-tab').forEach(b=>b.classList.toggle('active', b.dataset.tab===tabId));
  panelsContainer.querySelectorAll('.tab-panel').forEach(p=>p.classList.toggle('active', p.id===tabId));
  const target = document.getElementById(tabId);
  if(target){ target.scrollIntoView({behavior:'smooth', block:'start'}); }
  history.replaceState(null, '', '#' + tabId);
}

/* ---------- 02 · Abrir el grado/grupo correcto si la URL trae #tab-XX ---------- */
(function(){
  function activarDesdeHash(smooth){
    const id = location.hash.slice(1);
    if(!id) return;
    const btn = document.querySelector(`.grade-tab[data-tab="${id}"]`);
    if(btn){
      const grupo = btn.closest('.tabs-group')?.dataset.group;
      if(!grupo) return;
      activarTab(id, grupo);
      if(!smooth){
        const target = document.getElementById(id);
        if(target){ target.scrollIntoView({behavior:'auto', block:'start'}); }
      }
      return;
    }
    if(typeof SEARCH_INDEX !== 'undefined' && SEARCH_INDEX.some(e=>e.tabId===id)){
      mostrarSalonPorId(id, {scroll:true});
      if(!smooth){
        const target = document.getElementById(id);
        if(target){ target.scrollIntoView({behavior:'auto', block:'start'}); }
      }
    }
  }
  activarDesdeHash(false);
  window.addEventListener('hashchange', ()=> activarDesdeHash(true));
})();

/* ---------- 04 · Selectores de Grupo / Maestro / Grado-Salón en "Talleres por grado" ---------- */
function poblarGrupoSelect(){
  const lang = typeof i18nGetLang === 'function' ? i18nGetLang() : 'es';
  const sel = document.getElementById('gf-grupo');
  if(!sel) return;
  const prev = sel.value;
  const t = key => (typeof I18N_UI !== 'undefined' ? I18N_UI[lang][key] : key);
  const opciones = [
    ['', t('grados.todos-grupos')],
    ['elemental', t('grados.grupo-elemental')],
    ['intermedia', t('grados.grupo-intermedia')],
    ['ee', t('grados.grupo-ee')],
  ];
  sel.innerHTML = opciones.map(([v,l])=>`<option value="${v}">${l}</option>`).join('');
  sel.value = prev;
}

function poblarMaestroYSalon(grupoFiltro){
  const lang = typeof i18nGetLang === 'function' ? i18nGetLang() : 'es';
  const t = s => (lang === 'en' && typeof i18nTranslateText === 'function') ? i18nTranslateText(s) : s;
  const selMaestro = document.getElementById('gf-maestro');
  const selClase = document.getElementById('gf-clase');
  const selSalon = document.getElementById('gf-salon');
  if(!selMaestro || !selSalon || typeof SEARCH_INDEX === 'undefined') return;
  const prevMaestro = selMaestro.value;
  const prevClase = selClase ? selClase.value : '';
  const prevSalon = selSalon.value;
  const items = SEARCH_INDEX.filter(e => !grupoFiltro || e.group === grupoFiltro);
  const todosMaestros = typeof I18N_UI !== 'undefined' ? I18N_UI[lang]['grados.todos-maestros'] : 'Todos los maestros/as de salón hogar';
  const todosClases = typeof I18N_UI !== 'undefined' ? I18N_UI[lang]['grados.todos-clases'] : 'Todos los maestros/as que dan la clase';
  const porConfirmar = typeof I18N_UI !== 'undefined' ? I18N_UI[lang]['grados.pendiente-confirmar'] : 'Por confirmar';
  const todosSalones = typeof I18N_UI !== 'undefined' ? I18N_UI[lang]['grados.todos-salones'] : 'Todos los salones';

  const maestroItems = items.slice().sort((a,b)=> String(a.labels[2]).localeCompare(String(b.labels[2]), 'es'));
  selMaestro.innerHTML = `<option value="">${todosMaestros}</option>` + maestroItems.map(e=>{
    const nombre = e.labels[2];
    const label = nombre === 'Vacante' ? `Vacante — ${t(e.title)}` : nombre;
    return `<option value="${e.tabId}">${label}</option>`;
  }).join('');

  if(selClase){
    const claseItems = items.slice().sort((a,b)=> String(a.claseReal || porConfirmar).localeCompare(String(b.claseReal || porConfirmar), 'es'));
    selClase.innerHTML = `<option value="">${todosClases}</option>` + claseItems.map(e=>{
      const nombre = e.claseReal;
      const label = !nombre ? `${porConfirmar} — ${t(e.title)}` : (nombre === 'Vacante' ? `Vacante — ${t(e.title)}` : nombre);
      return `<option value="${e.tabId}">${label}</option>`;
    }).join('');
  }

  selSalon.innerHTML = `<option value="">${todosSalones}</option>` + items.map(e=>
    `<option value="${e.tabId}">${t(e.title)}</option>`
  ).join('');

  selMaestro.value = items.some(e=>e.tabId===prevMaestro) ? prevMaestro : '';
  if(selClase) selClase.value = items.some(e=>e.tabId===prevClase) ? prevClase : '';
  selSalon.value = items.some(e=>e.tabId===prevSalon) ? prevSalon : '';
}

function mostrarSalonPorId(tabId, opts){
  opts = opts || {};
  if(typeof SEARCH_INDEX === 'undefined') return;
  const entry = SEARCH_INDEX.find(e=>e.tabId===tabId);
  const panelsContainer = document.querySelector('[data-panels="grados-todos"]');
  const placeholder = document.getElementById('gf-placeholder');
  if(!entry || !panelsContainer) return;

  const selGrupo = document.getElementById('gf-grupo');
  const selMaestro = document.getElementById('gf-maestro');
  const selClase = document.getElementById('gf-clase');
  const selSalon = document.getElementById('gf-salon');
  if(selGrupo) selGrupo.value = entry.group;
  poblarMaestroYSalon(entry.group);
  if(selMaestro) selMaestro.value = tabId;
  if(selClase) selClase.value = tabId;
  if(selSalon) selSalon.value = tabId;

  panelsContainer.querySelectorAll('.tab-panel').forEach(p=>p.classList.toggle('active', p.id===tabId));
  if(placeholder) placeholder.hidden = true;

  if(opts.scroll){
    const target = document.getElementById(tabId);
    if(target){ target.scrollIntoView({behavior:'smooth', block:'start'}); }
  }
  history.replaceState(null, '', '#' + tabId);
}

function limpiarFiltrosGrados(){
  const selGrupo = document.getElementById('gf-grupo');
  const selMaestro = document.getElementById('gf-maestro');
  const selClase = document.getElementById('gf-clase');
  const selSalon = document.getElementById('gf-salon');
  const panelsContainer = document.querySelector('[data-panels="grados-todos"]');
  const placeholder = document.getElementById('gf-placeholder');
  if(selGrupo) selGrupo.value = '';
  poblarMaestroYSalon('');
  if(selMaestro) selMaestro.value = '';
  if(selClase) selClase.value = '';
  if(selSalon) selSalon.value = '';
  if(panelsContainer) panelsContainer.querySelectorAll('.tab-panel').forEach(p=>p.classList.remove('active'));
  if(placeholder) placeholder.hidden = false;
  history.replaceState(null, '', location.pathname + location.search);
}

(function(){
  const selGrupo = document.getElementById('gf-grupo');
  const selMaestro = document.getElementById('gf-maestro');
  const selClase = document.getElementById('gf-clase');
  const selSalon = document.getElementById('gf-salon');
  const btnClear = document.getElementById('gf-clear');
  if(!selGrupo || !selMaestro || !selSalon) return;

  poblarGrupoSelect();
  poblarMaestroYSalon(selGrupo.value);

  selGrupo.addEventListener('change', ()=>{
    poblarMaestroYSalon(selGrupo.value);
    const panelsContainer = document.querySelector('[data-panels="grados-todos"]');
    const activo = panelsContainer?.querySelector('.tab-panel.active');
    if(activo && selGrupo.value){
      const entry = SEARCH_INDEX.find(e=>e.tabId===activo.id);
      if(entry && entry.group !== selGrupo.value){
        activo.classList.remove('active');
        const placeholder = document.getElementById('gf-placeholder');
        if(placeholder) placeholder.hidden = false;
        selMaestro.value = '';
        if(selClase) selClase.value = '';
        selSalon.value = '';
        history.replaceState(null, '', location.pathname + location.search);
      }
    }
  });
  selMaestro.addEventListener('change', ()=>{ if(selMaestro.value) mostrarSalonPorId(selMaestro.value, {scroll:false}); });
  if(selClase) selClase.addEventListener('change', ()=>{ if(selClase.value) mostrarSalonPorId(selClase.value, {scroll:false}); });
  selSalon.addEventListener('change', ()=>{ if(selSalon.value) mostrarSalonPorId(selSalon.value, {scroll:false}); });
  if(btnClear) btnClear.addEventListener('click', limpiarFiltrosGrados);

  window.I18N_RERENDER_HOOKS.push(()=>{
    const grupoActual = selGrupo.value;
    poblarGrupoSelect();
    selGrupo.value = grupoActual;
    poblarMaestroYSalon(grupoActual);
    const panelsContainer = document.querySelector('[data-panels="grados-todos"]');
    const activo = panelsContainer?.querySelector('.tab-panel.active');
    if(activo){ selMaestro.value = activo.id; if(selClase) selClase.value = activo.id; selSalon.value = activo.id; }
  });
})();

/* ---------- 04b · Saltar al salón desde la leyenda del almanaque ---------- */
(function(){
  document.querySelectorAll('.legend .lg-item').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      document.getElementById('grados').scrollIntoView({behavior:'smooth', block:'start'});
      setTimeout(()=>mostrarSalonPorId(btn.dataset.tab, {scroll:true}), 300);
    });
  });
})();

/* ---------- 05 · Abrir detalles del almanaque al imprimir ---------- */
(function(){
  let closedBeforePrint = [];
  window.addEventListener('beforeprint', ()=>{
    closedBeforePrint = [...document.querySelectorAll('.month-detail:not([open])')];
    closedBeforePrint.forEach(d=> d.open = true);
  });
  window.addEventListener('afterprint', ()=>{
    closedBeforePrint.forEach(d=> d.open = false);
    closedBeforePrint = [];
  });
})();
