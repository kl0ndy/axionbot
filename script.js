(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pad = (n) => String(n).padStart(2, '0');
  const now = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const rub = (n) => Math.round(n).toLocaleString('ru-RU').replace(/,/g, ' ') + ' ₽';
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- theme ---------- */
  const root = document.documentElement;
  const themeBtn = $('#themeToggle');
  const metaTheme = $('meta[name="theme-color"]');
  const applyTheme = (t) => {
    root.setAttribute('data-theme', t);
    themeBtn.setAttribute('aria-label', t === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
    if (metaTheme) metaTheme.setAttribute('content', t === 'dark' ? '#040611' : '#F6F9FC');
  };
  applyTheme(root.getAttribute('data-theme') || 'dark');
  themeBtn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('axiumbot-theme', next); } catch (e) { /* storage unavailable */ }
  });

  /* ---------- navbar: sliding pill + scroll spy ---------- */
  const nav = $('#nav');
  const links = $$('.nav-links a');
  const pill = $('.nav-pill');
  let activeLink = null;
  const movePill = (el) => {
    if (!el || window.innerWidth <= 960) { pill.style.opacity = 0; return; }
    pill.style.opacity = 1;
    pill.style.width = el.offsetWidth + 'px';
    pill.style.transform = `translateX(${el.offsetLeft}px)`;
  };
  const setActive = (el) => {
    activeLink = el;
    links.forEach((l) => l.classList.toggle('active', l === el));
    movePill(el);
  };
  links.forEach((l) => {
    l.addEventListener('mouseenter', () => movePill(l));
    l.addEventListener('click', () => nav.classList.remove('menu-open'));
  });
  $('.nav-links').addEventListener('mouseleave', () => movePill(activeLink));
  window.addEventListener('resize', () => movePill(activeLink));

  const sections = links.map((l) => $(l.getAttribute('href'))).filter(Boolean);
  const spy = () => {
    const y = window.scrollY + window.innerHeight * 0.35;
    let current = null;
    sections.forEach((s, i) => { if (s.offsetTop <= y) current = links[i]; });
    if (current !== activeLink) setActive(current);
    nav.classList.toggle('scrolled', window.scrollY > 10);
  };
  window.addEventListener('scroll', spy, { passive: true });
  spy();

  $('#menuBtn').addEventListener('click', () => {
    const open = nav.classList.toggle('menu-open');
    $('#menuBtn').setAttribute('aria-expanded', String(open));
  });

  /* ---------- spotlight border ---------- */
  document.addEventListener('pointermove', (e) => {
    $$('.spot').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (e.clientX < r.left - 200 || e.clientX > r.right + 200 || e.clientY < r.top - 200 || e.clientY > r.bottom + 200) return;
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  }, { passive: true });

  /* ---------- reveal ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  /* ---------- live stream ---------- */
  const feed = $('#feed');
  const people = [
    ['Алина К.', 'VIP-зал на 19:00, 3 часа', 'ok', 'Бронь'],
    ['Дмитрий', 'Сколько стоит ночной пакет?', 'ai', 'ИИ ответил'],
    ['Мария С.', 'Запись на маникюр, сб 12:30', 'ok', 'Бронь'],
    ['Игорь П.', 'Есть свободные места сейчас?', 'ai', 'ИИ ответил'],
    ['Студия Лофт', 'Аренда зала, пт 18:00–21:00', 'new', 'Заявка'],
    ['Кирилл', 'PS5-комната на 4 человек', 'ok', 'Бронь'],
    ['Елена В.', 'Можно ли перенести визит?', 'ai', 'ИИ ответил'],
    ['Артём', 'Хочу абонемент на месяц', 'new', 'Заявка'],
    ['Ольга Н.', 'Какой у вас адрес?', 'ai', 'ИИ ответил'],
    ['Тимур', 'Стрижка + борода, вс 15:00', 'ok', 'Бронь'],
  ];
  const avGrads = ['linear-gradient(135deg,#4F46E5,#8B5CF6)', 'linear-gradient(135deg,#3B82F6,#38BDF8)', 'linear-gradient(135deg,#8B5CF6,#3B82F6)', 'linear-gradient(135deg,#10B981,#38BDF8)'];
  let feedIdx = 0;
  const pushFeed = () => {
    const [name, text, kind, label] = people[feedIdx % people.length];
    const li = document.createElement('li');
    li.innerHTML = `
      <div class="av" style="background:${avGrads[feedIdx % avGrads.length]}" aria-hidden="true">${name[0]}</div>
      <div class="txt"><b>${name}</b><span>${text}</span></div>
      <div class="meta"><span class="chip-s ${kind}">${label}</span><time>${now()}</time></div>`;
    feed.prepend(li);
    while (feed.children.length > 6) feed.lastElementChild.remove();
    feedIdx++;
  };
  for (let i = 0; i < 5; i++) pushFeed();

  const statLeads = $('#statLeads');
  const statReply = $('#statReply');
  let leads = 147;
  const spark = $('#spark');
  const bars = Array.from({ length: 28 }, () => { const i = document.createElement('i'); spark.appendChild(i); return i; });
  const drawSpark = () => bars.forEach((b) => { b.style.height = (18 + Math.random() * 82) + '%'; });
  drawSpark();

  if (!reduceMotion) {
    setInterval(() => {
      pushFeed();
      leads += 1;
      statLeads.textContent = leads;
      statReply.textContent = (0.6 + Math.random() * 0.35).toFixed(1) + ' с';
      drawSpark();
    }, 2800);
  }

  /* ---------- Telegram sandbox ---------- */
  const chat = $('#tgBody');
  const form = $('#tgForm');
  const input = $('#tgInput');
  const sendBtn = $('#tgSend');
  const status = $('#tgStatus');
  const botName = $('#tgName');
  const companyInput = $('#company');
  const kbInput = $('#kb');
  const kbNote = $('#kbNote');

  let kb = { company: '', lines: [] };
  let awaitingBooking = false;
  let busy = false;

  const loadKB = () => {
    kb.company = companyInput.value.trim() || 'Ваша компания';
    kb.lines = kbInput.value.split('\n').map((l) => l.trim()).filter(Boolean);
    botName.textContent = kb.company;
  };

  const scrollDown = () => { chat.scrollTop = chat.scrollHeight; };

  const addMsg = (text, who) => {
    const el = document.createElement('div');
    el.className = `msg ${who}`;
    const safe = esc(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    el.innerHTML = `${safe}<span class="stamp">${now()}${who === 'out' ? '<span class="checks" aria-label="Прочитано">✓✓</span>' : ''}</span>`;
    chat.appendChild(el);
    scrollDown();
  };

  const findLines = (...keys) => kb.lines.filter((l) => keys.some((k) => l.toLowerCase().includes(k)));
  const priceLines = () => kb.lines.filter((l) => /₽|руб|\d+\s?р\b/i.test(l));
  const clean = (l) => l.replace(/^[-•*]\s*/, '');

  const reply = (raw) => {
    const q = raw.toLowerCase();
    const has = (...ks) => ks.some((k) => q.includes(k));

    if (awaitingBooking && /\d/.test(q)) {
      awaitingBooking = false;
      const rule = findLines('предоплат', 'бронь', 'бронир')[0];
      return `Отлично, записал: **${raw}**.\n\nЗаявка №${Math.floor(1000 + Math.random() * 9000)} передана администратору ${kb.company}.${rule ? `\n\nНапоминаю: ${clean(rule)}` : ''}\n\nЕсли планы изменятся — просто напишите сюда.`;
    }
    if (has('привет', 'здравств', 'добрый', 'хай', 'hello')) {
      return `Здравствуйте! Я ИИ-администратор **${kb.company}**. Подскажу цены, режим работы и сразу оформлю бронь. Чем помочь?`;
    }
    if (has('брон', 'запис', 'забронир', 'свободн', 'места', 'хочу прийти')) {
      awaitingBooking = true;
      return 'С удовольствием забронирую! Напишите, пожалуйста, **дату, время и количество человек** — например: «завтра в 19:00, 2 человека».';
    }
    if (has('работа', 'часы', 'открыт', 'режим', 'круглосуточ', 'до скольки', 'график')) {
      const h = findLines('час', 'работ', 'круглосуточ', 'график')[0];
      if (h) return `${clean(h)}.`;
    }
    if (has('цен', 'стоим', 'сколько', 'тариф', 'прайс', 'почём', 'почем', 'час')) {
      const p = priceLines();
      if (p.length) return `Актуальные цены в ${kb.company}:\n\n${p.map((l) => '• ' + clean(l)).join('\n')}\n\nОформить бронь?`;
    }
    if (has('адрес', 'где ', 'где вы', 'находит', 'добрат', 'доехать')) {
      const a = findLines('адрес', 'ул.', 'улиц', 'проспект', 'метро')[0];
      if (a) return `${clean(a)}\n\nЖдём вас! Могу сразу забронировать место.`;
    }
    if (has('работа', 'открыт', 'режим', 'круглосуточ', 'до скольки', 'график')) {
      const h = findLines('час', 'работ', 'круглосуточ', 'график')[0];
      if (h) return `${clean(h)}.`;
    }
    if (has('отмен', 'перенес', 'перенос', 'вернуть')) {
      const c = findLines('отмен', 'перенос', 'возврат')[0];
      if (c) return `${clean(c)}.\n\nНужно перенести или отменить существующую бронь?`;
    }
    if (has('скидк', 'акци', 'промо', 'бонус', 'день рожд')) {
      const s = findLines('акци', 'скидк', 'бонус', 'промо');
      if (s.length) return `Сейчас действуют:\n\n${s.map((l) => '• ' + clean(l)).join('\n')}`;
    }
    if (has('спасибо', 'благодар')) return 'Всегда рад помочь! Если появятся вопросы — пишите в любое время, я на связи 24/7.';

    const words = q.split(/[^a-zа-яё0-9]+/i).filter((w) => w.length > 3).map((w) => w.slice(0, Math.max(4, w.length - 2)));
    const scored = kb.lines
      .map((l) => ({ l, s: words.reduce((acc, w) => acc + (l.toLowerCase().includes(w) ? 1 : 0), 0) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 3);
    if (scored.length) return `Вот что нашёл в базе знаний:\n\n${scored.map((x) => '• ' + clean(x.l)).join('\n')}`;

    return `Хороший вопрос! Точного ответа в моей базе знаний пока нет — я уже передал его администратору ${kb.company}. Оставьте номер телефона, и вам перезвонят в течение 10 минут.`;
  };

  const botRespond = (text) => {
    busy = true;
    sendBtn.disabled = true;
    status.textContent = 'печатает…';
    const typing = document.createElement('div');
    typing.className = 'typing-bubble';
    typing.setAttribute('aria-label', 'Бот печатает');
    typing.innerHTML = '<i></i><i></i><i></i>';
    chat.appendChild(typing);
    scrollDown();
    const answer = reply(text);
    setTimeout(() => {
      typing.remove();
      addMsg(answer, 'in');
      status.textContent = 'в сети';
      busy = false;
      sendBtn.disabled = !input.value.trim();
    }, reduceMotion ? 100 : 650 + Math.min(answer.length * 4, 900));
  };

  const send = (text) => {
    const t = text.trim();
    if (!t || busy) return;
    addMsg(t, 'out');
    input.value = '';
    sendBtn.disabled = true;
    botRespond(t);
  };

  const resetChat = () => {
    chat.innerHTML = '<div class="tg-date">Сегодня</div>';
    awaitingBooking = false;
    addMsg(`Здравствуйте! Я ИИ-администратор **${kb.company}** — отвечаю мгновенно и круглосуточно. Спросите про цены, адрес или сразу забронируйте время.`, 'in');
  };

  form.addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
  input.addEventListener('input', () => { sendBtn.disabled = busy || !input.value.trim(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.nativeEvent?.isComposing || e.isComposing || e.keyCode === 229)) e.preventDefault();
  });
  $$('.tg-chip').forEach((c) => c.addEventListener('click', () => send(c.dataset.q)));

  $('#kbUpdate').addEventListener('click', () => {
    loadKB();
    resetChat();
    kbNote.classList.add('ok');
    kbNote.textContent = `✓ Знания обновлены • ${kb.lines.length} строк`;
    setTimeout(() => { kbNote.classList.remove('ok'); kbNote.textContent = 'Бот учится на вашем тексте мгновенно'; }, 3200);
  });

  loadKB();
  resetChat();

  /* ---------- ROI calculator ---------- */
  const rInq = $('#rInq');
  const rCheck = $('#rCheck');
  const LOST = 0.32, RECOVER = 0.85, CONV = 0.45, PLAN = 990;
  let shown = 0, raf = 0;
  const animateTo = (target) => {
    cancelAnimationFrame(raf);
    const from = shown, start = performance.now(), dur = reduceMotion ? 1 : 500;
    const tick = (t) => {
      const k = Math.min(1, (t - start) / dur);
      shown = from + (target - from) * (1 - Math.pow(1 - k, 3));
      $('#roiBig').textContent = rub(shown);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };
  const fill = (r) => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min)) * 100 + '%');
  const calc = () => {
    const d = +rInq.value, c = +rCheck.value;
    fill(rInq); fill(rCheck);
    $('#oInq').textContent = d;
    $('#oCheck').textContent = rub(c);
    const monthly = d * 30;
    const lost = monthly * LOST;
    const saved = lost * RECOVER * CONV * c;
    $('#rLost').textContent = Math.round(lost) + ' / мес';
    $('#rClients').textContent = '+' + Math.round(lost * RECOVER * CONV);
    $('#rYear').textContent = rub(saved * 12);
    $('#rRoi').textContent = '×' + Math.max(1, Math.round(saved / PLAN));
    animateTo(saved);
  };
  [rInq, rCheck].forEach((r) => r.addEventListener('input', calc));
  calc();

  /* ---------- FAQ ---------- */
  $$('.faq-item').forEach((item) => {
    const btn = $('.faq-q', item);
    btn.addEventListener('click', () => {
      const open = !item.classList.contains('open');
      $$('.faq-item.open').forEach((o) => { o.classList.remove('open'); $('.faq-q', o).setAttribute('aria-expanded', 'false'); });
      item.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  /* ---------- order modal ---------- */
  const modal = $('#orderModal');
  const orderForm = $('#orderForm');
  const uInput = $('#oUser');
  const tInput = $('#oToken');
  const err = $('#oErr');
  let lastFocus = null;

  const openModal = (plan) => {
    lastFocus = document.activeElement;
    $('#modalPlan').textContent = plan || 'Pro • 990 ₽ / мес';
    modal.classList.remove('done');
    orderForm.reset();
    err.textContent = '';
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => uInput.focus(), 60);
  };
  const closeModal = () => {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  };
  $$('[data-order]').forEach((b) => b.addEventListener('click', () => openModal(b.dataset.order)));
  $$('[data-close]').forEach((b) => b.addEventListener('click', closeModal));
  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('open')) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'Tab') {
      const f = $$('button, input, a[href]', modal).filter((el) => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  orderForm.addEventListener('submit', (e) => {
    e.preventDefault();
    let u = uInput.value.trim();
    if (u && !u.startsWith('@')) u = '@' + u;
    if (!/^@[A-Za-z0-9_]{5,32}$/.test(u)) { err.textContent = 'Укажите корректный @username (5–32 символа: латиница, цифры, _).'; uInput.focus(); return; }
    const token = tInput.value.trim();
    if (token && !/^\d{6,12}:[A-Za-z0-9_-]{30,50}$/.test(token)) { err.textContent = 'Токен выглядит некорректно. Формат: 123456789:AA… — или оставьте поле пустым.'; tInput.focus(); return; }
    err.textContent = '';
    const plan = $('#modalPlan').textContent;
    const msg = `Здравствуйте! Хочу подключить AXIUMBOT.\nТариф: ${plan}\nКонтакт: ${u}\nТокен BotFather: ${token ? 'готов, передам при настройке' : 'нет, нужна помощь'}`;
    $('#successText').textContent = `Заявка на тариф «${plan}» сформирована для ${u}. Отправьте её в поддержку — менеджер подключит бота в течение 15 минут.`;
    $('#successLink').href = 'https://t.me/kl0ndy?text=' + encodeURIComponent(msg);
    modal.classList.add('done');
    setTimeout(() => $('#successLink').focus(), 60);
  });

  $('#year').textContent = new Date().getFullYear();
})();
