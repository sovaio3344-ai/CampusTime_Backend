const $ = s => document.querySelector(s);
const mins = t => { const a = t.split(':'); return +a[0] * 60 + +a[1] };
const fmt = n => { n = ((n % 1440) + 1440) % 1440; return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0') };
const T = 2, NOW = '09:20', NM = T * 1440 + mins(NOW); // Среда, 2 декабря 2026

const MONTHS = [
    {
        name: 'Декабрь 2026',
        prevLabel: 'Ноябрь',
        nextLabel: 'Январь',
        startBlank: 1, // 1 декабря 2026 — вторник (0=Пн, 1=Вт)
        totalDays: 31,
        weekIndex: 0
    },
    {
        name: 'Январь 2027',
        prevLabel: 'Декабрь',
        nextLabel: 'Февраль',
        startBlank: 4, // 1 января 2027 — пятница
        totalDays: 31,
        weekIndex: 1
    }
];

const DAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const DAYS = DAYS_SHORT.map((d, i) => [d, i + 30, 'ноя']);

const P = {
    home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    ai: 'M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z',
    cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
    tasks: 'M5 4h14v16H5zM9 9l2 2 4-4M9 16h6',
    nav: 'M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2'
};
const ic = n => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;

function isDarkTheme() {
    const t = document.documentElement.dataset.theme;
    if (t === 'dark') return true;
    if (t === 'light') return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function getLogoSvg() {
    const isDark = document.documentElement.dataset.theme === 'dark'
        || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme:dark)').matches);
    const src = isDark ? './logo-white.svg' : './logo-black.svg';
    return `<img class="mp-logo-img" src="${src}" alt="Московский Политех">`;
}
function syncLogos() {
    if ($('#logo-aside')) $('#logo-aside').innerHTML = getLogoSvg();
    if ($('#logo-mtop')) $('#logo-mtop').innerHTML = getLogoSvg();
    if ($('#auth') && !$('#auth').hidden && $('#ac')) {
        const btnText = $('#ac').querySelector('button[data-a="login"]') ? 'Войти через ЛК' : '';
        if (btnText) {
            $('#ac').innerHTML = `<div class="logo" style="justify-content:center; margin-bottom:24px;">${getLogoSvg()}</div>
                <h1 style="text-align:center;">CampusTime</h1>
                <p class="mu" style="text-align:center; margin-bottom:24px;">Расписание, дедлайны и дорога до корпусов Политеха в одном месте.</p>
                <button class="btn" data-a="login">${btnText}</button>`;
        }
    }
}

/* Вкладка Профиль убрана из навигации — открывается только кнопкой справа сверху */
const NAV = [
    ['home', 'Главная', 'Главная'],
    ['ai', 'ИИ-ассистент', 'Чат'],
    ['cal', 'Расписание', 'Пары'],
    ['tasks', 'Задания', 'Задания'],
    ['nav', 'Навигация', 'Карта']
];
const pl = (n, a) => a[n % 10 == 1 && n % 100 != 11 ? 0 : (n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14)) ? 1 : 2];

const SAFETY_BUFFER = 5;

const STREAK_DAYS = 4;

const REWARDS = [
    { id: 'r1', icon: '⚡', title: 'Анти-дедлайнов: 5', sub: 'Количественное · 3 из 5 вовремя', msg: '«Анти-дедлайнов: 5»: сдано 3 из 5 работ без просрочек.' },
    { id: 'r2', icon: '🔥', title: 'Серия 10 дней', sub: `Количественное · ${STREAK_DAYS} из 10 дней`, msg: `«Серия 10 дней»: ритм держится ${STREAK_DAYS} дня подряд.` },
    { id: 'r3', icon: '✅', title: 'Первый вход', sub: 'Разовое · аккаунт подключён', msg: '«Первый вход»: ты успешно вошёл в CampusTime.' },
    { id: 'r4', icon: '📋', title: 'План дедлайнов', sub: 'Разовое · список задач открыт', msg: '«План дедлайнов»: все текущие работы собраны в одном месте.' },
    { id: 'r5', icon: '📚', title: 'Пар закрыто: 30', sub: 'Количественное · 18 из 30 пар', msg: '«Пар закрыто: 30»: учтено 18 пар по расписанию.' },
    { id: 'r6', icon: '🗺️', title: 'Маршрутов: 10', sub: 'Количественное · 6 из 10 проверок', msg: '«Маршрутов: 10»: проверено 6 маршрутов до корпусов.' }
];

const ADDRESS_POOL = [
    { label: 'м. Бескудниково, Дмитровское ш., 82', tag: 'Метро · ~42 мин', mins: 42 },
    { label: 'м. Электрозаводская, ул. Большая Семёновская, 21', tag: 'Метро · ~12 мин', mins: 12 },
    { label: 'м. ВДНХ, проспект Мира, 150', tag: 'Метро · ~25 мин', mins: 25 },
    { label: 'м. Сокол, Ленинградский проспект, 75', tag: 'Метро · ~38 мин', mins: 38 },
    { label: 'м. Автозаводская, ул. Ленинская Слобода, 19', tag: 'Метро · ~32 мин', mins: 32 },
    { label: 'м. Тверская, ул. Тверская, 12', tag: 'Метро · ~35 мин', mins: 35 },
    { label: 'м. Университет, Ломоносовский проспект, 23', tag: 'Метро · ~48 мин', mins: 48 },
    { label: 'м. Бауманская, ул. Бауманская, 42', tag: 'Метро · ~14 мин', mins: 14 },
    { label: 'м. Курская, ул. Земляной Вал, 33', tag: 'Метро · ~22 мин', mins: 22 },
    { label: 'м. Комсомольская, Комсомольская пл., 2', tag: 'Метро · ~20 мин', mins: 20 }
];

const DORMS = [
    { id: 'd1', name: 'Общежитие №1', gen: 'общежития №1', addr: 'ул. Малая Семёновская, 12', metro: 'м. Электрозаводская', lat: 55.784369, lon: 37.711060 },
    { id: 'd2', name: 'Общежитие №2', gen: 'общежития №2', addr: 'ул. 7-я Парковая, 9/26', metro: 'м. Первомайская / Измайловская', lat: 55.796416, lon: 37.793585 },
    { id: 'd3', name: 'Общежитие №3', gen: 'общежития №3', addr: 'ул. 1-я Дубровская, 16А, стр. 2', metro: 'м. Дубровка / Пролетарская', lat: 55.722989, lon: 37.672136 },
    { id: 'd4', name: 'Общежитие №4', gen: 'общежития №4', addr: 'ул. 800-летия Москвы, 28, к. 1', metro: 'м. Яхромская / Лианозово', lat: 55.879561, lon: 37.562856 },
    { id: 'd5', name: 'Общежитие №5', gen: 'общежития №5', addr: 'ул. Михалковская, 7, к. 3', metro: 'МЦК Коптево / м. Водный стадион', lat: 55.83717, lon: 37.53448 },
    { id: 'd6', name: 'Общежитие №6', gen: 'общежития №6', addr: 'ул. Бориса Галушкина, 9', metro: 'м. ВДНХ', lat: 55.824637, lon: 37.655158 },
    { id: 'd7', name: 'Общежитие №7', gen: 'общежития №7', addr: 'ул. Павла Корчагина, 20А, к. 3', metro: 'м. ВДНХ / Алексеевская', lat: 55.8154, lon: 37.6562 },
    { id: 'd8', name: 'Общежитие №8', gen: 'общежития №8', addr: 'Рижский проезд, 15, к. 2', metro: 'м. Рижская / ВДНХ', lat: 55.8120, lon: 37.6524 },
    { id: 'd9', name: 'Общежитие №9', gen: 'общежития №9', addr: 'Рижский проезд, 15, к. 1', metro: 'м. Рижская / ВДНХ', lat: 55.8124, lon: 37.6531 },
    { id: 'd10', name: 'Общежитие №10', gen: 'общежития №10', addr: '1-й Балтийский пер., 6/21, к. 3', metro: 'м. Сокол / Войковская', lat: 55.8098, lon: 37.52022 },
    { id: 'd11', name: 'Общежитие №11', gen: 'общежития №11', addr: 'ул. Павла Корчагина, 22А, к. 2', metro: 'м. ВДНХ / Алексеевская', lat: 55.81942, lon: 37.66433 },
    { id: 'home', name: 'Из дома', gen: 'дома', addr: 'Домашний адрес из профиля', metro: 'Общественный транспорт', lat: 55.755819, lon: 37.617644 }
];

