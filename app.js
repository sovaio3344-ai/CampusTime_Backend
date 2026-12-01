const $ = s => document.querySelector(s);
const mins = t => { const a = t.split(':'); return +a[0] * 60 + +a[1] };
const fmt = n => { n = ((n % 1440) + 1440) % 1440; return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0') };
const T = 3, NOW = '09:20', NM = T * 1440 + mins(NOW);
const DAYS = [['Пн', 30, 'ноября'], ['Вт', 1, 'декабря'], ['Ср', 2, 'декабря'], ['Чт', 3, 'декабря'], ['Пт', 4, 'декабря'], ['Сб', 5, 'декабря'], ['Вс', 6, 'декабря']];
const P = {
    home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    ai: 'M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z',
    cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
    tasks: 'M5 4h14v16H5zM9 9l2 2 4-4M9 16h6',
    nav: 'M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2'
};
const ic = n => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;

let logoSeq = 0;
function getLogoSvg() {
    const uid = ++logoSeq;
    return `<svg viewBox="0 0 360 100" width="168" height="46" role="img" aria-label="Московский Политех">
  <defs>
    <radialGradient id="mp-grad-${uid}" cx="36%" cy="32%" r="68%">
      <stop offset="0%" stop-color="#111111"/>
      <stop offset="45%" stop-color="#383838"/>
      <stop offset="76%" stop-color="#8A8A8A"/>
      <stop offset="100%" stop-color="#CCCCCC"/>
    </radialGradient>
    <pattern id="mp-dots-${uid}" width="3.4" height="3.4" patternUnits="userSpaceOnUse">
      <circle cx="1.7" cy="1.7" r="1.2" fill="url(#mp-grad-${uid})"/>
    </pattern>
  </defs>
  <g>
    <path fill-rule="evenodd" d="M50.39,0A50.39,50.39,0,1,0,100.78,50.39,50.39,50.39,0,0,0,50.39,0Zm0,25.18A25.21,25.21,0,1,1,25.18,50.39,25.21,25.21,0,0,1,50.39,25.18Z" fill="url(#mp-dots-${uid})"/>
    <circle cx="84.5" cy="50.39" r="13.8" fill="#1D1D1B"/>
    <text x="115" y="48" font-family="Onest, Arial, sans-serif" font-weight="900" font-size="32" fill="#1D1D1B" letter-spacing="1">МОСКОВСКИЙ</text>
    <text x="115" y="82" font-family="Onest, Arial, sans-serif" font-weight="900" font-size="32" fill="#1D1D1B" letter-spacing="1">ПОЛИТЕХ</text>
  </g>
</svg>`;
}

const NAV = [['home', 'Главная', 'Главная'], ['ai', 'ИИ-ассистент', 'Чат'], ['cal', 'Расписание', 'Пары'], ['tasks', 'Задания', 'Задания'], ['nav', 'Навигация', 'Карта'], ['me', 'Профиль', 'Профиль']];
const pl = (n, a) => a[n % 10 == 1 && n % 100 != 11 ? 0 : (n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14)) ? 1 : 2];

const SAFETY_BUFFER = 5;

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
    { id: 'home', name: 'Из дома (Москва / МО)', gen: 'дома', addr: 'Центр / домашний адрес', metro: 'Общественный транспорт', lat: 55.755819, lon: 37.617644 }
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
    home: { bs: 55, pk: 60, av: 50, pr: 65, mk: 65 }
};

