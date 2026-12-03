const $ = s => document.querySelector(s);
const mins = t => { const a = t.split(':'); return +a[0] * 60 + +a[1]; };
const fmt = n => {
    n = ((Math.round(n) % 1440) + 1440) % 1440;
    return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
};
// Округление кратно 5 минутам в меньшую сторону (чтобы при увеличении пути выход/подъём сдвигались раньше)
const floor5 = n => Math.floor(n / 5) * 5;

const T = 2, NOW = '09:20', NM = T * 1440 + mins(NOW);

const RU_MONTHS = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
];
const RU_MONTHS_GEN = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
];

function buildMonthMeta(year, month0) {
    const first = new Date(year, month0, 1);
    const totalDays = new Date(year, month0 + 1, 0).getDate();
    const startBlank = (first.getDay() + 6) % 7;
    const prev = new Date(year, month0 - 1, 1);
    const next = new Date(year, month0 + 1, 1);
    return {
        year,
        month0,
        name: `${RU_MONTHS[month0]} ${year}`,
        genName: RU_MONTHS_GEN[month0],
        prevLabel: RU_MONTHS[prev.getMonth()],
        nextLabel: RU_MONTHS[next.getMonth()],
        startBlank,
        totalDays
    };
}

const MONTHS = [
    buildMonthMeta(2026, 11),
    buildMonthMeta(2027, 0),
    buildMonthMeta(2027, 1),
    buildMonthMeta(2027, 2),
    buildMonthMeta(2027, 3),
    buildMonthMeta(2027, 4),
    buildMonthMeta(2027, 5)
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
        const btnText = $('#ac').querySelector('button[data-a="login"]') ? 'Войти через личный кабинет' : '';
        if (btnText) {
            $('#ac').innerHTML = `<div class="logo" style="justify-content:center; margin-bottom:24px;">${getLogoSvg()}</div>
                <h1 style="text-align:center;">CampusTime</h1>
                <p class="mu" style="text-align:center; margin-bottom:24px;">Расписание, сроки сдачи и дорога до корпусов университета в одном месте.</p>
                <button class="btn" data-a="login">${btnText}</button>`;
        }
    }
}

const NAV = [
    ['home', 'Главная', 'Главная'],
    ['ai', 'ИИ-ассистент', 'Чат'],
    ['cal', 'Расписание', 'Занятия'],
    ['tasks', 'Задания', 'Задания'],
    ['nav', 'Навигация', 'Карта']
];
const pl = (n, a) => a[n % 10 == 1 && n % 100 != 11 ? 0 : (n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14)) ? 1 : 2];

const SAFETY_BUFFER = 5;
const STREAK_DAYS = 4;