const CAMPUSES = [
    { id: 'bs', name: 'Большая Семёновская', dat: 'корпуса на Большой Семёновской', addr: 'ул. Большая Семёновская, 38', metro: 'м. Электрозаводская', lat: 55.781326, lon: 37.711334 },
    { id: 'pk', name: 'Павла Корчагина', dat: 'корпуса на Павла Корчагина', addr: 'ул. Павла Корчагина, 22', metro: 'м. ВДНХ / Алексеевская', lat: 55.816812, lon: 37.658124 },
    { id: 'av', name: 'Автозаводская', dat: 'корпуса на Автозаводской', addr: 'ул. Автозаводская, 16', metro: 'м. Автозаводская', lat: 55.706118, lon: 37.656214 },
    { id: 'pr', name: 'Прянишникова', dat: 'корпуса на Прянишникова', addr: 'ул. Прянишникова, 2А', metro: 'МЦК Коптево / м. Войковская', lat: 55.833912, lon: 37.543918 },
    { id: 'mk', name: 'Михалковская', dat: 'корпуса на Михалковской', addr: 'ул. Михалковская, 7', metro: 'МЦК Коптево / м. Водный стадион', lat: 55.839524, lon: 37.529115 }
];

const TRAVEL_MATRIX = {
    d1: { bs: 3, pk: 23, av: 25, pr: 37, mk: 39 },
    d2: { bs: 21, pk: 31, av: 42, pr: 44, mk: 43 },
    d3: { bs: 27, pk: 39, av: 10, pr: 43, mk: 45 },
    d4: { bs: 46, pk: 42, av: 55, pr: 23, mk: 25 },
    d5: { bs: 40, pk: 40, av: 52, pr: 4, mk: 1 },
    d6: { bs: 20, pk: 8, av: 35, pr: 35, mk: 34 },
    d7: { bs: 16, pk: 2, av: 31, pr: 36, mk: 38 },
    d8: { bs: 16, pk: 1, av: 31, pr: 35, mk: 37 },
    d9: { bs: 15, pk: 2, av: 30, pr: 35, mk: 37 },
    d10: { bs: 36, pk: 37, av: 42, pr: 9, mk: 11 },
    d11: { bs: 14, pk: 3, av: 30, pr: 35, mk: 37 },
    home: { bs: 42, pk: 48, av: 44, pr: 52, mk: 52 }
};

let nid = 0;
const E = (d, s, e, t, r, k, w = 0) => ({ id: ++nid, d, s, e, t, r: r || '', k: k || 'pair', st: '', rep: '', w });

const S = {
    tab: 'home',
    monthIdx: 0,
    selectedDayNum: 2, // 2 декабря 2026
    role: 's',
    off: false,
    dormId: 'd3',
    campusId: 'bs',
    geoMins: null,
    geoCoords: null,
    form: false,
    force: 0,
    group: '261-333',
    customHome: '',
    addrQuery: '',
    showSuggest: false,
    showWelcomeBadge: true,
    notifOpen: false,
    avatarUrl: '',
    activeGraphDay: 2,
    notifs: [
        { id: 1, kind: 'lab', title: 'Сдача лабораторной №3 по Программированию', text: 'Временное напоминание: срок сдачи в пятницу до 23:59.', time: 'Временное · до 04.12', unread: true },
        { id: 2, kind: 'lab', title: 'Лабораторная №2 по Офисным приложениям', text: 'Временное напоминание: проверь оформление перед отправкой.', time: 'Временное · до 06.12', unread: true },
        { id: 3, kind: 'staff', title: 'Староста группы 261-333', text: 'Канал готов для объявлений старосты и администратора о переносах и собраниях.', time: 'От старосты', unread: false }
    ],
    ev: [
        E(0, '10:40', '12:10', 'Программирование', 'ауд. 412', 'pair', 0),
        E(1, '09:00', '10:30', 'Математический анализ', 'ауд. 305', 'pair', 0),
        E(1, '10:40', '12:10', 'Введение в проектную деятельность', 'ауд. 508', 'pair', 0),
        E(2, '12:20', '13:50', 'Математический анализ', 'ауд. 305', 'pair', 0),
        E(3, '09:00', '10:30', 'Математический анализ', 'ауд. 305', 'pair', 0),
        E(3, '10:40', '12:10', 'Программирование', 'ауд. 412', 'pair', 0),
        E(3, '14:00', '15:30', 'Физика', 'ауд. 210', 'pair', 0),
        E(4, '10:40', '12:10', 'Офисные приложения', 'ауд. 301', 'pair', 0),
        E(4, '12:20', '13:50', 'Физика', 'ауд. 210', 'pair', 0),
        E(1, '10:40', '12:10', 'Математический анализ', 'ауд. 305', 'pair', 1),
        E(3, '10:40', '12:10', 'Программирование', 'ауд. 412', 'pair', 1),
        E(4, '12:20', '13:50', 'Физика', 'ауд. 210', 'pair', 1)
    ],
    tasks: [
        { id: 1, t: 'Лабораторная работа №3', dat: 'лабораторной №3', c: 'Программирование', dl: [4, '23:59'], d: 4, n: 37 },
        { id: 2, t: 'Лабораторная работа №2', dat: 'лабораторной №2', c: 'Офисные приложения', dl: [6, '23:59'], d: 3, n: 52 }
    ],
    msgs: [{ u: 0, t: 'Привет! Отвечаю по расписанию, дедлайнам и маршрутам до корпусов Политеха. С чего начнём?' }]
};

const getDorm = () => DORMS.find(d => d.id === S.dormId) || DORMS[0];
const getCampus = () => CAMPUSES.find(c => c.id === S.campusId) || CAMPUSES[0];

function baseTravelMins() {
    if (S.dormId === 'geo' && S.geoMins) return S.geoMins;
    if (S.dormId === 'home' && S.customHome) {
        const hit = ADDRESS_POOL.find(x => x.label.toLowerCase() === S.customHome.toLowerCase());
        if (hit) return hit.mins;
        return 42;
    }
    const row = TRAVEL_MATRIX[S.dormId] || TRAVEL_MATRIX.d1;
    return row[S.campusId] || 30;
}

function travelMins() {
    return baseTravelMins() + SAFETY_BUFFER;
}

function fromLabel() {
    if (S.dormId === 'geo') return 'твоей геолокации';
    if (S.dormId === 'home') return S.customHome ? `дома (${S.customHome})` : 'дома';
    return getDorm().gen;
}

function yandexMapUrls() {
    const camp = getCampus();
    if (S.dormId === 'home' && S.customHome) {
        const fromEnc = encodeURIComponent(S.customHome);
        const toEnc = encodeURIComponent(`Москва, ${camp.addr}`);
        return {
            widgetUrl: `https://yandex.ru/map-widget/v1/?rtext=${fromEnc}~${toEnc}&rtt=mt&z=11`,
            external: `https://yandex.ru/maps/?rtext=${fromEnc}~${toEnc}&rtt=mt`
        };
    }
    const d = (S.dormId === 'geo' && S.geoCoords)
        ? { lat: S.geoCoords.lat, lon: S.geoCoords.lon }
        : getDorm();

    return {
        widgetUrl: `https://yandex.ru/map-widget/v1/?rtext=${d.lat},${d.lon}~${camp.lat},${camp.lon}&rtt=mt&z=11`,
        external: `https://yandex.ru/maps/?rtext=${d.lat},${d.lon}~${camp.lat},${camp.lon}&rtt=mt`
    };
}

