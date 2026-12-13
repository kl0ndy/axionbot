(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pad = (n) => String(n).padStart(2, '0');
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const now = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const rub = (n) => Math.round(n).toLocaleString('ru-RU').replace(/,/g, ' ') + ' ₽';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, [one, few, many]) => {
    const a = Math.abs(n) % 100, b = a % 10;
    return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many;
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const root = document.documentElement;

  /* ================= font fallback (Google Fonts can be blocked in RU) ================= */
  if (document.fonts) {
    setTimeout(() => {
      const loaded = [...document.fonts].some((f) => f.family.replace(/["']/g, '') === 'Unbounded' && f.status === 'loaded');
      if (loaded) return;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://fonts.bunny.net/css?family=unbounded:600,700|manrope:400,500,600,700,800&display=swap';
      document.head.appendChild(link);
    }, 2500);
  }

  /* ================= theme ================= */
  const themeBtn = $('#themeToggle');
  const metaTheme = $('meta[name="theme-color"]');
  const applyTheme = (t) => {
    root.setAttribute('data-theme', t);
    themeBtn.setAttribute('aria-label', t === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
    if (metaTheme) metaTheme.setAttribute('content', t === 'dark' ? '#03040A' : '#F5F7FB');
  };
  applyTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
  themeBtn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.classList.add('theme-switching');
    applyTheme(next);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
    try { localStorage.setItem('axiumbot-theme', next); } catch (e) { /* storage unavailable */ }
  });

  /* ================= support bot links ================= */
  const SUPPORT_BOT = 'axiumbot_support_bot';
  const tgUrl = (slug) => 'https://' + ['t', 'me'].join('.') + '/' + SUPPORT_BOT + '?start=' + encodeURIComponent(slug);
  $$('[data-tg]').forEach((a) => {
    a.href = tgUrl(a.dataset.tg || 'faq');
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  });

  /* ================= navbar: sliding pill ================= */
  const nav = $('#nav');
  const menuBtn = $('#menuBtn');
  const links = $$('.nav-links a');
  const pill = $('.nav-pill');
  let activeLink = null;
  const movePill = (el) => {
    if (!el || window.innerWidth <= 960) { pill.style.opacity = 0; return; }
    pill.style.opacity = 1;
    pill.style.width = `${el.offsetWidth}px`;
    pill.style.transform = `translateX(${el.offsetLeft}px)`;
  };
  const setActive = (el) => {
    activeLink = el;
    links.forEach((l) => l.classList.toggle('active', l === el));
    movePill(el);
  };
  const closeMenu = () => { nav.classList.remove('menu-open'); menuBtn.setAttribute('aria-expanded', 'false'); };
  links.forEach((l) => l.addEventListener('mouseenter', () => movePill(l)));
  $('.nav-links').addEventListener('mouseleave', () => movePill(activeLink));
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('menu-open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });

  /* in-page anchors scroll without a navigation, so they also work in embedded previews */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    closeMenu();
    const top = id === 'top' ? 0 : target.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  /* ================= scroll engine ================= */
  const progressEl = $('#progress');
  const meshEl = $('.mesh');
  const heroEl = $('.hero');
  const heroVisual = $('.hero-visual');
  const heroStage = $('.hero-stage');
  const spySections = links.map((l) => $(l.getAttribute('href')));
  const scenes = $$('section[data-scene]').map((el) => ({
    el,
    aurora: [...el.children].find((c) => c.classList.contains('aurora')) || null,
    depth: [...el.children].find((c) => c.classList.contains('depth')) || null,
    top: 0, h: 1, p: -1, e: -1,
  }));
  let vh = window.innerHeight, docMax = 1, heroFlat = 1, spyTops = [];

  const measure = () => {
    const sy = window.scrollY;
    vh = window.innerHeight;
    docMax = Math.max(1, root.scrollHeight - vh);
    scenes.forEach((s) => { const r = s.el.getBoundingClientRect(); s.top = r.top + sy; s.h = r.height; });
    const r = heroVisual.getBoundingClientRect();
    heroFlat = Math.max(heroEl.offsetHeight * 0.42, r.top + sy + r.height / 2 - vh * 0.5, 1);
    spyTops = spySections.map((s) => (s ? s.getBoundingClientRect().top + sy : Infinity));
  };

  const render = (y) => {
    progressEl.style.setProperty('--scroll-p', clamp(y / docMax).toFixed(4));
    meshEl.style.setProperty('--scroll-y', y.toFixed(1));
    heroStage.style.setProperty('--hero-p', easeOut(clamp(y / heroFlat)).toFixed(4));
    for (const s of scenes) {
      const seen = y + vh - s.top;
      if (s.aurora) {
        const p = clamp(seen / (vh + s.h));
        if (Math.abs(p - s.p) > 0.0004) { s.p = p; s.aurora.style.setProperty('--p', p.toFixed(4)); }
      }
      if (s.depth) {
        const e = easeOut(clamp(seen / (vh * 0.6)));
        if (Math.abs(e - s.e) > 0.0004) {
          s.e = e;
          s.depth.style.setProperty('--enter', e.toFixed(4));
          s.depth.classList.toggle('is-moving', e > 0 && e < 1);
        }
      }
    }
  };

  const spy = (y) => {
    const line = y + vh * 0.35;
    let current = null;
    spyTops.forEach((top, i) => { if (top <= line) current = links[i]; });
    if (current !== activeLink) setActive(current);
    nav.classList.toggle('scrolled', y > 10);
  };

  let current = window.scrollY, frameId = 0;
  const frame = () => {
    frameId = 0;
    const target = window.scrollY;
    current = reduceMotion ? target : current + (target - current) * 0.2;
    if (Math.abs(target - current) < 0.4) current = target;
    render(current);
    spy(target);
    if (current !== target) frameId = requestAnimationFrame(frame);
  };
  const requestFrame = () => { if (!frameId) frameId = requestAnimationFrame(frame); };
  const remeasure = () => { measure(); movePill(activeLink); requestFrame(); };

  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', remeasure);
  window.addEventListener('load', remeasure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(document.body);
  measure();
  render(current);
  spy(current);

  /* ================= cursor spotlight ================= */
  const spots = $$('.spot');
  let px = 0, py = 0, spotFrame = 0;
  const paintSpots = () => {
    spotFrame = 0;
    spots.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (px < r.left - 220 || px > r.right + 220 || py < r.top - 220 || py > r.bottom + 220) return;
      el.style.setProperty('--mx', `${px - r.left}px`);
      el.style.setProperty('--my', `${py - r.top}px`);
    });
  };
  if (finePointer) {
    document.addEventListener('pointermove', (e) => {
      px = e.clientX; py = e.clientY;
      if (!spotFrame) spotFrame = requestAnimationFrame(paintSpots);
    }, { passive: true });
  }

  /* ================= progressive reveal ================= */
  const reveals = $$('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('in', 'settled'));
  } else {
    const io = new IntersectionObserver((entries) => {
      let n = 0;
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', Math.min(n++ * 0.07, 0.35) + 's');
        el.classList.add('in');
        setTimeout(() => el.classList.add('settled'), 1500);
        io.unobserve(el);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach((el) => io.observe(el));
  }

  /* ================= hero live stream ================= */
  const feed = $('#feed');
  const people = [
    ['Артём', 'PS5-комната на 4 чел, сегодня 22:00', 'ok', 'Бронь'],
    ['Данил', 'Есть свободные ПК в VIP-зоне?', 'ai', 'ИИ ответил'],
    ['Кирилл С.', 'Ночной пакет на 2 лица', 'new', 'Новая заявка'],
    ['Игорь', 'Сколько стоит час на RTX 4060?', 'ai', 'ИИ ответил'],
    ['Максим', 'VIP-зал на завтра, 19:00, на 3 часа', 'ok', 'Бронь'],
    ['Софья С.', 'Забронируйте VIP-зал на 1 человека на 4 часа, сегодня 18:30', 'regular', 'Постоянный', 'new', 'Новая заявка'],
    ['Егор', 'Можно заказать пиццу к вам?', 'ai', 'ИИ ответил'],
    ['Анна', 'Забронируйте 2 места рядом, пожалуйста', 'ok', 'Бронь'],
    ['Тимур', 'У меня ДР, есть скидки?', 'ai', 'ИИ ответил'],
    ['Влад', 'Перенесите мою бронь на час позже', 'new', 'Новая заявка'],
    ['Сергей', 'Оплатил предоплату, вот скриншот', 'ok', 'Бронь'],
  ];
  const avGrads = ['linear-gradient(135deg,#4338CA,#8B5CF6)', 'linear-gradient(135deg,#6366F1,#38BDF8)', 'linear-gradient(135deg,#8B5CF6,#6366F1)', 'linear-gradient(135deg,#4338CA,#38BDF8)'];
  let feedIdx = 0;
    const pushFeed = () => {
    const person = people[feedIdx % people.length];
    const [name, text, kind1, label1, kind2, label2] = person;
    
    // Формируем плашки
    let badges = `<span class="chip-s ${kind1}">${label1}</span>`;
    if (kind2 && label2) {
      badges += `<span class="chip-s ${kind2}" style="margin-left: 4px;">${label2}</span>`;
    }

    // Проверяем: если это постоянный клиент, даем ему золотой градиент
    let avBg = avGrads[feedIdx % avGrads.length];
    let avShadow = 'none';
    if (kind1 === 'regular') {
      avBg = 'linear-gradient(135deg, #FCD34D 0%, #F59E0B 100%)'; // Золотой градиент
      avShadow = '0 0 12px rgba(245, 158, 11, 0.4)'; // Легкое свечение
    }

    const li = document.createElement('li');
    li.innerHTML = `
      <div class="av" style="background:${avBg}; box-shadow:${avShadow};" aria-hidden="true">${name[0]}</div>
      <div class="txt"><b>${name}</b><span>${text}</span></div>
      <div class="meta">
        <div style="display:flex; gap:4px; flex-wrap:wrap; justify-content:flex-end;">${badges}</div>
        <time>${now()}</time>
      </div>`;
    feed.prepend(li);
    while (feed.children.length > 6) feed.lastElementChild.remove();
    feedIdx++;
  };
    feed.innerHTML = ''; // Очищаем ленту перед стартом
  for (let i = 0; i < 5; i++) pushFeed();

  const statLeads = $('#statLeads');
  const statReply = $('#statReply');
  const spark = $('#spark');
  const bars = Array.from({ length: 28 }, () => spark.appendChild(document.createElement('i')));
  const drawSpark = () => bars.forEach((b) => { b.style.transform = `scaleY(${(0.18 + Math.random() * 0.82).toFixed(2)})`; });
  drawSpark();
  let leads = 147;
  if (!reduceMotion) {
    setInterval(() => {
      if (document.hidden) return;
      pushFeed();
      leads += 1;
      statLeads.textContent = leads;
      statReply.textContent = (0.6 + Math.random() * 0.35).toFixed(1).replace('.', ',') + ' с';
      drawSpark();
    }, 2800);
  }

  /* ================= Telegram sandbox ================= */
  const chat = $('#tgBody');
  const form = $('#tgForm');
  const input = $('#tgInput');
  const sendBtn = $('#tgSend');
  const statusEl = $('#tgStatus');
  const botName = $('#tgName');
  const avatar = $('#tgAvatar');
  const companyInput = $('#company');
  const kbInput = $('#kb');
  const kbNote = $('#kbNote');
  const KB_NOTE_IDLE = 'Бот читает ваш текст при каждом сообщении';
  const LINE_FORMS = ['строка', 'строки', 'строк'];

  /* ---------- language tools ---------- */
  const norm = (s) => String(s).toLowerCase().replace(/ё/g, 'е');
  const tokens = (s) => norm(s).match(/[a-zа-я0-9]+/g) || [];
  const ENDINGS = ['иями', 'ость', 'ться', 'ями', 'ами', 'ией', 'иях', 'ого', 'его', 'ому', 'ему', 'ыми', 'ими', 'ать', 'ять', 'ить', 'еть',
    'ов', 'ев', 'ей', 'ой', 'ий', 'ый', 'ая', 'яя', 'ое', 'ее', 'ые', 'ие', 'ом', 'ем', 'ам', 'ям', 'ах', 'ях', 'ую', 'юю', 'ть',
    'а', 'я', 'о', 'е', 'ы', 'и', 'у', 'ю', 'ь', 'й'];
  const stem = (w) => {
    if (w.length < 4 || /\d/.test(w)) return w;
    for (const e of ENDINGS) if (w.length - e.length >= 3 && w.endsWith(e)) return w.slice(0, -e.length);
    return w;
  };
  const same = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a)));

  const STOP = new Set(('и в во на не что как у вас вы вам я мне меня мы нас нам это эта этот эти за по из с со к ко до от для ли же бы а но или то так там тут ' +
    'есть быть можно нужно надо хочу хотим хотел хотела какой какая какие какое каким какую какого где когда сколько почему зачем кто чем чего ' +
    'ваш ваша ваши ваше вашу ваших вашего вашей мой моя мои пожалуйста скажите подскажите расскажите привет здравствуйте еще уже очень если ' +
    'о об про при под над без ну да нет вот только тоже будет сегодня сейчас он она они оно его ее их этого все всех ').split(' ').filter(Boolean));
  const GENERIC = new Set('место места мест время бронь брони запись прийти приду придем день нужен нужна нужны оформить оформите давайте лучше'.split(' '));

  const INTENTS = {
    price: { pre: ['цен', 'стои', 'прайс', 'тариф', 'почем', 'расцен', 'дорог', 'дешев', 'руб'], re: /сколько(?! (?:человек|мест|лет|времени|минут|часов|дней|раз|у вас))|по чем|₽/ },
    services: { pre: ['услуг', 'ассортимент', 'каталог', 'предлага'], re: /что (?:у вас )?(?:есть|имеется)|что вы (?:предлагаете|делаете)|чем (?:вы )?занимаетесь|какие (?:у вас )?(?:есть )?(?:услуги|залы|зоны|комнаты|варианты|пакеты|форматы)/ },
    hours: { pre: ['график', 'режим', 'расписан', 'открыт', 'открыв', 'закрыт', 'закрыв', 'круглосуточ', 'выходн', 'работает', 'работаете', 'работаем'], re: /до скольки|со скольки|с которого|час[ыа]? работы|время работы|(?:^|[^а-я])часы(?![а-я])/ },
    address: { pre: ['адрес', 'наход', 'располож', 'добрат', 'доехат', 'проехат', 'проезд', 'локац', 'парков', 'метро'], re: /(?:^|[^а-я])где(?![а-я])|как (?:к вам )?(?:пройти|попасть)|куда (?:ехать|идти|приходить)/ },
    discount: { pre: ['скидк', 'акци', 'промо', 'бонус', 'купон', 'кэшб', 'кешб', 'выгод', 'подар', 'льгот', 'студент'], re: /день рождени|дешевле/ },
    cancel: { pre: ['отмен', 'перенес', 'перенос', 'передвин', 'возврат', 'вернут'] },
    payment: { pre: ['оплат', 'оплач', 'предоплат', 'наличн', 'безнал', 'перевод'], re: /картой|по карте|сбп|qr/ },
    contact: { pre: ['телефон', 'позвон', 'связат', 'контакт', 'почт'], re: /ваш номер|номер телефона/ },
    booking: { pre: ['брон', 'забронир', 'запис', 'запиш', 'резерв'], re: /(?:хочу|хотим|можно) прийти|есть (?:ли )?(?:свободн|мест)|свободн[а-я]* (?:мест|врем|окн|стол|комп|зал)/ },
  };
  const INFO = ['price', 'services', 'hours', 'address', 'discount', 'cancel', 'payment', 'contact'];
  const TOPIC = { price: 'ценах', services: 'услугах', hours: 'режиме работы', address: 'адресе', discount: 'акциях и скидках', cancel: 'условиях отмены', payment: 'способах оплаты', contact: 'контактах' };
  const INTENT_PRE = Object.values(INTENTS).flatMap((d) => d.pre).concat(['спасиб', 'благодар']);
  const GREET = new Set('привет приветствую здравствуйте здравствуй здрасте хай хэй салют hello hi'.split(' '));
  const YES = new Set('да ага угу ок окей хорошо давай давайте конечно хочу можно оформляй оформляйте поехали точно'.split(' '));
  const NO = new Set('нет неа не пока позже потом'.split(' '));

  const detect = (q, toks) => {
    const it = {};
    for (const k in INTENTS) {
      const d = INTENTS[k];
      it[k] = toks.some((t) => d.pre.some((p) => t.startsWith(p))) || (d.re ? d.re.test(q) : false);
    }
    if (it.hours && !toks.some((t) => INTENTS.price.pre.some((p) => t.startsWith(p)))) it.price = false;
    if (it.cancel) it.booking = false;
    it.greet = toks.some((t) => GREET.has(t)) || /добр(?:ый|ого|ое) (?:день|вечер|утро|дня|вечера|утра|времени)/.test(q);
    it.thanks = toks.some((t) => t.startsWith('спасиб') || t.startsWith('благодар') || t === 'спс');
    it.info = INFO.filter((k) => it[k]);
    return it;
  };
  const contentStems = (toks) => [...new Set(toks.filter((w) => w.length > 1 && !STOP.has(w) && !INTENT_PRE.some((p) => w.startsWith(p))).map(stem))];

  /* ---------- knowledge base: re-read from the live fields on every message ---------- */
  const PRICE_RE = /(?:от\s+)?\d[\d\s.,]*\s*(?:₽|руб(?:лей|ля|ль|\.)?|р\.?(?![а-яa-z]))(?:\s*\/\s*[а-яa-z.]+|\s+(?:в|за)\s+(?:час|день|месяц|мес|сутки|ночь|минуту|занятие|визит|человека))?/i;
  const CATS = {
    hours: /час[ыа]? работы|режим|график|расписани|работаем|работает|круглосуточ|без выходных|ежедневно|выходн[ыо]|открыт|закрыт|\d{1,2}[:.]\d{2}\s*(?:-|–|—|до)\s*\d{1,2}[:.]\d{2}|(?:^|[^а-я])(?:пн|вт|ср|чт|пт|сб|вс)(?![а-я])/,
    address: /адрес|(?:^|[^а-я])(?:ул|пр|пер|д|г|наб|пл|ш|стр|корп)\.|улиц|проспект|переулок|шоссе|бульвар|набережн|площад|метро|этаж|(?:^|[^а-я])(?:тц|трц|бц)(?![а-я])|парковк/,
    discount: /скидк|акци|промокод|бонус|кэшбэк|кешбэк|подарок|подарочн|спецпредложен|счастливые часы/,
    cancel: /отмен|перенос|перенес|возврат/,
    booking: /брон|запис|предоплат|резерв/,
    contact: /телефон|(?:^|[^а-я])тел\.|\+7|(?:^|\D)8[\s(-]*\d{3}|@[a-z0-9_]{4,}|e-?mail|почта|whatsapp|ватсап|сайт|instagram|vk\.com|https?:/,
    payment: /оплат|наличн|(?:^|[^а-я])карт(?:а|ой|у|е|ы|ам|ами)?(?![а-я])|предоплат|перевод|сбп|qr|безнал|рассрочк/,
  };
  const clean = (t) => t.replace(/^\s*(?:[-–—•*·]+|\d{1,2}[.)]\s)\s*/, '').trim();
  const stripDot = (t) => t.replace(/[.;,]+$/, '');
  const sentence = (t) => (/[.!?…]$/.test(t) ? t : t + '.');

  const parseItem = (line) => {
    const c = clean(line);
    const m = c.match(PRICE_RE);
    if (!m) return null;
    let name = c.slice(0, m.index).replace(/[\s:—–\-=.,]+$/, '').trim();
    let tail = stripDot(c.slice(m.index + m[0].length).replace(/^[\s:—–\-.,]+/, '').trim());
    if (!name) { name = tail; tail = ''; }
    if (!name) return null;
    const short = name.replace(/\s*\(.*$/, '').trim() || name;
    return { name, short, price: m[0].replace(/\s+/g, ' ').trim(), tail, full: stripDot(c), stems: tokens(name).map(stem) };
  };
  const fmtItem = (item, strong) => {
    if (item.tail && PRICE_RE.test(item.tail)) return item.full;
    const b = strong ? '**' : '';
    return `${b}${item.short}${b}${item.name.slice(item.short.length)} — ${b}${item.price}${b}${item.tail ? `, ${item.tail}` : ''}`;
  };

  const companyName = () => companyInput.value.replace(/\s+/g, ' ').trim() || 'Ваша компания';
  const initialsOf = (name) => {
    const words = name.replace(/[«»"'“”()]/g, ' ').split(/[\s\-_.,/]+/).filter(Boolean);
    if (!words.length) return 'ИИ';
    return (words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)).toUpperCase();
  };
  const readKB = () => {
    const lines = kbInput.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((text, i) => {
      const n = norm(text);
      const cats = {};
      for (const k in CATS) cats[k] = CATS[k].test(n);
      return { i, text, cats, item: parseItem(text), stems: [...new Set(tokens(text).filter((w) => !STOP.has(w)).map(stem))] };
    });
    const df = new Map();
    lines.forEach((l) => l.stems.forEach((s) => df.set(s, (df.get(s) || 0) + 1)));
    return { company: companyName(), lines, items: lines.filter((l) => l.item), df };
  };
  const lexScore = (line, qs, kb) => qs.reduce((a, s) => a + (line.stems.some((x) => same(x, s)) ? 1 + 1 / (kb.df.get(s) || 1) : 0), 0);
  const byCat = (kb, cat) => {
    const all = kb.lines.filter((l) => l.cats[cat]);
    const plainLines = all.filter((l) => !l.item);
    return plainLines.length ? plainLines : all;
  };
  const listOf = (ls, max = 8) => {
    const rows = ls.slice(0, max).map((l) => '• ' + (l.item ? fmtItem(l.item) : stripDot(clean(l.text))));
    if (ls.length > max) rows.push(`…и ещё ${ls.length - max}`);
    return rows.join('\n');
  };
  const plain = (ls) => (ls.length === 1 ? sentence(ls[0].item ? fmtItem(ls[0].item) : clean(ls[0].text)) : listOf(ls));

  const SECTION = {
    price(kb, qs) {
      if (!kb.items.length) return '';
      const scored = qs.length ? kb.items.map((l) => ({ l, s: lexScore(l, qs, kb) })).filter((x) => x.s > 0) : [];
      if (scored.length) {
        const top = Math.max(...scored.map((x) => x.s));
        const pick = scored.filter((x) => x.s >= top * 0.6).map((x) => x.l);
        return pick.length === 1 ? sentence(fmtItem(pick[0].item, true)) : `Вот что нашёл в прайсе:\n${listOf(pick)}`;
      }
      return `Актуальные цены ${kb.company}:\n${listOf(kb.items)}`;
    },
    services(kb) {
      if (!kb.items.length) return '';
      return `В ${kb.company} доступны:\n${kb.items.slice(0, 8).map((l) => '• ' + l.item.name).join('\n')}`;
    },
    hours(kb) { const ls = byCat(kb, 'hours'); return ls.length ? plain(ls.slice(0, 3)) : ''; },
    address(kb) { const ls = byCat(kb, 'address'); return ls.length ? plain(ls.slice(0, 2)) : ''; },
    discount(kb) { const ls = byCat(kb, 'discount'); return !ls.length ? '' : ls.length === 1 ? plain(ls) : `Сейчас действуют:\n${listOf(ls, 5)}`; },
    cancel(kb) { const ls = byCat(kb, 'cancel'); return ls.length ? plain(ls.slice(0, 3)) : ''; },
    payment(kb) { const ls = byCat(kb, 'payment'); return ls.length ? plain(ls.slice(0, 3)) : ''; },
    contact(kb) { const ls = byCat(kb, 'contact'); return ls.length ? plain(ls.slice(0, 3)) : ''; },
  };

  /* ---------- parsing: phone, date, time, guests, name ---------- */
  const parsePhone = (t) => {
    const m = t.match(/(?:\+?\d[\s\-()]{0,3}){10,15}/);
    if (!m) return null;
    let d = m[0].replace(/\D/g, '');
    if (d.length < 10 || d.length > 15) return null;
    if (d.length === 10) d = '7' + d;
    const pretty = d.length === 11 && /^[78]/.test(d) ? `+7 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9)}` : '+' + d;
    return { raw: m[0], pretty };
  };

  const MONTHS = [['янв', 'января'], ['фев', 'февраля'], ['мар', 'марта'], ['апр', 'апреля'], ['ма', 'мая'], ['июн', 'июня'], ['июл', 'июля'], ['авг', 'августа'], ['сен', 'сентября'], ['окт', 'октября'], ['ноя', 'ноября'], ['дек', 'декабря']];
  const WEEK = [['понедельник', 'в понедельник'], ['вторник', 'во вторник'], ['сред', 'в среду'], ['четверг', 'в четверг'], ['пятниц', 'в пятницу'], ['суббот', 'в субботу'], ['воскресень', 'в воскресенье'],
    ['пн', 'в понедельник'], ['вт', 'во вторник'], ['ср', 'в среду'], ['чт', 'в четверг'], ['пт', 'в пятницу'], ['сб', 'в субботу'], ['вс', 'в воскресенье']];
  const GROUP = { вдвоем: 2, втроем: 3, вчетвером: 4, впятером: 5, вшестером: 6, двое: 2, двоих: 2, трое: 3, троих: 3, четверо: 4, четверых: 4, пятеро: 5, пятерых: 5, шестеро: 6, шестерых: 6 };
  const SPAN = { час: '1 ч', часик: '1 ч', полчаса: '30 мин', ночь: 'ночь', сутки: 'сутки' };
  const B = '[^а-яa-z0-9]';
  const E = '(?![а-яa-z0-9])';
  const RX = {
    people: new RegExp(`${B}(?:на |нас |для )?(\\d{1,2})\\s*(?:-?х )?(?:человек[а-я]*|чел\\.?|персон[а-я]*|гост[а-я]+|игрок[а-я]*)${E}`),
    group: new RegExp(`${B}(?:нас |на )?(${Object.keys(GROUP).join('|')})${E}`),
    clock: /[^\d:.](\d{1,2}):(\d{2})(?:\s*(?:-|–|—|до)\s*(\d{1,2}):(\d{2}))?(?![\d:])/,
    dotClock: new RegExp(`${B}(?:в|к|с|на) (\\d{1,2})\\.(\\d{2})(?![\\d.])`),
    forHours: new RegExp(`${B}на (\\d{1,2}(?:[.,]5)?)\\s*(?:час[а-я]*|ч\\.?)${E}`),
    forMinutes: new RegExp(`${B}на (\\d{1,3})\\s*(?:минут[а-я]*|мин\\.?)${E}`),
    forSpan: new RegExp(`${B}на (полтора часа|весь день|час|часик|полчаса|ночь|сутки)${E}`),
    dayWord: new RegExp(`${B}(сегодня|завтра|послезавтра)${E}`),
    dayMonth: new RegExp(`${B}(\\d{1,2})(?:-?го)? (январ|феврал|март|апрел|ма[яй]|июн|июл|август|сентябр|октябр|ноябр|декабр)[а-я]*`),
    dayNum: new RegExp(`${B}(\\d{1,2})[./](\\d{1,2})(?:[./]\\d{2,4})?(?![\\d:])`),
    weekday: new RegExp(`${B}(понедельник|вторник|сред[ауы]|четверг|пятниц[ауы]|суббот[ауы]|воскресень[ея]|пн|вт|ср|чт|пт|сб|вс)${E}`),
    atHour: new RegExp(`${B}(в|к|на|с) (\\d{1,2})(?:\\s*(?:час[а-я]*|ч\\.?))?(?: (утра|дня|вечера|ночи))?(?![\\d.:а-яa-z])`),
    bareHours: new RegExp(`${B}(\\d{1,2}(?:[.,]5)?)\\s*(?:часа|часов|час)${E}`),
    dayPart: new RegExp(`${B}(утром|днем|вечером|ночью)${E}`),
  };

  const parseWhen = (text) => {
    let s = ` ${norm(text)} `;
    const out = { date: '', time: '', duration: '', people: '' };
    const hm = (h, m = 0) => `${pad(+h)}:${pad(+m)}`;
    const take = (re, fn) => {
      const m = s.match(re);
      if (!m || fn(m) === false) return;
      s = s.replace(m[0], '  ');
    };

    take(RX.people, (m) => { out.people = String(+m[1]); });
    if (!out.people) take(RX.group, (m) => { out.people = String(GROUP[m[1]]); });
    take(RX.clock, (m) => {
      if (+m[1] > 23 || +m[2] > 59) return false;
      out.time = hm(m[1], m[2]) + (m[3] && +m[3] < 24 && +m[4] < 60 ? `–${hm(m[3], m[4])}` : '');
    });
    if (!out.time) take(RX.dotClock, (m) => {
      const looksLikeDate = +m[2] >= 1 && +m[2] <= 12;
      if (+m[1] > 23 || +m[2] > 59 || looksLikeDate) return false;
      out.time = hm(m[1], m[2]);
    });
    take(RX.forHours, (m) => {
      const n = parseFloat(m[1].replace(',', '.'));
      if (n >= 8 && n < 24 && !out.time) out.time = hm(n);
      else out.duration = `${String(n).replace('.', ',')} ч`;
    });
    take(RX.forMinutes, (m) => { out.duration = `${+m[1]} мин`; });
    take(RX.forSpan, (m) => { out.duration = m[1] === 'полтора часа' ? '1,5 ч' : m[1] === 'весь день' ? 'весь день' : SPAN[m[1]]; });
    take(RX.dayWord, (m) => { out.date = m[1]; });
    if (!out.date) take(RX.dayMonth, (m) => {
      if (+m[1] < 1 || +m[1] > 31) return false;
      out.date = `${+m[1]} ${MONTHS.find(([p]) => m[2].startsWith(p))[1]}`;
    });
    if (!out.date) take(RX.dayNum, (m) => {
      if (+m[1] < 1 || +m[1] > 31 || +m[2] < 1 || +m[2] > 12) return false;
      out.date = `${pad(+m[1])}.${pad(+m[2])}`;
    });
    if (!out.date) take(RX.weekday, (m) => { out.date = WEEK.find(([p]) => m[1].startsWith(p))[1]; });
    if (!out.time) take(RX.atHour, (m) => {
      let h = +m[2];
      const part = m[3];
      if (h > 23 || (m[1] === 'на' && !part) || (m[1] === 'с' && !part)) return false;
      if ((part === 'вечера' || part === 'дня') && h < 12) h += 12;
      else if (part === 'ночи' && h === 12) h = 0;
      else if (!part && h >= 1 && h <= 7) h += 12;
      out.time = hm(h);
    });
    if (!out.duration) take(RX.bareHours, (m) => { out.duration = `${m[1].replace('.', ',')} ч`; });
    if (!out.time) take(RX.dayPart, (m) => { out.time = m[1] === 'днем' ? 'днём' : m[1]; });
    out.rest = s;
    return out;
  };

  const NAME_SKIP = new Set(('меня зовут мое имя это я мой моя телефон номер тел моб мобильный сотовый на и а да ок окей хорошо конечно вот пожалуйста спасибо ' +
    'привет здравствуйте можно давайте запишите записать звоните пишите или по для сегодня завтра мне нам бронь whatsapp telegram телеграм').split(' '));
  const parseName = (rest) => {
    const ws = (rest.match(/[a-zа-я]+(?:-[a-zа-я]+)?/g) || []).filter((w) => w.length > 1 && !NAME_SKIP.has(w));
    if (!ws.length || ws.length > 3) return '';
    return ws.slice(0, 2).map((w) => w.split('-').map(cap).join('-')).join(' ');
  };

  /* ---------- dialogue state ---------- */
  const flow = { step: null, data: null, tries: 0 };
  const session = { offered: false, awaitContact: false };
  const T = (text) => ({ type: 'text', text });

  const whenText = (d) => {
    const base = [d.date || (/^\d/.test(d.time) ? 'сегодня' : ''), d.time].filter(Boolean).join(', ');
    return base ? base + (d.duration ? ` · ${d.duration}` : '') : '';
  };
  const serviceHint = (kb) => {
    if (!kb.items.length) return '\n\nНапример: «столик на двоих завтра в 19:00».';
    const rows = kb.items.slice(0, 6).map((l) => `• ${l.item.short} — ${l.item.price}`).join('\n');
    return `\n\n${rows}\n\nНапример: «${kb.items[0].item.short} завтра в 19:00».`;
  };

  const matchService = (rest, kb, it) => {
    const ws = tokens(rest).filter((w) => w.length > 1 && !STOP.has(w) && !GENERIC.has(w) && !INTENT_PRE.some((p) => w.startsWith(p)));
    if (!ws.length) return null;
    const qs = ws.map(stem);
    let best = null, top = 0;
    kb.items.forEach((l) => {
      const score = qs.reduce((a, s) => a + (l.item.stems.some((n) => same(n, s)) ? 1 : 0), 0);
      if (score > top) { top = score; best = l.item; }
    });
    if (best) return best;
    if (!kb.items.length && flow.step === 'details' && !it.info.length) {
      const name = cap(ws.slice(0, 5).join(' '));
      return { name, short: name, price: '', tail: '', stems: [] };
    }
    return null;
  };

  const absorb = (raw, kb, it) => {
    const d = flow.data;
    let got = false;
    let rest = raw;
    const phone = parsePhone(rest);
    if (phone) {
      rest = rest.replace(phone.raw, ' ');
      if (d.phone !== phone.pretty) { d.phone = phone.pretty; got = true; }
    }
    const w = parseWhen(rest);
    for (const k of ['date', 'time', 'duration', 'people']) {
      if (w[k] && d[k] !== w[k]) { d[k] = w[k]; got = true; }
    }
    const svc = matchService(w.rest, kb, it);
    if (svc && (!d.service || d.service.name !== svc.name)) {
      d.service = svc; got = true;
      if (!d.time) d.time = parseWhen(svc.name).time;
    }
    if (flow.step === 'contact' && !d.name && !it.info.length && !raw.includes('?')) {
      const name = parseName(w.rest);
      if (name) { d.name = name; got = true; }
    }
    return got;
  };

  const finalize = (kb, lead) => {
    const d = flow.data;
    const id = 1000 + Math.floor(Math.random() * 9000);
    const hours = /ч$/.test(d.duration) ? parseFloat(d.duration.replace(',', '.')) : 0;
    const perHour = d.service.price && /час/.test(norm(d.service.price)) ? +d.service.price.replace(/\D/g, '') : 0;
    const rows = [
      ['Услуга', d.service.short + (d.service.price ? ` · ${d.service.price}` : '')],
      ['Когда', whenText(d)],
      d.people ? ['Гостей', d.people] : null,
      hours && perHour ? ['Предварительно', rub(hours * perHour)] : null,
      ['Имя', d.name],
      ['Телефон', d.phone],
    ].filter(Boolean);
    const rules = kb.lines.filter((l) => !l.item && (l.cats.booking || l.cats.cancel)).slice(0, 2);
    flow.step = null;
    const out = [];
    if (lead) out.push(T(lead.trim()));
    out.push({ type: 'card', id, company: kb.company, rows });
    out.push(T(`Готово, ${d.name}! Администратор ${kb.company} подтвердит бронь по номеру ${d.phone}.${rules.length ? `\n\nОбратите внимание:\n${listOf(rules)}` : ''}`));
    return out;
  };

  const advance = (kb, lead = '') => {
    const d = flow.data;
    const svc = d.service ? `**${d.service.short}**` : '';
    const when = whenText(d);
    let msg;
    if (!d.service && !when) {
      msg = `С удовольствием оформлю бронь в ${kb.company}. Что бронируем и на какое время?${serviceHint(kb)}`;
    } else if (!d.service) {
      msg = `Время записал: **${when}**. Что именно бронируем?${serviceHint(kb)}`;
    } else if (!d.time) {
      msg = d.date
        ? `${svc}, ${d.date} — принято. На какое время вас записать?`
        : `${svc}${d.service.price ? ` (${d.service.price})` : ''} — отличный выбор. На какой день и время вас записать? Например: «завтра в 19:00».`;
    } else {
      flow.step = 'contact';
      if (!d.name && !d.phone) msg = `Почти готово: ${svc}, ${when}. Как вас зовут и на какой номер телефона оформить бронь?`;
      else if (!d.phone) msg = `Приятно познакомиться, ${d.name}! Оставьте номер телефона — по нему администратор подтвердит бронь.`;
      else if (!d.name) msg = 'Номер записал. Как к вам обращаться?';
      else return finalize(kb, lead);
    }
    return [T(lead + msg)];
  };

  const startBooking = (raw, kb, it, lead = '') => {
    flow.step = 'details';
    flow.tries = 0;
    flow.data = { service: null, date: '', time: '', duration: '', people: '', name: '', phone: '' };
    session.offered = false;
    session.awaitContact = false;
    if (raw) absorb(raw, kb, it);
    return advance(kb, lead);
  };

  const continueBooking = (raw, q, toks, kb, it) => {
    if (/^(?:отмена|отмени|отменить|стоп|не надо|не нужно|передумал|хватит|выйти)/.test(q)) {
      flow.step = null;
      return [T('Хорошо, бронь не оформляю. Если передумаете — напишите «забронировать».')];
    }
    if (absorb(raw, kb, it)) { flow.tries = 0; return advance(kb); }
    if (it.info.length) {
      const parts = it.info.map((k) => SECTION[k](kb, contentStems(toks))).filter(Boolean);
      if (parts.length) return [T(`${parts.slice(0, 2).join('\n\n')}\n\nВернёмся к брони. ${advance(kb)[0].text}`)];
    }
    flow.tries += 1;
    const d = flow.data;
    const text = raw.replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!d.service) {
      if (flow.tries >= 2) { d.service = { name: cap(text), short: cap(text), price: '', tail: '', stems: [] }; flow.tries = 0; return advance(kb); }
      return [T(`Такой услуги в прайсе не нашёл. Выберите вариант из списка — или напишите ещё раз, и я передам пожелание администратору как есть.${serviceHint(kb)}`)];
    }
    if (!d.time) {
      if (flow.tries >= 2) { d.time = text; flow.tries = 0; return advance(kb); }
      return [T('Не разобрал дату и время. Напишите, например: «завтра в 19:00» или «в субботу в 14:30».')];
    }
    if (!d.phone) {
      return [T(flow.tries >= 2
        ? 'Без номера администратор не сможет подтвердить бронь. Напишите его в формате +7 999 123-45-67 — или «отмена», чтобы выйти.'
        : 'Не вижу номера телефона. Напишите его, пожалуйста, в формате +7 999 123-45-67.')];
    }
    d.name = parseName(` ${norm(text)} `.replace(/[?!.,]/g, ' ')) || 'Гость';
    return advance(kb);
  };

  const greeting = (kb) => {
    const can = [];
    if (kb.items.length) can.push('цены');
    if (kb.lines.some((l) => l.cats.address)) can.push('адрес');
    if (kb.lines.some((l) => l.cats.hours && !l.item)) can.push('режим работы');
    if (kb.lines.some((l) => l.cats.discount)) can.push('акции');
    const skills = can.length ? `Подскажу ${can.join(', ')} и оформлю бронь.` : 'Отвечаю по базе знаний и оформляю заявки.';
    return `Здравствуйте! Я ИИ-администратор **${kb.company}** — на связи круглосуточно. ${skills} Что вас интересует?`;
  };

  const respond = (raw) => {
    const kb = readKB();
    const q = norm(raw).replace(/\s+/g, ' ').trim();
    const toks = tokens(raw);
    const it = detect(q, toks);

    if (flow.step) return continueBooking(raw, q, toks, kb, it);
    if (!kb.lines.length) {
      return [T('База знаний пока пуста. Добавьте прайс и правила в поле слева — и я сразу начну отвечать по вашему тексту.')];
    }

    if (session.awaitContact) {
      const phone = parsePhone(raw);
      if (phone) {
        session.awaitContact = false;
        return [T(`Спасибо! Передал номер **${phone.pretty}** администратору ${kb.company} — с вами свяжутся в ближайшее время.`)];
      }
    }
    if (session.offered && !it.info.length && !it.booking) {
      if (YES.has(toks[0])) return startBooking('', kb, it);
      if (NO.has(toks[0])) { session.offered = false; return [T('Хорошо! Если появятся вопросы — пишите, я на связи круглосуточно.')]; }
    }
    session.offered = false;

    const qs = contentStems(toks);
    const hello = it.greet ? 'Здравствуйте! ' : '';

    if (it.booking) {
      let lead = hello;
      if (it.price) { const p = SECTION.price(kb, qs); if (p) lead += `${p}\n\n`; }
      else if (/^как(?![а-я])/.test(q)) { const rules = byCat(kb, 'booking'); if (rules.length) lead += `${plain(rules.slice(0, 2))}\n\n`; }
      return startBooking(raw, kb, it, lead);
    }

    if (it.info.length) {
      const parts = [];
      const missing = [];
      it.info.forEach((k) => {
        if (k === 'services' && it.price) return;
        const s = SECTION[k](kb, qs);
        if (s) parts.push(s); else missing.push(TOPIC[k]);
      });
      if (parts.length) {
        let out = parts.slice(0, 3).join('\n\n');
        if (missing.length) out += `\n\nА вот о ${missing.join(' и ')} в базе знаний пока ничего нет — уточню у администратора.`;
        if (it.price || it.services) { out += '\n\nЗабронировать для вас время?'; session.offered = true; }
        return [T(hello + out)];
      }
    }

    if (it.thanks && !it.info.length) return [T('Всегда рад помочь! Если появятся вопросы — пишите в любое время, я на связи круглосуточно.')];
    if (/кто (?:ты|вы)|(?:ты|вы) (?:бот|робот|человек|живой)|что (?:ты|вы) (?:умеешь|умеете|можешь|можете)/.test(q)) {
      return [T(`Я ИИ-администратор **${kb.company}**. Отвечаю только по базе знаний компании, не выдумываю и передаю заявки администратору. Спросите про цены, адрес или запишитесь на удобное время.`)];
    }

    const hits = qs.length
      ? kb.lines.map((l) => ({ l, s: lexScore(l, qs, kb) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s || a.l.i - b.l.i)
      : [];
    if (hits.length) {
      const top = hits.filter((x) => x.s >= hits[0].s * 0.6).slice(0, 3).map((x) => x.l);
      return [T(hello + (top.length === 1 ? plain(top) : `Вот что есть в базе знаний:\n${listOf(top)}`))];
    }

    if (it.greet) return [T(greeting(kb))];

    session.awaitContact = true;
    const about = it.info.length ? `О ${it.info.map((k) => TOPIC[k]).join(' и ')} в базе знаний ${kb.company} пока ничего нет` : `Такой информации в базе знаний ${kb.company} пока нет`;
    return [T(`${hello}${about} — а выдумывать я не стану. Оставьте номер телефона, и администратор ответит лично. Ещё могу подсказать цены, адрес и режим работы или оформить бронь.`)];
  };

  /* ---------- chat rendering ---------- */
  const CHECK_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const READ_ICON = '<svg viewBox="0 0 20 16" role="img" aria-label="Прочитано"><path d="M1.5 8.5 4.5 11.5 10.5 4.5M8.5 10.5l1 1 6-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const rich = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const stamp = (who) => `<span class="stamp">${now()}${who === 'out' ? READ_ICON : ''}</span>`;
  const scrollDown = () => chat.scrollTo({ top: chat.scrollHeight, behavior: reduceMotion ? 'auto' : 'smooth' });
  const append = (el) => { chat.appendChild(el); scrollDown(); return el; };
  const node = (cls, html) => { const el = document.createElement('div'); el.className = cls; el.innerHTML = html; return el; };

  const addMsg = (text, who) => append(node(`msg ${who}`, rich(text) + stamp(who)));
  const addNote = (text) => {
    const last = chat.lastElementChild;
    if (last && last.classList.contains('tg-note')) { last.textContent = text; scrollDown(); return last; }
    return append(node('tg-note', esc(text)));
  };
  const addCard = (b) => append(node('msg in card', `
    <div class="bk-head">${CHECK_ICON}<span>Заявка № ${b.id} оформлена</span></div>
    <dl class="bk">${b.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <div class="bk-foot"><svg aria-hidden="true"><use href="#tgicon"/></svg><span>Отправлено в чат администратора ${esc(b.company)}</span></div>
    ${stamp('in')}`));
  const show = (r) => {
    if (r.type !== 'card') return addMsg(r.text, 'in');
    const el = addCard(r);
    renderAdmin(r);
    return el;
  };

  /* ---------- admin group approval card ---------- */
  const agCard = $('#agCard');
  const agToggle = $('#agToggle');
  const agText = $('#agText');
  const agStatus = $('#agStatus');
  const agOk = $('#agOk');
  const agNo = $('#agNo');
  const AG_SAMPLE = { id: 'AX-DEMO', rows: [['Имя', 'Алина К.'], ['Услуга', 'VIP-зал'], ['Время', 'сегодня 19:00']] };
  let agBooking = null;
  const setAgOpen = (open) => {
    agCard.hidden = !open;
    agToggle.setAttribute('aria-expanded', String(open));
    agToggle.textContent = open ? 'Скрыть карточку админа' : 'Показать карточку админа';
  };
  function renderAdmin(b) {
    agBooking = b;
    agText.innerHTML = `<strong>№ ${esc(b.id)}</strong> · ${b.rows.slice(0, 4).map(([, v]) => esc(v)).join(' · ')}`;
    agOk.disabled = false;
    agNo.disabled = false;
    agStatus.textContent = '';
    agStatus.classList.remove('no');
    setAgOpen(true);
  }
  const decide = (ok) => {
    if (!agBooking) return;
    const id = agBooking.id;
    addMsg(ok
      ? `Бронь № ${id} подтверждена администратором ${companyName()}. Ждём вас!`
      : `К сожалению, на выбранное время по заявке № ${id} мест нет. Напишите другое время — подберём ближайшее свободное окно.`, 'in');
    agOk.disabled = true;
    agNo.disabled = true;
    agStatus.textContent = ok ? 'Подтверждено' : 'Нет мест';
    agStatus.classList.toggle('no', !ok);
  };
  agOk.addEventListener('click', () => decide(true));
  agNo.addEventListener('click', () => decide(false));
  agToggle.addEventListener('click', () => {
    if (!agCard.hidden) { setAgOpen(false); return; }
    if (agBooking) setAgOpen(true); else renderAdmin(AG_SAMPLE);
  });
  $('#liveBot').href = 'https://' + ['t', 'me'].join('.') + '/cyberopbot';

  /* ---------- sending ---------- */
  const queue = [];
  let busy = false;
  const pump = () => {
    if (busy || !queue.length) return;
    busy = true;
    const text = queue.shift();
    statusEl.textContent = 'печатает…';
    const typing = append(node('typing-bubble', '<i></i><i></i><i></i>'));
    typing.setAttribute('aria-label', 'Бот печатает');
    let replies;
    try {
      replies = respond(text);
    } catch (err) {
      console.error(err);
      flow.step = null;
      replies = [T('Не получилось обработать сообщение. Попробуйте переформулировать — или напишите «забронировать».')];
    }
    const size = replies.reduce((a, r) => a + (r.text ? r.text.length : 120), 0);
    setTimeout(() => {
      typing.remove();
      replies.forEach(show);
      statusEl.textContent = 'в сети';
      busy = false;
      pump();
    }, reduceMotion ? 80 : 520 + Math.min(size * 3, 700));
  };

  const syncInput = () => {
    sendBtn.classList.toggle('is-empty', !input.value.trim());
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 104) + 'px';
  };
  const send = (value) => {
    const text = String(value === undefined ? input.value : value).trim();
    if (!text) { input.focus(); return; }
    addMsg(text, 'out');
    if (value === undefined) { input.value = ''; syncInput(); }
    queue.push(text);
    pump();
  };

  form.addEventListener('submit', (e) => { e.preventDefault(); send(); });
  sendBtn.addEventListener('click', (e) => { e.preventDefault(); send(); input.focus(); });
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey) return;
    if (e.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    send();
  });
  input.addEventListener('input', syncInput);
  $$('.tg-chip').forEach((c) => c.addEventListener('click', () => send(c.dataset.q)));

  /* ---------- knowledge sync ---------- */
  const syncIdentity = () => {
    const name = companyName();
    botName.textContent = name;
    avatar.textContent = initialsOf(name);
  };
  const lineCount = () => {
    const n = kbInput.value.split(/\r?\n/).filter((l) => l.trim()).length;
    return `${n} ${plural(n, LINE_FORMS)}`;
  };
  let noteTimer = 0, editTimer = 0;
  const flashNote = (text) => {
    clearTimeout(noteTimer);
    kbNote.classList.add('ok');
    kbNote.textContent = text;
    noteTimer = setTimeout(() => { kbNote.classList.remove('ok'); kbNote.textContent = KB_NOTE_IDLE; }, 3200);
  };
  const resetChat = (note) => {
    queue.length = 0;
    flow.step = null;
    session.offered = false;
    session.awaitContact = false;
    agBooking = null;
    setAgOpen(false);
    chat.innerHTML = '<div class="tg-date">Сегодня</div>';
    if (note) addNote(note);
    addMsg(greeting(readKB()), 'in');
  };
  const onEdit = () => {
    syncIdentity();
    clearTimeout(editTimer);
    editTimer = setTimeout(() => {
      flashNote(`Изменения применены · ${lineCount()}`);
      addNote(`База знаний обновлена · ${lineCount()}`);
    }, 700);
  };
  companyInput.addEventListener('input', onEdit);
  kbInput.addEventListener('input', onEdit);
  $('#kbUpdate').addEventListener('click', () => {
    clearTimeout(editTimer);
    syncIdentity();
    resetChat(`Знания обновлены · ${lineCount()} · диалог начат заново`);
    flashNote(`Знания обновлены · ${lineCount()}`);
  });

  syncIdentity();
  syncInput();
  resetChat();

  /* ================= ROI calculator ================= */
  const rInq = $('#rInq');
  const rCheck = $('#rCheck');
  const roiBig = $('#roiBig');
  const LOST = 0.30, RECOVER = 0.85, CONV = 0.45, PLAN = 990; // 30% как в тексте
  let shown = 0, roiFrame = 0;
  const animateTo = (target) => {
    cancelAnimationFrame(roiFrame);
    const from = shown, start = performance.now(), dur = reduceMotion ? 1 : 500;
    const tick = (t) => {
      const k = clamp((t - start) / dur);
      shown = from + (target - from) * easeOut(k);
      roiBig.textContent = rub(shown);
      if (k < 1) roiFrame = requestAnimationFrame(tick);
    };
    roiFrame = requestAnimationFrame(tick);
  };
  const fill = (r) => r.style.setProperty('--fill', ((r.value - r.min) / (r.max - r.min)) * 100 + '%');
  const calc = () => {
    const d = +rInq.value, c = +rCheck.value;
    fill(rInq); fill(rCheck);
    $('#oInq').textContent = d;
    $('#oCheck').textContent = rub(c);
    const lost = d * 30 * LOST;
    const saved = lost * RECOVER * CONV * c;
    $('#rLost').textContent = Math.round(lost) + ' в месяц';
    $('#rClients').textContent = '+' + Math.round(lost * RECOVER * CONV);
    $('#rYear').textContent = rub(saved * 12);
    $('#rRoi').textContent = '×' + Math.max(1, Math.round(saved / PLAN));
    animateTo(saved);
  };
  [rInq, rCheck].forEach((r) => r.addEventListener('input', calc));
  calc();

  /* ================= FAQ accordion ================= */
  const setFaq = (item, open) => {
    const panel = $('.faq-a', item);
    if (open) {
      panel.style.height = panel.firstElementChild.offsetHeight + 'px';
    } else {
      panel.style.height = panel.offsetHeight + 'px';
      void panel.offsetHeight;
      panel.style.height = '0px';
    }
    item.classList.toggle('open', open);
    $('.faq-q', item).setAttribute('aria-expanded', String(open));
  };
  $$('.faq-item').forEach((item) => {
    $('.faq-a', item).addEventListener('transitionend', (e) => {
      if (e.propertyName === 'height' && item.classList.contains('open')) e.currentTarget.style.height = 'auto';
    });
    $('.faq-q', item).addEventListener('click', () => {
      const open = !item.classList.contains('open');
      $$('.faq-item.open').forEach((o) => setFaq(o, false));
      if (open) setFaq(item, true);
    });
  });

  /* ================= order modal ================= */
  const PLANS = {
    Trial: { name: 'Trial (Пробный)', price: '0 ₽ / 7 дней', free: true },
    Drive: { name: 'Drive (Драйв)', price: '990 ₽ / мес' },
    Turbo: { name: 'Turbo (Турбо)', price: '1 990 ₽ / мес' },
    Custom: { name: 'Custom (Под ключ)', price: '5 990 ₽ разово' },
  };
  const METHODS = { sbp: 'СБП', card: 'Банковская карта', free: 'Бесплатный тест' };
  const modal = $('#orderModal');
  const orderForm = $('#orderForm');
  const confirmStep = $('#confirmStep');
  const payBox = $('#payMethods');
  const bInput = $('#oBiz');
  const uInput = $('#oUser');
  const tInput = $('#oToken');
  const err = $('#oErr');
  const copyStatus = $('#copyStatus');
  let lastFocus = null;
  let currentPlan = 'Drive';
  let requestText = '';

  const renderMethods = (plan) => {
    const opts = plan.free ? ['free'] : ['sbp', 'card'];
    payBox.innerHTML = opts.map((v, i) =>
      `<label class="pay-opt"><input type="radio" name="payMethod" value="${v}"${i === 0 ? ' checked' : ''}><span>${METHODS[v]}</span></label>`
    ).join('');
  };
  const setStep = (n) => {
    modal.dataset.step = String(n);
    orderForm.hidden = n !== 1;
    confirmStep.hidden = n !== 2;
    $$('.modal-steps i', modal).forEach((d, i) => d.classList.toggle('on', i < n));
    $('#modalStepLabel').textContent = n === 1 ? 'Шаг 1 из 2 · Заказ и оплата' : 'Шаг 2 из 2 · Подтверждение';
    $('#modalTitle').textContent = n === 1 ? 'Оформление тарифа' : 'Заявка готова';
  };

  const openModal = (slug) => {
    lastFocus = document.activeElement;
    currentPlan = PLANS[slug] ? slug : 'Drive';
    const plan = PLANS[currentPlan];
    orderForm.reset();
    $('#oPlanName').textContent = plan.name;
    $('#oPlanPrice').textContent = plan.price;
    renderMethods(plan);
    err.textContent = '';
    copyStatus.textContent = '';
    setStep(1);
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => bInput.focus(), 60);
  };
  const closeModal = () => {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  };
  $$('[data-plan]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); closeMenu(); openModal(b.dataset.plan); }));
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

  const makeCode = () =>
    'AX-' + Date.now().toString(36).slice(-4).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();

  const goConfirm = () => {
    const biz = bInput.value.trim().replace(/\s+/g, ' ');
    if (biz.length < 2 || biz.length > 60) { err.textContent = 'Укажите название бизнеса: от 2 до 60 символов.'; bInput.focus(); return; }
    let u = uInput.value.trim();
    if (u && !u.startsWith('@')) u = '@' + u;
    if (!/^@[A-Za-z0-9_]{5,32}$/.test(u)) { err.textContent = 'Укажите корректный @username: 5–32 символа, латиница, цифры и «_».'; uInput.focus(); return; }
    const token = tInput.value.trim();
    if (token && !/^\d{6,12}:[A-Za-z0-9_-]{30,50}$/.test(token)) { err.textContent = 'Токен выглядит некорректно. Формат: 123456789:AA… — или оставьте поле пустым.'; tInput.focus(); return; }
    err.textContent = '';

    const plan = PLANS[currentPlan];
    const checked = $('input[name="payMethod"]:checked', orderForm);
    const method = METHODS[checked ? checked.value : (plan.free ? 'free' : 'sbp')];
    const code = makeCode();
    requestText = [
      `Заявка ${code}`,
      `Тариф: ${plan.name} — ${plan.price}`,
      `Способ оплаты: ${method}`,
      `Бизнес: ${biz}`,
      `Контакт: ${u}`,
      `Токен @BotFather: ${token ? 'готов, передам при настройке' : 'нет, нужна помощь'}`,
    ].join('\n');

    $('#sCode').textContent = code;
    $('#sPlan').textContent = `${plan.name} · ${plan.price}`;
    $('#sMethod').textContent = method;
    $('#sBiz').textContent = biz;
    $('#sUser').textContent = u;
    $('#tgGo').href = tgUrl(currentPlan);
    copyStatus.textContent = '';
    setStep(2);
    setTimeout(() => $('#copyBtn').focus(), 60);
  };

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0;left:-9999px';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err2) { ok = false; }
      ta.remove();
      return ok;
    }
  };

  $('#copyBtn').addEventListener('click', async () => {
    const ok = await copyText(requestText);
    copyStatus.textContent = ok
      ? 'Текст заявки скопирован — вставьте его в чат с ботом.'
      : 'Не удалось скопировать автоматически — выделите данные вручную.';
  });
  $('#tgGo').addEventListener('click', () => { copyText(requestText); });
  $('#backBtn').addEventListener('click', () => { setStep(1); setTimeout(() => bInput.focus(), 60); });

  orderForm.addEventListener('submit', (e) => { e.preventDefault(); goConfirm(); });
  $('#orderNext').addEventListener('click', (e) => { e.preventDefault(); goConfirm(); });
  orderForm.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
    if (e.target.tagName !== 'INPUT') return;
    e.preventDefault();
    goConfirm();
  });

  /* ================= billing period ================= */
  const billPill = $('#billPill');
  const tweenPrice = (el, to) => {
    const from = Number(el.dataset.v);
    el.dataset.v = String(to);
    cancelAnimationFrame(el._raf);
    if (reduceMotion || from === to) { el.textContent = rub(to); return; }
    const t0 = performance.now();
    const step = (t) => {
      const p = easeOut(clamp((t - t0) / 450));
      el.textContent = rub(from + (to - from) * p);
      if (p < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
  };
  const setBilling = (period) => {
    const yearly = period === 'year';
    billPill.dataset.period = period;
    $$('.bill-opt', billPill).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.period === period)));
    $$('[data-plan-price]').forEach((el) => {
      const value = Number(yearly ? el.dataset.y : el.dataset.m);
      tweenPrice(el, value);
      el.parentElement.querySelector('[data-per]').textContent = yearly ? '/ мес · при оплате за год' : '/ мес';
      PLANS[el.dataset.planPrice].price = `${rub(value)} / мес${yearly ? ' · оплата за год' : ''}`;
    });
  };
  $$('.bill-opt', billPill).forEach((b) => b.addEventListener('click', () => setBilling(b.dataset.period)));

  /* ================= magnetic CTAs ================= */
  if (finePointer && !reduceMotion) {
    const PULL = 5;
    $$('.nav-cta, .btn-primary').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
        const dy = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
        btn.style.setProperty('--mx', `${(dx * PULL).toFixed(2)}px`);
        btn.style.setProperty('--my', `${(dy * PULL).toFixed(2)}px`);
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.removeProperty('--mx');
        btn.style.removeProperty('--my');
      });
    });
  }

  $('#year').textContent = new Date().getFullYear();
})();
