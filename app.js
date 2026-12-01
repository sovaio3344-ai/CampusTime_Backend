const $ = s => document.querySelector(s);
const mins = t => { const a = t.split(':'); return +a[0] * 60 + +a[1] };
const fmt = n => { n = ((n % 1440) + 1440) % 1440; return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0') };
const T = 3, NOW = '09:20', NM = T * 1440 + mins(NOW);
const DAYS = [['РџРЅ', 30, 'РЅРѕСЏР±СЂСЏ'], ['Р’С‚', 1, 'РґРµРєР°Р±СЂСЏ'], ['РЎСЂ', 2, 'РґРµРєР°Р±СЂСЏ'], ['Р§С‚', 3, 'РґРµРєР°Р±СЂСЏ'], ['РџС‚', 4, 'РґРµРєР°Р±СЂСЏ'], ['РЎР±', 5, 'РґРµРєР°Р±СЂСЏ'], ['Р’СЃ', 6, 'РґРµРєР°Р±СЂСЏ']];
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
    return `<svg viewBox="0 0 360 100" width="168" height="46" role="img" aria-label="РњРѕСЃРєРѕРІСЃРєРёР№ РџРѕР»РёС‚РµС…">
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
    <text x="115" y="48" font-family="Onest, Arial, sans-serif" font-weight="900" font-size="32" fill="#1D1D1B" letter-spacing="1">РњРћРЎРљРћР’РЎРљР�Р™</text>
    <text x="115" y="82" font-family="Onest, Arial, sans-serif" font-weight="900" font-size="32" fill="#1D1D1B" letter-spacing="1">РџРћР›Р�РўР•РҐ</text>
  </g>
</svg>`;
}

const NAV = [['home', 'Р“Р»Р°РІРЅР°СЏ', 'Р“Р»Р°РІРЅР°СЏ'], ['ai', 'Р�Р�-Р°СЃСЃРёСЃС‚РµРЅС‚', 'Р§Р°С‚'], ['cal', 'Р Р°СЃРїРёСЃР°РЅРёРµ', 'РџР°СЂС‹'], ['tasks', 'Р—Р°РґР°РЅРёСЏ', 'Р—Р°РґР°РЅРёСЏ'], ['nav', 'РќР°РІРёРіР°С†РёСЏ', 'РљР°СЂС‚Р°'], ['me', 'РџСЂРѕС„РёР»СЊ', 'РџСЂРѕС„РёР»СЊ']];
const pl = (n, a) => a[n % 10 == 1 && n % 100 != 11 ? 0 : (n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14)) ? 1 : 2];

const SAFETY_BUFFER = 5;

const DORMS = [
    { id: 'd1', name: 'РћР±С‰РµР¶РёС‚РёРµ в„–1', gen: 'РѕР±С‰РµР¶РёС‚РёСЏ в„–1', addr: 'СѓР». РњР°Р»Р°СЏ РЎРµРјС‘РЅРѕРІСЃРєР°СЏ, 12', metro: 'Рј. Р­Р»РµРєС‚СЂРѕР·Р°РІРѕРґСЃРєР°СЏ', lat: 55.784369, lon: 37.711060 },
    { id: 'd2', name: 'РћР±С‰РµР¶РёС‚РёРµ в„–2', gen: 'РѕР±С‰РµР¶РёС‚РёСЏ в„–2', addr: 'СѓР». 7-СЏ РџР°СЂРєРѕРІР°СЏ, 9/26', metro: 'Рј. РџРµСЂРІРѕРјР°Р№СЃРєР°СЏ / Р�Р·РјР°Р№Р»РѕРІСЃРєР°СЏ', lat: 55.796416, lon: 37.793585 },
    { id: 'd3', name: 'РћР±С‰РµР¶РёС‚РёРµ в„–3', gen: 'РѕР±С‰РµР¶РёС‚РёСЏ в„–3', addr: 'СѓР». 1-СЏ Р”СѓР±СЂРѕРІСЃРєР°СЏ, 16Рђ, СЃС‚СЂ. 2', metro: 'Рј. Р”СѓР±СЂРѕРІРєР° / РџСЂРѕР»РµС‚Р°СЂСЃРєР°СЏ', lat: 55.722989, lon: 37.672136 },
    { id: 'd4', name: 'РћР±С‰РµР¶РёС‚РёРµ в„–4', gen: 'РѕР±С‰РµР¶РёС‚РёСЏ в„–4', addr: 'СѓР». 800-Р»РµС‚РёСЏ РњРѕСЃРєРІС‹, 28, Рє. 1', metro: 'Рј. РЇС…СЂРѕРјСЃРєР°СЏ / Р›РёР°РЅРѕР·РѕРІРѕ', lat: 55.879561, lon: 37.562856 },
    { id: 'd5', name: 'РћР±С‰РµР¶РёС‚РёРµ в„–5', gen: 'РѕР±С‰РµР¶РёС‚РёСЏ в„–5', addr: 'СѓР». РњРёС…Р°Р»РєРѕРІСЃРєР°СЏ, 7, Рє. 3', metro: 'РњР¦Рљ РљРѕРїС‚РµРІРѕ / Рј. Р’РѕРґРЅС‹Р№ СЃС‚Р°РґРёРѕРЅ', lat: 55.83717, lon: 37.53448 },
    { id: 'd6', name: 'РћР±С‰РµР¶РёС‚РёРµ в„–6', gen: 'РѕР±С‰РµР¶РёС‚РёСЏ в„–6', addr: 'СѓР». Р‘РѕСЂРёСЃР° Р“Р°Р»СѓС€РєРёРЅР°, 9', metro: 'Рј. Р’Р”РќРҐ', lat: 55.824637, lon: 37.655158 },
    { id: 'd7', name: 'РћР±С‰РµР¶РёС‚РёРµ в„–7', gen: 'РѕР±С‰РµР¶РёС‚РёСЏ в„–7', addr: 'СѓР». РџР°РІР»Р° РљРѕСЂС‡Р°РіРёРЅР°, 20Рђ, Рє. 3', metro: 'Рј. Р’Р”РќРҐ / РђР»РµРєСЃРµРµРІСЃРєР°СЏ', lat: 55.8154, lon: 37.6562 },
    { id: 'd8', name: 'РћР±С‰РµР¶РёС‚РёРµ в„–8', gen: 'РѕР±С‰РµР¶РёС‚РёСЏ в„–8', addr: 'Р РёР¶СЃРєРёР№ РїСЂРѕРµР·Рґ, 15, Рє. 2', metro: 'Рј. Р РёР¶СЃРєР°СЏ / Р’Р”РќРҐ', lat: 55.8120, lon: 37.6524 },
    { id: 'd9', name: 'РћР±С‰РµР¶РёС‚РёРµ в„–9', gen: 'РѕР±С‰РµР¶РёС‚РёСЏ в„–9', addr: 'Р РёР¶СЃРєРёР№ РїСЂРѕРµР·Рґ, 15, Рє. 1', metro: 'Рј. Р РёР¶СЃРєР°СЏ / Р’Р”РќРҐ', lat: 55.8124, lon: 37.6531 },
    { id: 'd10', name: 'РћР±С‰РµР¶РёС‚РёРµ в„–10', gen: 'РѕР±С‰РµР¶РёС‚РёСЏ в„–10', addr: '1-Р№ Р‘Р°Р»С‚РёР№СЃРєРёР№ РїРµСЂ., 6/21, Рє. 3', metro: 'Рј. РЎРѕРєРѕР» / Р’РѕР№РєРѕРІСЃРєР°СЏ', lat: 55.8098, lon: 37.52022 },
    { id: 'd11', name: 'РћР±С‰РµР¶РёС‚РёРµ в„–11', gen: 'РѕР±С‰РµР¶РёС‚РёСЏ в„–11', addr: 'СѓР». РџР°РІР»Р° РљРѕСЂС‡Р°РіРёРЅР°, 22Рђ, Рє. 2', metro: 'Рј. Р’Р”РќРҐ / РђР»РµРєСЃРµРµРІСЃРєР°СЏ', lat: 55.81942, lon: 37.66433 },
    { id: 'home', name: 'Р�Р· РґРѕРјР° (РњРѕСЃРєРІР° / РњРћ)', gen: 'РґРѕРјР°', addr: 'Р¦РµРЅС‚СЂ / РґРѕРјР°С€РЅРёР№ Р°РґСЂРµСЃ', metro: 'РћР±С‰РµСЃС‚РІРµРЅРЅС‹Р№ С‚СЂР°РЅСЃРїРѕСЂС‚', lat: 55.755819, lon: 37.617644 }
];