function weekdayForDate(monthIdx, dayNum) {
    const m = MONTHS[monthIdx] || MONTHS[0];
    return (m.startBlank + dayNum - 1) % 7;
}

function weekBucketForDate(monthIdx, dayNum) {
    const m = MONTHS[monthIdx] || MONTHS[0];
    const slot = m.startBlank + dayNum - 1;
    return Math.min(1, Math.floor(slot / 7) + m.weekIndex);
}

async function loadSchedule(group) {
    if (!group) {
        toast('Введите номер группы');
        return;
    }
    toast(`Загрузка расписания для ${group}...`);
    try {
        const today = new Date().toISOString().split('T')[0];
        const response = await fetch(`/schedule?group=${encodeURIComponent(group)}&date=${today}`);
        if (!response.ok) throw new Error('Группа не найдена');
        const data = await response.json();
        S.ev = S.ev.filter(e => e.k === 'own');
        let count = 0;
        if (data && data.grid) {
            data.grid.forEach((dayLessons, dayIndex) => {
                if (!dayLessons) return;
                dayLessons.forEach(lessonList => {
                    if (lessonList && lessonList.length > 0) {
                        lessonList.forEach(lesson => {
                            if (lesson.subject) {
                                const start = lesson.time ? lesson.time.split('-')[0].trim() : '09:00';
                                const end = lesson.time ? lesson.time.split('-')[1].trim() : '10:30';
                                S.ev.push(E(dayIndex, start, end, lesson.subject, lesson.audience ? lesson.audience.join(', ') : '', 'pair', 0));
                                count++;
                            }
                        });
                    }
                });
            });
        }
        S.group = group;
        toast(count === 0 ? 'На эту неделю пар нет' : `Расписание для ${group} загружено`);
        render();
    } catch (error) {
        console.error(error);
        toast(`Не удалось загрузить данные для ${group}. Проверьте сервер.`);
        render();
    }
}

const TOUR = [
    ['Ассистент для пробуждения', 'Считает подъём и выход с учётом дороги от общежития или домашнего адреса и запаса на проходную.', 'tab', 'home', 'Главная'],
    ['Интерактивные Яндекс.Карты', 'Выбирай общежитие или адрес дома и нужный корпус — маршрут строится сразу в навигаторе.', 'tab', 'nav', 'Навигация'],
    ['Умный календарь', 'Сетка месяца, события по дням и полоса тайминга перед первой парой.', 'tab', 'cal', 'Расписание'],
    ['Ранжирование задач', 'Подсказывает, за что браться первым — по дедлайнам и реальной сложности.', 'tab', 'tasks', 'Задания']
];

function tourIllustration(i) {
    if (i === 0) {
        return `<svg viewBox="0 0 440 165" fill="none">
          <rect x="18" y="12" width="404" height="140" rx="20" fill="var(--sf)" stroke="var(--ln)"/>
          <rect x="38" y="32" width="54" height="54" rx="16" fill="var(--rd-light)"/>
          <circle cx="65" cy="59" r="14" stroke="var(--rd)" stroke-width="2.5"/>
          <path d="M65 51v8l5 3" stroke="var(--rd)" stroke-width="2.5" stroke-linecap="round"/>
          <text x="108" y="52" fill="var(--mu)" font-family="Onest, sans-serif" font-size="11" font-weight="700">БУДИЛЬНИК И ВЫХОД</text>
          <text x="108" y="79" fill="var(--tx)" font-family="Onest, sans-serif" font-size="21" font-weight="800">Подъём 08:10 · Выход 08:50</text>
          <rect x="38" y="106" width="114" height="28" rx="9" fill="var(--blue-light)"/>
          <text x="95" y="124" text-anchor="middle" fill="var(--blue)" font-family="Onest, sans-serif" font-size="11" font-weight="700">Дорога 32 мин</text>
          <rect x="162" y="106" width="128" height="28" rx="9" fill="var(--pur-light)"/>
          <text x="226" y="124" text-anchor="middle" fill="var(--pur)" font-family="Onest, sans-serif" font-size="11" font-weight="700">+5 мин на проходную</text>
          <rect x="300" y="106" width="102" height="28" rx="9" fill="var(--rd)"/>
          <text x="351" y="124" text-anchor="middle" fill="#fff" font-family="Onest, sans-serif" font-size="11" font-weight="700">Пара в 09:30</text>
        </svg>`;
    }
    if (i === 1) {
        return `<svg viewBox="0 0 440 165" fill="none">
          <rect x="18" y="12" width="404" height="140" rx="20" fill="var(--sf)" stroke="var(--ln)"/>
          <path d="M18 56h404M18 110h404M132 12v140M296 12v140" stroke="var(--ln)" stroke-width="2"/>
          <rect x="148" y="26" width="68" height="36" rx="10" fill="var(--pur-light)"/>
          <rect x="312" y="84" width="76" height="44" rx="12" fill="var(--blue-light)"/>
          <path d="M80 122 L154 96 L212 62 L324 44" stroke="var(--rd)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="80" cy="122" r="10" fill="var(--sf)" stroke="var(--rd)" stroke-width="4.5"/>
          <path d="M324 20c-9 0-16 7-16 16 0 11 16 24 16 24s16-13 16-24c0-9-7-16-16-16z" fill="var(--rd)"/>
          <circle cx="324" cy="36" r="5" fill="#fff"/>
          <rect x="172" y="102" width="122" height="36" rx="12" fill="var(--sf)" stroke="var(--ln)"/>
          <text x="233" y="125" text-anchor="middle" fill="var(--tx)" font-family="Onest, sans-serif" font-size="14" font-weight="800">24 мин · 1.8 км</text>
        </svg>`;
    }
    if (i === 2) {
        return `<svg viewBox="0 0 440 165" fill="none">
          <rect x="18" y="12" width="404" height="140" rx="20" fill="var(--sf)" stroke="var(--ln)"/>
          <rect x="38" y="28" width="90" height="28" rx="8" fill="var(--s2)" stroke="var(--ln)"/>
          <text x="83" y="46" text-anchor="middle" fill="var(--tx)" font-family="Onest, sans-serif" font-size="11" font-weight="600">Подготовка</text>
          <rect x="134" y="28" width="114" height="28" rx="8" fill="var(--blue-light)"/>
          <text x="191" y="46" text-anchor="middle" fill="var(--blue)" font-family="Onest, sans-serif" font-size="11" font-weight="700">Дорога 32 мин</text>
          <rect x="254" y="28" width="148" height="28" rx="8" fill="var(--rd)"/>
          <text x="328" y="46" text-anchor="middle" fill="#fff" font-family="Onest, sans-serif" font-size="11" font-weight="700">10:40 Программирование</text>
          <rect x="38" y="70" width="364" height="64" rx="14" fill="var(--s2)"/>
          <rect x="52" y="82" width="5" height="40" rx="2.5" fill="var(--rd)"/>
          <text x="70" y="100" fill="var(--tx)" font-family="Onest, sans-serif" font-size="14" font-weight="700">Программирование · ауд. 412</text>
          <text x="70" y="119" fill="var(--mu)" font-family="Onest, sans-serif" font-size="12">Сетка месяца · Синхронизировано</text>
        </svg>`;
    }
    return `<svg viewBox="0 0 440 165" fill="none">
      <rect x="18" y="12" width="404" height="140" rx="20" fill="var(--sf)" stroke="var(--ln)"/>
      <rect x="36" y="26" width="368" height="50" rx="12" fill="var(--s2)"/>
      <text x="52" y="47" fill="var(--tx)" font-family="Onest, sans-serif" font-size="13" font-weight="700">Лабораторная работа №3</text>
      <rect x="324" y="34" width="66" height="22" rx="7" fill="var(--rd-light)"/>
      <text x="357" y="49" text-anchor="middle" fill="var(--rd)" font-family="Onest, sans-serif" font-size="11" font-weight="700">Срочно</text>
      <rect x="52" y="60" width="244" height="6" rx="3" fill="var(--ln)"/>
      <rect x="52" y="60" width="196" height="6" rx="3" fill="var(--rd)"/>
      <rect x="36" y="86" width="368" height="50" rx="12" fill="var(--s2)"/>
      <text x="52" y="107" fill="var(--tx)" font-family="Onest, sans-serif" font-size="13" font-weight="700">Лабораторная работа №2</text>
      <rect x="312" y="94" width="78" height="22" rx="7" fill="var(--pur-light)"/>
      <text x="351" y="109" text-anchor="middle" fill="var(--pur)" font-family="Onest, sans-serif" font-size="11" font-weight="700">В фокусе</text>
      <rect x="52" y="120" width="244" height="6" rx="3" fill="var(--ln)"/>
      <rect x="52" y="120" width="142" height="6" rx="3" fill="var(--pur)"/>
    </svg>`;
}