let nid = 0;
const E = (d, s, e, t, r, k) => ({ id: ++nid, d, s, e, t, r: r || '', k: k || 'pair', st: '', rep: '' });
const S = {
    tab: 'home', day: T, role: 's', off: false,
    dormId: 'd3', campusId: 'bs', geoMins: null, geoCoords: null,
    form: false, force: 0, route: 1,
    group: '261-333',
    ev: [
        E(0, '10:40', '12:10', 'Программирование', 'ауд. 412'),
        E(1, '09:00', '10:30', 'Математический анализ', 'ауд. 305'),
        E(1, '10:40', '12:10', 'Введение в проектную деятельность', 'ауд. 508'),
        E(2, '12:20', '13:50', 'Математический анализ', 'ауд. 305'),
        E(3, '09:00', '10:30', 'Математический анализ', 'ауд. 305'),
        E(3, '10:40', '12:10', 'Программирование', 'ауд. 412'),
        E(3, '14:00', '15:30', 'Физика', 'ауд. 210'),
        E(4, '10:40', '12:10', 'Офисные приложения', 'ауд. 301'),
        E(4, '12:20', '13:50', 'Физика', 'ауд. 210')
    ],
    tasks: [
        { id: 1, t: 'Лабораторная работа №3', dat: 'лабораторной №3', c: 'Программирование', dl: [4, '23:59'], d: 4, n: 37 },
        { id: 2, t: 'Лабораторная работа №2', dat: 'лабораторной №2', c: 'Офисные приложения', dl: [6, '23:59'], d: 3, n: 52 }
    ],
    msgs: [{ u: 0, t: 'Привет! Я отвечаю только по данным из подключённых источников и показываю, откуда взят ответ. Если данных нет — так и скажу.' }]
};

const getDorm = () => DORMS.find(d => d.id === S.dormId) || DORMS[0];
const getCampus = () => CAMPUSES.find(c => c.id === S.campusId) || CAMPUSES[0];

function baseTravelMins() {
    if (S.dormId === 'geo' && S.geoMins) return S.geoMins;
    const row = TRAVEL_MATRIX[S.dormId] || TRAVEL_MATRIX.d1;
    return row[S.campusId] || 30;
}

function travelMins() {
    return baseTravelMins() + SAFETY_BUFFER;
}

function fromLabel() {
    if (S.dormId === 'geo') return 'твоей геолокации';
    return getDorm().gen;
}

function yandexMapUrls() {
    const camp = getCampus();
    const d = (S.dormId === 'geo' && S.geoCoords)
        ? { lat: S.geoCoords.lat, lon: S.geoCoords.lon }
        : getDorm();

    const widgetUrl = `https://yandex.ru/map-widget/v1/?rtext=${d.lat},${d.lon}~${camp.lat},${camp.lon}&rtt=auto&z=11`;
    const external = `https://yandex.ru/maps/?rtext=${d.lat},${d.lon}~${camp.lat},${camp.lon}&rtt=auto`;

    return { widgetUrl, external };
}

// Загрузка расписания с сервера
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

        // Очищаем старые пары
        S.ev = S.ev.filter(e => e.k === 'own');
        let count = 0;

        if (data && data.grid) {
            data.grid.forEach((dayLessons, dayIndex) => {
                if (!dayLessons) return;
                dayLessons.forEach((lessonList) => {
                    if (lessonList && lessonList.length > 0) {
                        lessonList.forEach(lesson => {
                            if (lesson.subject) {
                                const start = lesson.time ? lesson.time.split('-')[0].trim() : '09:00';
                                const end = lesson.time ? lesson.time.split('-')[1].trim() : '10:30';
                                S.ev.push(E(dayIndex, start, end, lesson.subject, lesson.audience ? lesson.audience.join(', ') : ''));
                                count++;
                            }
                        });
                    }
                });
            });
        }

        S.group = group;
        if (count === 0) toast('На эту неделю пар нет');
        else toast(`Расписание для ${group} загружено`);
        render();

    } catch (error) {
        console.error(error);
        toast(`Не удалось загрузить данные для ${group}. Проверьте сервер.`);
        render();
    }
}