const CAMPUSES = [
    { id: 'bs', name: 'Р‘РѕР»СЊС€Р°СЏ РЎРµРјС‘РЅРѕРІСЃРєР°СЏ', dat: 'РєРѕСЂРїСѓСЃР° РЅР° Р‘РѕР»СЊС€РѕР№ РЎРµРјС‘РЅРѕРІСЃРєРѕР№', addr: 'СѓР». Р‘РѕР»СЊС€Р°СЏ РЎРµРјС‘РЅРѕРІСЃРєР°СЏ, 38', metro: 'Рј. Р­Р»РµРєС‚СЂРѕР·Р°РІРѕРґСЃРєР°СЏ', lat: 55.781326, lon: 37.711334 },
    { id: 'pk', name: 'РџР°РІР»Р° РљРѕСЂС‡Р°РіРёРЅР°', dat: 'РєРѕСЂРїСѓСЃР° РЅР° РџР°РІР»Р° РљРѕСЂС‡Р°РіРёРЅР°', addr: 'СѓР». РџР°РІР»Р° РљРѕСЂС‡Р°РіРёРЅР°, 22', metro: 'Рј. Р’Р”РќРҐ / РђР»РµРєСЃРµРµРІСЃРєР°СЏ', lat: 55.816812, lon: 37.658124 },
    { id: 'av', name: 'РђРІС‚РѕР·Р°РІРѕРґСЃРєР°СЏ', dat: 'РєРѕСЂРїСѓСЃР° РЅР° РђРІС‚РѕР·Р°РІРѕРґСЃРєРѕР№', addr: 'СѓР». РђРІС‚РѕР·Р°РІРѕРґСЃРєР°СЏ, 16', metro: 'Рј. РђРІС‚РѕР·Р°РІРѕРґСЃРєР°СЏ', lat: 55.706118, lon: 37.656214 },
    { id: 'pr', name: 'РџСЂСЏРЅРёС€РЅРёРєРѕРІР°', dat: 'РєРѕСЂРїСѓСЃР° РЅР° РџСЂСЏРЅРёС€РЅРёРєРѕРІР°', addr: 'СѓР». РџСЂСЏРЅРёС€РЅРёРєРѕРІР°, 2Рђ', metro: 'РњР¦Рљ РљРѕРїС‚РµРІРѕ / Рј. Р’РѕР№РєРѕРІСЃРєР°СЏ', lat: 55.833912, lon: 37.543918 },
    { id: 'mk', name: 'РњРёС…Р°Р»РєРѕРІСЃРєР°СЏ', dat: 'РєРѕСЂРїСѓСЃР° РЅР° РњРёС…Р°Р»РєРѕРІСЃРєРѕР№', addr: 'СѓР». РњРёС…Р°Р»РєРѕРІСЃРєР°СЏ, 7', metro: 'РњР¦Рљ РљРѕРїС‚РµРІРѕ / Рј. Р’РѕРґРЅС‹Р№ СЃС‚Р°РґРёРѕРЅ', lat: 55.839524, lon: 37.529115 }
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
        E(0, '10:40', '12:10', 'РџСЂРѕРіСЂР°РјРјРёСЂРѕРІР°РЅРёРµ', 'Р°СѓРґ. 412'),
        E(1, '09:00', '10:30', 'РњР°С‚РµРјР°С‚РёС‡РµСЃРєРёР№ Р°РЅР°Р»РёР·', 'Р°СѓРґ. 305'),
        E(1, '10:40', '12:10', 'Р’РІРµРґРµРЅРёРµ РІ РїСЂРѕРµРєС‚РЅСѓСЋ РґРµСЏС‚РµР»СЊРЅРѕСЃС‚СЊ', 'Р°СѓРґ. 508'),
        E(2, '12:20', '13:50', 'РњР°С‚РµРјР°С‚РёС‡РµСЃРєРёР№ Р°РЅР°Р»РёР·', 'Р°СѓРґ. 305'),
        E(3, '09:00', '10:30', 'РњР°С‚РµРјР°С‚РёС‡РµСЃРєРёР№ Р°РЅР°Р»РёР·', 'Р°СѓРґ. 305'),
        E(3, '10:40', '12:10', 'РџСЂРѕРіСЂР°РјРјРёСЂРѕРІР°РЅРёРµ', 'Р°СѓРґ. 412'),
        E(3, '14:00', '15:30', 'Р¤РёР·РёРєР°', 'Р°СѓРґ. 210'),
        E(4, '10:40', '12:10', 'РћС„РёСЃРЅС‹Рµ РїСЂРёР»РѕР¶РµРЅРёСЏ', 'Р°СѓРґ. 301'),
        E(4, '12:20', '13:50', 'Р¤РёР·РёРєР°', 'Р°СѓРґ. 210')
    ],
    tasks: [
        { id: 1, t: 'Р›Р°Р±РѕСЂР°С‚РѕСЂРЅР°СЏ СЂР°Р±РѕС‚Р° в„–3', dat: 'Р»Р°Р±РѕСЂР°С‚РѕСЂРЅРѕР№ в„–3', c: 'РџСЂРѕРіСЂР°РјРјРёСЂРѕРІР°РЅРёРµ', dl: [4, '23:59'], d: 4, n: 37 },
        { id: 2, t: 'Р›Р°Р±РѕСЂР°С‚РѕСЂРЅР°СЏ СЂР°Р±РѕС‚Р° в„–2', dat: 'Р»Р°Р±РѕСЂР°С‚РѕСЂРЅРѕР№ в„–2', c: 'РћС„РёСЃРЅС‹Рµ РїСЂРёР»РѕР¶РµРЅРёСЏ', dl: [6, '23:59'], d: 3, n: 52 }
    ],
    msgs: [{ u: 0, t: 'РџСЂРёРІРµС‚! РЇ РѕС‚РІРµС‡Р°СЋ С‚РѕР»СЊРєРѕ РїРѕ РґР°РЅРЅС‹Рј РёР· РїРѕРґРєР»СЋС‡С‘РЅРЅС‹С… РёСЃС‚РѕС‡РЅРёРєРѕРІ Рё РїРѕРєР°Р·С‹РІР°СЋ, РѕС‚РєСѓРґР° РІР·СЏС‚ РѕС‚РІРµС‚. Р•СЃР»Рё РґР°РЅРЅС‹С… РЅРµС‚ вЂ” С‚Р°Рє Рё СЃРєР°Р¶Сѓ.' }]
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
    if (S.dormId === 'geo') return 'С‚РІРѕРµР№ РіРµРѕР»РѕРєР°С†РёРё';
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