function toast(t) {
    const e = $('#toast');
    e.textContent = t;
    e.classList.add('on');
    clearTimeout(toast.h);
    toast.h = setTimeout(() => e.classList.remove('on'), 2600);
}
const sorted = a => a.slice().sort((x, y) => x.s < y.s ? -1 : 1);
const est = k => k.d * 1.5;
const dlT = k => (k.dl[0] === T ? 'Сегодня' : k.dl[0] === T + 1 ? 'Завтра' : DAYS[k.dl[0]][0]) + ', ' + k.dl[1];
function prio(k) {
    const abs = k.dl[0] * 1440 + mins(k.dl[1]), r = est(k) / ((abs - NM) / 60), st = abs - est(k) * 120;
    return { r, lbl: r >= .15 ? 'Срочно' : r >= .04 ? 'Скоро' : 'В фокусе', start: st <= NM ? 'уже пора начинать' : DAYS[Math.floor(st / 1440)][0] + ' ' + fmt(st) };
}
const ranked = () => S.tasks.slice().sort((a, b) => prio(b).r - prio(a).r);
const pairs = (d, w = 0) => sorted(S.ev.filter(x => x.d === d && x.w === w && x.k === 'pair' && x.st !== 'x'));

const demo = () => `<label class="sw"><input type="checkbox" data-a="off" class="off"><span>ЛК недоступен (демо сбоя)</span></label><label class="sw"><input type="checkbox" data-a="mod" class="mod2"><span>Режим старосты</span></label>`;

const evH = (x, hl) => `<li class="ev ${x.k} ${x.st} ${hl ? 'hl' : ''}"><div class="t">${x.s}<br><small>${x.e}</small></div><div class="b"><b>${x.t}</b><div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:4px">${x.r ? `<span class="mu">${x.r}</span>` : ''}${x.k !== 'pair' ? '<em class="bd">Своё</em>' : ''}${x.st === 'm' ? '<em class="bd w">перенесено</em>' : ''}${x.st === 'x' ? '<em class="bd w">отменено</em>' : ''}</div>${S.role === 'm' && x.k === 'pair' && x.st !== 'x' ? `<div class="chips" style="margin-top:8px;"><button class="ghost" data-a="mv" data-v="${x.id}">+1 час</button><button class="ghost" data-a="cx" data-v="${x.id}">Отменить</button></div>` : ''}</div></li>`;
function wakeInfo() {
    const p = pairs(T + 1, 0)[0];
    if (!p) return null;
    const baseWay = baseTravelMins();
    const minsWay = travelMins();
    const res = S.off ? 20 : 10;
    const dep = mins(p.s) - minsWay - res;
    return { p, baseWay, minsWay, res, dep, up: dep - 40 };
}

function renderWaveChart(hoursList, activeIdx) {
    const w = 360, h = 104, padX = 14, padY = 14;
    const maxH = 8;
    const stepX = (w - padX * 2) / (hoursList.length - 1);
    const pts = hoursList.map((hrs, idx) => {
        const x = padX + idx * stepX;
        const y = h - padY - (Math.min(hrs, maxH) / maxH) * (h - padY * 2);
        return { x, y, hrs };
    });

    let lineD = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i], p1 = pts[i + 1];
        const cx = ((p0.x + p1.x) / 2).toFixed(1);
        lineD += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    const areaD = `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${h} L ${pts[0].x.toFixed(1)} ${h} Z`;
    const activePt = pts[activeIdx] || pts[2];

    return `<div class="wave-box">
      <div class="wave-head">
        <b>Учебная нагрузка по дням</b>
        <span>${DAYS_SHORT[activeIdx]}: ~${activePt.hrs} ч</span>
      </div>
      <svg class="wave-svg" viewBox="0 0 ${w} ${h}" fill="none">
        <defs>
          <linearGradient id="waveFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#EC2550" stop-opacity="0.34"/>
            <stop offset="65%" stop-color="#9164C9" stop-opacity="0.12"/>
            <stop offset="100%" stop-color="#9164C9" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="waveStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#EC2550"/>
            <stop offset="60%" stop-color="#9164C9"/>
            <stop offset="100%" stop-color="#2C5BBA"/>
          </linearGradient>
        </defs>
        <line x1="${padX}" y1="${h - padY}" x2="${w - padX}" y2="${h - padY}" stroke="var(--ln)" stroke-width="1" stroke-dasharray="3 4"/>
        <path d="${areaD}" fill="url(#waveFill)"/>
        <path d="${lineD}" stroke="url(#waveStroke)" stroke-width="3" stroke-linecap="round"/>
        ${pts.map((p, idx) => `<g style="cursor:pointer" data-a="graph-day" data-v="${idx}">
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${idx === activeIdx ? 6.5 : 4.2}" fill="${idx === activeIdx ? '#EC2550' : 'var(--sf)'}" stroke="${idx === activeIdx ? '#fff' : '#9164C9'}" stroke-width="2.5"/>
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="13" fill="transparent"/>
        </g>`).join('')}
      </svg>
      <div class="wave-days">
        ${DAYS_SHORT.map((d, idx) => `<span class="${idx === activeIdx ? 'active-d' : ''}">${d}</span>`).join('')}
      </div>
    </div>`;
}