const TOUR = [
    ['Ассистент для пробуждения', 'Считает, во сколько вставать, с учётом дороги от твоего общежития и запаса времени.', 'tab', 'home', 'Главная'],
    ['Интерактивные Яндекс.Карты', 'Выбирай общежитие и учебный корпус — маршрут сразу построится на Яндекс.Картах с учётом транспорта.', 'tab', 'nav', 'Навигация'],
    ['Умный календарь', 'Расписание из ЛК и твои события с полосой подготовки и напоминаниями.', 'tab', 'cal', 'Расписание'],
    ['Ранжирование задач', 'Подсказывает, за что браться первым — по срокам и реальной сложности от студентов.', 'tab', 'tasks', 'Задания']
];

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
    return { r, lbl: r >= .15 ? 'Срочно' : r >= .04 ? 'Скоро' : 'Есть время', start: st <= NM ? 'уже пора начинать' : DAYS[Math.floor(st / 1440)][0] + ' ' + fmt(st) };
}
const ranked = () => S.tasks.slice().sort((a, b) => prio(b).r - prio(a).r);
const pairs = d => sorted(S.ev.filter(x => x.d === d && x.k === 'pair' && x.st !== 'x'));
const demo = () => `<label class="sw"><input type="checkbox" data-a="off" class="off"> ЛК недоступен (демо сбоя)</label><label class="sw"><input type="checkbox" data-a="mod" class="mod2"> Режим старосты</label>`;
const evH = (x, hl) => `<li class="ev ${x.k} ${x.st} ${hl ? 'hl' : ''}"><div class="t">${x.s}<br><small>${x.e}</small></div><div class="b"><b>${x.t}</b>${x.r ? `<span class="mu">${x.r}</span>` : ''}<em class="bd">${x.k === 'pair' ? 'ЛК' : 'Моё'}</em>${x.rep ? `<em class="bd">${x.rep}</em>` : ''}${x.st === 'm' ? '<em class="bd w">перенесено старостой</em>' : ''}${x.st === 'x' ? '<em class="bd w">отменено старостой</em>' : ''}${S.role === 'm' && x.k === 'pair' && x.st !== 'x' ? `<div class="mod"><button class="ghost" data-a="mv" data-v="${x.id}">Перенести на +1 ч</button><button class="ghost" data-a="cx" data-v="${x.id}">Отменить</button></div>` : ''}</div></li>`;

function wakeInfo() {
    const p = pairs(T + 1)[0];
    if (!p) return null;
    const baseWay = baseTravelMins();
    const minsWay = travelMins();
    const res = S.off ? 20 : 10;
    const dep = mins(p.s) - minsWay - res;
    return { p, baseWay, minsWay, res, dep, up: dep - 40 };
}