// Толстые разноцветные SVG-иконки для достижений (огонь — красный)
function rewardSvg(kind) {
    if (kind === 'bolt') {
        return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" aria-hidden="true">
          <path d="M16 3L6 16h7l-1 9 10-13h-7l1-9z" fill="#F59E0B" stroke="#D97706" stroke-width="2.4" stroke-linejoin="round"/>
        </svg>`;
    }
    if (kind === 'fire') {
        return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" aria-hidden="true">
          <path d="M14.5 3.5c.6 4.4-2.5 6.8-4.5 9.2-1.8 2.1-2.5 4.3-2.5 6.3 0 3.9 3.1 6.5 6.8 6.5 4.1 0 7.2-2.9 7.2-7.1 0-3.7-2.4-6.7-5.2-8.7.3 1.8-.4 3.2-1.5 3.9.4-2.3.1-3.8-2.8-5.1z" fill="#EC2550" stroke="#B91C3C" stroke-width="2.3" stroke-linejoin="round"/>
          <path d="M14.3 23.5c-2 0-3.4-1.3-3.4-3.1 0-1.9 1.7-3.4 3.4-4.7 1.7 1.3 3.4 2.8 3.4 4.7 0 1.8-1.4 3.1-3.4 3.1z" fill="#FF9E2C"/>
        </svg>`;
    }
    if (kind === 'check') {
        return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" aria-hidden="true">
          <rect x="4" y="4" width="20" height="20" rx="6" fill="#22C55E" stroke="#15803D" stroke-width="2.3"/>
          <path d="M9.5 14.2l3 3 6-6.4" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;
    }
    if (kind === 'plan') {
        return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" aria-hidden="true">
          <rect x="6" y="4" width="16" height="20" rx="4" fill="#6366F1" stroke="#4338CA" stroke-width="2.3"/>
          <path d="M10 10h8M10 14h8M10 18h5" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>
        </svg>`;
    }
    if (kind === 'books') {
        return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" aria-hidden="true">
          <rect x="4" y="6" width="9" height="16" rx="2.5" fill="#0EA5E9" stroke="#0369A1" stroke-width="2.2"/>
          <rect x="15" y="6" width="9" height="16" rx="2.5" fill="#A855F7" stroke="#7E22CE" stroke-width="2.2"/>
        </svg>`;
    }
    return `<svg viewBox="0 0 28 28" width="24" height="24" fill="none" aria-hidden="true">
      <circle cx="14" cy="14" r="10" fill="#EC4899" stroke="#BE185D" stroke-width="2.3"/>
      <path d="M10 14l2.8 2.8L18 11.5" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
}

const REWARDS = [
    { id: 'r1', kind: 'bolt', title: 'Без просрочек: 5', tip: 'Количественное · 3 из 5 работ сдано вовремя без переноса срока.' },
    { id: 'r2', kind: 'fire', title: 'Серия 10 дней', tip: `Количественное · ${STREAK_DAYS} из 10 дней подряд с активностью в расписании и задачах.` },
    { id: 'r3', kind: 'check', title: 'Первый вход', tip: 'Разовое · выполнен вход в CampusTime и открыт личный план.' },
    { id: 'r4', kind: 'plan', title: 'План задач', tip: 'Разовое · добавлены и расставлены по приоритету текущие лабораторные работы.' },
    { id: 'r5', kind: 'books', title: 'Занятий учтено: 30', tip: 'Количественное · 18 из 30 занятий учтено в календаре.' },
    { id: 'r6', kind: 'route', title: 'Маршрутов: 10', tip: 'Количественное · 6 из 10 расчётов дороги до корпусов выполнено.' }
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
const E = (d, s, e, t, r, k, w = 0, dateIso = '') => ({ id: ++nid, d, s, e, t, r: r || '', k: k || 'pair', st: '', rep: '', w, dateIso });

function getDayGreeting(hour = new Date().getHours()) {
    if (hour >= 5 && hour < 12) return 'Доброе утро';
    if (hour >= 12 && hour < 18) return 'Добрый день';
    if (hour >= 18 && hour < 23) return 'Добрый вечер';
    return 'Доброй ночи';
}

const S = {
    tab: 'home',
    calMode: 'study', // 'study' | 'session' | 'teacher'
    teacherInput: '',
    selectedTeacher: '',
    showTeacherSuggest: false,
    knownTeachers: [],
    taskSort: 'prio', // 'prio' | 'deadline' | 'diff' | 'hours'
    monthIdx: 0,
    selectedDayNum: 2,
    role: 's',
    off: false,
    dormId: 'd3',
    campusId: 'bs',
    geoMins: null,
    mapWidgetMins: null,
    geoCoords: null,
    form: false,
    force: 0,
    group: '261-333',
    customHome: '',
    addrQuery: '',
    showSuggest: false,
    showWelcomeBadge: true,
    notifOpen: false,
    allRewardsOpen: false,
    avatarUrl: '',
    activeGraphDay: 2,
    subjectMultipliers: {
        'Программирование': 1.0,
        'Офисные приложения': 1.0
    },
    notifs: [
        { id: 3, kind: 'staff', title: 'Староста группы 261-333', text: 'Объявления старосты и куратора о переносах занятий, зачётах и организационных встречах.', time: 'От старосты', unread: true },
        { id: 1, kind: 'lab', title: 'Сдача лабораторной работы №3 по Программированию', text: 'Временное напоминание: срок сдачи в пятницу до 23:59.', time: 'Временное · до 04.12', unread: true },
        { id: 2, kind: 'lab', title: 'Лабораторная работа №2 по Офисным приложениям', text: 'Временное напоминание: проверьте оформление перед отправкой.', time: 'Временное · до 06.12', unread: false }
    ],
    remoteStudyDays: {},
    remoteSessionDays: {},
    remoteTeacherDays: {},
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
    sessionEv: [
        E(1, '10:00', '12:00', 'Экзамен · Математический анализ', 'ауд. 305', 'pair', 0),
        E(4, '11:00', '12:30', 'Зачёт · Программирование', 'ауд. 412', 'pair', 0)
    ],
    tasks: [
        { id: 1, t: 'Лабораторная работа №3', dat: 'лабораторной работы №3', c: 'Программирование', dl: [4, '23:59'], d: 4, n: 37, lastFeedback: '' },
        { id: 2, t: 'Лабораторная работа №2', dat: 'лабораторной работы №2', c: 'Офисные приложения', dl: [6, '23:59'], d: 3, n: 52, lastFeedback: '' }
    ],
    msgs: [{ u: 0, t: 'Здравствуйте! Помогаю рассчитать время подъёма и выхода, подобрать план под сроки задач, проверить расписание занятий, сессии и преподавателей и подсказать маршрут до корпуса.' }]
};

function setBotReply(payload) {
    const botMsg = Object.assign({ u: 0 }, payload);
    const lastIdx = S.msgs.map(m => m.u).lastIndexOf(0);
    if (lastIdx >= 0) {
        S.msgs[lastIdx] = botMsg;
    } else {
        S.msgs.push(botMsg);
    }
}

const getDorm = () => DORMS.find(d => d.id === S.dormId) || DORMS[0];
const getCampus = () => CAMPUSES.find(c => c.id === S.campusId) || CAMPUSES[0];

function baseTravelMins() {
    if (S.mapWidgetMins && S.mapWidgetMins > 0) return S.mapWidgetMins;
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
    if (S.dormId === 'geo') return 'вашей геолокации';
    if (S.dormId === 'home') return S.customHome ? `дома (${S.customHome})` : 'дома';
    return getDorm().gen;
}

function formatDateIso(monthIdx, dayNum) {
    const m = MONTHS[monthIdx] || MONTHS[0];
    return `${m.year}-${String(m.month0 + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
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
    return Math.min(1, Math.floor(slot / 7) + (monthIdx > 0 ? 1 : 0));
}

function filteredTeachers() {
    const q = (S.teacherInput || S.selectedTeacher || '').trim().toLowerCase();
    if (!q) return S.knownTeachers.slice(0, 8);
    return S.knownTeachers.filter(name => name.toLowerCase().includes(q)).slice(0, 8);
}

function eventsForDate(monthIdx, dayNum, mode = S.calMode) {
    const iso = formatDateIso(monthIdx, dayNum);
    const remoteMap = mode === 'session'
        ? S.remoteSessionDays
        : mode === 'teacher'
            ? S.remoteTeacherDays
            : S.remoteStudyDays;

    if (remoteMap && Array.isArray(remoteMap[iso])) {
        const mapped = remoteMap[iso].map((item, idx) => {
            const parts = (item.time || '09:00-10:30').split('-');
            return {
                id: `rem-${mode}-${iso}-${idx}`,
                d: weekdayForDate(monthIdx, dayNum),
                s: (parts[0] || '09:00').trim(),
                e: (parts[1] || '10:30').trim(),
                t: item.subject || 'Занятие',
                r: Array.isArray(item.audience) && item.audience.length ? `ауд. ${item.audience.join(', ')}` : '',
                k: 'pair',
                st: '',
                rep: '',
                w: 0,
                dateIso: iso
            };
        });
        const customOwn = mode === 'teacher' ? [] : S.ev.filter(x => x.k === 'own' && x.dateIso === iso);
        return sorted([...mapped, ...customOwn]);
    }

    const wd = weekdayForDate(monthIdx, dayNum);
    if (mode === 'teacher') {
        const needle = (S.selectedTeacher || S.teacherInput || '').trim().toLowerCase();
        if (!needle) return [];
        return sorted(S.ev.filter(x => x.d === wd && x.k === 'pair' && x.t.toLowerCase().includes(needle)));
    }
    if (mode === 'session') {
        const baseSess = S.sessionEv.filter(x => x.d === wd);
        const customSess = S.ev.filter(x => x.k === 'own' && x.dateIso === iso);
        return sorted([...baseSess, ...customSess]);
    }
    const wBucket = weekBucketForDate(monthIdx, dayNum);
    return sorted(S.ev.filter(x => x.d === wd && x.w === wBucket));
}

async function loadSchedule(group, mode = S.calMode, startDateStr = '', teacherOverride = '') {
    const grp = (group || S.group || '').trim();
    const tQuery = (teacherOverride || S.selectedTeacher || S.teacherInput || '').trim();
    if (!grp && !tQuery) {
        toast('Введите номер группы или ФИО преподавателя');
        return;
    }

    const modeLabel = mode === 'session'
        ? 'расписания сессии'
        : mode === 'teacher'
            ? (tQuery ? `расписания преподавателя (${tQuery})` : 'списка преподавателей')
            : 'расписания занятий';
    toast(`Загрузка ${modeLabel}...`);

    try {
        const dateParam = startDateStr || formatDateIso(S.monthIdx, S.selectedDayNum);
        const teacherParam = mode === 'teacher' ? `&teacher=${encodeURIComponent(tQuery)}` : '';
        const url = `/schedule?group=${encodeURIComponent(grp)}&mode=${encodeURIComponent(mode)}&date=${encodeURIComponent(dateParam)}${teacherParam}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error('Ошибка загрузки расписания');
        const data = await response.json();

        if (Array.isArray(data.teachers) && data.teachers.length) {
            S.knownTeachers = data.teachers;
        }

        const totalDaysLoaded = data && data.days && typeof data.days === 'object' ? Object.keys(data.days).length : 0;
        if (data && data.days && typeof data.days === 'object') {
            if (mode === 'session') {
                S.remoteSessionDays = { ...S.remoteSessionDays, ...data.days };
            } else if (mode === 'teacher') {
                S.remoteTeacherDays = { ...data.days };
            } else {
                S.remoteStudyDays = { ...S.remoteStudyDays, ...data.days };
            }
        }

        if (mode === 'study' && data && Array.isArray(data.grid)) {
            S.ev = S.ev.filter(e => e.k === 'own');
            data.grid.forEach((dayLessons, dayIndex) => {
                if (!dayLessons) return;
                dayLessons.forEach(lessonList => {
                    if (!lessonList || lessonList.length === 0) return;
                    lessonList.forEach(lesson => {
                        if (lesson.subject) {
                            const start = lesson.time ? lesson.time.split('-')[0].trim() : '09:00';
                            const end = lesson.time ? lesson.time.split('-')[1].trim() : '10:30';
                            S.ev.push(E(dayIndex, start, end, lesson.subject, lesson.audience ? `ауд. ${lesson.audience.join(', ')}` : '', 'pair', 0));
                        }
                    });
                });
            });
        }

        if (grp) S.group = grp;
        toast(totalDaysLoaded === 0
            ? `Записей для «${modeLabel}» не найдено`
            : `Загружено дней: ${totalDaysLoaded}`);
        render();
    } catch (error) {
        console.error(error);
        toast('Не удалось получить данные с сервера.');
        render();
    }
}

const TOUR = [
    ['Расчёт подъёма и выхода', 'Определяет время пробуждения и выхода с учётом пути от общежития или домашнего адреса и запаса на дорогу.', 'tab', 'home', 'Главная'],
    ['Интерактивные Яндекс.Карты', 'Позволяет выбрать точку отправления и корпус университета, проверить время пути и открыть маршрут в картах.', 'tab', 'nav', 'Навигация'],
    ['Умный календарь', 'Показывает сетку месяцев, режим занятий, сессии и преподавателей, а также события выбранного дня.', 'tab', 'cal', 'Расписание'],
    ['Приоритеты заданий', 'Помогает выстроить порядок работы над заданиями по срокам сдачи и оценке трудоёмкости.', 'tab', 'tasks', 'Задания']
];

function tourIllustration(i) {
    if (i === 0) {
        return `<svg viewBox="0 0 440 165" fill="none">
          <rect x="18" y="12" width="404" height="140" rx="20" fill="var(--sf)" stroke="var(--ln)"/>
          <rect x="38" y="32" width="54" height="54" rx="16" fill="var(--rd-light)"/>
          <circle cx="65" cy="59" r="14" stroke="var(--rd)" stroke-width="2.5"/>
          <path d="M65 51v8l5 3" stroke="var(--rd)" stroke-width="2.5" stroke-linecap="round"/>
          <text x="108" y="52" fill="var(--mu)" font-family="Onest, sans-serif" font-size="11" font-weight="700">ПОДЪЁМ И ВЫХОД</text>
          <text x="108" y="79" fill="var(--tx)" font-family="Onest, sans-serif" font-size="21" font-weight="800">Подъём 08:10 · Выход 08:50</text>
          <rect x="38" y="106" width="114" height="28" rx="9" fill="var(--blue-light)"/>
          <text x="95" y="124" text-anchor="middle" fill="var(--blue)" font-family="Onest, sans-serif" font-size="11" font-weight="700">Дорога 32 мин</text>
          <rect x="162" y="106" width="128" height="28" rx="9" fill="var(--pur-light)"/>
          <text x="226" y="124" text-anchor="middle" fill="var(--pur)" font-family="Onest, sans-serif" font-size="11" font-weight="700">+5 мин на дорогу</text>
          <rect x="300" y="106" width="102" height="28" rx="9" fill="var(--rd)"/>
          <text x="351" y="124" text-anchor="middle" fill="#fff" font-family="Onest, sans-serif" font-size="11" font-weight="700">Занятие 09:30</text>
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
          <text x="83" y="46" text-anchor="middle" fill="var(--tx)" font-family="Onest, sans-serif" font-size="11" font-weight="600">Сборы</text>
          <rect x="134" y="28" width="114" height="28" rx="8" fill="var(--blue-light)"/>
          <text x="191" y="46" text-anchor="middle" fill="var(--blue)" font-family="Onest, sans-serif" font-size="11" font-weight="700">Дорога 32 мин</text>
          <rect x="254" y="28" width="148" height="28" rx="8" fill="var(--rd)"/>
          <text x="328" y="46" text-anchor="middle" fill="#fff" font-family="Onest, sans-serif" font-size="11" font-weight="700">10:40 Программирование</text>
          <rect x="38" y="70" width="364" height="64" rx="14" fill="var(--s2)"/>
          <rect x="52" y="82" width="5" height="40" rx="2.5" fill="var(--rd)"/>
          <text x="70" y="100" fill="var(--tx)" font-family="Onest, sans-serif" font-size="14" font-weight="700">Программирование · ауд. 412</text>
          <text x="70" y="119" fill="var(--mu)" font-family="Onest, sans-serif" font-size="12">Занятия, сессия и преподаватели</text>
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
      <text x="351" y="109" text-anchor="middle" fill="var(--pur)" font-family="Onest, sans-serif" font-size="11" font-weight="700">В планах</text>
      <rect x="52" y="120" width="244" height="6" rx="3" fill="var(--ln)"/>
      <rect x="52" y="120" width="142" height="6" rx="3" fill="var(--pur)"/>
    </svg>`;
}

function toast(t) {
    const e = $('#toast');
    e.textContent = t;
    e.classList.add('on');
    clearTimeout(toast.h);
    toast.h = setTimeout(() => e.classList.remove('on'), 2800);
}

const sorted = a => a.slice().sort((x, y) => x.s < y.s ? -1 : 1);

function subjectCoeff(task) {
    return S.subjectMultipliers[task.c] || 1.0;
}

const est = k => Number((k.d * 1.5 * subjectCoeff(k)).toFixed(1));
const dlT = k => (k.dl[0] === T ? 'Сегодня' : k.dl[0] === T + 1 ? 'Завтра' : DAYS[k.dl[0]][0]) + ', ' + k.dl[1];

function prio(k) {
    const abs = k.dl[0] * 1440 + mins(k.dl[1]);
    const hoursLeft = Math.max(1, (abs - NM) / 60);
    const r = est(k) / hoursLeft;
    const st = abs - est(k) * 120;
    return {
        r,
        lbl: r >= .15 ? 'Срочно' : r >= .04 ? 'Скоро' : 'В планах',
        start: st <= NM ? 'уже пора начинать' : DAYS[Math.floor(st / 1440)][0] + ' ' + fmt(floor5(st))
    };
}

function ranked() {
    const list = S.tasks.slice();
    if (S.taskSort === 'deadline') {
        return list.sort((a, b) => (a.dl[0] * 1440 + mins(a.dl[1])) - (b.dl[0] * 1440 + mins(b.dl[1])));
    }
    if (S.taskSort === 'diff') {
        return list.sort((a, b) => b.d - a.d);
    }
    if (S.taskSort === 'hours') {
        return list.sort((a, b) => est(b) - est(a));
    }
    return list.sort((a, b) => prio(b).r - prio(a).r);
}

const pairs = (d, w = 0) => sorted(S.ev.filter(x => x.d === d && x.w === w && x.k === 'pair' && x.st !== 'x'));

const demo = () => `<label class="sw"><input type="checkbox" data-a="off" class="off"><span>Личный кабинет недоступен (демо сбоя)</span></label><label class="sw"><input type="checkbox" data-a="mod" class="mod2"><span>Режим старосты</span></label>`;

const evH = (x, hl) => `<li class="ev ${x.k} ${x.st} ${hl ? 'hl' : ''}"><div class="t">${x.s}<br><small>${x.e}</small></div><div class="b"><b>${x.t}</b><div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:4px">${x.r ? `<span class="mu">${x.r}</span>` : ''}${x.k !== 'pair' ? '<em class="bd">Своё событие</em>' : ''}${x.st === 'm' ? '<em class="bd w">перенесено</em>' : ''}${x.st === 'x' ? '<em class="bd w">отменено</em>' : ''}</div>${S.role === 'm' && x.k === 'pair' && x.st !== 'x' ? `<div class="chips" style="margin-top:8px;"><button class="ghost" data-a="mv" data-v="${x.id}">+1 час</button><button class="ghost" data-a="cx" data-v="${x.id}">Отменить</button></div>` : ''}</div></li>`;

function wakeInfo() {
    const p = pairs(T + 1, 0)[0];
    if (!p) return null;
    const baseWay = baseTravelMins();
    const minsWay = travelMins();
    const res = S.off ? 20 : 10;
    const rawDep = mins(p.s) - minsWay - res;
    const dep = floor5(rawDep);
    const up = floor5(dep - 40);
    return { p, baseWay, minsWay, res, dep, up };
}

function renderLightWorkloadChart(hoursList, activeIdx) {
    const maxHours = Math.max(6, ...hoursList);
    const activeHrs = hoursList[activeIdx] ?? hoursList[2];
    const activeDayName = DAYS_SHORT[activeIdx] || 'Ср';

    return `<div class="light-chart">
      <div class="light-chart-head">
        <span class="mu">Нагрузка по дням</span>
        <b>${activeDayName} · ~${activeHrs} ч</b>
      </div>
      <div class="light-bars">
        ${hoursList.map((hrs, idx) => {
        const pct = Math.max(14, Math.round((hrs / maxHours) * 100));
        const sel = idx === activeIdx;
        return `<button type="button" class="lbar-col ${sel ? 'on' : ''}" data-a="graph-day" data-v="${idx}">
              <span class="lbar-num">${hrs}ч</span>
              <span class="lbar-track"><i style="height:${pct}%"></i></span>
              <span class="lbar-day">${DAYS_SHORT[idx]}</span>
            </button>`;
    }).join('')}
      </div>
    </div>`;
}

function renderStudentGrowthStats() {
    const feedbackCount = S.tasks.reduce((acc, t) => acc + Math.max(0, (t.n || 0) - 35), 0);
    const skillGrowthPct = Math.min(96, 68 + feedbackCount * 4);
    const pacePct = Math.min(95, 74 + STREAK_DAYS * 3);
    const rewardProgressPct = Math.round((REWARDS.length / 8) * 100);
    const calibrationPct = Math.min(98, 82 + feedbackCount * 3);

    const ring = (pct, color, valueText, title, desc) => {
        const c = 2 * Math.PI * 30;
        const dash = Math.round((pct / 100) * c);
        return `<div class="stat-tile">
          <div class="stat-ring">
            <svg viewBox="0 0 76 76" width="76" height="76">
              <circle cx="38" cy="38" r="30" fill="none" stroke="var(--ln)" stroke-width="7"/>
              <circle cx="38" cy="38" r="30" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${dash} ${c.toFixed(1)}" transform="rotate(-90 38 38)"/>
            </svg>
            <span>${valueText}</span>
          </div>
          <div class="stat-copy">
            <b>${title}</b>
            <p class="mu">${desc}</p>
          </div>
        </div>`;
    };

    return `<div class="card growth-panel" style="margin-top:16px;">
      <div class="growth-header">
        <h2>Динамика и прогресс</h2>
        <span class="mu">Рост темпа, наград и точности оценки</span>
      </div>
      <div class="growth-grid-2x2">
        ${ring(skillGrowthPct, '#EC2550', `${skillGrowthPct}%`, 'Рост темпа и выносливости', 'Насколько уверенно закрываются учебные задачи с учётом практики и оценок сложности.')}
        ${ring(pacePct, '#9164C9', `${STREAK_DAYS} дн.`, 'Серия учебных дней', 'Непрерывный ритм работы с расписанием, сроками и маршрутами до корпусов.')}
        ${ring(rewardProgressPct, '#2C5BBA', `${REWARDS.length}/8`, 'Коллекция наград', 'Открытые разовые и количественные достижения за дисциплину и вовремя сданные работы.')}
        ${ring(calibrationPct, '#16A34A', `${calibrationPct}%`, 'Калибровка оценок', 'Точность прогноза часов по предметам после твоих отметок «Легче / Сложнее».')}
      </div>
    </div>`;
}

function buildSmartAiRecommendation() {
    const top = ranked()[0];
    const p = prio(top);
    const coeff = subjectCoeff(top);
    const estHours = est(top);
    const freeDayIdx = [5, 6, 0, 2, 1, 4, 3].find(idx => pairs(idx, 0).length <= 1) ?? 5;
    const freeDayName = DAYS_SHORT[freeDayIdx];

    let rationale = `Срок сдачи ${dlT(top).toLowerCase()}, трудоёмкость ~${estHours} ч (коэффициент предмета ${coeff.toFixed(2)}×).`;
    if (top.lastFeedback === 'harder') {
        rationale += ' Оценка увеличена после отзыва «Было сложнее».';
    } else if (top.lastFeedback === 'easier') {
        rationale += ' Оценка снижена после отзыва «Было легче».';
    }

    return { top, p, estHours, coeff, freeDayName, rationale };
}

const V = {
    home() {
        const td = pairs(T, 0);
        const nx = td.find(x => x.s > NOW);
        const first = td.find(x => x.e > NOW);
        const top = ranked()[0];
        const p = prio(top);
        const gap = nx ? mins(nx.s) - mins(NOW) : 0;
        const greeting = getDayGreeting();

        return `
        ${S.showWelcomeBadge ? `<div class="welcome-chip"><b>${greeting}!</b><span>Расписание и задачи готовы к работе.</span></div>` : ''}
        <div class="card" style="margin-bottom:20px; display:flex; gap:12px; align-items:flex-end; flex-wrap:wrap;">
            <div style="flex:1; min-width:200px;">
                <label style="font-size:13px; font-weight:600; color:var(--tx); display:block; margin-bottom:6px;">Учебная группа</label>
                <input type="text" id="group-input" value="${S.group}" placeholder="Например, 261-333">
            </div>
            <button class="btn sm" data-a="load-group" style="padding:11px 22px;">Загрузить</button>
        </div>
        <div class="greeting-header">
            <h1>Привет, Валерия!</h1>
            <span class="streak-pill" title="Серия учебных дней подряд">🔥 Серия: ${STREAK_DAYS} дн.</span>
        </div>
        <p class="mu" style="font-size:15px;">Всё под рукой — расписание, сроки сдачи и дорога до корпусов университета.</p>
        
        <div class="stats">
            <div class="card stat stat-pink"><span class="ico">${ic('cal')}</span><div><b>${td.length}</b><span>${pl(td.length, ['занятие', 'занятия', 'занятий'])} сегодня</span></div></div>
            <div class="card stat stat-blue"><span class="ico">${ic('tasks')}</span><div><b>${S.tasks.length}</b><span>задания в работе</span></div></div>
            <div class="card stat stat-purple"><span class="ico">${ic('clock')}</span><div><b>${nx ? (Math.floor(gap / 60) ? Math.floor(gap / 60) + ' ч ' : '') + gap % 60 + ' мин' : '—'}</b><span>до следующего занятия</span></div></div>
        </div>

        <div class="cols">
            <div class="card">
                <div class="row" style="margin-bottom:16px"><h2>Моё расписание</h2><button class="link" data-a="tab" data-v="cal">Календарь →</button></div>
                <ul>${td.length ? td.map(x => evH(x, x === first)).join('') : '<li class="mu">Сегодня занятий нет — можно спокойно закрыть текущие задания.</li>'}</ul>
            </div>
            <div class="stack">
                <div class="card">
                    <div class="row" style="margin-bottom:16px"><h2>Мои задания</h2><button class="link" data-a="tab" data-v="tasks">Все →</button></div>
                    <div class="dl">
                        <span class="ico">${ic('clock')}</span>
                        <div><b>${top.t}</b><br><span class="mu" style="font-size:13px">${top.c}</span><br><em class="rd" style="font-size:13px; margin-top:4px; display:block;">${dlT(top)}</em></div>
                    </div>
                    <p class="mu" style="margin:12px 0 0;font-size:13px">${p.lbl}. Начать не позже: ${p.start}</p>
                </div>

                <div class="card dark">
                    <div style="z-index:1"><h2>Нужна помощь?</h2><p>Спросите ассистента — подскажет по занятиям, срокам сдачи и маршрутам.</p></div>
                    <button class="go" data-a="tab" data-v="ai" aria-label="Открыть ассистента">→</button>
                </div>
            </div>
        </div>`;
    },
    ai() {
        const smart = buildSmartAiRecommendation();
        const totalEst = Number(S.tasks.reduce((acc, k) => acc + est(k), 0).toFixed(1));
        const dayHours = [3.5, 5.0, 3.0, 6.5, 5.0, 2.0, 1.5];
        const ringPct = Math.min(100, Math.round((totalEst / 16) * 100));
        const dashLen = Math.round((ringPct / 100) * 339.3);

        return `<div class="card">
 <div class="row"><h2>Тайм-менеджмент</h2><button class="link" data-a="tab" data-v="tasks">К заданиям →</button></div>
 <p class="mu" style="font-size:13px; margin-top:6px;">Помогает оценить объём учебных заданий на неделю и подобрать удобный день для лабораторных работ.</p>
 <div class="tm">
   <div class="ring">
     <svg viewBox="0 0 132 132">
       <circle cx="66" cy="66" r="54" fill="none" stroke="var(--ln)" stroke-width="10"/>
       <circle cx="66" cy="66" r="54" fill="none" stroke="var(--rd)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${dashLen} 339.3" transform="rotate(-90 66 66)"/>
     </svg>
     <div class="ring-label"><b>~${totalEst} ч</b><small>на ${S.tasks.length} ${pl(S.tasks.length, ['задание', 'задания', 'заданий'])}</small></div>
   </div>
   ${renderLightWorkloadChart(dayHours, S.activeGraphDay)}
 </div>
 <div class="note">
   <span class="ico">${ic('tasks')}</span>
   <div>
     <b>Приоритет: ${smart.top.t} (${smart.p.lbl})</b><br>
     <span class="mu">${smart.rationale} Старт не позже: ${smart.p.start} · Удобный день для разгрузки: ${smart.freeDayName}.</span>
   </div>
 </div>
</div>

<div class="card" style="margin-top:16px">
 <div id="log">${S.msgs.map(m => m.u ? `<div class="m u">${m.t}</div>` : `<div class="m">${m.t}${m.conf !== undefined ? `<div class="src">${m.src.map(s => `<em class="bd">${s}</em>`).join('')}<em class="bd ${m.conf < 70 ? 'w' : 'ok'}">Точность оценки ${m.conf}%</em></div>` : ''}${m.nd ? '<div class="src"><em class="bd w">Требуется уточнение</em></div>' : ''}${m.act ? `<div class="src"><button class="ghost" data-a="${m.act[0]}" data-v="${m.act[1]}">${m.act[2]}</button></div>` : ''}</div>`).join('')}</div>
 <div class="chips">${['Во сколько вставать завтра?', 'Сколько ехать до корпуса?', 'Что по лабораторной работе №3?', 'Где проходит занятие?', 'Есть переносы занятий?'].map(q => `<button class="ghost" data-a="ask" data-v="${q}">${q}</button>`).join('')}</div>
 <div class="send"><input id="q" placeholder="Напишите вопрос..." aria-label="Сообщение"><button class="btn" data-a="send" aria-label="Отправить">→</button></div>
</div>

${renderStudentGrowthStats()}`;
    },
    cal() {
        const m = MONTHS[S.monthIdx] || MONTHS[0];
        const safeDay = Math.min(S.selectedDayNum, m.totalDays);
        const wd = weekdayForDate(S.monthIdx, safeDay);
        const list = eventsForDate(S.monthIdx, safeDay, S.calMode);
        const fp = list.find(x => x.k === 'pair' && x.st !== 'x');
        const first = (S.monthIdx === 0 && safeDay === 2 && S.calMode === 'study') ? list.find(x => x.k === 'pair' && x.e > NOW) : null;
        const w = wakeInfo();
        const minsWay = travelMins();

        const cells = [];
        for (let b = 0; b < m.startBlank; b++) {
            cells.push(`<div class="cal-cell muted"></div>`);
        }
        for (let day = 1; day <= m.totalDays; day++) {
            const dayEvs = eventsForDate(S.monthIdx, day, S.calMode).filter(x => x.st !== 'x');
            const hasEv = dayEvs.length > 0;
            const isSel = day === safeDay;
            cells.push(`<button type="button" class="cal-cell ${hasEv ? 'has-ev' : ''} ${isSel ? 'on' : ''}" data-a="pick-date" data-v="${day}">${day}</button>`);
        }

        const prepMins = 40;
        const travelTotal = minsWay + (w ? w.res : 10);
        const pairMins = fp ? Math.max(45, mins(fp.e) - mins(fp.s)) : 90;
        const tSuggestions = filteredTeachers();

        return `<div class="row" style="margin-bottom:18px; gap:10px;">
 <h1>Расписание</h1>
 <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
   <div class="mode-switch" role="group" aria-label="Режим расписания">
     <button type="button" class="mode-btn ${S.calMode === 'study' ? 'on' : ''}" data-a="cal-mode" data-v="study">Занятия</button>
     <button type="button" class="mode-btn ${S.calMode === 'session' ? 'on' : ''}" data-a="cal-mode" data-v="session">Сессия</button>
     <button type="button" class="mode-btn ${S.calMode === 'teacher' ? 'on' : ''}" data-a="cal-mode" data-v="teacher">Преподаватели</button>
   </div>
   <button class="btn sm" data-a="form">${S.form ? 'Закрыть' : '+ Событие'}</button>
 </div>
</div>

${S.calMode === 'teacher' ? `<div class="card" style="margin-bottom:18px;">
  <div class="addr-box">
    <input type="text" id="teacher-input" value="${S.teacherInput || S.selectedTeacher || ''}" placeholder="Введите ФИО преподавателя — появятся подсказки" autocomplete="off">
    ${S.showTeacherSuggest && tSuggestions.length ? `<div class="suggest-list" id="teacher-suggest">${tSuggestions.map(name => `<button type="button" class="suggest-item" data-a="pick-teacher-item" data-v="${name}"><span>${name}</span><small>Выбрать</small></button>`).join('')}</div>` : ''}
  </div>
</div>` : ''}

${S.form ? `<div class="card" style="margin-bottom:18px"><div class="f" style="margin-top:0"><label>Название<input id="f-t" placeholder="Например, подготовка к экзамену"></label><div class="f2"><label>Начало<input id="f-s" type="time" value="16:00"></label><label>Конец<input id="f-e" type="time" value="17:00"></label></div><label>Повтор<select id="f-r"><option value="">Не повторять</option><option value="каждую неделю">Каждую неделю</option></select></label><label>Описание<textarea id="f-n" rows="2"></textarea></label><div class="err" id="f-err"></div><button class="btn" data-a="add">Сохранить</button></div></div>` : ''}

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
  <div class="card cal-day-card">
    <div class="row">
      <h2>${DAYS_SHORT[wd]}, ${safeDay} ${m.genName}</h2>
      <span class="bd">${list.length ? `${list.length} ${pl(list.length, ['событие', 'события', 'событий'])}` : 'Свободно'}</span>
    </div>
    ${fp ? `<div class="cal-plan-box">
      <div class="strip" aria-label="План утра перед первым занятием">
        <i class="h" style="flex:${prepMins}">Сборы · ${prepMins}м</i>
        <i class="h" style="flex:${travelTotal}">Дорога · ${travelTotal}м</i>
        <i class="p" style="flex:${pairMins}">${S.calMode === 'session' ? 'Экзамен' : '1-е занятие'} · ${fp.s}</i>
      </div>
    </div>` : ''}
    <ul style="margin-top:10px">${list.length ? list.map(x => evH(x, x.k === 'pair' && (S.monthIdx !== 0 || safeDay !== 2 || x === first))).join('') : `<li class="mu" style="padding:18px 0; text-align:center;">${S.calMode === 'session' ? 'На этот день экзамены и зачёты не назначены.' : S.calMode === 'teacher' ? 'В этот день занятий у выбранного преподавателя нет.' : 'В этот день занятий и событий нет.'}</li>`}</ul>
  </div>
</div>`;
    },
    tasks() {
        return `<div class="row" style="margin-bottom:6px;">
          <h1>Мои задания</h1>
          <div class="mode-switch" role="group" aria-label="Сортировка заданий">
            <button type="button" class="mode-btn ${S.taskSort === 'prio' ? 'on' : ''}" data-a="sort-tasks" data-v="prio">По приоритету</button>
            <button type="button" class="mode-btn ${S.taskSort === 'deadline' ? 'on' : ''}" data-a="sort-tasks" data-v="deadline">По сроку</button>
            <button type="button" class="mode-btn ${S.taskSort === 'diff' ? 'on' : ''}" data-a="sort-tasks" data-v="diff">По сложности</button>
            <button type="button" class="mode-btn ${S.taskSort === 'hours' ? 'on' : ''}" data-a="sort-tasks" data-v="hours">По часам</button>
          </div>
        </div>
        <p class="mu">Порядок можно менять по приоритету, сроку сдачи, сложности или оценке часов. Отметки сложности уточняют прогноз.</p>
        <div class="card" style="margin-top:20px">${ranked().map(k => {
            const p = prio(k);
            const coeff = subjectCoeff(k);
            return `<div class="task">
              <div class="row"><b>${k.t}</b><em class="bd ${p.lbl === 'Срочно' ? 'w' : 'ok'}">${p.lbl}</em></div>
              <span class="mu" style="font-size:13px; display:block; margin:4px 0">${k.c} · Срок: ${dlT(k)}</span>
              <div class="bar"><i style="width:${Math.min(100, Math.round(k.d * 20))}%"></i></div>
              <span class="mu" style="font-size:13px">Сложность ${k.d.toFixed(1)} из 5 (коэф. ${coeff.toFixed(2)}×), оценка ~${est(k)} ч. Начать не позже: ${p.start}.</span>
              <div class="chips">
                <button class="ghost" data-a="fb" data-v="${k.id}:easier">Было легче</button>
                <button class="ghost" data-a="fb" data-v="${k.id}:expected">Как ожидал</button>
                <button class="ghost" data-a="fb" data-v="${k.id}:harder">Было сложнее</button>
              </div>
            </div>`;
        }).join('')}</div>`;
    },
    nav() {
        const w = wakeInfo(), camp = getCampus(), minsWay = travelMins();
        const ymap = yandexMapUrls();

        return `<h1>Навигация</h1><p class="mu" style="margin-bottom:20px;">Выберите точку отправления и корпус университета — маршрут и время выхода обновятся автоматически.</p>
 <div class="nav-grid">
   <div class="card" style="padding:14px">
     <div class="row" style="margin-bottom:12px; padding: 0 6px;">
       <div><b>Маршрут до ${camp.dat}</b><br><span class="mu" style="font-size:13px">${camp.addr} · ${camp.metro}</span></div>
       <em class="bd ok" style="background:var(--rd-light); color:var(--rd); border:none; font-weight:600;">В пути: ${minsWay} мин</em>
     </div>
     <div class="ymap-wrap">
        <iframe id="ymap-frame" src="${ymap.widgetUrl}" allowfullscreen></iframe>
     </div>
     <div class="map-sync-row">
       <label class="map-mins-input">
         <span>Минуты по карте</span>
         <input type="number" id="map-custom-mins" min="1" max="180" value="${baseTravelMins()}" aria-label="Минуты маршрута по карте">
       </label>
       <button type="button" class="ghost" data-a="apply-map-mins">Применить время</button>
       <a class="btn sm" href="${ymap.external}" target="_blank" rel="noopener">Открыть в Яндекс.Картах ↗</a>
     </div>
   </div>

   <div class="card">
     <h2>Параметры поездки</h2>
     <p class="mu" style="margin:6px 0 16px; font-size:13px">Используются для расчёта времени в пути, выхода и подъёма (округление кратно 5 минутам в меньшую сторону).</p>
     <div class="f">
       <label>Откуда вы едете
         <select data-a="dorm">
           ${S.dormId === 'geo' ? `<option value="geo" selected>По геолокации (~${S.geoMins} мин)</option>` : ''}
           ${DORMS.map(d => {
            const label = d.id === 'home'
                ? (S.customHome ? `Из дома: ${S.customHome}` : 'Из дома (укажите адрес в Профиле)')
                : `${d.name} — ${d.addr}`;
            return `<option value="${d.id}"${S.dormId === d.id ? ' selected' : ''}>${label}</option>`;
        }).join('')}
         </select>
       </label>
       <label>Куда вы едете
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
       ${w ? `<div class="row" style="margin:0; padding-top:10px; border-top:1px solid var(--ln); gap:8px;"><span class="mu" style="font-size:13px">Завтра 1-е занятие в ${w.p.s}</span><span style="font-size:13px">подъём в <b>${fmt(w.up)}</b>, выход в <b>${fmt(w.dep)}</b></span></div>` : '<span class="mu">Завтра занятий нет.</span>'}
     </div>
   </div>
 </div>`;
    },
    me() {
        const q = (S.addrQuery || S.customHome || '').trim().toLowerCase();
        const matches = S.showSuggest
            ? ADDRESS_POOL.filter(item => !q || item.label.toLowerCase().includes(q) || item.tag.toLowerCase().includes(q)).slice(0, 5)
            : [];
        const visibleRewards = REWARDS.slice(0, 4);

        return `<h1>Профиль</h1>
 <div class="me">
    <div class="av-wrap">
      <div class="av-squircle">${S.avatarUrl ? `<img src="${S.avatarUrl}" alt="Аватар">` : 'ВЛ'}</div>
      <button type="button" class="av-plus" data-a="pick-avatar" aria-label="Загрузить аватар" title="Загрузить аватар">+</button>
      <input type="file" id="avatar-file" accept="image/*" hidden>
    </div>
    <b style="font-size:20px; margin-top:4px;">Валерия Иванова</b>
    <span class="mu" style="font-size:14px;">Группа ${S.group} · 1 курс · 🔥 Серия ${STREAK_DAYS} дн.</span>
 </div>
 <div class="cols">
    <div class="card">
        <div class="me-r"><span class="ico">@</span><div><b>Электронная почта</b><span class="mu">valeria@edu.mospolytech.ru</span></div></div>
        
        <div class="me-r me-home-row">
            <div class="me-home-head">
                <span class="ico">${ic('nav')}</span>
                <div><b>Домашний адрес</b><span class="mu">Начните вводить адрес — подскажу варианты</span></div>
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
            <div class="row">
                <h2>Достижения</h2>
                <button type="button" class="link" data-a="open-all-rewards">Показать все</button>
            </div>
            <div class="rewards-grid">
                ${visibleRewards.map(r => `<div class="reward-tile" tabindex="0">
                    <div class="reward-sq">${rewardSvg(r.kind)}</div>
                    <span class="reward-title">${r.title}</span>
                    <button type="button" class="reward-info-btn" aria-label="Пояснение к достижению">i</button>
                    <div class="reward-popover">${r.tip}</div>
                </div>`).join('')}
            </div>
        </div>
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
    const ordered = S.notifs.slice().sort((a, b) => (b.kind === 'staff' ? 1 : 0) - (a.kind === 'staff' ? 1 : 0));

    if (S.allRewardsOpen) {
        box.innerHTML = `
          <div class="row">
            <div>
              <h2>Все достижения</h2>
            </div>
            <button type="button" class="ghost" data-a="close-notifs">✕</button>
          </div>
          <div class="modal-rewards-grid">
            ${REWARDS.map(r => `<div class="reward-tile" tabindex="0">
              <div class="reward-sq">${rewardSvg(r.kind)}</div>
              <span class="reward-title">${r.title}</span>
              <button type="button" class="reward-info-btn" aria-label="Пояснение к достижению">i</button>
              <div class="reward-popover">${r.tip}</div>
            </div>`).join('')}
          </div>
          <div class="row" style="gap:10px; margin-top:14px;">
            <button type="button" class="btn sm" data-a="close-notifs" style="width:100%;">Закрыть</button>
          </div>
        `;
        return;
    }

    box.innerHTML = `
      <div class="row">
        <div>
          <h2>Уведомления</h2>
          <span class="mu" style="font-size:12px;">Сообщения старосты сверху, ниже — напоминания о работах</span>
        </div>
        <button type="button" class="ghost" data-a="close-notifs">✕</button>
      </div>
      <div class="notif-list">
        ${ordered.map(n => `<div class="notif-item ${n.kind === 'lab' ? 'lab' : 'staff'} ${n.unread ? 'unread' : ''}">
          <div class="notif-meta">
            <em class="bd ${n.kind === 'lab' ? 'w' : 'ok'}">${n.kind === 'lab' ? 'Задание' : 'От старосты'}</em>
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
    const off = S.off;
    const cp = off ? 'Копия расписания' : 'Расписание университета';
    const sd = off ? 'Копия заданий' : 'План заданий';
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
            t: `Дорога от ${fromLabel()} до ${target.dat} (${target.addr}, ${target.metro}) занимает около ${bMins} мин, с запасом ${SAFETY_BUFFER} мин — всего ${tMins} мин.`,
            src: ['Навигация и карты'],
            conf: 91,
            act: ['tab', 'nav', 'Открыть навигацию']
        };
    }

    if (/встав|будил|подъ|выход|выйти/.test(q)) {
        const w = wakeInfo();
        if (!w) return { t: 'На завтра занятий в расписании нет.', src: [cp], conf: off ? 60 : 95 };
        return {
            t: `Завтра первое занятие — «${w.p.t}» в ${w.p.s}. С учётом дороги (${w.minsWay} мин) и резерва (${w.res} мин) с округлением кратно 5 минутам в меньшую сторону: выход в ${fmt(w.dep)}, подъём в ${fmt(w.up)}.`,
            src: [cp, 'Навигация'],
            conf: off ? 61 : 89,
            act: ['alarm', fmt(w.up), 'Напомнить о подъёме в ' + fmt(w.up)]
        };
    }
    if (/лаб|задан|дедлайн|срок|работ/.test(q)) {
        const k = ranked()[0], p = prio(k);
        return {
            t: `«${k.t}» (${k.c}) — срок: ${dlT(k).toLowerCase()}. Оценка трудоёмкости ~${est(k)} ч (сложность ${k.d.toFixed(1)} из 5, коэф. ${subjectCoeff(k).toFixed(2)}×). Начать не позже: ${p.start}.`,
            src: [sd, 'Оценки трудоёмкости'],
            conf: off ? 58 : 88
        };
    }
    if (/аудитор|где/.test(q)) {
        return {
            t: `В расписании указаны аудитории занятий; выбран корпус «${camp.name}» (${camp.addr}). Время в пути от ${fromLabel()} — ${minsWay} мин.`,
            src: [cp, 'Навигация'],
            nd: 1,
            act: ['ask2', '', 'Уточнить у старосты']
        };
    }
    if (/перенос|отмен|изменен/.test(q)) {
        const c = S.ev.filter(x => x.st);
        return c.length ? { t: 'Изменения: ' + c.map(x => `«${x.t}» (${DAYS[x.d][0]}) — ${x.st === 'x' ? 'отменено' : 'начало в ' + x.s}`).join('; ') + '.', src: ['Староста'], conf: 96 }
            : { t: 'Переносов и отмен не зафиксировано.' + (off ? ' Режим ограниченного доступа активен.' : ''), src: [cp], conf: off ? 55 : 90 };
    }
    return { t: 'Могу подсказать время подъёма и выхода, маршрут до корпуса, приоритет заданий и актуальные изменения в расписании.', src: [], nd: 1 };
}

function ask(q) {
    q = q.trim();
    if (!q) return;
    S.msgs.push({ u: 1, t: q.replace(/</g, '&lt;') });
    setBotReply(respond(q));
    render();
}

function addEv() {
    const t = $('#f-t').value.trim(), s = $('#f-s').value, e = $('#f-e').value, er = $('#f-err');
    const m = MONTHS[S.monthIdx] || MONTHS[0];
    const safeDay = Math.min(S.selectedDayNum, m.totalDays);
    const wd = weekdayForDate(S.monthIdx, safeDay);
    const wBucket = weekBucketForDate(S.monthIdx, safeDay);
    const iso = formatDateIso(S.monthIdx, safeDay);

    if (!t) { er.textContent = 'Введите название события.'; return; }
    if (!s || !e || e <= s) { er.textContent = 'Время окончания должно быть позже начала.'; return; }
    const c = S.ev.find(x => x.d === wd && x.w === wBucket && x.st !== 'x' && s < x.e && e > x.s);
    if (c && !S.force) { S.force = 1; er.textContent = 'Пересекается с «' + c.t + '». Нажмите ещё раз, чтобы добавить.'; return; }
    const n = E(wd, s, e, t, '', 'own', wBucket, iso);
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
            S.mapWidgetMins = null;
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
            <p class="mu" style="text-align:center; margin-bottom:24px;">Расписание, сроки сдачи и дорога до корпусов университета в одном месте.</p>
            <button class="btn" data-a="login">Войти через личный кабинет</button>`;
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
    login() { auth(0); },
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
            S.showTeacherSuggest = false;
            render(true);
            scrollTo(0, 0);
        }
    },
    alerts() {
        S.allRewardsOpen = false;
        S.notifOpen = true;
        $('#notif-overlay').hidden = false;
        renderNotifsModal();
    },
    'open-all-rewards'() {
        S.allRewardsOpen = true;
        S.notifOpen = true;
        $('#notif-overlay').hidden = false;
        renderNotifsModal();
    },
    'close-notifs'() {
        S.notifOpen = false;
        S.allRewardsOpen = false;
        $('#notif-overlay').hidden = true;
    },
    'read-notifs'() {
        S.notifs.forEach(n => { n.unread = false; });
        renderNotifsModal();
        render();
        toast('Все уведомления отмечены прочитанными');
    },
    'graph-day'(v) {
        S.activeGraphDay = +v;
        render();
    },
    'sort-tasks'(v) {
        S.taskSort = v;
        render();
    },
    'cal-mode'(v) {
        S.calMode = ['study', 'session', 'teacher'].includes(v) ? v : 'study';
        S.showTeacherSuggest = S.calMode === 'teacher';
        if ((S.calMode === 'session' || S.calMode === 'teacher') && S.group) {
            loadSchedule(S.group, S.calMode, formatDateIso(S.monthIdx, Math.min(S.selectedDayNum, (MONTHS[S.monthIdx] || MONTHS[0]).totalDays)));
        } else {
            render();
        }
    },
    'pick-teacher-item'(v) {
        S.selectedTeacher = v;
        S.teacherInput = v;
        S.showTeacherSuggest = false;
        const dateStr = formatDateIso(S.monthIdx, Math.min(S.selectedDayNum, (MONTHS[S.monthIdx] || MONTHS[0]).totalDays));
        loadSchedule(S.group, 'teacher', dateStr, v);
    },
    month(v) {
        const nextIdx = S.monthIdx + (+v);
        if (nextIdx >= 0 && nextIdx < MONTHS.length) {
            S.monthIdx = nextIdx;
            S.selectedDayNum = 1;
            S.force = 0;
            render();
            if (S.group) {
                loadSchedule(S.group, S.calMode, formatDateIso(S.monthIdx, 1));
            }
        } else {
            toast('Достигнут край доступного календаря');
        }
    },
    'pick-date'(v) {
        S.selectedDayNum = +v;
        S.force = 0;
        render();
    },
    form() { S.form = !S.form; S.force = 0; render(); },
    add: addEv,
    geo,
    off(v, b) { S.off = b.checked; render(); },
    mod(v, b) { S.role = b.checked ? 'm' : 's'; render(); },
    theme() {
        const r = document.documentElement, d = r.dataset.theme === 'dark' || (!r.dataset.theme && matchMedia('(prefers-color-scheme:dark)').matches);
        r.dataset.theme = d ? 'light' : 'dark';
        $('#logo-aside').innerHTML = getLogoSvg();
        if ($('#logo-mtop')) $('#logo-mtop').innerHTML = getLogoSvg();
    },
    mv(v) {
        const x = byId(v);
        if (!x) return;
        x.s = fmt(mins(x.s) + 60);
        x.e = fmt(mins(x.e) + 60);
        x.st = 'm';
        render();
        toast('Время занятия перенесено');
    },
    cx(v) {
        const x = byId(v);
        if (!x) return;
        x.st = 'x';
        render();
        toast('Занятие отменено');
    },
    fb(v) {
        const [taskId, verdict] = v.split(':');
        const k = S.tasks.find(t => t.id == taskId);
        if (!k) return;

        const deltaMap = { easier: -0.5, expected: 0, harder: 0.5 };
        const factorMap = { easier: 0.85, expected: 1.0, harder: 1.25 };
        const labelMap = { easier: 'Было легче', expected: 'Как ожидал', harder: 'Было сложнее' };

        const dDiff = deltaMap[verdict] ?? 0;
        const mult = factorMap[verdict] ?? 1.0;

        k.d = Math.max(1, Math.min(5, Number((k.d + dDiff).toFixed(1))));
        k.n++;
        k.lastFeedback = verdict;

        const prevCoeff = S.subjectMultipliers[k.c] || 1.0;
        const nextCoeff = Math.max(0.6, Math.min(1.8, Number((prevCoeff * 0.7 + mult * 0.3).toFixed(2))));
        S.subjectMultipliers[k.c] = nextCoeff;

        const newEst = est(k);
        const p = prio(k);
        const reply = `Учёл отметку «${labelMap[verdict]}» для «${k.t}» (${k.c}). Коэффициент предмета: ${nextCoeff.toFixed(2)}×, новая оценка: ~${newEst} ч. Начать не позже: ${p.start}.`;
        setBotReply({ t: reply, src: ['Оценки заданий', 'Планировщик'], conf: 92 });

        render();
        toast(`Оценка обновлена (${labelMap[verdict]}): ~${newEst} ч`);
    },
    ask(v) { ask(v); },
    send() { ask($('#q').value); },
    alarm(v) { toast('Напоминание на ' + v + ' установлено'); },
    ask2() { toast('Сообщение отправлено старосте'); },
    dorm(v, b) {
        S.dormId = b.value;
        S.mapWidgetMins = null;
        render();
    },
    campus(v, b) {
        S.campusId = b.value;
        S.mapWidgetMins = null;
        render();
    },
    'apply-map-mins'() {
        const inp = $('#map-custom-mins');
        const val = inp ? parseInt(inp.value, 10) : NaN;
        if (!Number.isFinite(val) || val < 1 || val > 240) {
            toast('Введите время маршрута от 1 до 240 минут');
            return;
        }
        S.mapWidgetMins = val;
        render();
        toast(`Время маршрута по карте применено: ${val} мин (+${SAFETY_BUFFER} мин запас)`);
    },
    'load-group'() {
        const input = document.getElementById('group-input');
        const grp = input ? input.value.trim() : S.group;
        if (!grp) { toast('Введите номер группы'); return; }
        S.group = grp;
        const dateStr = formatDateIso(S.monthIdx, Math.min(S.selectedDayNum, (MONTHS[S.monthIdx] || MONTHS[0]).totalDays));
        loadSchedule(grp, 'study', dateStr);
        loadSchedule(grp, 'teacher', dateStr, S.selectedTeacher || S.teacherInput || '');
    },
    'pick-avatar'() {
        const inp = $('#avatar-file');
        if (inp) inp.click();
    },
    'pick-home'(v) {
        S.customHome = v;
        S.addrQuery = v;
        S.dormId = 'home';
        S.mapWidgetMins = null;
        S.showSuggest = false;
        render();
        toast('Адрес выбран и применён в Навигации');
    },
    'save-home'() {
        const input = document.getElementById('home-addr');
        if (input) {
            S.customHome = input.value.trim();
            S.addrQuery = S.customHome;
            S.mapWidgetMins = null;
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
        S.allRewardsOpen = false;
        $('#notif-overlay').hidden = true;
        return;
    }
    const b = e.target.closest('[data-a]');
    if (!b || b.tagName === 'SELECT' || b.type === 'checkbox') {
        if (!e.target.closest('.addr-box')) {
            if (S.showSuggest) {
                S.showSuggest = false;
                const list = $('#addr-suggest');
                if (list) list.remove();
            }
            if (S.showTeacherSuggest) {
                S.showTeacherSuggest = false;
                const tList = $('#teacher-suggest');
                if (tList) tList.remove();
            }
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
    } else if (e.target.id === 'teacher-input') {
        S.teacherInput = e.target.value;
        S.selectedTeacher = e.target.value;
        S.showTeacherSuggest = true;
        render();
        const freshTeacher = $('#teacher-input');
        if (freshTeacher) {
            freshTeacher.focus();
            const len = freshTeacher.value.length;
            freshTeacher.setSelectionRange(len, len);
        }
    }
});

document.addEventListener('focusin', e => {
    if (e.target.id === 'home-addr' && !S.showSuggest) {
        S.showSuggest = true;
        render();
        const freshInput = $('#home-addr');
        if (freshInput) freshInput.focus();
    } else if (e.target.id === 'teacher-input' && !S.showTeacherSuggest) {
        S.showTeacherSuggest = true;
        render();
        const freshTeacher = $('#teacher-input');
        if (freshTeacher) freshTeacher.focus();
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
        S.allRewardsOpen = false;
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

        document.querySelectorAll('.dm').forEach(d => { if (!d.children.length) d.innerHTML = demo(); });
        document.querySelectorAll('.off').forEach(c => c.checked = S.off);
        document.querySelectorAll('.mod2').forEach(c => c.checked = S.role === 'm');
        $('#bn').hidden = !S.off;
        if (S.tab === 'ai') { const l = $('#log'); l.scrollTop = l.scrollHeight; }
    } catch (e) {
        console.error("Ошибка рендера:", e);
        $('#view').innerHTML = `<div class="card"><h2>Что-то пошло не так :(</h2><p class="mu">Попробуйте обновить страницу.</p><pre style="font-size:10px; color:red; margin-top:10px;">${e.message}</pre></div>`;
    }
}

auth(-1);