const V = {
    home() {
        const td = pairs(T, 0), nx = td.find(x => x.s > NOW), first = td.find(x => x.e > NOW), top = ranked()[0], p = prio(top), gap = nx ? mins(nx.s) - mins(NOW) : 0;
        return `
        ${S.showWelcomeBadge ? `<div class="welcome-chip"><b>Отличная работа!</b><span>Ты всё успеваешь 💜</span></div>` : ''}
        <div class="card" style="margin-bottom:20px; display:flex; gap:12px; align-items:flex-end; flex-wrap:wrap;">
            <div style="flex:1; min-width:200px;">
                <label style="font-size:13px; font-weight:600; color:var(--tx); display:block; margin-bottom:6px;">Твоя группа</label>
                <input type="text" id="group-input" value="${S.group}" placeholder="Например, 261-333">
            </div>
            <button class="btn sm" data-a="load-group" style="padding:11px 22px;">Загрузить</button>
        </div>
        <h1>Привет, Валерия!</h1><p class="mu" style="font-size:15px;">Всё под рукой — расписание, дедлайны и дорога до корпусов.</p>
        
        <div class="stats">
            <div class="card stat stat-pink"><span class="ico">${ic('cal')}</span><div><b>${td.length}</b><span>${pl(td.length, ['пара', 'пары', 'пар'])} сегодня</span></div></div>
            <div class="card stat stat-blue"><span class="ico">${ic('tasks')}</span><div><b>${S.tasks.length}</b><span>задачи в работе</span></div></div>
            <div class="card stat stat-purple"><span class="ico">${ic('clock')}</span><div><b>${nx ? (Math.floor(gap / 60) ? Math.floor(gap / 60) + ' ч ' : '') + gap % 60 + ' мин' : '—'}</b><span>до следующей пары</span></div></div>
        </div>

        <div class="cols">
            <div class="card">
                <div class="row" style="margin-bottom:16px"><h2>Моё расписание</h2><button class="link" data-a="tab" data-v="cal">Календарь →</button></div>
                <ul>${td.length ? td.map(x => evH(x, x === first)).join('') : '<li class="mu">Сегодня пар нет — отличное время закрыть задачи.</li>'}</ul>
            </div>
            <div class="stack">
                <div class="card">
                    <div class="row" style="margin-bottom:16px"><h2>Мои задачи</h2><button class="link" data-a="tab" data-v="tasks">Все →</button></div>
                    <div class="dl">
                        <span class="ico">${ic('clock')}</span>
                        <div><b>${top.t}</b><br><span class="mu" style="font-size:13px">${top.c}</span><br><em class="rd" style="font-size:13px; margin-top:4px; display:block;">${dlT(top)}</em></div>
                    </div>
                    <p class="mu" style="margin:12px 0 0;font-size:13px">${p.lbl}. Начни не позже: ${p.start}</p>
                </div>

                <div class="card">
                    <div class="row"><h2>Достижения</h2><span class="bd ok">🔥 Серия: ${STREAK_DAYS} дн.</span></div>
                    <div class="rewards-grid">
                        ${REWARDS.map(r => `<button type="button" class="reward-item" data-a="reward" data-v="${r.id}">
                            <span class="reward-badge">${r.icon}</span>
                            <span class="reward-title">${r.title}</span>
                            <span class="reward-sub">${r.sub}</span>
                        </button>`).join('')}
                    </div>
                </div>

                <div class="card dark">
                    <div style="z-index:1"><h2>Нужна помощь?</h2><p>Спроси у AI-ассистента — подскажет по парам, дедлайнам и маршрутам.</p></div>
                    <button class="go" data-a="tab" data-v="ai" aria-label="Открыть ассистента">→</button>
                </div>
            </div>
        </div>`;
    },
    ai() {
        const top = ranked()[0], p = prio(top), totalEst = S.tasks.reduce((acc, k) => acc + est(k), 0), dayHours = [3.5, 5.0, 3.0, 6.5, 5.0, 2.0, 1.5];
        return `<div class="card"><div class="row"><h2>Сколько времени уйдёт</h2><button class="link" data-a="tab" data-v="tasks">К задачам →</button></div>
 <p class="mu" style="font-size:13px; margin-top:6px;">Помогает прикинуть объём задач на неделю и выбрать день, когда проще закрыть лабы.</p>
 <div class="tm">
   <div class="ring">
     <svg viewBox="0 0 132 132">
       <circle cx="66" cy="66" r="54" fill="none" stroke="var(--ln)" stroke-width="10"/>
       <circle cx="66" cy="66" r="54" fill="none" stroke="var(--rd)" stroke-width="10" stroke-linecap="round" stroke-dasharray="220 340" transform="rotate(-90 66 66)"/>
     </svg>
     <div class="ring-label"><b>~${totalEst} ч</b><small>на ${S.tasks.length} лабы</small></div>
   </div>
   ${renderWaveChart(dayHours, S.activeGraphDay)}
 </div>
 <div class="note"><span class="ico">${ic('tasks')}</span><div><b>Сначала закрой: ${top.t}</b><br><span class="mu">Оценка ~${est(top)} ч · Дедлайн ${dlT(top).toLowerCase()} · Начать не позже: ${p.start}</span></div></div></div>
 <div class="card" style="margin-top:16px"><div id="log">${S.msgs.map(m => m.u ? `<div class="m u">${m.t}</div>` : `<div class="m">${m.t}${m.conf !== undefined ? `<div class="src">${m.src.map(s => `<em class="bd">${s}</em>`).join('')}<em class="bd ${m.conf < 70 ? 'w' : 'ok'}">Уверенность ${m.conf}%</em></div>` : ''}${m.nd ? '<div class="src"><em class="bd w">Нет данных</em></div>' : ''}${m.act ? `<div class="src"><button class="ghost" data-a="${m.act[0]}" data-v="${m.act[1]}">${m.act[2]}</button></div>` : ''}</div>`).join('')}</div>
 <div class="chips">${['Во сколько вставать завтра?', 'Сколько ехать до корпуса?', 'Что по лабе №3?', 'Где аудитория 412?', 'Есть переносы пар?'].map(q => `<button class="ghost" data-a="ask" data-v="${q}">${q}</button>`).join('')}</div>
 <div class="send"><input id="q" placeholder="Напиши сообщение..." aria-label="Сообщение"><button class="btn" data-a="send" aria-label="Отправить">→</button></div></div>`;
    },
    cal() {
        const m = MONTHS[S.monthIdx] || MONTHS[0];
        const wd = weekdayForDate(S.monthIdx, S.selectedDayNum);
        const wBucket = weekBucketForDate(S.monthIdx, S.selectedDayNum);
        const list = sorted(S.ev.filter(x => x.d === wd && x.w === wBucket));
        const fp = pairs(wd, wBucket)[0];
        const first = (S.monthIdx === 0 && S.selectedDayNum === 2) ? list.find(x => x.k === 'pair' && x.e > NOW) : null;
        const res = S.off ? 20 : 10, minsWay = travelMins(), camp = getCampus();

        const cells = [];
        for (let b = 0; b < m.startBlank; b++) {
            cells.push(`<div class="cal-cell muted"></div>`);
        }
        for (let day = 1; day <= m.totalDays; day++) {
            const cWd = weekdayForDate(S.monthIdx, day);
            const cWk = weekBucketForDate(S.monthIdx, day);
            const hasEv = S.ev.some(x => x.d === cWd && x.w === cWk && x.st !== 'x');
            const isSel = day === S.selectedDayNum;
            cells.push(`<button type="button" class="cal-cell ${hasEv ? 'has-ev' : ''} ${isSel ? 'on' : ''}" data-a="pick-date" data-v="${day}">${day}</button>`);
        }

        return `<div class="row" style="margin-bottom:18px"><h1>Расписание</h1><button class="btn sm" data-a="form">${S.form ? 'Закрыть' : '+ Событие'}</button></div>
 ${S.form ? `<div class="card" style="margin-bottom:18px"><div class="f" style="margin-top:0"><label>Название<input id="f-t" placeholder="Например, тренировка"></label><div class="f2"><label>Начало<input id="f-s" type="time" value="16:00"></label><label>Конец<input id="f-e" type="time" value="17:00"></label></div><label>Повтор<select id="f-r"><option value="">Не повторять</option><option value="каждую неделю">Каждую неделю</option></select></label><label>Описание<textarea id="f-n" rows="2"></textarea></label><div class="err" id="f-err"></div><button class="btn" data-a="add">Сохранить</button></div></div>` : ''}
 <div class="cal-layout">
   <div class="card">
     <div class="cal-head">
       <button type="button" class="ghost" data-a="month" data-v="-1">← ${m.prevLabel}</button>
       <span class="cal-month-pill">${m.name}</span>
       <button type="button" class="ghost" data-a="month" data-v="1">${m.nextLabel} →</button>
     </div>
     <div class="cal-weekdays">${DAYS_SHORT.map(d => `<span>${d}</span>`).join('')}</div>
     <div class="cal-grid">${cells.join('')}</div>
   </div>
   <div class="card">
     <div class="row"><h2>${DAYS_SHORT[wd]}, ${S.selectedDayNum} ${m.name.split(' ')[0].toLowerCase()}</h2><span class="bd">${list.length ? `${list.length} ${pl(list.length, ['событие', 'события', 'событий'])}` : 'Свободно'}</span></div>
     ${fp ? `<div class="strip" aria-label="Подготовка, дорога и первая пара"><i class="h" style="flex:40">Подготовка</i><i class="h" style="flex:${minsWay + res}">В путь</i><i class="p" style="flex:${mins(fp.e) - mins(fp.s)}">1-я пара</i></div><p class="mu" style="font-size:13px; margin:8px 0 14px;">Дорога от ${fromLabel()} до ${camp.dat} займёт ${minsWay} мин · подъём в ${fmt(mins(fp.s) - minsWay - res - 40)}, выход в ${fmt(mins(fp.s) - minsWay - res)}</p>` : ''}
     <ul style="margin-top:8px">${list.length ? list.map(x => evH(x, x.k === 'pair' && (S.monthIdx !== 0 || S.selectedDayNum !== 2 || x === first))).join('') : '<li class="mu" style="padding:18px 0; text-align:center;">В этот день событий и пар нет.</li>'}</ul>
   </div>
 </div>`;
    },

    tasks() {
        return `<h1>Мои задачи</h1><p class="mu">Порядок зависит от срока и сложности. Сложность уточняют оценки студентов.</p><div class="card" style="margin-top:20px">${ranked().map(k => { const p = prio(k); return `<div class="task"><div class="row"><b>${k.t}</b><em class="bd ${p.lbl === 'Срочно' ? 'w' : 'ok'}">${p.lbl}</em></div><span class="mu" style="font-size:13px; display:block; margin:4px 0">${k.c} · Срок: ${dlT(k)}</span><div class="bar"><i style="width:${k.d * 20}%"></i></div><span class="mu" style="font-size:13px">Сложность ${k.d.toFixed(1)} из 5, около ${est(k)} ч работы. Напомню: ${p.start}.</span><div class="chips"><button class="ghost" data-a="fb" data-v="${k.id}:-0.5">Было легче</button><button class="ghost" data-a="fb" data-v="${k.id}:0">Как ожидал</button><button class="ghost" data-a="fb" data-v="${k.id}:0.5">Было сложнее</button></div></div>` }).join('')}</div>`;
    },
    nav() {
        const w = wakeInfo(), camp = getCampus(), minsWay = travelMins();
        const ymap = yandexMapUrls();

        return `<h1>Навигация</h1><p class="mu" style="margin-bottom:20px;">Выбери общежитие или домашний адрес и корпус — маршрут обновится сразу.</p>
 <div class="nav-grid">
   <div class="card" style="padding:14px">
     <div class="row" style="margin-bottom:12px; padding: 0 6px;">
       <div><b>Маршрут до ${camp.dat}</b><br><span class="mu" style="font-size:13px">${camp.addr} · ${camp.metro}</span></div>
       <em class="bd ok" style="background:var(--rd-light); color:var(--rd); border:none; font-weight:600;">В пути: ${minsWay} мин</em>
     </div>
     <div class="ymap-wrap">
        <iframe src="${ymap.widgetUrl}" allowfullscreen></iframe>
     </div>
     <div style="margin-top:14px;">
        <a class="btn sm" href="${ymap.external}" target="_blank" rel="noopener" style="width:100%;">Открыть маршрут в Яндекс.Картах ↗</a>
     </div>
   </div>

   <div class="card">
     <h2>Параметры поездки</h2>
     <p class="mu" style="margin:6px 0 16px; font-size:13px">Используются на карте, в расписании и для будильника.</p>
     <div class="f">
       <label>Откуда ты едешь
         <select data-a="dorm">
           ${S.dormId === 'geo' ? `<option value="geo" selected>По геолокации (~${S.geoMins} мин)</option>` : ''}
           ${DORMS.map(d => {
            const label = d.id === 'home'
                ? (S.customHome ? `Из дома: ${S.customHome}` : 'Из дома (укажи адрес в Профиле)')
                : `${d.name} — ${d.addr}`;
            return `<option value="${d.id}"${S.dormId === d.id ? ' selected' : ''}>${label}</option>`;
        }).join('')}
         </select>
       </label>
       <label>Куда ты едешь
         <select data-a="campus">
           ${CAMPUSES.map(c => `<option value="${c.id}"${S.campusId === c.id ? ' selected' : ''}>${c.name}</option>`).join('')}
         </select>
       </label>
     </div>
     <div class="chips" style="margin-bottom:16px;">
       <button class="ghost" data-a="geo">По геолокации</button>
       <button class="ghost" data-a="tab" data-v="me">Адрес дома</button>
     </div>
     <div class="route-summary">
       <div class="row" style="margin:0 0 10px"><span class="mu">Время в пути (+${SAFETY_BUFFER} мин запас)</span><b style="font-size:18px; color:var(--rd)">${minsWay} мин</b></div>
       ${w ? `<div class="row" style="margin:0; padding-top:10px; border-top:1px solid var(--ln)"><span class="mu" style="font-size:13px">Завтра 1-я пара в ${w.p.s}</span><span style="font-size:13px">подъём в <b>${fmt(w.up)}</b>, выход в <b>${fmt(w.dep)}</b></span></div>` : '<span class="mu">Завтра пар нет.</span>'}
     </div>
   </div>
 </div>`;
    },
    me() {
        const q = (S.addrQuery || S.customHome || '').trim().toLowerCase();
        const matches = S.showSuggest
            ? ADDRESS_POOL.filter(item => !q || item.label.toLowerCase().includes(q) || item.tag.toLowerCase().includes(q)).slice(0, 5)
            : [];

        return `<h1>Профиль</h1>
 <div class="me">
    <div class="av-wrap">
      <div class="av-squircle">${S.avatarUrl ? `<img src="${S.avatarUrl}" alt="Аватар">` : 'ВЛ'}</div>
      <button type="button" class="av-plus" data-a="pick-avatar" aria-label="Загрузить аватар" title="Загрузить аватар">+</button>
      <input type="file" id="avatar-file" accept="image/*" hidden>
    </div>
    <b style="font-size:20px; margin-top:4px;">Валерия Иванова</b>
    <span class="mu" style="font-size:14px;">Группа ${S.group} · 1 курс</span>
 </div>
 <div class="cols">
    <div class="card">
        <div class="me-r"><span class="ico">@</span><div><b>Электронная почта</b><span class="mu">valeria@edu.mospolytech.ru</span></div></div>
        <div class="me-r"><span class="ico">${ic('me')}</span><div><b>Личный кабинет</b><span class="mu">Профиль подключён</span></div></div>
        <div class="me-r"><span class="ico">${ic('tasks')}</span><div><b>Уведомления и староста</b><span class="mu">Напоминания о лабах и сообщения группы активны</span></div></div>
        
        <div class="me-r" style="flex-direction:column; align-items:stretch; gap:12px;">
            <div style="display:flex; gap:14px; align-items:center;">
                <span class="ico">${ic('nav')}</span>
                <div><b>Домашний адрес</b><span class="mu">Начни вводить адрес — подскажу ближайшие варианты</span></div>
            </div>
            <div class="addr-box">
                <input type="text" id="home-addr" value="${S.customHome || ''}" placeholder="Например: Бескудниково, Электрозаводская, ВДНХ..." autocomplete="off">
                ${matches.length ? `<div class="suggest-list" id="addr-suggest">${matches.map(m => `<button type="button" class="suggest-item" data-a="pick-home" data-v="${m.label}"><span>${m.label}</span><small>${m.tag}</small></button>`).join('')}</div>` : ''}
            </div>
            <button class="btn sm" data-a="save-home" style="width:100%;">Сохранить и применить в Навигации</button>
        </div>
    </div>
    <div class="stack">
        <div class="card">
            <h2 style="margin-bottom:14px">Демо-режим</h2>
            <div class="dm" style="display:grid; gap:12px;">${demo()}</div>
        </div>
        <button class="btn" style="background:var(--sf); color:var(--tx); box-shadow:none; border:1px solid var(--ln);" data-a="logout">Выйти из аккаунта</button>
    </div>
 </div>`;
    }
};