const V = {
    home() {
        const td = pairs(T), nx = td.find(x => x.s > NOW), first = td.find(x => x.e > NOW), top = ranked()[0], p = prio(top), gap = nx ? mins(nx.s) - mins(NOW) : 0;

        return `
        <div class="card" style="margin-bottom:16px; display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
            <div style="flex:1; min-width:200px;">
                <label style="font-size:12px; color:var(--mu); display:block; margin-bottom:4px;">Твоя группа</label>
                <input type="text" id="group-input" value="${S.group}" placeholder="Например, 261-333" style="width:100%; padding:10px; border:1px solid var(--ln); border-radius:10px; background:var(--s2); color:var(--tx);">
            </div>
            <button class="btn sm" data-a="load-group" style="margin-top:18px;">Загрузить</button>
        </div>
        <h1>Привет, Валерия!</h1><p class="mu">Пусть твой день будет продуктивным</p>
 <div class="stats"><div class="card stat"><span class="ico">${ic('cal')}</span><div><b>${td.length}</b><span class="mu">${pl(td.length, ['пара', 'пары', 'пар'])} сегодня</span></div></div><div class="card stat"><span class="ico">${ic('tasks')}</span><div><b>${S.tasks.length}</b><span class="mu">активные задачи</span></div></div><div class="card stat"><span class="ico">${ic('clock')}</span><div><b>${nx ? (Math.floor(gap / 60) ? Math.floor(gap / 60) + ' ч ' : '') + gap % 60 + ' мин' : '—'}</b><span class="mu">до следующей пары</span></div></div></div>
 <div class="cols"><div class="card"><div class="row"><h2>Расписание на сегодня</h2><button class="link" data-a="tab" data-v="cal">Весь день →</button></div><ul>${td.length ? td.map(x => evH(x, x === first)).join('') : '<li class="mu">Сегодня пар нет.</li>'}</ul></div>
 <div class="stack"><div class="card"><div class="row"><h2>Ближайшие дедлайны</h2><button class="link" data-a="tab" data-v="tasks">Все →</button></div><div class="dl"><span class="ico">${ic('clock')}</span><div><b>${top.t}</b><br><span class="mu">${top.c}</span><br><em class="rd">${dlT(top)}</em></div></div><p class="mu" style="margin:10px 0 0;font-size:13px">${p.lbl}. Начни не позже: ${p.start}</p></div>
 <div class="card dark"><div><h2>Нужна помощь?</h2><p>Спроси у AI-ассистента, и мы поможем разобраться!</p></div><button class="go" data-a="tab" data-v="ai" aria-label="Открыть ассистента">→</button></div></div></div>`;
    },
    ai() {
        const td = pairs(T); let gap = 0; td.forEach((x, i) => { if (i) gap += mins(x.s) - mins(td[i - 1].e) }); const h = Math.round(gap / 60), top = ranked()[0], H = [55, 85, 50, 80, 45, 40, 70];
        return `<div class="card"><div class="row"><h2>Мой тайм-менеджмент</h2><button class="link" data-a="tab" data-v="tasks">Подробнее →</button></div>
 <div class="tm"><div class="ring"><svg viewBox="0 0 110 110" width="110" height="110"><circle cx="55" cy="55" r="46" fill="none" stroke="var(--ln)" stroke-width="10"/><circle cx="55" cy="55" r="46" fill="none" stroke="var(--rd)" stroke-width="10" stroke-linecap="round" stroke-dasharray="208 289" transform="rotate(-90 55 55)"/></svg><b>72%<small>План выполнен</small></b></div>
 <div class="bars">${DAYS.map((d, i) => `<div class="${i > T ? 'f0' : ''}"><i style="height:${H[i]}%"></i>${d[0]}</div>`).join('')}</div></div>
 <div class="note"><span class="ico">${ic('clock')}</span><span>Сегодня у тебя ${h} ${pl(h, ['свободный час', 'свободных часа', 'свободных часов'])}<br><span class="mu">Рекомендуем заняться ${top.dat}</span></span></div></div>
 <div class="card" style="margin-top:16px"><div id="log">${S.msgs.map(m => m.u ? `<div class="m u">${m.t}</div>` : `<div class="m">${m.t}${m.conf !== undefined ? `<div class="src">${m.src.map(s => `<em class="bd">${s}</em>`).join('')}<em class="bd ${m.conf < 70 ? 'w' : 'ok'}">Уверенность ${m.conf}%</em></div>` : ''}${m.nd ? '<div class="src"><em class="bd w">Нет данных</em></div>' : ''}${m.act ? `<div class="src"><button class="ghost" data-a="${m.act[0]}" data-v="${m.act[1]}">${m.act[2]}</button></div>` : ''}</div>`).join('')}</div>
 <div class="chips">${['Во сколько вставать завтра?', 'Сколько ехать до корпуса?', 'Что по лабе №3?', 'Где аудитория 412?', 'Есть переносы пар?'].map(q => `<button class="ghost" data-a="ask" data-v="${q}">${q}</button>`).join('')}</div>
 <div class="send"><input id="q" placeholder="Напиши сообщение..." aria-label="Сообщение"><button class="btn" data-a="send" aria-label="Отправить">→</button></div></div>`;
    },
    cal() {
        const d = DAYS[S.day], list = sorted(S.ev.filter(x => x.d === S.day)), fp = pairs(S.day)[0], first = S.day === T ? list.find(x => x.k === 'pair' && x.e > NOW) : null, res = S.off ? 20 : 10, baseWay = baseTravelMins(), minsWay = travelMins(), camp = getCampus();
        return `<h1>Расписание</h1><div class="row"><span class="mu">30 ноября — 6 декабря</span><span><button class="ghost" data-a="wk" aria-label="Предыдущая неделя">‹</button> <button class="ghost" data-a="wk" aria-label="Следующая неделя">›</button></span></div>
 <div class="days">${DAYS.map((x, i) => `<button data-a="day" data-v="${i}" class="${i === S.day ? 'on' : ''}">${x[0]} ${x[1]}</button>`).join('')}</div>
 <div class="card"><div class="row"><h2>${d[0]}, ${d[1]} ${d[2]}</h2><button class="btn sm" data-a="form">${S.form ? 'Закрыть' : 'Добавить событие'}</button></div>
 ${S.form ? `<div class="f"><label>Название<input id="f-t" placeholder="Например, тренировка"></label><div class="f2"><label>Начало<input id="f-s" type="time" value="16:00"></label><label>Конец<input id="f-e" type="time" value="17:00"></label></div><label>Повтор<select id="f-r"><option value="">Не повторять</option><option value="каждую неделю">Каждую неделю</option></select></label><label>Описание<textarea id="f-n" rows="2"></textarea></label><div class="err" id="f-err"></div><button class="btn" data-a="add">Сохранить событие</button></div>` : ''}
 ${fp ? `<div class="strip" aria-label="Подготовка, дорога и первая пара"><i class="h" style="flex:40">Подготовка</i><i class="h" style="flex:${minsWay + res}">Дорога ${minsWay} мин</i><i class="p" style="flex:${mins(fp.e) - mins(fp.s)}">Пара</i></div><p class="mu" style="font-size:13px">Маршрут от ${fromLabel()} до ${camp.dat} (${minsWay} мин): подъём в ${fmt(mins(fp.s) - minsWay - res - 40)}, выход в ${fmt(mins(fp.s) - minsWay - res)}</p>` : ''}
 <ul style="margin-top:8px">${list.length ? list.map(x => evH(x, x.k === 'pair' && (S.day !== T || x === first))).join('') : '<li class="mu" style="padding:12px 0">В этот день ничего нет. Добавь событие — ассистент учтёт его в планах.</li>'}</ul></div>`;
    },
    tasks() {
        return `<h1>Задания</h1><p class="mu">Порядок зависит от срока и сложности. Сложность уточняют оценки студентов.</p><div class="card">${ranked().map(k => { const p = prio(k); return `<div class="task"><div class="row"><b>${k.t}</b><em class="bd ${p.lbl === 'Срочно' ? 'w' : ''}">${p.lbl}</em></div><span class="mu">${k.c}, срок: ${dlT(k)}</span><div class="bar"><i style="width:${k.d * 20}%"></i></div><span class="mu">Сложность ${k.d.toFixed(1)} из 5, около ${est(k)} ч работы. Напомню: ${p.start}.</span><div class="chips"><button class="ghost" data-a="fb" data-v="${k.id}:-0.5">Было легче</button><button class="ghost" data-a="fb" data-v="${k.id}:0">Как ожидал</button><button class="ghost" data-a="fb" data-v="${k.id}:0.5">Было сложнее</button></div><small class="mu">Оценок студентов: ${k.n}</small></div>` }).join('')}</div>`;
    },
    nav() {
        const nx = pairs(T).find(x => x.s > NOW), w = wakeInfo(), camp = getCampus(), dorm = getDorm(), baseWay = baseTravelMins(), minsWay = travelMins();
        const ymap = yandexMapUrls();

        const now = new Date();
        const arrival = new Date(now.getTime() + minsWay * 60000).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

        return `<h1>Навигация</h1><p class="mu">Выбери общежитие и корпус — маршрут сразу построится на интерактивной карте.</p>
 <div class="nav-grid">
   <div class="card">
     <div class="row" style="margin-bottom:10px">
       <div><b>Маршрут до ${camp.dat}</b><br><span class="mu">${camp.addr} · ${camp.metro}</span></div>
       <em class="bd ok">В пути: ${minsWay} мин</em>
     </div>
     
     <div class="ymap-wrap">
        <iframe src="${ymap.widgetUrl}" allowfullscreen></iframe>
     </div>
     
     <div class="route-card">
        <div class="rt-header">
            <div class="rt-time">${minsWay} мин</div>
            <div class="rt-arrival">Прибытие в ${arrival}</div>
        </div>
        <p class="mu" style="font-size:13px;margin-bottom:12px">
            Путь от ${fromLabel()} до ${camp.name} на общественном транспорте. Мы добавили +${SAFETY_BUFFER} мин на проходную и ожидание.
        </p>
        <div class="rt-actions">
            <a class="btn sm" href="${ymap.external}" target="_blank" rel="noopener">Построить точный маршрут в Яндекс.Картах ↗</a>
        </div>
     </div>

     ${nx ? `<div class="route-summary">Следующая пара — <b>«${nx.t}»</b> (${nx.r}) в ${nx.s}. Чтобы приехать заранее в корпус «${camp.name}», выходи в <b>${fmt(mins(nx.s) - minsWay)}</b>.</div>` : '<p class="mu" style="margin:10px 0 0">Сегодня пар больше нет.</p>'}
   </div>

   <div class="card">
     <h2>Параметры поездки</h2>
     <p class="mu" style="margin:6px 0 12px">Используются на карте, в расписании и для расчёта будильника у ИИ-ассистента.</p>
     <div class="f">
       <label>Откуда ты едешь
         <select data-a="dorm" aria-label="Откуда едешь">
           ${S.dormId === 'geo' ? `<option value="geo" selected>По геолокации (~${S.geoMins} мин)</option>` : ''}
           ${DORMS.map(d => `<option value="${d.id}"${S.dormId === d.id ? ' selected' : ''}>${d.name} — ${d.addr}</option>`).join('')}
         </select>
       </label>
       <label>Куда ты едешь (учебный корпус)
         <select data-a="campus" aria-label="Куда едешь">
           ${CAMPUSES.map(c => `<option value="${c.id}"${S.campusId === c.id ? ' selected' : ''}>${c.name} (${c.addr})</option>`).join('')}
         </select>
       </label>
     </div>
     <div class="chips">
       <button class="ghost" data-a="geo">Определить по геолокации</button>
     </div>
     <div class="route-summary">
       <div class="row" style="margin:0 0 6px"><span class="mu">Время в пути</span><b>${minsWay} мин</b></div>
       ${w ? `<div class="row" style="margin:0;padding-top:6px;border-top:1px solid var(--ln)"><span class="mu">Завтра 1-я пара в ${w.p.s}</span><span>подъём в <b>${fmt(w.up)}</b>, выход в <b>${fmt(w.dep)}</b></span></div>` : '<span class="mu">Завтра пар нет.</span>'}
     </div>
   </div>
 </div>`;
    },
    me() {
        const dorm = getDorm(), camp = getCampus();
        return `<div class="me"><div class="av">ВЛ</div><b>Валерия Иванова</b><span class="mu">Группа ${S.group} · 1 курс</span></div>
 <div class="cols"><div class="card"><div class="me-r"><span class="ico">@</span><div>Учебная почта<span class="mu">valeria@edu.mospolytech.ru</span></div></div><div class="me-r"><span class="ico">${ic('me')}</span><div>Личный кабинет<span class="mu">Профиль подключён</span></div></div><div class="me-r"><span class="ico">${ic('nav')}</span><div>Базовый маршрут<span class="mu">${S.dormId === 'geo' ? 'По геолокации' : dorm.name} → ${camp.name} (${travelMins()} мин)</span></div></div><button class="ghost" style="width:100%;margin-top:8px" data-a="logout">Выйти</button></div>
 <div class="stack"><div class="card"><h2 style="margin-bottom:10px">Демо-режим</h2><div class="dm" style="display:grid;gap:10px">${demo()}</div><div class="row" style="margin:12px 0 0"><span>Тёмная тема</span><button class="tg" data-a="theme" aria-label="Сменить тему"></button></div></div>
 <div class="card"><h2>Источники данных</h2><div class="src-r" style="border:0"><span>ЛК: расписание, профиль</span><em class="bd ${S.off ? 'w' : 'ok'}">${S.off ? 'нет связи, копия' : 'подключено'}</em></div><div class="src-r"><span>СДО: задания и дедлайны</span><em class="bd ${S.off ? 'w' : 'ok'}">${S.off ? 'нет связи, копия' : 'подключено'}</em></div><div class="src-r"><span>Яндекс.Карты: время в пути</span><em class="bd ok">подключено</em></div><div class="src-r"><span>Отзывы студентов</span><em class="bd">${S.tasks.reduce((a, k) => a + k.n, 0)} оценок</em></div></div></div></div>`;
    }
};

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
            t: `Дорога от ${fromLabel()} до ${target.dat} (${target.addr}, ${target.metro}) занимает около ${bMins} мин (по данным карт), с учётом запаса — итого ${tMins} мин, чтобы прийти заранее.`,
            src: ['Яндекс.Карты'],
            conf: 91,
            act: ['tab', 'nav', 'Открыть Яндекс.Карты']
        };
    }

    if (/встав|будил|подъ|выход|выйти/.test(q)) {
        const w = wakeInfo();
        if (!w) return { t: 'На завтра пар в расписании нет — будильник не нужен.', src: [cp], conf: off ? 60 : 95 };
        return {
            t: `Завтра первая пара — «${w.p.t}» в ${w.p.s}. Дорога от ${fromLabel()} до ${camp.dat} занимает ${w.minsWay} мин (с запасом) и доп. резерв ${w.res} мин${off ? ' (увеличен: расписание могло измениться)' : ''}. Выходи в ${fmt(w.dep)}, вставай в ${fmt(w.up)}.`,
            src: [cp, 'Яндекс.Карты'],
            conf: off ? 61 : 87,
            act: ['alarm', fmt(w.up), 'Поставить будильник на ' + fmt(w.up)]
        };
    }
    if (/лаб|задан|дедлайн|срок/.test(q)) {
        const k = ranked()[0], p = prio(k);
        return {
            t: `«${k.t}» (${k.c}) — срок: ${dlT(k).toLowerCase()}. По оценкам ${k.n} студентов сложность ${k.d.toFixed(1)} из 5, нужно около ${est(k)} ч. Начни не позже: ${p.start}.${off ? ' Срок взят из копии — проверь его в СДО, когда она заработает.' : ''}`,
            src: [sd, 'Отзывы студентов'],
            conf: off ? 58 : 88
        };
    }
    if (/аудитор|где/.test(q)) {
        return {
            t: `В расписании ЛК указан только номер аудитории. В навигации у тебя выбран корпус «${camp.name}» (${camp.addr}) — дорога от ${fromLabel()} займёт ${minsWay} мин, но точный корпус лучше перепроверить у старосты.`,
            src: [cp, 'Навигация'],
            nd: 1,
            act: ['ask2', '', 'Спросить старосту']
        };
    }
    if (/перенос|отмен|изменен/.test(q)) {
        const c = S.ev.filter(x => x.st);
        return c.length ? { t: 'Изменения от старосты: ' + c.map(x => `«${x.t}» ${DAYS[x.d][0]} — ${x.st === 'x' ? 'отменена' : 'теперь в ' + x.s}`).join('; ') + '.', src: ['Староста группы'], conf: 96 }
            : { t: 'Переносов и отмен на этой неделе нет.' + (off ? ' Но ЛК недоступен, поэтому могла быть новость, которую я ещё не видел.' : ''), src: [cp], conf: off ? 55 : 90 };
    }
    return { t: 'Не нашёл ответа в подключённых источниках (ЛК, СДО, Яндекс.Карты). Выдумывать не буду. Я могу подсказать время подъёма, время в пути до любого корпуса, сроки лабораторных и переносы пар.', src: [], nd: 1 };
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
    if (!t) { er.textContent = 'Введи название события.'; return }
    if (!s || !e || e <= s) { er.textContent = 'Время окончания должно быть позже начала.'; return }
    const c = S.ev.find(x => x.d === S.day && x.st !== 'x' && s < x.e && e > x.s);
    if (c && !S.force) { S.force = 1; er.textContent = 'Пересекается с «' + c.t + '» (' + c.s + '–' + c.e + '). Нажми ещё раз, чтобы добавить всё равно.'; return }
    const n = E(S.day, s, e, t, '', 'own');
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
            toast(`Местоположение определено (~35 мин до корпуса)`);
        }, () => toast('Нет доступа к геолокации. Выбери общежитие из списка.'), { timeout: 4000 });
    } catch (x) {
        toast('Геолокация недоступна. Выбери общежитие из списка.');
    }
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
        c.innerHTML = `<div class="logo">${getLogoSvg()}</div>
            <h1 style="margin-top:20px">CampusTime</h1>
            <p class="mu">Расписание, дедлайны и дорога до корпусов Политеха в одном месте. Вход через личный кабинет.</p>
            <button class="btn" data-a="login" style="margin-top:6px">Войти через ЛК</button>
            <p class="mu" style="margin:14px 0 0;font-size:13px">Демо-прототип группы 261-333. Все данные вымышленные.</p>`;
    } else {
        authBox.hidden = true;
        appBox.hidden = false;
        tourOverlay.hidden = false;
        const step = TOUR[i];
        S.tab = step[3];
        render();
        $('#tc').innerHTML = `
            <div class="tour-top">
                <div class="tour-dots">${TOUR.map((_, idx) => `<i class="${idx === i ? 'on' : ''}"></i>`).join('')}</div>
                <button class="link" data-a="tour" data-v="${TOUR.length}">Пропустить</button>
            </div>
            <div class="tour-badge">${ic(step[3])}<span>Раздел «${step[4]}» · Шаг ${i + 1} из ${TOUR.length}</span></div>
            <h1>${step[0]}</h1>
            <p class="mu" style="margin-top:8px">${step[1]}</p>
            <div class="tour-actions">
                ${i > 0 ? `<button class="ghost" data-a="tour" data-v="${i - 1}">Назад</button>` : ''}
                <button class="btn" data-a="tour" data-v="${i + 1}">${i + 1 < TOUR.length ? 'Далее' : 'Начать работу'}</button>
            </div>`;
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
            auth(+v);
        }
    },
    logout() {
        S.tab = 'home';
        auth(-1);
    },
    tab(v) {
        if (S.tab !== v) {
            S.tab = v;
            render(true);
            scrollTo(0, 0);
        }
    },
    day(v) { S.day = +v; S.force = 0; render() },
    wk() { toast('В демо доступна только текущая неделя') },
    form() { S.form = !S.form; S.force = 0; render() },
    add: addEv,
    geo,
    off(v, b) { S.off = b.checked; render() },
    mod(v, b) { S.role = b.checked ? 'm' : 's'; render() },
    theme() {
        const r = document.documentElement, d = r.dataset.theme === 'dark' || (!r.dataset.theme && matchMedia('(prefers-color-scheme:dark)').matches);
        r.dataset.theme = d ? 'light' : 'dark';
    },
    mv(v) { const x = byId(v); x.s = fmt(mins(x.s) + 60); x.e = fmt(mins(x.e) + 60); x.st = 'm'; render(); toast('Студенты получат уведомление о переносе') },
    cx(v) { byId(v).st = 'x'; render(); toast('Пара отменена, студенты уведомлены') },
    fb(v) { const a = v.split(':'), k = S.tasks.find(t => t.id == a[0]); k.d = Math.max(1, Math.min(5, k.d + +a[1])); k.n++; render(); toast('Оценка учтена') },
    ask(v) { ask(v) },
    send() { ask($('#q').value) },
    alarm(v) { toast('Будильник на ' + v + ' поставлен') },
    ask2() { toast('Вопрос отправлен старосте') },
    dorm(v, b) { S.dormId = b.value; render(); },
    campus(v, b) { S.campusId = b.value; render(); },
    'load-group'() {
        const input = document.getElementById('group-input');
        if (input) {
            loadSchedule(input.value.trim());
        }
    }
};

document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.tagName === 'SELECT' || b.type === 'checkbox') return; const f = A[b.dataset.a]; if (f) f(b.dataset.v, b) });
document.addEventListener('change', e => { const b = e.target.closest('[data-a]'); if (b && (b.tagName === 'SELECT' || b.type === 'checkbox')) { const f = A[b.dataset.a]; if (f) f(b.dataset.v, b) } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'q') ask(e.target.value) });

function render(isTabChange = false) {
    if ($('#logo-aside') && !$('#logo-aside').innerHTML) $('#logo-aside').innerHTML = getLogoSvg();
    if ($('#logo-mtop') && !$('#logo-mtop').innerHTML) $('#logo-mtop').innerHTML = getLogoSvg();
    $('#nav').innerHTML = NAV.map(n => `<button data-a="tab" data-v="${n[0]}" class="${n[0] === S.tab ? 'on' : ''}">${ic(n[0])}<span class="l">${n[1]}</span><span class="s">${n[2]}</span></button>`).join('');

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
}

auth(-1);