// Р§РµСЃС‚РЅР°СЏ Р·Р°РіСЂСѓР·РєР° РёР· Python-СЃРµСЂРІРµСЂР°
async function loadSchedule(group) {
    if (!group) {
        toast('Р’РІРµРґРёС‚Рµ РЅРѕРјРµСЂ РіСЂСѓРїРїС‹');
        return;
    }

    toast(`Р—Р°РіСЂСѓР·РєР° СЂР°СЃРїРёСЃР°РЅРёСЏ РґР»СЏ ${group}...`);

    try {
        const today = new Date().toISOString().split('T')[0];
        const response = await fetch(`http://localhost:5000/schedule?group=${group}&date=${today}`);

        if (!response.ok) throw new Error('Р“СЂСѓРїРїР° РЅРµ РЅР°Р№РґРµРЅР°');

        const data = await response.json();

        // РћС‡РёС‰Р°РµРј СЃС‚Р°СЂС‹Рµ РїР°СЂС‹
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
        if (count === 0) toast('РќР° СЌС‚Сѓ РЅРµРґРµР»СЋ РїР°СЂ РЅРµС‚');
        else toast(`Р Р°СЃРїРёСЃР°РЅРёРµ РґР»СЏ ${group} Р·Р°РіСЂСѓР¶РµРЅРѕ`);
        render();

    } catch (error) {
        console.error(error);
        toast(`РќРµ СѓРґР°Р»РѕСЃСЊ Р·Р°РіСЂСѓР·РёС‚СЊ РґР°РЅРЅС‹Рµ РґР»СЏ ${group}. РџСЂРѕРІРµСЂСЊС‚Рµ СЃРµСЂРІРµСЂ.`);
        render();
    }
}