function renderNotifsModal() {
    const box = $('#nc');
    if (!box) return;
    box.innerHTML = `
      <div class="row">
        <div>
          <h2>Уведомления</h2>
          <span class="mu" style="font-size:12px;">Временные напоминания о лабах и сообщения старосты / админа</span>
        </div>
        <button type="button" class="ghost" data-a="close-notifs">✕</button>
      </div>
      <div class="notif-list">
        ${S.notifs.map(n => `<div class="notif-item ${n.kind === 'lab' ? 'lab' : ''} ${n.unread ? 'unread' : ''}">
          <div class="notif-meta">
            <em class="bd ${n.kind === 'lab' ? 'w' : 'ok'}">${n.kind === 'lab' ? 'Лабораторная' : 'Группа / Админ'}</em>
            <span>${n.time}</span>
          </div>
          <b style="font-size:14px;">${n.title}</b>
          <span class="mu" style="font-size:13px;">${n.text}</span>
        </div>`).join('')}
      </div>
      <div class="row" style="gap:10px;">
        <button type="button" class="ghost" data-a="read-notifs" style="flex:1;">Отметить прочитанным</button>
        <button type="button" class="btn sm" data-a="close-notifs">Закрыть</button>
      </div>
    `;
}

function respond(q) {
    q = q.toLowerCase();
    const off = S.off, cp = off ? 'ЛК: копия от 28.11' : 'ЛК: расписание', sd = off ? 'СДО: копия от 28.11' : 'СДО: дедлайны';
    const camp = getCampus(), baseWay = baseTravelMins(), minsWay = travelMins();

    const mentionedCampus = CAMPUSES.find(c =>
        q.includes(c.name.toLowerCase().slice(0, 7)) ||
        (c.id === 'bs' && /сем[её]нов/.test(q)) ||
        (c.id === 'pk' && /корчаг/.test(q)) ||
        (c.id === 'av' && /автозавод/.test(q)) ||
        (c.id === 'pr' && /пряниш/.test(q)) ||
        (c.id === 'mk' && /михалк/.test(q))
    );

    if (/сколько ехать|дорог|маршрут|добрат|пути|корпус/.test(q) && !/аудитор|где/.test(q)) {
        const target = mentionedCampus || camp;
        const bMins = target.id === camp.id ? baseWay : 30;
        const tMins = bMins + SAFETY_BUFFER;
        return {
            t: `Дорога от ${fromLabel()} до ${target.dat} (${target.addr}, ${target.metro}) занимает около ${bMins} мин (по данным карт), с учётом запаса — итого ${tMins} мин.`,
            src: ['Яндекс.Карты'],
            conf: 91,
            act: ['tab', 'nav', 'Открыть Яндекс.Карты']
        };
    }

    if (/встав|будил|подъ|выход|выйти/.test(q)) {
        const w = wakeInfo();
        if (!w) return { t: 'На завтра пар в расписании нет — будильник не нужен.', src: [cp], conf: off ? 60 : 95 };
        return {
            t: `Завтра первая пара — «${w.p.t}» в ${w.p.s}. Дорога занимает ${w.minsWay} мин с запасом + ${w.res} мин резерв${off ? ' (увеличен)' : ''}. Выходи в ${fmt(w.dep)}, вставай в ${fmt(w.up)}.`,
            src: [cp, 'Яндекс.Карты'],
            conf: off ? 61 : 87,
            act: ['alarm', fmt(w.up), 'Поставить будильник на ' + fmt(w.up)]
        };
    }
    if (/лаб|задан|дедлайн|срок/.test(q)) {
        const k = ranked()[0], p = prio(k);
        return {
            t: `«${k.t}» (${k.c}) — срок: ${dlT(k).toLowerCase()}. По оценкам ${k.n} студентов сложность ${k.d.toFixed(1)} из 5, нужно около ${est(k)} ч. Начни не позже: ${p.start}.`,
            src: [sd, 'Отзывы студентов'],
            conf: off ? 58 : 88
        };
    }
    if (/аудитор|где/.test(q)) {
        return {
            t: `В расписании ЛК указан только номер аудитории. В навигации у тебя выбран корпус «${camp.name}» (${camp.addr}) — дорога от ${fromLabel()} займёт ${minsWay} мин.`,
            src: [cp, 'Навигация'],
            nd: 1,
            act: ['ask2', '', 'Спросить старосту']
        };
    }
    if (/перенос|отмен|изменен/.test(q)) {
        const c = S.ev.filter(x => x.st);
        return c.length ? { t: 'Изменения: ' + c.map(x => `«${x.t}» ${DAYS[x.d][0]} — ${x.st === 'x' ? 'отменена' : 'в ' + x.s}`).join('; ') + '.', src: ['Староста'], conf: 96 }
            : { t: 'Переносов нет.' + (off ? ' Но ЛК недоступен.' : ''), src: [cp], conf: off ? 55 : 90 };
    }
    return { t: 'Не нашёл ответа в подключённых источниках. Могу подсказать время подъёма, путь до корпуса, сроки лабораторных и переносы пар.', src: [], nd: 1 };
}

function ask(q) {
    q = q.trim();
    if (!q) return;
    S.msgs.push({ u: 1, t: q.replace(/</g, '&lt;') });
    S.msgs.push(Object.assign({ u: 0 }, respond(q)));
    render();
}

function addEv() {
    const t = $('#f-t').value.trim(), s = $('#f-s').value, e = $('#f-e').value, er = $('#f-err');
    const wd = weekdayForDate(S.monthIdx, S.selectedDayNum);
    const wBucket = weekBucketForDate(S.monthIdx, S.selectedDayNum);
    if (!t) { er.textContent = 'Введи название события.'; return }
    if (!s || !e || e <= s) { er.textContent = 'Время окончания должно быть позже начала.'; return }
    const c = S.ev.find(x => x.d === wd && x.w === wBucket && x.st !== 'x' && s < x.e && e > x.s);
    if (c && !S.force) { S.force = 1; er.textContent = 'Пересекается с «' + c.t + '». Нажми ещё раз, чтобы добавить.'; return }
    const n = E(wd, s, e, t, '', 'own', wBucket);
    n.rep = $('#f-r').value;
    S.ev.push(n);
    S.form = false;
    S.force = 0;
    render();
    toast('Событие добавлено');
}

const byId = v => S.ev.find(x => x.id == v);

function geo() {
    try {
        if (!navigator.geolocation) throw 0;
        navigator.geolocation.getCurrentPosition(pos => {
            S.dormId = 'geo';
            S.geoMins = 35;
            S.geoCoords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
            render();
            toast('Местоположение определено');
        }, () => toast('Нет доступа к геолокации.'), { timeout: 4000 });
    } catch (x) {
        toast('Геолокация недоступна.');
    }
}

function renderTourSlide(i) {
    const step = TOUR[i];
    $('#tc').innerHTML = `
        <div class="tour-slide" key="${i}">
            <div class="tour-content">
                <div class="tour-top">
                    <div class="tour-dots">${TOUR.map((_, idx) => `<i class="${idx === i ? 'on' : ''}"></i>`).join('')}</div>
                    <button class="link" data-a="tour" data-v="${TOUR.length}">Пропустить</button>
                </div>
                <div class="tour-badge">${ic(step[3])}<span>Раздел «${step[4]}» · Шаг ${i + 1} из ${TOUR.length}</span></div>
                <h1>${step[0]}</h1>
                <p class="mu" style="margin-top:8px; font-size:15px;">${step[1]}</p>
                <div class="tour-actions">
                    ${i > 0 ? `<button class="ghost" data-a="tour" data-v="${i - 1}">Назад</button>` : ''}
                    <button class="btn" data-a="tour" data-v="${i + 1}">${i + 1 < TOUR.length ? 'Далее' : 'Начать работу'}</button>
                </div>
            </div>
            <div class="tour-illustration">
                ${tourIllustration(i)}
            </div>
        </div>`;
}

function auth(i) {
    const c = $('#ac');
    const authBox = $('#auth');
    const tourOverlay = $('#tour-overlay');
    const appBox = $('#app');

    if (i < 0) {
        appBox.hidden = true;
        tourOverlay.hidden = true;
        authBox.hidden = false;
        c.innerHTML = `<div class="logo" style="justify-content:center; margin-bottom:24px;">${getLogoSvg()}</div>
            <h1 style="text-align:center;">CampusTime</h1>
            <p class="mu" style="text-align:center; margin-bottom:24px;">Расписание, дедлайны и дорога до корпусов Политеха в одном месте.</p>
            <button class="btn" data-a="login">Войти через ЛК</button>`;
    } else {
        authBox.hidden = true;
        appBox.hidden = false;
        tourOverlay.hidden = false;
        if (!appBox.dataset.ready) {
            S.tab = 'home';
            render();
            appBox.dataset.ready = '1';
        }
        renderTourSlide(i);
    }
}