const TOUR = [
    ['РђСЃСЃРёСЃС‚РµРЅС‚ РґР»СЏ РїСЂРѕР±СѓР¶РґРµРЅРёСЏ', 'РЎС‡РёС‚Р°РµС‚, РІРѕ СЃРєРѕР»СЊРєРѕ РІСЃС‚Р°РІР°С‚СЊ, СЃ СѓС‡С‘С‚РѕРј РґРѕСЂРѕРіРё РѕС‚ С‚РІРѕРµРіРѕ РѕР±С‰РµР¶РёС‚РёСЏ Рё Р·Р°РїР°СЃР° РІСЂРµРјРµРЅРё.', 'tab', 'home', 'Р“Р»Р°РІРЅР°СЏ'],
    ['Р�РЅС‚РµСЂР°РєС‚РёРІРЅС‹Рµ РЇРЅРґРµРєСЃ.РљР°СЂС‚С‹', 'Р’С‹Р±РёСЂР°Р№ РѕР±С‰РµР¶РёС‚РёРµ Рё СѓС‡РµР±РЅС‹Р№ РєРѕСЂРїСѓСЃ вЂ” РјР°СЂС€СЂСѓС‚ СЃСЂР°Р·Сѓ РїРѕСЃС‚СЂРѕРёС‚СЃСЏ РЅР° РЇРЅРґРµРєСЃ.РљР°СЂС‚Р°С… СЃ СѓС‡С‘С‚РѕРј С‚СЂР°РЅСЃРїРѕСЂС‚Р°.', 'tab', 'nav', 'РќР°РІРёРіР°С†РёСЏ'],
    ['РЈРјРЅС‹Р№ РєР°Р»РµРЅРґР°СЂСЊ', 'Р Р°СЃРїРёСЃР°РЅРёРµ РёР· Р›Рљ Рё С‚РІРѕРё СЃРѕР±С‹С‚РёСЏ СЃ РїРѕР»РѕСЃРѕР№ РїРѕРґРіРѕС‚РѕРІРєРё Рё РЅР°РїРѕРјРёРЅР°РЅРёСЏРјРё.', 'tab', 'cal', 'Р Р°СЃРїРёСЃР°РЅРёРµ'],
    ['Р Р°РЅР¶РёСЂРѕРІР°РЅРёРµ Р·Р°РґР°С‡', 'РџРѕРґСЃРєР°Р·С‹РІР°РµС‚, Р·Р° С‡С‚Рѕ Р±СЂР°С‚СЊСЃСЏ РїРµСЂРІС‹Рј вЂ” РїРѕ СЃСЂРѕРєР°Рј Рё СЂРµР°Р»СЊРЅРѕР№ СЃР»РѕР¶РЅРѕСЃС‚Рё РѕС‚ СЃС‚СѓРґРµРЅС‚РѕРІ.', 'tab', 'tasks', 'Р—Р°РґР°РЅРёСЏ']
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
const dlT = k => (k.dl[0] === T ? 'РЎРµРіРѕРґРЅСЏ' : k.dl[0] === T + 1 ? 'Р—Р°РІС‚СЂР°' : DAYS[k.dl[0]][0]) + ', ' + k.dl[1];
function prio(k) {
    const abs = k.dl[0] * 1440 + mins(k.dl[1]), r = est(k) / ((abs - NM) / 60), st = abs - est(k) * 120;
    return { r, lbl: r >= .15 ? 'РЎСЂРѕС‡РЅРѕ' : r >= .04 ? 'РЎРєРѕСЂРѕ' : 'Р•СЃС‚СЊ РІСЂРµРјСЏ', start: st <= NM ? 'СѓР¶Рµ РїРѕСЂР° РЅР°С‡РёРЅР°С‚СЊ' : DAYS[Math.floor(st / 1440)][0] + ' ' + fmt(st) };
}
const ranked = () => S.tasks.slice().sort((a, b) => prio(b).r - prio(a).r);
const pairs = d => sorted(S.ev.filter(x => x.d === d && x.k === 'pair' && x.st !== 'x'));
const demo = () => `<label class="sw"><input type="checkbox" data-a="off" class="off"> Р›Рљ РЅРµРґРѕСЃС‚СѓРїРµРЅ (РґРµРјРѕ СЃР±РѕСЏ)</label><label class="sw"><input type="checkbox" data-a="mod" class="mod2"> Р РµР¶РёРј СЃС‚Р°СЂРѕСЃС‚С‹</label>`;
const evH = (x, hl) => `<li class="ev ${x.k} ${x.st} ${hl ? 'hl' : ''}"><div class="t">${x.s}<br><small>${x.e}</small></div><div class="b"><b>${x.t}</b>${x.r ? `<span class="mu">${x.r}</span>` : ''}<em class="bd">${x.k === 'pair' ? 'Р›Рљ' : 'РњРѕС‘'}</em>${x.rep ? `<em class="bd">${x.rep}</em>` : ''}${x.st === 'm' ? '<em class="bd w">РїРµСЂРµРЅРµСЃРµРЅРѕ СЃС‚Р°СЂРѕСЃС‚РѕР№</em>' : ''}${x.st === 'x' ? '<em class="bd w">РѕС‚РјРµРЅРµРЅРѕ СЃС‚Р°СЂРѕСЃС‚РѕР№</em>' : ''}${S.role === 'm' && x.k === 'pair' && x.st !== 'x' ? `<div class="mod"><button class="ghost" data-a="mv" data-v="${x.id}">РџРµСЂРµРЅРµСЃС‚Рё РЅР° +1 С‡</button><button class="ghost" data-a="cx" data-v="${x.id}">РћС‚РјРµРЅРёС‚СЊ</button></div>` : ''}</div></li>`;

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
                <label style="font-size:12px; color:var(--mu); display:block; margin-bottom:4px;">РўРІРѕСЏ РіСЂСѓРїРїР°</label>
                <input type="text" id="group-input" value="${S.group}" placeholder="РќР°РїСЂРёРјРµСЂ, 261-333" style="width:100%; padding:10px; border:1px solid var(--ln); border-radius:10px; background:var(--s2); color:var(--tx);">
            </div>
            <button class="btn sm" data-a="load-group" style="margin-top:18px;">Р—Р°РіСЂСѓР·РёС‚СЊ</button>
        </div>
        <h1>РџСЂРёРІРµС‚, Р’Р°Р»РµСЂРёСЏ!</h1><p class="mu">РџСѓСЃС‚СЊ С‚РІРѕР№ РґРµРЅСЊ Р±СѓРґРµС‚ РїСЂРѕРґСѓРєС‚РёРІРЅС‹Рј</p>
 <div class="stats"><div class="card stat"><span class="ico">${ic('cal')}</span><div><b>${td.length}</b><span class="mu">${pl(td.length, ['РїР°СЂР°', 'РїР°СЂС‹', 'РїР°СЂ'])} СЃРµРіРѕРґРЅСЏ</span></div></div><div class="card stat"><span class="ico">${ic('tasks')}</span><div><b>${S.tasks.length}</b><span class="mu">Р°РєС‚РёРІРЅС‹Рµ Р·Р°РґР°С‡Рё</span></div></div><div class="card stat"><span class="ico">${ic('clock')}</span><div><b>${nx ? (Math.floor(gap / 60) ? Math.floor(gap / 60) + ' С‡ ' : '') + gap % 60 + ' РјРёРЅ' : 'вЂ”'}</b><span class="mu">РґРѕ СЃР»РµРґСѓСЋС‰РµР№ РїР°СЂС‹</span></div></div></div>
 <div class="cols"><div class="card"><div class="row"><h2>Р Р°СЃРїРёСЃР°РЅРёРµ РЅР° СЃРµРіРѕРґРЅСЏ</h2><button class="link" data-a="tab" data-v="cal">Р’РµСЃСЊ РґРµРЅСЊ в†’</button></div><ul>${td.length ? td.map(x => evH(x, x === first)).join('') : '<li class="mu">РЎРµРіРѕРґРЅСЏ РїР°СЂ РЅРµС‚.</li>'}</ul></div>
 <div class="stack"><div class="card"><div class="row"><h2>Р‘Р»РёР¶Р°Р№С€РёРµ РґРµРґР»Р°Р№РЅС‹</h2><button class="link" data-a="tab" data-v="tasks">Р’СЃРµ в†’</button></div><div class="dl"><span class="ico">${ic('clock')}</span><div><b>${top.t}</b><br><span class="mu">${top.c}</span><br><em class="rd">${dlT(top)}</em></div></div><p class="mu" style="margin:10px 0 0;font-size:13px">${p.lbl}. РќР°С‡РЅРё РЅРµ РїРѕР·Р¶Рµ: ${p.start}</p></div>
 <div class="card dark"><div><h2>РќСѓР¶РЅР° РїРѕРјРѕС‰СЊ?</h2><p>РЎРїСЂРѕСЃРё Сѓ AI-Р°СЃСЃРёСЃС‚РµРЅС‚Р°, Рё РјС‹ РїРѕРјРѕР¶РµРј СЂР°Р·РѕР±СЂР°С‚СЊСЃСЏ!</p></div><button class="go" data-a="tab" data-v="ai" aria-label="РћС‚РєСЂС‹С‚СЊ Р°СЃСЃРёСЃС‚РµРЅС‚Р°">в†’</button></div></div></div>`;
    },
    ai() {
        const td = pairs(T); let gap = 0; td.forEach((x, i) => { if (i) gap += mins(x.s) - mins(td[i - 1].e) }); const h = Math.round(gap / 60), top = ranked()[0], H = [55, 85, 50, 80, 45, 40, 70];
        return `<div class="card"><div class="row"><h2>РњРѕР№ С‚Р°Р№Рј-РјРµРЅРµРґР¶РјРµРЅС‚</h2><button class="link" data-a="tab" data-v="tasks">РџРѕРґСЂРѕР±РЅРµРµ в†’</button></div>
 <div class="tm"><div class="ring"><svg viewBox="0 0 110 110" width="110" height="110"><circle cx="55" cy="55" r="46" fill="none" stroke="var(--ln)" stroke-width="10"/><circle cx="55" cy="55" r="46" fill="none" stroke="var(--rd)" stroke-width="10" stroke-linecap="round" stroke-dasharray="208 289" transform="rotate(-90 55 55)"/></svg><b>72%<small>РџР»Р°РЅ РІС‹РїРѕР»РЅРµРЅ</small></b></div>
 <div class="bars">${DAYS.map((d, i) => `<div class="${i > T ? 'f0' : ''}"><i style="height:${H[i]}%"></i>${d[0]}</div>`).join('')}</div></div>
 <div class="note"><span class="ico">${ic('clock')}</span><span>РЎРµРіРѕРґРЅСЏ Сѓ С‚РµР±СЏ ${h} ${pl(h, ['СЃРІРѕР±РѕРґРЅС‹Р№ С‡Р°СЃ', 'СЃРІРѕР±РѕРґРЅС‹С… С‡Р°СЃР°', 'СЃРІРѕР±РѕРґРЅС‹С… С‡Р°СЃРѕРІ'])}<br><span class="mu">Р РµРєРѕРјРµРЅРґСѓРµРј Р·Р°РЅСЏС‚СЊСЃСЏ ${top.dat}</span></span></div></div>
 <div class="card" style="margin-top:16px"><div id="log">${S.msgs.map(m => m.u ? `<div class="m u">${m.t}</div>` : `<div class="m">${m.t}${m.conf !== undefined ? `<div class="src">${m.src.map(s => `<em class="bd">${s}</em>`).join('')}<em class="bd ${m.conf < 70 ? 'w' : 'ok'}">РЈРІРµСЂРµРЅРЅРѕСЃС‚СЊ ${m.conf}%</em></div>` : ''}${m.nd ? '<div class="src"><em class="bd w">РќРµС‚ РґР°РЅРЅС‹С…</em></div>' : ''}${m.act ? `<div class="src"><button class="ghost" data-a="${m.act[0]}" data-v="${m.act[1]}">${m.act[2]}</button></div>` : ''}</div>`).join('')}</div>
 <div class="chips">${['Р’Рѕ СЃРєРѕР»СЊРєРѕ РІСЃС‚Р°РІР°С‚СЊ Р·Р°РІС‚СЂР°?', 'РЎРєРѕР»СЊРєРѕ РµС…Р°С‚СЊ РґРѕ РєРѕСЂРїСѓСЃР°?', 'Р§С‚Рѕ РїРѕ Р»Р°Р±Рµ в„–3?', 'Р“РґРµ Р°СѓРґРёС‚РѕСЂРёСЏ 412?', 'Р•СЃС‚СЊ РїРµСЂРµРЅРѕСЃС‹ РїР°СЂ?'].map(q => `<button class="ghost" data-a="ask" data-v="${q}">${q}</button>`).join('')}</div>
 <div class="send"><input id="q" placeholder="РќР°РїРёС€Рё СЃРѕРѕР±С‰РµРЅРёРµ..." aria-label="РЎРѕРѕР±С‰РµРЅРёРµ"><button class="btn" data-a="send" aria-label="РћС‚РїСЂР°РІРёС‚СЊ">в†’</button></div></div>`;
    },
    cal() {
        const d = DAYS[S.day], list = sorted(S.ev.filter(x => x.d === S.day)), fp = pairs(S.day)[0], first = S.day === T ? list.find(x => x.k === 'pair' && x.e > NOW) : null, res = S.off ? 20 : 10, baseWay = baseTravelMins(), minsWay = travelMins(), camp = getCampus();
        return `<h1>Р Р°СЃРїРёСЃР°РЅРёРµ</h1><div class="row"><span class="mu">30 РЅРѕСЏР±СЂСЏ вЂ” 6 РґРµРєР°Р±СЂСЏ</span><span><button class="ghost" data-a="wk" aria-label="РџСЂРµРґС‹РґСѓС‰Р°СЏ РЅРµРґРµР»СЏ">вЂ№</button> <button class="ghost" data-a="wk" aria-label="РЎР»РµРґСѓСЋС‰Р°СЏ РЅРµРґРµР»СЏ">вЂє</button></span></div>
 <div class="days">${DAYS.map((x, i) => `<button data-a="day" data-v="${i}" class="${i === S.day ? 'on' : ''}">${x[0]} ${x[1]}</button>`).join('')}</div>
 <div class="card"><div class="row"><h2>${d[0]}, ${d[1]} ${d[2]}</h2><button class="btn sm" data-a="form">${S.form ? 'Р—Р°РєСЂС‹С‚СЊ' : 'Р”РѕР±Р°РІРёС‚СЊ СЃРѕР±С‹С‚РёРµ'}</button></div>
 ${S.form ? `<div class="f"><label>РќР°Р·РІР°РЅРёРµ<input id="f-t" placeholder="РќР°РїСЂРёРјРµСЂ, С‚СЂРµРЅРёСЂРѕРІРєР°"></label><div class="f2"><label>РќР°С‡Р°Р»Рѕ<input id="f-s" type="time" value="16:00"></label><label>РљРѕРЅРµС†<input id="f-e" type="time" value="17:00"></label></div><label>РџРѕРІС‚РѕСЂ<select id="f-r"><option value="">РќРµ РїРѕРІС‚РѕСЂСЏС‚СЊ</option><option value="РєР°Р¶РґСѓСЋ РЅРµРґРµР»СЋ">РљР°Р¶РґСѓСЋ РЅРµРґРµР»СЋ</option></select></label><label>РћРїРёСЃР°РЅРёРµ<textarea id="f-n" rows="2"></textarea></label><div class="err" id="f-err"></div><button class="btn" data-a="add">РЎРѕС…СЂР°РЅРёС‚СЊ СЃРѕР±С‹С‚РёРµ</button></div>` : ''}
 ${fp ? `<div class="strip" aria-label="РџРѕРґРіРѕС‚РѕРІРєР°, РґРѕСЂРѕРіР° Рё РїРµСЂРІР°СЏ РїР°СЂР°"><i class="h" style="flex:40">РџРѕРґРіРѕС‚РѕРІРєР°</i><i class="h" style="flex:${minsWay + res}">Р”РѕСЂРѕРіР° ${minsWay} РјРёРЅ</i><i class="p" style="flex:${mins(fp.e) - mins(fp.s)}">РџР°СЂР°</i></div><p class="mu" style="font-size:13px">РњР°СЂС€СЂСѓС‚ РѕС‚ ${fromLabel()} РґРѕ ${camp.dat} (${minsWay} РјРёРЅ): РїРѕРґСЉС‘Рј РІ ${fmt(mins(fp.s) - minsWay - res - 40)}, РІС‹С…РѕРґ РІ ${fmt(mins(fp.s) - minsWay - res)}</p>` : ''}
 <ul style="margin-top:8px">${list.length ? list.map(x => evH(x, x.k === 'pair' && (S.day !== T || x === first))).join('') : '<li class="mu" style="padding:12px 0">Р’ СЌС‚РѕС‚ РґРµРЅСЊ РЅРёС‡РµРіРѕ РЅРµС‚. Р”РѕР±Р°РІСЊ СЃРѕР±С‹С‚РёРµ вЂ” Р°СЃСЃРёСЃС‚РµРЅС‚ СѓС‡С‚С‘С‚ РµРіРѕ РІ РїР»Р°РЅР°С….</li>'}</ul></div>`;
    },
    tasks() {
        return `<h1>Р—Р°РґР°РЅРёСЏ</h1><p class="mu">РџРѕСЂСЏРґРѕРє Р·Р°РІРёСЃРёС‚ РѕС‚ СЃСЂРѕРєР° Рё СЃР»РѕР¶РЅРѕСЃС‚Рё. РЎР»РѕР¶РЅРѕСЃС‚СЊ СѓС‚РѕС‡РЅСЏСЋС‚ РѕС†РµРЅРєРё СЃС‚СѓРґРµРЅС‚РѕРІ.</p><div class="card">${ranked().map(k => { const p = prio(k); return `<div class="task"><div class="row"><b>${k.t}</b><em class="bd ${p.lbl === 'РЎСЂРѕС‡РЅРѕ' ? 'w' : ''}">${p.lbl}</em></div><span class="mu">${k.c}, СЃСЂРѕРє: ${dlT(k)}</span><div class="bar"><i style="width:${k.d * 20}%"></i></div><span class="mu">РЎР»РѕР¶РЅРѕСЃС‚СЊ ${k.d.toFixed(1)} РёР· 5, РѕРєРѕР»Рѕ ${est(k)} С‡ СЂР°Р±РѕС‚С‹. РќР°РїРѕРјРЅСЋ: ${p.start}.</span><div class="chips"><button class="ghost" data-a="fb" data-v="${k.id}:-0.5">Р‘С‹Р»Рѕ Р»РµРіС‡Рµ</button><button class="ghost" data-a="fb" data-v="${k.id}:0">РљР°Рє РѕР¶РёРґР°Р»</button><button class="ghost" data-a="fb" data-v="${k.id}:0.5">Р‘С‹Р»Рѕ СЃР»РѕР¶РЅРµРµ</button></div><small class="mu">РћС†РµРЅРѕРє СЃС‚СѓРґРµРЅС‚РѕРІ: ${k.n}</small></div>` }).join('')}</div>`;
    },
    nav() {
        const nx = pairs(T).find(x => x.s > NOW), w = wakeInfo(), camp = getCampus(), dorm = getDorm(), baseWay = baseTravelMins(), minsWay = travelMins();
        const ymap = yandexMapUrls();

        const now = new Date();
        const arrival = new Date(now.getTime() + minsWay * 60000).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

        return `<h1>РќР°РІРёРіР°С†РёСЏ</h1><p class="mu">Р’С‹Р±РµСЂРё РѕР±С‰РµР¶РёС‚РёРµ Рё РєРѕСЂРїСѓСЃ вЂ” РјР°СЂС€СЂСѓС‚ СЃСЂР°Р·Сѓ РїРѕСЃС‚СЂРѕРёС‚СЃСЏ РЅР° РёРЅС‚РµСЂР°РєС‚РёРІРЅРѕР№ РєР°СЂС‚Рµ.</p>
 <div class="nav-grid">
   <div class="card">
     <div class="row" style="margin-bottom:10px">
       <div><b>РњР°СЂС€СЂСѓС‚ РґРѕ ${camp.dat}</b><br><span class="mu">${camp.addr} В· ${camp.metro}</span></div>
       <em class="bd ok">Р’ РїСѓС‚Рё: ${minsWay} РјРёРЅ</em>
     </div>
     
     <div class="ymap-wrap">
        <iframe src="${ymap.widgetUrl}" allowfullscreen></iframe>
     </div>
     
     <div class="route-card">
        <div class="rt-header">
            <div class="rt-time">${minsWay} РјРёРЅ</div>
            <div class="rt-arrival">РџСЂРёР±С‹С‚РёРµ РІ ${arrival}</div>
        </div>
        <p class="mu" style="font-size:13px;margin-bottom:12px">
            РџСѓС‚СЊ РѕС‚ ${fromLabel()} РґРѕ ${camp.name} РЅР° РѕР±С‰РµСЃС‚РІРµРЅРЅРѕРј С‚СЂР°РЅСЃРїРѕСЂС‚Рµ. РњС‹ РґРѕР±Р°РІРёР»Рё +${SAFETY_BUFFER} РјРёРЅ РЅР° РїСЂРѕС…РѕРґРЅСѓСЋ Рё РѕР¶РёРґР°РЅРёРµ.
        </p>
        <div class="rt-actions">
            <a class="btn sm" href="${ymap.external}" target="_blank" rel="noopener">РџРѕСЃС‚СЂРѕРёС‚СЊ С‚РѕС‡РЅС‹Р№ РјР°СЂС€СЂСѓС‚ РІ РЇРЅРґРµРєСЃ.РљР°СЂС‚Р°С… в†—</a>
        </div>
     </div>

     ${nx ? `<div class="route-summary">РЎР»РµРґСѓСЋС‰Р°СЏ РїР°СЂР° вЂ” <b>В«${nx.t}В»</b> (${nx.r}) РІ ${nx.s}. Р§С‚РѕР±С‹ РїСЂРёРµС…Р°С‚СЊ Р·Р°СЂР°РЅРµРµ РІ РєРѕСЂРїСѓСЃ В«${camp.name}В», РІС‹С…РѕРґРё РІ <b>${fmt(mins(nx.s) - minsWay)}</b>.</div>` : '<p class="mu" style="margin:10px 0 0">РЎРµРіРѕРґРЅСЏ РїР°СЂ Р±РѕР»СЊС€Рµ РЅРµС‚.</p>'}
   </div>

   <div class="card">
     <h2>РџР°СЂР°РјРµС‚СЂС‹ РїРѕРµР·РґРєРё</h2>
     <p class="mu" style="margin:6px 0 12px">Р�СЃРїРѕР»СЊР·СѓСЋС‚СЃСЏ РЅР° РєР°СЂС‚Рµ, РІ СЂР°СЃРїРёСЃР°РЅРёРё Рё РґР»СЏ СЂР°СЃС‡С‘С‚Р° Р±СѓРґРёР»СЊРЅРёРєР° Сѓ Р�Р�-Р°СЃСЃРёСЃС‚РµРЅС‚Р°.</p>
     <div class="f">
       <label>РћС‚РєСѓРґР° С‚С‹ РµРґРµС€СЊ
         <select data-a="dorm" aria-label="РћС‚РєСѓРґР° РµРґРµС€СЊ">
           ${S.dormId === 'geo' ? `<option value="geo" selected>РџРѕ РіРµРѕР»РѕРєР°С†РёРё (~${S.geoMins} РјРёРЅ)</option>` : ''}
           ${DORMS.map(d => `<option value="${d.id}"${S.dormId === d.id ? ' selected' : ''}>${d.name} вЂ” ${d.addr}</option>`).join('')}
         </select>
       </label>
       <label>РљСѓРґР° С‚С‹ РµРґРµС€СЊ (СѓС‡РµР±РЅС‹Р№ РєРѕСЂРїСѓСЃ)
         <select data-a="campus" aria-label="РљСѓРґР° РµРґРµС€СЊ">
           ${CAMPUSES.map(c => `<option value="${c.id}"${S.campusId === c.id ? ' selected' : ''}>${c.name} (${c.addr})</option>`).join('')}
         </select>
       </label>
     </div>
     <div class="chips">
       <button class="ghost" data-a="geo">РћРїСЂРµРґРµР»РёС‚СЊ РїРѕ РіРµРѕР»РѕРєР°С†РёРё</button>
     </div>
     <div class="route-summary">
       <div class="row" style="margin:0 0 6px"><span class="mu">Р’СЂРµРјСЏ РІ РїСѓС‚Рё</span><b>${minsWay} РјРёРЅ</b></div>
       ${w ? `<div class="row" style="margin:0;padding-top:6px;border-top:1px solid var(--ln)"><span class="mu">Р—Р°РІС‚СЂР° 1-СЏ РїР°СЂР° РІ ${w.p.s}</span><span>РїРѕРґСЉС‘Рј РІ <b>${fmt(w.up)}</b>, РІС‹С…РѕРґ РІ <b>${fmt(w.dep)}</b></span></div>` : '<span class="mu">Р—Р°РІС‚СЂР° РїР°СЂ РЅРµС‚.</span>'}
     </div>
   </div>
 </div>`;
    },
    me() {
        const dorm = getDorm(), camp = getCampus();
        return `<div class="me"><div class="av">Р’Р›</div><b>Р’Р°Р»РµСЂРёСЏ Р�РІР°РЅРѕРІР°</b><span class="mu">Р“СЂСѓРїРїР° ${S.group} В· 1 РєСѓСЂСЃ</span></div>
 <div class="cols"><div class="card"><div class="me-r"><span class="ico">@</span><div>РЈС‡РµР±РЅР°СЏ РїРѕС‡С‚Р°<span class="mu">valeria@edu.mospolytech.ru</span></div></div><div class="me-r"><span class="ico">${ic('me')}</span><div>Р›РёС‡РЅС‹Р№ РєР°Р±РёРЅРµС‚<span class="mu">РџСЂРѕС„РёР»СЊ РїРѕРґРєР»СЋС‡С‘РЅ</span></div></div><div class="me-r"><span class="ico">${ic('nav')}</span><div>Р‘Р°Р·РѕРІС‹Р№ РјР°СЂС€СЂСѓС‚<span class="mu">${S.dormId === 'geo' ? 'РџРѕ РіРµРѕР»РѕРєР°С†РёРё' : dorm.name} в†’ ${camp.name} (${travelMins()} РјРёРЅ)</span></div></div><button class="ghost" style="width:100%;margin-top:8px" data-a="logout">Р’С‹Р№С‚Рё</button></div>
 <div class="stack"><div class="card"><h2 style="margin-bottom:10px">Р”РµРјРѕ-СЂРµР¶РёРј</h2><div class="dm" style="display:grid;gap:10px">${demo()}</div><div class="row" style="margin:12px 0 0"><span>РўС‘РјРЅР°СЏ С‚РµРјР°</span><button class="tg" data-a="theme" aria-label="РЎРјРµРЅРёС‚СЊ С‚РµРјСѓ"></button></div></div>
 <div class="card"><h2>Р�СЃС‚РѕС‡РЅРёРєРё РґР°РЅРЅС‹С…</h2><div class="src-r" style="border:0"><span>Р›Рљ: СЂР°СЃРїРёСЃР°РЅРёРµ, РїСЂРѕС„РёР»СЊ</span><em class="bd ${S.off ? 'w' : 'ok'}">${S.off ? 'РЅРµС‚ СЃРІСЏР·Рё, РєРѕРїРёСЏ' : 'РїРѕРґРєР»СЋС‡РµРЅРѕ'}</em></div><div class="src-r"><span>РЎР”Рћ: Р·Р°РґР°РЅРёСЏ Рё РґРµРґР»Р°Р№РЅС‹</span><em class="bd ${S.off ? 'w' : 'ok'}">${S.off ? 'РЅРµС‚ СЃРІСЏР·Рё, РєРѕРїРёСЏ' : 'РїРѕРґРєР»СЋС‡РµРЅРѕ'}</em></div><div class="src-r"><span>РЇРЅРґРµРєСЃ.РљР°СЂС‚С‹: РІСЂРµРјСЏ РІ РїСѓС‚Рё</span><em class="bd ok">РїРѕРґРєР»СЋС‡РµРЅРѕ</em></div><div class="src-r"><span>РћС‚Р·С‹РІС‹ СЃС‚СѓРґРµРЅС‚РѕРІ</span><em class="bd">${S.tasks.reduce((a, k) => a + k.n, 0)} РѕС†РµРЅРѕРє</em></div></div></div></div>`;
    }
};

function respond(q) {
    q = q.toLowerCase();
    const off = S.off, cp = off ? 'Р›Рљ: РєРѕРїРёСЏ РѕС‚ 28.11' : 'Р›Рљ: СЂР°СЃРїРёСЃР°РЅРёРµ', sd = off ? 'РЎР”Рћ: РєРѕРїРёСЏ РѕС‚ 28.11' : 'РЎР”Рћ: РґРµРґР»Р°Р№РЅС‹';
    const camp = getCampus(), baseWay = baseTravelMins(), minsWay = travelMins();

    const mentionedCampus = CAMPUSES.find(c =>
        q.includes(c.name.toLowerCase().slice(0, 7)) ||
        (c.id === 'bs' && /СЃРµРј[РµС‘]РЅРѕРІ/.test(q)) ||
        (c.id === 'pk' && /РєРѕСЂС‡Р°Рі/.test(q)) ||
        (c.id === 'av' && /Р°РІС‚РѕР·Р°РІРѕРґ/.test(q)) ||
        (c.id === 'pr' && /РїСЂСЏРЅРёС€/.test(q)) ||
        (c.id === 'mk' && /РјРёС…Р°Р»Рє/.test(q))
    );

    if (/СЃРєРѕР»СЊРєРѕ РµС…Р°С‚СЊ|РґРѕСЂРѕРі|РјР°СЂС€СЂСѓС‚|РґРѕР±СЂР°С‚|РїСѓС‚Рё|РєРѕСЂРїСѓСЃ/.test(q) && !/Р°СѓРґРёС‚РѕСЂ|РіРґРµ/.test(q)) {
        const target = mentionedCampus || camp;
        const bMins = target.id === camp.id ? baseWay : 30;
        const tMins = bMins + SAFETY_BUFFER;
        return {
            t: `Р”РѕСЂРѕРіР° РѕС‚ ${fromLabel()} РґРѕ ${target.dat} (${target.addr}, ${target.metro}) Р·Р°РЅРёРјР°РµС‚ РѕРєРѕР»Рѕ ${bMins} РјРёРЅ (РїРѕ РґР°РЅРЅС‹Рј РєР°СЂС‚), СЃ СѓС‡С‘С‚РѕРј Р·Р°РїР°СЃР° вЂ” РёС‚РѕРіРѕ ${tMins} РјРёРЅ, С‡С‚РѕР±С‹ РїСЂРёР№С‚Рё Р·Р°СЂР°РЅРµРµ.`,
            src: ['РЇРЅРґРµРєСЃ.РљР°СЂС‚С‹'],
            conf: 91,
            act: ['tab', 'nav', 'РћС‚РєСЂС‹С‚СЊ РЇРЅРґРµРєСЃ.РљР°СЂС‚С‹']
        };
    }

    if (/РІСЃС‚Р°РІ|Р±СѓРґРёР»|РїРѕРґСЉ|РІС‹С…РѕРґ|РІС‹Р№С‚Рё/.test(q)) {
        const w = wakeInfo();
        if (!w) return { t: 'РќР° Р·Р°РІС‚СЂР° РїР°СЂ РІ СЂР°СЃРїРёСЃР°РЅРёРё РЅРµС‚ вЂ” Р±СѓРґРёР»СЊРЅРёРє РЅРµ РЅСѓР¶РµРЅ.', src: [cp], conf: off ? 60 : 95 };
        return {
            t: `Р—Р°РІС‚СЂР° РїРµСЂРІР°СЏ РїР°СЂР° вЂ” В«${w.p.t}В» РІ ${w.p.s}. Р”РѕСЂРѕРіР° РѕС‚ ${fromLabel()} РґРѕ ${camp.dat} Р·Р°РЅРёРјР°РµС‚ ${w.minsWay} РјРёРЅ (СЃ Р·Р°РїР°СЃРѕРј) Рё РґРѕРї. СЂРµР·РµСЂРІ ${w.res} РјРёРЅ${off ? ' (СѓРІРµР»РёС‡РµРЅ: СЂР°СЃРїРёСЃР°РЅРёРµ РјРѕРіР»Рѕ РёР·РјРµРЅРёС‚СЊСЃСЏ)' : ''}. Р’С‹С…РѕРґРё РІ ${fmt(w.dep)}, РІСЃС‚Р°РІР°Р№ РІ ${fmt(w.up)}.`,
            src: [cp, 'РЇРЅРґРµРєСЃ.РљР°СЂС‚С‹'],
            conf: off ? 61 : 87,
            act: ['alarm', fmt(w.up), 'РџРѕСЃС‚Р°РІРёС‚СЊ Р±СѓРґРёР»СЊРЅРёРє РЅР° ' + fmt(w.up)]
        };
    }
    if (/Р»Р°Р±|Р·Р°РґР°РЅ|РґРµРґР»Р°Р№РЅ|СЃСЂРѕРє/.test(q)) {
        const k = ranked()[0], p = prio(k);
        return {
            t: `В«${k.t}В» (${k.c}) вЂ” СЃСЂРѕРє: ${dlT(k).toLowerCase()}. РџРѕ РѕС†РµРЅРєР°Рј ${k.n} СЃС‚СѓРґРµРЅС‚РѕРІ СЃР»РѕР¶РЅРѕСЃС‚СЊ ${k.d.toFixed(1)} РёР· 5, РЅСѓР¶РЅРѕ РѕРєРѕР»Рѕ ${est(k)} С‡. РќР°С‡РЅРё РЅРµ РїРѕР·Р¶Рµ: ${p.start}.${off ? ' РЎСЂРѕРє РІР·СЏС‚ РёР· РєРѕРїРёРё вЂ” РїСЂРѕРІРµСЂСЊ РµРіРѕ РІ РЎР”Рћ, РєРѕРіРґР° РѕРЅР° Р·Р°СЂР°Р±РѕС‚Р°РµС‚.' : ''}`,
            src: [sd, 'РћС‚Р·С‹РІС‹ СЃС‚СѓРґРµРЅС‚РѕРІ'],
            conf: off ? 58 : 88
        };
    }
    if (/Р°СѓРґРёС‚РѕСЂ|РіРґРµ/.test(q)) {
        return {
            t: `Р’ СЂР°СЃРїРёСЃР°РЅРёРё Р›Рљ СѓРєР°Р·Р°РЅ С‚РѕР»СЊРєРѕ РЅРѕРјРµСЂ Р°СѓРґРёС‚РѕСЂРёРё. Р’ РЅР°РІРёРіР°С†РёРё Сѓ С‚РµР±СЏ РІС‹Р±СЂР°РЅ РєРѕСЂРїСѓСЃ В«${camp.name}В» (${camp.addr}) вЂ” РґРѕСЂРѕРіР° РѕС‚ ${fromLabel()} Р·Р°Р№РјС‘С‚ ${minsWay} РјРёРЅ, РЅРѕ С‚РѕС‡РЅС‹Р№ РєРѕСЂРїСѓСЃ Р»СѓС‡С€Рµ РїРµСЂРµРїСЂРѕРІРµСЂРёС‚СЊ Сѓ СЃС‚Р°СЂРѕСЃС‚С‹.`,
            src: [cp, 'РќР°РІРёРіР°С†РёСЏ'],
            nd: 1,
            act: ['ask2', '', 'РЎРїСЂРѕСЃРёС‚СЊ СЃС‚Р°СЂРѕСЃС‚Сѓ']
        };
    }
    if (/РїРµСЂРµРЅРѕСЃ|РѕС‚РјРµРЅ|РёР·РјРµРЅРµРЅ/.test(q)) {
        const c = S.ev.filter(x => x.st);
        return c.length ? { t: 'Р�Р·РјРµРЅРµРЅРёСЏ РѕС‚ СЃС‚Р°СЂРѕСЃС‚С‹: ' + c.map(x => `В«${x.t}В» ${DAYS[x.d][0]} вЂ” ${x.st === 'x' ? 'РѕС‚РјРµРЅРµРЅР°' : 'С‚РµРїРµСЂСЊ РІ ' + x.s}`).join('; ') + '.', src: ['РЎС‚Р°СЂРѕСЃС‚Р° РіСЂСѓРїРїС‹'], conf: 96 }
            : { t: 'РџРµСЂРµРЅРѕСЃРѕРІ Рё РѕС‚РјРµРЅ РЅР° СЌС‚РѕР№ РЅРµРґРµР»Рµ РЅРµС‚.' + (off ? ' РќРѕ Р›Рљ РЅРµРґРѕСЃС‚СѓРїРµРЅ, РїРѕСЌС‚РѕРјСѓ РјРѕРіР»Р° Р±С‹С‚СЊ РЅРѕРІРѕСЃС‚СЊ, РєРѕС‚РѕСЂСѓСЋ СЏ РµС‰С‘ РЅРµ РІРёРґРµР».' : ''), src: [cp], conf: off ? 55 : 90 };
    }
    return { t: 'РќРµ РЅР°С€С‘Р» РѕС‚РІРµС‚Р° РІ РїРѕРґРєР»СЋС‡С‘РЅРЅС‹С… РёСЃС‚РѕС‡РЅРёРєР°С… (Р›Рљ, РЎР”Рћ, РЇРЅРґРµРєСЃ.РљР°СЂС‚С‹). Р’С‹РґСѓРјС‹РІР°С‚СЊ РЅРµ Р±СѓРґСѓ. РЇ РјРѕРіСѓ РїРѕРґСЃРєР°Р·Р°С‚СЊ РІСЂРµРјСЏ РїРѕРґСЉС‘РјР°, РІСЂРµРјСЏ РІ РїСѓС‚Рё РґРѕ Р»СЋР±РѕРіРѕ РєРѕСЂРїСѓСЃР°, СЃСЂРѕРєРё Р»Р°Р±РѕСЂР°С‚РѕСЂРЅС‹С… Рё РїРµСЂРµРЅРѕСЃС‹ РїР°СЂ.', src: [], nd: 1 };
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
    if (!t) { er.textContent = 'Р’РІРµРґРё РЅР°Р·РІР°РЅРёРµ СЃРѕР±С‹С‚РёСЏ.'; return }
    if (!s || !e || e <= s) { er.textContent = 'Р’СЂРµРјСЏ РѕРєРѕРЅС‡Р°РЅРёСЏ РґРѕР»Р¶РЅРѕ Р±С‹С‚СЊ РїРѕР·Р¶Рµ РЅР°С‡Р°Р»Р°.'; return }
    const c = S.ev.find(x => x.d === S.day && x.st !== 'x' && s < x.e && e > x.s);
    if (c && !S.force) { S.force = 1; er.textContent = 'РџРµСЂРµСЃРµРєР°РµС‚СЃСЏ СЃ В«' + c.t + 'В» (' + c.s + 'вЂ“' + c.e + '). РќР°Р¶РјРё РµС‰С‘ СЂР°Р·, С‡С‚РѕР±С‹ РґРѕР±Р°РІРёС‚СЊ РІСЃС‘ СЂР°РІРЅРѕ.'; return }
    const n = E(S.day, s, e, t, '', 'own');
    n.rep = $('#f-r').value;
    S.ev.push(n);
    S.form = false;
    S.force = 0;
    render();
    toast('РЎРѕР±С‹С‚РёРµ РґРѕР±Р°РІР»РµРЅРѕ');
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
            toast(`РњРµСЃС‚РѕРїРѕР»РѕР¶РµРЅРёРµ РѕРїСЂРµРґРµР»РµРЅРѕ (~35 РјРёРЅ РґРѕ РєРѕСЂРїСѓСЃР°)`);
        }, () => toast('РќРµС‚ РґРѕСЃС‚СѓРїР° Рє РіРµРѕР»РѕРєР°С†РёРё. Р’С‹Р±РµСЂРё РѕР±С‰РµР¶РёС‚РёРµ РёР· СЃРїРёСЃРєР°.'), { timeout: 4000 });
    } catch (x) {
        toast('Р“РµРѕР»РѕРєР°С†РёСЏ РЅРµРґРѕСЃС‚СѓРїРЅР°. Р’С‹Р±РµСЂРё РѕР±С‰РµР¶РёС‚РёРµ РёР· СЃРїРёСЃРєР°.');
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
            <p class="mu">Р Р°СЃРїРёСЃР°РЅРёРµ, РґРµРґР»Р°Р№РЅС‹ Рё РґРѕСЂРѕРіР° РґРѕ РєРѕСЂРїСѓСЃРѕРІ РџРѕР»РёС‚РµС…Р° РІ РѕРґРЅРѕРј РјРµСЃС‚Рµ. Р’С…РѕРґ С‡РµСЂРµР· Р»РёС‡РЅС‹Р№ РєР°Р±РёРЅРµС‚.</p>
            <button class="btn" data-a="login" style="margin-top:6px">Р’РѕР№С‚Рё С‡РµСЂРµР· Р›Рљ</button>
            <p class="mu" style="margin:14px 0 0;font-size:13px">Р”РµРјРѕ-РїСЂРѕС‚РѕС‚РёРї РіСЂСѓРїРїС‹ 261-333. Р’СЃРµ РґР°РЅРЅС‹Рµ РІС‹РјС‹С€Р»РµРЅРЅС‹Рµ.</p>`;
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
                <button class="link" data-a="tour" data-v="${TOUR.length}">РџСЂРѕРїСѓСЃС‚РёС‚СЊ</button>
            </div>
            <div class="tour-badge">${ic(step[3])}<span>Р Р°Р·РґРµР» В«${step[4]}В» В· РЁР°Рі ${i + 1} РёР· ${TOUR.length}</span></div>
            <h1>${step[0]}</h1>
            <p class="mu" style="margin-top:8px">${step[1]}</p>
            <div class="tour-actions">
                ${i > 0 ? `<button class="ghost" data-a="tour" data-v="${i - 1}">РќР°Р·Р°Рґ</button>` : ''}
                <button class="btn" data-a="tour" data-v="${i + 1}">${i + 1 < TOUR.length ? 'Р”Р°Р»СЊС€Рµ' : 'РќР°С‡Р°С‚СЊ СЂР°Р±РѕС‚Сѓ'}</button>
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
    wk() { toast('Р’ РґРµРјРѕ РґРѕСЃС‚СѓРїРЅР° С‚РѕР»СЊРєРѕ С‚РµРєСѓС‰Р°СЏ РЅРµРґРµР»СЏ') },
    form() { S.form = !S.form; S.force = 0; render() },
    add: addEv,
    geo,
    off(v, b) { S.off = b.checked; render() },
    mod(v, b) { S.role = b.checked ? 'm' : 's'; render() },
    theme() {
        const r = document.documentElement, d = r.dataset.theme === 'dark' || (!r.dataset.theme && matchMedia('(prefers-color-scheme:dark)').matches);
        r.dataset.theme = d ? 'light' : 'dark';
    },
    mv(v) { const x = byId(v); x.s = fmt(mins(x.s) + 60); x.e = fmt(mins(x.e) + 60); x.st = 'm'; render(); toast('РЎС‚СѓРґРµРЅС‚С‹ РїРѕР»СѓС‡Р°С‚ СѓРІРµРґРѕРјР»РµРЅРёРµ Рѕ РїРµСЂРµРЅРѕСЃРµ') },
    cx(v) { byId(v).st = 'x'; render(); toast('РџР°СЂР° РѕС‚РјРµРЅРµРЅР°, СЃС‚СѓРґРµРЅС‚С‹ СѓРІРµРґРѕРјР»РµРЅС‹') },
    fb(v) { const a = v.split(':'), k = S.tasks.find(t => t.id == a[0]); k.d = Math.max(1, Math.min(5, k.d + +a[1])); k.n++; render(); toast('РћС†РµРЅРєР° СѓС‡С‚РµРЅР°') },
    ask(v) { ask(v) },
    send() { ask($('#q').value) },
    alarm(v) { toast('Р‘СѓРґРёР»СЊРЅРёРє РЅР° ' + v + ' РїРѕСЃС‚Р°РІР»РµРЅ') },
    ask2() { toast('Р’РѕРїСЂРѕСЃ РѕС‚РїСЂР°РІР»РµРЅ СЃС‚Р°СЂРѕСЃС‚Рµ') },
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