const A = {
    login() { auth(0) },
    tour(v) {
        if (+v >= TOUR.length) {
            $('#tour-overlay').hidden = true;
            S.tab = 'home';
            render();
        } else {
            renderTourSlide(+v);
        }
    },
    logout() {
        $('#app').dataset.ready = '';
        S.tab = 'home';
        S.showWelcomeBadge = true;
        auth(-1);
    },
    tab(v) {
        if (S.tab !== v) {
            if (v !== 'home') S.showWelcomeBadge = false;
            S.tab = v;
            S.showSuggest = false;
            render(true);
            scrollTo(0, 0);
        }
    },
    alerts() {
        S.notifOpen = true;
        $('#notif-overlay').hidden = false;
        renderNotifsModal();
    },
    'close-notifs'() {
        S.notifOpen = false;
        $('#notif-overlay').hidden = true;
    },
    'read-notifs'() {
        S.notifs.forEach(n => { n.unread = false; });
        renderNotifsModal();
        render();
        toast('Все уведомления отмечены прочитанными');
    },
    reward(v) {
        const item = REWARDS.find(r => r.id === v);
        if (item) toast(item.msg);
    },
    'graph-day'(v) {
        S.activeGraphDay = +v;
        render();
    },
    month(v) {
        const nextIdx = S.monthIdx + (+v);
        if (nextIdx >= 0 && nextIdx < MONTHS.length) {
            S.monthIdx = nextIdx;
            S.selectedDayNum = 1;
            S.force = 0;
            render();
        } else {
            toast('Доступны декабрь 2026 и январь 2027');
        }
    },
    'pick-date'(v) {
        S.selectedDayNum = +v;
        S.force = 0;
        render();
    },
    form() { S.form = !S.form; S.force = 0; render() },
    add: addEv,
    geo,
    off(v, b) { S.off = b.checked; render() },
    mod(v, b) { S.role = b.checked ? 'm' : 's'; render() },
    theme() {
        const r = document.documentElement, d = r.dataset.theme === 'dark' || (!r.dataset.theme && matchMedia('(prefers-color-scheme:dark)').matches);
        r.dataset.theme = d ? 'light' : 'dark';
        $('#logo-aside').innerHTML = getLogoSvg();
        if ($('#logo-mtop')) $('#logo-mtop').innerHTML = getLogoSvg();
    },

    mv(v) { const x = byId(v); x.s = fmt(mins(x.s) + 60); x.e = fmt(mins(x.e) + 60); x.st = 'm'; render(); toast('Пара перенесена') },
    cx(v) { byId(v).st = 'x'; render(); toast('Пара отменена') },
    fb(v) { const a = v.split(':'), k = S.tasks.find(t => t.id == a[0]); k.d = Math.max(1, Math.min(5, k.d + +a[1])); k.n++; render(); toast('Оценка учтена') },
    ask(v) { ask(v) },
    send() { ask($('#q').value) },
    alarm(v) { toast('Будильник на ' + v + ' поставлен') },
    ask2() { toast('Вопрос отправлен старосте') },
    dorm(v, b) { S.dormId = b.value; render(); },
    campus(v, b) { S.campusId = b.value; render(); },
    'load-group'() {
        const input = document.getElementById('group-input');
        if (input) loadSchedule(input.value.trim());
    },
    'pick-avatar'() {
        const inp = $('#avatar-file');
        if (inp) inp.click();
    },
    'pick-home'(v) {
        S.customHome = v;
        S.addrQuery = v;
        S.dormId = 'home';
        S.showSuggest = false;
        render();
        toast('Адрес выбран и применён в Навигации');
    },
    'save-home'() {
        const input = document.getElementById('home-addr');
        if (input) {
            S.customHome = input.value.trim();
            S.addrQuery = S.customHome;
            S.showSuggest = false;
            if (S.customHome) {
                S.dormId = 'home';
                toast('Домашний адрес сохранён и применён в Навигации');
            } else {
                toast('Домашний адрес очищен');
            }
            render();
        }
    }
};

document.addEventListener('click', e => {
    if (e.target.id === 'notif-overlay') {
        S.notifOpen = false;
        $('#notif-overlay').hidden = true;
        return;
    }
    const b = e.target.closest('[data-a]');
    if (!b || b.tagName === 'SELECT' || b.type === 'checkbox') {
        if (!e.target.closest('.addr-box') && S.showSuggest) {
            S.showSuggest = false;
            const list = $('#addr-suggest');
            if (list) list.remove();
        }
        return;
    }
    const f = A[b.dataset.a];
    if (f) f(b.dataset.v, b);
});

document.addEventListener('input', e => {
    if (e.target.id === 'home-addr') {
        S.addrQuery = e.target.value;
        S.customHome = e.target.value;
        S.showSuggest = true;
        render();
        const freshInput = $('#home-addr');
        if (freshInput) {
            freshInput.focus();
            const len = freshInput.value.length;
            freshInput.setSelectionRange(len, len);
        }
    }
});

document.addEventListener('focusin', e => {
    if (e.target.id === 'home-addr' && !S.showSuggest) {
        S.showSuggest = true;
        render();
        const freshInput = $('#home-addr');
        if (freshInput) freshInput.focus();
    }
});

document.addEventListener('change', e => {
    if (e.target.id === 'avatar-file' && e.target.files && e.target.files[0]) {
        const reader = new FileReader();
        reader.onload = ev => {
            S.avatarUrl = ev.target.result;
            render();
            toast('Аватар обновлён');
        };
        reader.readAsDataURL(e.target.files[0]);
        return;
    }
    const b = e.target.closest('[data-a]');
    if (b && (b.tagName === 'SELECT' || b.type === 'checkbox')) {
        const f = A[b.dataset.a];
        if (f) f(b.dataset.v, b);
    }
});

document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && S.notifOpen) {
        S.notifOpen = false;
        $('#notif-overlay').hidden = true;
    }
    if (e.key === 'Enter' && e.target.id === 'q') ask(e.target.value);
});

function render(isTabChange = false) {
    try {
        syncLogos();
        $('#nav').innerHTML = NAV.map(n => `<button data-a="tab" data-v="${n[0]}" class="${n[0] === S.tab ? 'on' : ''}">${ic(n[0])}<span class="l">${n[1]}</span><span class="s">${n[2]}</span></button>`).join('');

        const profBtn = $('#top-profile-btn');
        if (profBtn) profBtn.classList.toggle('active-profile', S.tab === 'me');

        const dot = $('#notif-dot');
        if (dot) dot.hidden = !S.notifs.some(n => n.unread);

        const view = $('#view');
        view.innerHTML = V[S.tab]();

        if (isTabChange) {
            view.classList.remove('animate-tab');
            void view.offsetWidth;
            view.classList.add('animate-tab');
        }

        document.querySelectorAll('.dm').forEach(d => { if (!d.children.length) d.innerHTML = demo() });
        document.querySelectorAll('.off').forEach(c => c.checked = S.off);
        document.querySelectorAll('.mod2').forEach(c => c.checked = S.role === 'm');
        $('#bn').hidden = !S.off;
        if (S.tab === 'ai') { const l = $('#log'); l.scrollTop = l.scrollHeight }
    } catch (e) {
        console.error("Ошибка рендера:", e);
        $('#view').innerHTML = `<div class="card"><h2>Что-то пошло не так :(</h2><p class="mu">Попробуйте обновить страницу.</p><pre style="font-size:10px; color:red; margin-top:10px;">${e.message}</pre></div>`;
    }
}

auth(-1);