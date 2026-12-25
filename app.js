const $ = s => document.querySelector(s);
const mins = t => {
    const a = String(t || '00:00').split(':');
    return (+a[0] || 0) * 60 + (+a[1] || 0);
};
const fmt = n => {
    n = ((Math.round(n) % 1440) + 1440) % 1440;
    return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
};
const floor5 = n => Math.floor(n / 5) * 5;
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[m]));

const pad2 = n => String(n).padStart(2, '0');
const isoOfDate = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const hhmmNow = (d = new Date()) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
const TODAY_ISO = isoOfDate(new Date());
const STORAGE_KEY = 'campustime_state_v1';
const THEMES = ['light', 'dark', 'obsidian', 'radio'];
const ACCENT_SWATCHES = [
    '#FF8A00', '#FF2D55', '#FFA12E', '#EC2550',
    '#EA580C', '#DB2777', '#F59E0B', '#9164C9',
    '#2C5BBA', '#0891B2', '#0EA5E9', '#A855F7'
];
const THEME_LABELS = {
    light: 'Светлая',
    dark: 'Тёмная',
    obsidian: 'Обсидиан',
    radio: 'Радио'
};
const AMBIENT_KEY = 'campustime_ambient_v1';
const DENSITY_KEY = 'campustime_density_v1';
const TOUR_SEEN_KEY = 'campustime_tour_seen_v2';

const RU_MONTHS = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
];
const RU_MONTHS_GEN = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
];

function readGroupRoster(group) {
    const g = String(group || '').trim().replace(/\s+/g, '').toUpperCase();
    try {
        const raw = localStorage.getItem('campustime_roster_v1');
        const map = raw ? JSON.parse(raw) : {};
        return Array.isArray(map[g]) ? map[g] : [];
    } catch (_) {
        return [];
    }
}

function addStudentToRoster(group, fullName) {
    const g = String(group || '').trim().replace(/\s+/g, '').toUpperCase();
    const name = String(fullName || '').trim();
    if (!g || !name) return;
    try {
        const raw = localStorage.getItem('campustime_roster_v1');
        const map = raw && typeof JSON.parse(raw) === 'object' ? JSON.parse(raw) : {};
        const list = Array.isArray(map[g]) ? map[g] : [];
        if (!list.some(x => String(x).toLowerCase() === name.toLowerCase())) {
            list.push(name);
            map[g] = list;
            localStorage.setItem('campustime_roster_v1', JSON.stringify(map));
        }
    } catch (_) { }
}

async function fetchStudentsForGroup(group) {
    const g = String(group || '').trim().replace(/\s+/g, '').toUpperCase();
    const localList = readGroupRoster(g);
    try {
        const res = await fetch(`/api/students?group=${encodeURIComponent(g)}`);
        if (res.ok) {
            const data = await res.json().catch(() => ({}));
            if (data.exists === false) return { exists: false, students: [] };
            const apiList = Array.isArray(data.students) ? data.students.filter(Boolean) : [];
            return { exists: true, students: Array.from(new Set([...apiList, ...localList])) };
        }
    } catch (_) { }
    return { exists: null, students: localList };
}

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

const MONTHS = (() => {
    const now = new Date();
    return Array.from({ length: 8 }, (_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth() - 1 + i, 1);
        return buildMonthMeta(d.getFullYear(), d.getMonth());
    });
})();
const CURRENT_MONTH_IDX = 1;
const todayMonthIdx = () => {
    const now = new Date();
    const idx = MONTHS.findIndex(m => m.year === now.getFullYear() && m.month0 === now.getMonth());
    return idx >= 0 ? idx : CURRENT_MONTH_IDX;
};

const DAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const DAYS = DAYS_SHORT.map((d, i) => [d, i + 30, 'ноя']);

const P = {
    home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    ai: 'M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z',
    cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
    tasks: 'M5 4h14v16H5zM9 9l2 2 4-4M9 16h6',
    reviews: 'M4 5h16v11H9l-5 4zM8 10h8M8 13h5',
    nav: 'M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
    book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 21H20v-3M8 7h8M8 11h6',
    search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
    check: 'M5 12.5l4.2 4.2L19 7',
    arrow: 'M5 12h14M13 6l6 6-6 6',
    bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1.1 1.3 1.1 2.2h5c0-.9.5-1.7 1.1-2.2A6 6 0 0 0 12 3z',
    target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
    play: 'M8 5l11 7-11 7z'
};
const ic = n => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;

function getCurrentTheme() {
    const t = document.documentElement.dataset.theme;
    if (THEMES.includes(t)) return t;
    return 'dark';
}

function applyTheme(themeName) {
    const normalized = themeName === 'forest' ? 'radio' : themeName;
    const next = THEMES.includes(normalized) ? normalized : 'light';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('campustime_theme', next); } catch (_) { }
    syncLogos();
    syncThemeButtons();
    if (window.ctSnow) window.ctSnow.refresh();
}

function accentInkFor(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return '#ffffff';
    const n = parseInt(m[1], 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    return lum > 0.62 ? '#0d1016' : '#ffffff';
}

function applyAccent(hex) {
    if (!hex) return;
    const rootEl = document.documentElement;
    rootEl.style.setProperty('--acc', hex);
    rootEl.style.setProperty('--acc-ink', accentInkFor(hex));
    rootEl.style.removeProperty('--acc2');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', hex);
    document.querySelectorAll('.swatch-circle').forEach(el => {
        el.classList.toggle('on', String(el.dataset.v || '').toLowerCase() === String(hex).toLowerCase());
    });
    try { localStorage.setItem('campustime_accent_v2', hex); } catch (_) { }
    if (window.ctSnow) window.ctSnow.refresh();
}

function getAmbientMode() {
    try {
        return localStorage.getItem(AMBIENT_KEY) === 'calm' ? 'calm' : 'live';
    } catch (_) { return 'live'; }
}

function applyAmbientMode(mode) {
    const next = mode === 'calm' ? 'calm' : 'live';
    document.documentElement.dataset.ambient = next;
    try { localStorage.setItem(AMBIENT_KEY, next); } catch (_) { }
    if (window.ctSnow) window.ctSnow.refresh();
}

function getDensityMode() {
    try {
        return localStorage.getItem(DENSITY_KEY) === 'compact' ? 'compact' : 'comfort';
    } catch (_) { return 'comfort'; }
}

function applyDensityMode(mode) {
    const next = mode === 'compact' ? 'compact' : 'comfort';
    if (next === 'compact') document.documentElement.dataset.density = 'compact';
    else delete document.documentElement.dataset.density;
    try { localStorage.setItem(DENSITY_KEY, next); } catch (_) { }
}

function syncThemeButtons() {
    const isLight = getCurrentTheme() === 'light';
    const svg = !isLight
        ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`
        : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
    document.querySelectorAll('.sunmoon-btn').forEach(btn => { btn.innerHTML = svg; });
}

const LOGO_WORD_PATHS = [
    'M118.4,32.3v-9.2l-4.4,5-4.4-5v9.2h-4v-15.7h2.6l5.8,6.7,5.8-6.7h2.6v15.7h-4Z',
    'M142.8,24.5c0,4.4-3.6,8-8,8s-8-3.6-8-8,3.6-8,8-8,8,3.6,8,8ZM130.7,24.5c0,2.6,1.9,4.2,4,4.2s4-1.6,4-4.2-2-4.2-4-4.2-4,1.6-4,4.2Z',
    'M160.3,19.4l-2.4,2.6c-1.3-1.2-2.4-1.6-3.8-1.6-2.1,0-4,1.6-4,4.2s1.9,4.2,4,4.2,2.5-.4,3.8-1.6l2.4,2.6c-1.5,1.8-3.7,2.9-6.2,2.9-4.4,0-8-3.6-8-8s3.6-8,8-8,4.7,1.1,6.2,2.9Z',
    'M168.4,32.3h-4v-15.7h4v5.7h2.3l4.1-5.7h4.4l-5.4,7.6,5.7,8h-4.4l-4.4-6.1h-2.3v6.1Z',
    'M197.6,24.5c0,4.4-3.6,8-8,8s-8-3.6-8-8,3.6-8,8-8,8,3.6,8,8ZM185.5,24.5c0,2.6,1.9,4.2,4,4.2s4-1.6,4-4.2-2-4.2-4-4.2-4,1.6-4,4.2Z',
    'M210.1,16.7c3.7,0,5.4,1.6,5.4,4.3s-.6,2.7-2.1,3.2c1.9.4,2.8,1.8,2.8,3.5,0,3.3-1.8,4.7-6.1,4.7h-8.2v-15.7h8.2ZM205.9,22.9h4c1.1,0,1.6-.6,1.6-1.4s-.5-1.4-1.7-1.4h-3.9v2.8ZM210.3,29c1.5,0,2-.7,2-1.6s-.5-1.6-1.9-1.6h-4.4v3.2h4.4Z',
    'M233.8,19.4l-2.4,2.6c-1.3-1.2-2.4-1.6-3.8-1.6-2.1,0-4,1.6-4,4.2s1.9,4.2,4,4.2,2.5-.4,3.8-1.6l2.4,2.6c-1.5,1.8-3.7,2.9-6.2,2.9-4.4,0-8-3.6-8-8s3.6-8,8-8,4.7,1.1,6.2,2.9Z',
    'M241.8,32.3h-4v-15.7h4v5.7h2.3l4.1-5.7h4.4l-5.4,7.6,5.7,8h-4.4l-4.4-6.1h-2.3v6.1Z',
    'M267,32.3v-9.2l-8,9.2h-2.6v-15.7h4v9.2l8-9.2h2.6v15.7h-4Z',
    'M286.9,32.3v-9.2l-8,9.2h-2.6v-15.7h4v9.2l8-9.2h2.6v15.7h-4ZM278.7,10.6h2.8c0,1.1.9,2,2.2,2s2.2-.9,2.2-2h2.7c0,2.8-2.2,4.8-4.9,4.8s-4.9-2-4.9-4.8Z',
    'M116.5,61.6v-11.8h-6.8v11.8h-4v-15.7h14.8v15.7h-4Z',
    'M140.9,53.7c0,4.4-3.6,8-8,8s-8-3.6-8-8,3.6-8,8-8,8,3.6,8,8ZM128.8,53.7c0,2.6,1.9,4.2,4,4.2s4-1.6,4-4.2-2-4.2-4-4.2-4,1.6-4,4.2Z',
    'M146.9,61.6h-4.2l7.2-15.7h2.6l7.2,15.7h-4.2l-4.3-9.8-4.3,9.8Z',
    'M173.7,61.6v-9.2l-8,9.2h-2.6v-15.7h4v9.2l8-9.2h2.6v15.7h-4Z',
    'M190.4,61.6h-3.9v-11.8h-4.9v-3.9h13.7v3.9h-4.9v11.8Z',
    'M212.4,49.9c.7,1.4.7,3.6.2,4.9h-10.9c0,2.1,1.8,3.3,3.9,3.3s3.3-.4,4.7-1.1l2.1,2.3c-1.7,1.3-4,2.4-6.8,2.4-4.8,0-8-3.4-8-8s3-8,7.9-8,5.7,1.6,6.9,4.2ZM201.9,52.3h7.2c0-.4-.1-.9-.4-1.3-.5-1-1.7-1.8-3.2-1.8-2.1,0-3.6,1.5-3.6,3Z',
    'M219.7,61.6h-4.6l6.1-8.1-5.8-7.5h4.6l3.5,4.3,3.4-4.3h4.6l-5.8,7.7,6.1,8h-4.6l-3.8-4.8-3.7,4.8Z'
];

const MP_RING_CLIP = 'M38.3 0a38.3 38.3 0 1 0 0 76.6 38.3 38.3 0 1 0 0-76.6Z M38.3 21.5a16.8 16.8 0 1 0 0 33.6 16.8 16.8 0 1 0 0-33.6Z';

function mpRingCircle(r, sw, dash, off, cap) {
    return `<circle cx="38.3" cy="38.3" r="${r}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ''}${off ? ` stroke-dashoffset="${off}"` : ''}${cap ? ` stroke-linecap="${cap}"` : ''}/>`;
}

const MP_RING_VARIANTS = [
    [19.7, 22.7, 25.7, 28.7, 31.7, 34.7].map(r => mpRingCircle(r, 1.9, '0 2.35', 0, 'round')).join(''),
    [20, 23.6, 27.2, 30.8, 34.4].map(r => mpRingCircle(r, 1.25)).join(''),
    mpRingCircle(27.55, 21.4, '1.15 2.15'),
    `<g transform="rotate(28 38.3 38.3)"><path d="${Array.from({ length: 20 }, (_, i) => `M${(-4 + i * 4.4).toFixed(1)} -4V80.6`).join('')}" stroke-width="1.7"/></g>`,
    `<path d="${Array.from({ length: 17 }, (_, i) => `M-2 ${(4.6 + i * 4.35).toFixed(1)}H78.6`).join('')}" stroke-width="2.3"/>`,
    `<path d="${Array.from({ length: 17 }, (_, i) => `M${(4.6 + i * 4.35).toFixed(1)} -2V78.6`).join('')}" stroke-width="2.3"/>`,
    [20.6, 27.55, 34.5].map(r => mpRingCircle(r, 4.3, '3.4 3.5')).join(''),
    [20, 23.6, 27.2, 30.8, 34.4].map((r, i) => `<circle cx="38.3" cy="38.3" r="${r}" pathLength="100" stroke-width="1.3" stroke-dasharray="46 54" stroke-dashoffset="${-(i * 14)}" stroke-linecap="round"/>`).join('')
];

let _logoUid = 0;

function getLogoSvg() {
    const u = `mp${++_logoUid}`;
    const words = LOGO_WORD_PATHS.map(d => `<path d="${d}"/>`).join('');
    const oldLayers = MP_RING_VARIANTS.map(v => `<g class="mp-vo">${v}</g>`).join('');
    const newLayers = MP_RING_VARIANTS.map(v => `<g class="mp-v">${v}</g>`).join('');
    return `<svg class="mp-logo" viewBox="0 0 290.9 76.6" role="img" aria-label="Московский Политех" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id="${u}-c"><path clip-rule="evenodd" d="${MP_RING_CLIP}"/></clipPath>
        <mask id="${u}-mn" maskUnits="userSpaceOnUse" x="0" y="0" width="76.6" height="76.6">
          <circle class="mp-sweep" cx="38.3" cy="38.3" r="27.55" fill="none" stroke="#fff" stroke-width="44" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/>
        </mask>
        <mask id="${u}-mo" maskUnits="userSpaceOnUse" x="0" y="0" width="76.6" height="76.6">
          <rect x="0" y="0" width="76.6" height="76.6" fill="#fff"/>
          <circle class="mp-sweep" cx="38.3" cy="38.3" r="27.55" fill="none" stroke="#000" stroke-width="44" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/>
        </mask>
      </defs>
      <g class="mp-word" fill="currentColor">${words}</g>
      <g fill="none" stroke="currentColor">
        <g class="mp-ring-static" clip-path="url(#${u}-c)">${MP_RING_VARIANTS[0]}</g>
        <g class="mp-ring-live" clip-path="url(#${u}-c)">
          <g mask="url(#${u}-mo)">${oldLayers}</g>
          <g mask="url(#${u}-mn)">${newLayers}</g>
        </g>
      </g>
      <circle class="mp-head" cx="66.9" cy="38.3" r="9.7" fill="currentColor"/>
    </svg>`;
}

function syncLogos() {
    const set = id => {
        const el = document.getElementById(id);
        if (el && !el.querySelector('.mp-logo')) el.innerHTML = getLogoSvg();
    };
    set('logo-aside');
    set('logo-mtop');
    set('logo-auth');
    startLogoAnimation();
}

let _logoRaf = 0;
function logoEaseBezier(x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 4; i++) {
        const mt = 1 - t;
        const bx = 3 * mt * mt * t * 0.45 + 3 * mt * t * t * 0.25 + t * t * t;
        const dbx = 3 * mt * mt * 0.45 + 6 * mt * t * (0.25 - 0.45) + 3 * t * t * (1 - 0.25);
        if (Math.abs(dbx) < 1e-5) break;
        t = Math.min(1, Math.max(0, t - (bx - x) / dbx));
    }
    const mt = 1 - t;
    return 3 * mt * t * t + t * t * t;
}

function startLogoAnimation() {
    if (_logoRaf) return;
    const reduceMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    let lastLive = null;
    const tick = ts => {
        const logos = document.querySelectorAll('.mp-logo');
        const live = !(reduceMq && reduceMq.matches);
        if (live !== lastLive) lastLive = live;
        if (logos.length) {
            const cycleMs = 64000;
            const stepMs = 8000;
            const t = ts % cycleMs;
            const k = Math.floor(t / stepMs) % 8;
            const local = (t % stepMs) / stepMs;
            const p = logoEaseBezier(Math.min(1, local / 0.2));
            const dash = (100 * (1 - p)).toFixed(2);
            const angle = (360 * p).toFixed(1);
            logos.forEach(svg => {
                if (!live) {
                    if (svg.classList.contains('is-live')) svg.classList.remove('is-live');
                    return;
                }
                if (!svg.classList.contains('is-live')) svg.classList.add('is-live');
                const olds = svg.querySelectorAll('.mp-vo');
                const news = svg.querySelectorAll('.mp-v');
                const oldIdx = (k + 7) % 8;
                for (let i = 0; i < olds.length; i++) olds[i].style.opacity = i === oldIdx ? '1' : '0';
                for (let i = 0; i < news.length; i++) news[i].style.opacity = i === k ? '1' : '0';
                svg.querySelectorAll('.mp-sweep').forEach(el => el.setAttribute('stroke-dashoffset', dash));
                const head = svg.querySelector('.mp-head');
                if (head) head.setAttribute('transform', `rotate(${angle} 38.3 38.3)`);
            });
        }
        _logoRaf = requestAnimationFrame(tick);
    };
    _logoRaf = requestAnimationFrame(tick);
}

function shortenFioClient(fullName) {
    if (!fullName) return '';
    const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
    if (parts.length < 2) return String(fullName).trim();
    if (parts[1].includes('.')) return parts.join(' ');
    const surname = parts[0];
    const initials = parts.slice(1, 3).map(p => p[0].toUpperCase() + '.').join('');
    return `${surname} ${initials}`;
}

function getInitials(fullName) {
    const parts = String(fullName || 'Студент Политех').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[1][0] + parts[0][0]).toUpperCase();
    return parts[0].slice(0, 2).toUpperCase();
}

function getFirstName(fullName) {
    const parts = String(fullName || 'Студент').trim().split(/\s+/).filter(Boolean);
    return parts.length >= 2 ? parts[1] : parts[0];
}

const NAV = [
    ['home', 'Главная', 'Главная'],
    ['ai', 'ИИ-помощник', 'План'],
    ['cal', 'Расписание', 'Занятия'],
    ['tasks', 'Задания', 'Задания'],
    ['reviews', 'Отзывы', 'Отзывы'],
    ['nav', 'Навигация', 'Карта']
];
const pl = (n, a) => a[n % 10 == 1 && n % 100 != 11 ? 0 : (n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14)) ? 1 : 2];

const SAFETY_BUFFER = 5;
const STREAK_DAYS = 4;

const REWARD_STICKERS = {
    bolt: `<path d="M13.2 2.5 5.2 13.4h5.6l-1 8.1 8-10.9h-5.6l1-8.1Z"/>`,
    fire: `<path d="M12 3c.4 2.7 2.1 4.1 3.3 5.9a6 6 0 0 1 1 3.3 4.4 4.4 0 0 1-8.8.2c0-1.6.6-2.8 1.6-4 .3 1 .9 1.7 1.6 2.2.1-2.8.7-5.4 1.3-7.6Z"/><path d="M12.1 14.6c1 .6 1.6 1.4 1.6 2.4a1.9 1.9 0 0 1-3.8 0c0-.9.7-1.7 2.2-2.4Z"/>`,
    check: `<path d="m4.8 12.6 4.5 4.6L19.2 7.1"/>`,
    plan: `<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 4v-.5A1.5 1.5 0 0 1 10.5 2h3A1.5 1.5 0 0 1 15 3.5V4"/><path d="M8.8 10h6.4M8.8 13.8h6.4M8.8 17.6h3.8"/>`,
    books: `<rect x="4" y="4" width="4.2" height="16" rx="1.4"/><rect x="9.8" y="4" width="4.2" height="16" rx="1.4"/><path d="m15.7 5.7 3.2-.9 3 14.5-3.2.9z"/>`,
    route: `<path d="M12 21s6.8-5.3 6.8-10.8a6.8 6.8 0 1 0-13.6 0C5.2 15.7 12 21 12 21Z"/><circle cx="12" cy="10.2" r="2.5"/>`
};

function rewardSticker(kind) {
    const k = REWARD_STICKERS[kind] ? kind : 'check';
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${REWARD_STICKERS[k]}</svg>`;
}

const REWARDS = [
    { id: 'r1', kind: 'bolt', title: 'Без просрочек: 5', tip: 'Количественное · 3 из 5 работ сдано вовремя без переноса срока.' },
    { id: 'r2', kind: 'fire', title: 'Серия 10 дней', tip: `Количественное · ${STREAK_DAYS} из 10 дней подряд с активностью в расписании и задачах.` },
    { id: 'r3', kind: 'check', title: 'Первый вход', tip: 'Разовое · выполнен вход в учебный портал и открыт личный план.' },
    { id: 'r4', kind: 'plan', title: 'План задач', tip: 'Разовое · добавлены и расставлены по приоритету текущие лабораторные работы.' },
    { id: 'r5', kind: 'books', title: 'Занятий учтено: 30', tip: 'Количественное · 18 из 30 занятий учтено в календаре.' },
    { id: 'r6', kind: 'route', title: 'Маршрутов: 10', tip: 'Количественное · 6 из 10 расчётов дороги до корпусов выполнено.' }
];

const ADDRESS_POOL = [
    { label: 'м. Бескудниково, Дмитровское ш., 82', tag: 'Метро · ~42 мин', mins: 42, lat: 55.8819, lon: 37.5679 },
    { label: 'м. Электрозаводская, ул. Большая Семёновская, 21', tag: 'Метро · ~12 мин', mins: 12, lat: 55.7824, lon: 37.7052 },
    { label: 'м. ВДНХ, проспект Мира, 150', tag: 'Метро · ~25 мин', mins: 25, lat: 55.8226, lon: 37.6416 },
    { label: 'м. Сокол, Ленинградский проспект, 75', tag: 'Метро · ~38 мин', mins: 38, lat: 55.8053, lon: 37.5150 },
    { label: 'м. Автозаводская, ул. Ленинская Слобода, 19', tag: 'Метро · ~32 мин', mins: 32, lat: 55.7082, lon: 37.6541 },
    { label: 'м. Тверская, ул. Тверская, 12', tag: 'Метро · ~35 мин', mins: 35, lat: 55.7647, lon: 37.6063 },
    { label: 'м. Университет, Ломоносовский проспект, 23', tag: 'Метро · ~48 мин', mins: 48, lat: 55.6918, lon: 37.5342 },
    { label: 'м. Бауманская, ул. Бауманская, 42', tag: 'Метро · ~14 мин', mins: 14, lat: 55.7723, lon: 37.6790 },
    { label: 'м. Курская, ул. Земляной Вал, 33', tag: 'Метро · ~22 мин', mins: 22, lat: 55.7573, lon: 37.6590 },
    { label: 'м. Комсомольская, Комсомольская пл., 2', tag: 'Метро · ~20 мин', mins: 20, lat: 55.7751, lon: 37.6553 }
];

const DORMS = [
    { id: 'd1', name: 'Общежитие №1', gen: 'общежития №1', addr: 'ул. Малая Семёновская, 12', metro: 'м. Электрозаводская', line: 'АПЛ / БКЛ', bus: 'Т22, 86', lat: 55.784369, lon: 37.711060 },
    { id: 'd2', name: 'Общежитие №2', gen: 'общежития №2', addr: 'ул. 7-я Парковая, 9/26', metro: 'м. Первомайская / Измайловская', line: 'АПЛ', bus: 'Т51, 97', lat: 55.796416, lon: 37.793585 },
    { id: 'd3', name: 'Общежитие №3', gen: 'общежития №3', addr: 'ул. 1-я Дубровская, 16А, стр. 2', metro: 'м. Дубровка / Пролетарская', line: 'ЛДЛ / ТКЛ', bus: '9, 156', lat: 55.722989, lon: 37.672136 },
    { id: 'd4', name: 'Общежитие №4', gen: 'общежития №4', addr: 'ул. 800-летия Москвы, 28, к. 1', metro: 'м. Яхромская / Лианозово', line: 'ЛДЛ / D1', bus: '179, 677', lat: 55.879561, lon: 37.562856 },
    { id: 'd5', name: 'Общежитие №5', gen: 'общежития №5', addr: 'ул. Михалковская, 7, к. 3', metro: 'МЦК Коптево / м. Водный стадион', line: 'МЦК', bus: '72, 123', lat: 55.83717, lon: 37.53448 },
    { id: 'd6', name: 'Общежитие №6', gen: 'общежития №6', addr: 'ул. Бориса Галушкина, 9', metro: 'м. ВДНХ', line: 'КРЛ', bus: '286, 311', lat: 55.824637, lon: 37.655158 },
    { id: 'd7', name: 'Общежитие №7', gen: 'общежития №7', addr: 'ул. Павла Корчагина, 20А, к. 3', metro: 'м. ВДНХ / Алексеевская', line: 'КРЛ', bus: '714, 378', lat: 55.8154, lon: 37.6562 },
    { id: 'd8', name: 'Общежитие №8', gen: 'общежития №8', addr: 'Рижский проезд, 15, к. 2', metro: 'м. Рижская / ВДНХ', line: 'КРЛ / БКЛ', bus: '714', lat: 55.8120, lon: 37.6524 },
    { id: 'd9', name: 'Общежитие №9', gen: 'общежития №9', addr: 'Рижский проезд, 15, к. 1', metro: 'м. Рижская / ВДНХ', line: 'КРЛ / БКЛ', bus: '714', lat: 55.8124, lon: 37.6531 },
    { id: 'd10', name: 'Общежитие №10', gen: 'общежития №10', addr: '1-й Балтийский пер., 6/21, к. 3', metro: 'м. Сокол / Войковская', line: 'ЗМЛ', bus: '105, 780', lat: 55.8098, lon: 37.52022 },
    { id: 'd11', name: 'Общежитие №11', gen: 'общежития №11', addr: 'ул. Павла Корчагина, 22А, к. 2', metro: 'м. ВДНХ / Алексеевская', line: 'КРЛ', bus: '714', lat: 55.81942, lon: 37.66433 },
    { id: 'home', name: 'Из дома', gen: 'дома', addr: 'Домашний адрес из профиля', metro: 'Общественный транспорт', line: 'Метро', bus: 'Авт.', lat: 55.755819, lon: 37.617644 }
];

const CAMPUSES = [
    { id: 'bs', name: 'Большая Семёновская', dat: 'корпуса на Большой Семёновской', addr: 'ул. Большая Семёновская, 38', metro: 'м. Электрозаводская', line: 'АПЛ / БКЛ', bus: 'Т22, 86', lat: 55.781326, lon: 37.711334 },
    { id: 'pk', name: 'Павла Корчагина', dat: 'корпуса на Павла Корчагина', addr: 'ул. Павла Корчагина, 22', metro: 'м. ВДНХ / Алексеевская', line: 'КРЛ', bus: '714', lat: 55.816812, lon: 37.658124 },
    { id: 'av', name: 'Автозаводская', dat: 'корпуса на Автозаводской', addr: 'ул. Автозаводская, 16', metro: 'м. Автозаводская', line: 'ЗМЛ / МЦК', bus: '9, 766', lat: 55.706118, lon: 37.656214 },
    { id: 'pr', name: 'Прянишникова', dat: 'корпуса на Прянишникова', addr: 'ул. Прянишникова, 2А', metro: 'МЦК Коптево / м. Войковская', line: 'МЦК / D2', bus: '72, 179', lat: 55.833912, lon: 37.543918 }
];

const STUDY_ZONES = {
    bs: [
        {
            id: 'bs-new-lib', name: 'Новая библиотека', place: 'корп. А · ауд. Н-416', tone: 'quiet',
            type: 'Тихая зона для учёбы', features: ['Читальные места', 'Компьютеры с интернетом', 'Продлённый режим'],
            hoursLabel: 'Пн–Пт 10:00–22:00 · Сб–Вс выходной',
            days: { 1: [600, 1320], 2: [600, 1320], 3: [600, 1320], 4: [600, 1320], 5: [600, 1320] },
            note: 'Пространство для самостоятельной подготовки до 22:00.'
        },
        {
            id: 'bs-bic', name: 'Библиотечный центр БИЦ', place: 'корп. А · 2 этаж', tone: 'lib', sanitary: true,
            type: 'Тихая зона для учёбы', features: ['Читальные залы', 'Компьютеры с интернетом', 'Справочная помощь'],
            hoursLabel: 'Пн–Чт 10:00–20:00 · Пт 10:00–18:00 · Сб–Вс выходной',
            days: { 1: [600, 1200], 2: [600, 1200], 3: [600, 1200], 4: [600, 1200], 5: [600, 1080] },
            note: 'Последняя пятница месяца — санитарный день.'
        }
    ],
    av: [
        {
            id: 'av-new-lib', name: 'Новая библиотека', place: 'ауд. 4905', tone: 'quiet',
            type: 'Тихая зона для учёбы', features: ['Читальные места', 'Компьютеры с интернетом', 'Продлённый режим'],
            hoursLabel: 'Пн–Пт 10:00–22:00 · Сб–Вс выходной',
            days: { 1: [600, 1320], 2: [600, 1320], 3: [600, 1320], 4: [600, 1320], 5: [600, 1320] },
            note: 'Пространство для самостоятельной подготовки до 22:00.'
        },
        {
            id: 'av-lib', name: 'Библиотека на Автозаводской', place: 'корп. 2 · ауд. 2702, 2706', tone: 'lib',
            type: 'Библиотечное пространство', features: ['Читальные места', 'Книжный фонд'],
            hoursLabel: 'Пн–Пт · точное время уточняйте у библиотеки', days: null,
            note: 'Филиал библиотеки в корпусе 2.'
        }
    ],
    pk: [
        {
            id: 'pk-lib', name: 'Библиотека на Корчагина', place: 'ауд. 114', tone: 'lib',
            type: 'Тихая зона для учёбы', features: ['Читальные места', 'Книжный фонд'],
            hoursLabel: 'Пн–Пт · точное время уточняйте у библиотеки', days: null,
            note: 'Библиотека в корпусе на Павла Корчагина.'
        }
    ],
    pr: [
        {
            id: 'pr-lib-8', name: 'Библиотека на Прянишникова · 8 этаж', place: '8 этаж · ауд. 2802а', tone: 'lib',
            type: 'Тихая зона для учёбы', features: ['Читальные места', 'Книжный фонд'],
            hoursLabel: 'Пн–Пт · точное время уточняйте у библиотеки', days: null,
            note: '7 этаж закрыт на ремонт — библиотека работает на 8 и 9 этажах.'
        },
        {
            id: 'pr-lib-9', name: 'Библиотека на Прянишникова · 9 этаж', place: '9 этаж', tone: 'lib',
            type: 'Тихая зона для учёбы', features: ['Читальные места', 'Книжный фонд'],
            hoursLabel: 'Пн–Пт · точное время уточняйте у библиотеки', days: null,
            note: 'Временное размещение на 9 этаже на время ремонта.'
        }
    ]
};

const TRAVEL_MATRIX = {
    d1: { bs: 5, pk: 24, av: 26, pr: 38 },
    d2: { bs: 22, pk: 32, av: 42, pr: 44 },
    d3: { bs: 28, pk: 40, av: 12, pr: 44 },
    d4: { bs: 46, pk: 42, av: 55, pr: 24 },
    d5: { bs: 40, pk: 40, av: 52, pr: 6 },
    d6: { bs: 21, pk: 9, av: 36, pr: 35 },
    d7: { bs: 18, pk: 4, av: 32, pr: 36 },
    d8: { bs: 18, pk: 4, av: 32, pr: 35 },
    d9: { bs: 17, pk: 5, av: 31, pr: 35 },
    d10: { bs: 36, pk: 37, av: 42, pr: 11 },
    d11: { bs: 16, pk: 5, av: 31, pr: 35 },
    home: { bs: 42, pk: 48, av: 44, pr: 52 }
};

let nid = 0;
let groupCatalogTimer = null;
const AI_FOCUS_SOURCE = 'Слот из ИИ-плана';
const E = (d, s, e, t, r, k, w = 0, dateIso = '', ty = '') => ({ id: ++nid, d, s, e, t, r: r || '', k: k || 'pair', st: '', rep: '', w, dateIso, ty, src: '', taskId: null });

function getDayGreeting(hour = new Date().getHours()) {
    if (hour >= 5 && hour < 12) return 'Доброе утро';
    if (hour >= 12 && hour < 18) return 'Добрый день';
    if (hour >= 18 && hour < 23) return 'Добрый вечер';
    return 'Доброй ночи';
}

const S = {
    tab: 'home',
    authMode: 'login',
    regStep: 1,
    allGroups: [],
    groupSearch: '',
    regGroup: '',
    regError: '',
    regSuggestHidden: false,
    regBusy: false,
    groupStudents: [],
    selectedStudent: '',
    manualName: '',
    userName: '',
    group: '',
    avatarUrl: '',

    calMode: 'study',
    teacherInput: '',
    selectedTeacher: '',
    showTeacherSuggest: false,
    knownTeachers: [],

    aiScenario: 'wake',
    taskSort: 'prio',
    monthIdx: CURRENT_MONTH_IDX,
    selectedDayNum: new Date().getDate(),
    role: 's',
    off: false,
    dormId: 'd3',
    campusId: 'bs',
    selectedRouteIdx: 0,
    autoRouteMins: null,
    geoMins: null,
    geoCoords: null,
    form: false,
    force: 0,
    customHome: '',
    addrQuery: '',
    showSuggest: false,
    showWelcomeBadge: true,
    notifOpen: false,
    headmanOpen: false,
    allRewardsOpen: false,
    activeGraphDay: null,
    prepMins: 40,
    uniEvents: [],
    uniLoaded: false,
    subjectMultipliers: {
        'Программирование': 1.0,
        'Офисные приложения': 1.0
    },
    notifs: [],
    remoteStudyDays: {},
    baseStudyDays: {},
    remoteSessionDays: {},
    remoteTeacherDays: {},
    scheduleMeta: {},
    scheduleErrors: {},
    scheduleLoading: {},
    sessionLoading: false,
    attendance: {},
    freeRooms: null,
    freeRoomsLoading: false,
    freeRoomsTimer: null,
    dayCardOpen: false,
    dayCardTimer: null,
    ev: [],
    sessionEv: [],
    taskForm: false,
    taskEditId: null,
    tasks: [],
    attOpen: false,
    aiHelpOpen: false,
    aiResult: null,
    aiStatus: { loaded: false, configured: false, provider: '', model: '', mode: 'local', offline: false },
    mentor: { subject: '', checks: {}, search: '', loading: false, chat: [] },
    sdoOpen: false,
    sdoLoading: false,
    sdoError: '',
    sdoRows: [],
    sdoFileName: '',
    sdoText: '',
    groupSubjects: [],
    homeTravelMins: null,
    selectedTasks: [],
    sdoAnchorId: '',
    taskAnchorId: '',
    reviewSearch: '',
    reviewSort: 'name',
    reviewTeacher: '',
    reviewFormOpen: false,
    reviewRating: 0,
    reviewText: '',
    reviewError: '',
    reviewSending: false,
    reviewLimit: 30,
    reviews: [],
    revLoaded: false,
    revLoading: false,
    revTeachersLoading: false,
    tourOpen: false,
    tourStep: 0
};

const AVATARS_KEY = 'campustime_avatars_v1';
const avatarKeyFor = (name, group) => `${String(group || '').trim().toUpperCase()}|${String(name || '').trim()}`;
function loadAvatarMap() {
    try {
        const m = JSON.parse(localStorage.getItem(AVATARS_KEY) || '{}');
        return m && typeof m === 'object' ? m : {};
    } catch (_) { return {}; }
}
function avatarFor(name, group) {
    if (!name || !group) return '';
    return loadAvatarMap()[avatarKeyFor(name, group)] || '';
}
function saveAvatarFor(name, group, url) {
    if (!name || !group) return;
    try {
        const m = loadAvatarMap();
        if (url) m[avatarKeyFor(name, group)] = url;
        else delete m[avatarKeyFor(name, group)];
        localStorage.setItem(AVATARS_KEY, JSON.stringify(m));
    } catch (_) { }
}

function saveLocalState() {
    try {
        syncFocusEvents();
        const mm = mentorEnsureState();
        const snapshot = {
            userName: S.userName,
            group: S.group,
            dormId: S.dormId,
            campusId: S.campusId,
            customHome: S.customHome,
            homeTravelMins: S.homeTravelMins,
            role: S.role,
            taskSort: S.taskSort,
            aiScenario: S.aiScenario,
            prepMins: S.prepMins,
            subjectMultipliers: S.subjectMultipliers,
            notifs: S.notifs,
            ev: S.ev.filter(e => e && e.k === 'own'),
            tasks: S.tasks,
            attendance: S.attendance,
            mentor: {
                subject: mm.subject || '',
                checks: mm.checks || {}
            }
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch (_) { }
}

function loadLocalState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const p = JSON.parse(raw);
        if (!p || typeof p !== 'object') return;
        ['userName', 'group', 'dormId', 'campusId', 'customHome', 'role', 'taskSort', 'aiScenario'].forEach(k => {
            if (p[k] !== undefined) S[k] = p[k];
        });
        if (p.homeTravelMins !== undefined && p.homeTravelMins !== null && p.homeTravelMins !== '') {
            const hm = Math.round(Number(p.homeTravelMins));
            S.homeTravelMins = Number.isFinite(hm) && hm > 0 ? Math.max(1, Math.min(300, hm)) : null;
        }
        if (p.prepMins !== undefined) S.prepMins = [20, 30, 40, 60].includes(+p.prepMins) ? +p.prepMins : 40;
        if (p.subjectMultipliers && typeof p.subjectMultipliers === 'object') {
            S.subjectMultipliers = { ...S.subjectMultipliers, ...p.subjectMultipliers };
        }
        if (Array.isArray(p.notifs)) {
            S.notifs = p.notifs.filter(n => {
                if (!n || n.id == null) return false;
                const idStr = String(n.id);
                const isNew = idStr.startsWith('ann-') || Number(n.id) > 1e12;
                if (!isNew) return false;
                return !n.expiresAt || n.expiresAt > Date.now();
            });
        }
        if (Array.isArray(p.ev)) {
            S.ev = p.ev.filter(e => e && e.k === 'own');
            S.ev.forEach(e => { if (typeof e.id === 'number' && e.id > nid) nid = e.id; });
        }
        if (Array.isArray(p.tasks)) S.tasks = p.tasks.filter(t => t && t.t && t.dlIso).map(t => ({ ...t, done: !!t.done }));
        if (p.mentor && typeof p.mentor === 'object' && !Array.isArray(p.mentor)) {
            S.mentor = {
                subject: typeof p.mentor.subject === 'string' ? p.mentor.subject : '',
                checks: p.mentor.checks && typeof p.mentor.checks === 'object' && !Array.isArray(p.mentor.checks) ? p.mentor.checks : {},
                search: '',
                loading: false,
                chat: []
            };
        }
        syncFocusEvents();
        if (p.attendance && typeof p.attendance === 'object' && !Array.isArray(p.attendance)) {
            S.attendance = {};
            Object.entries(p.attendance).forEach(([k, v]) => {
                if (v === 'p' || v === 'm') S.attendance[k] = v;
            });
        }
        if (!CAMPUSES.some(c => c.id === S.campusId)) S.campusId = 'bs';
        if (S.dormId !== 'geo' && !DORMS.some(d => d.id === S.dormId)) S.dormId = 'd3';
        S.avatarUrl = avatarFor(S.userName, S.group);
    } catch (_) { }
}

async function fetchProfileAvatar(name, group) {
    if (!name || !group) return;
    try {
        const res = await fetch(`/api/session?full_name=${encodeURIComponent(name)}&group_code=${encodeURIComponent(group)}`);
        if (!res.ok) return;
        const data = await res.json();
        const url = data && data.user ? (data.user.avatar_url || '') : '';
        if (url && !S.avatarUrl && S.userName === name && S.group === group) {
            S.avatarUrl = url;
            saveAvatarFor(name, group, url);
            saveLocalState();
            if (!$('#auth').hidden) renderAuthCard();
            else render();
        }
    } catch (_) { }
}

async function persistSessionToServer() {
    if (!S.userName || !S.group) return;
    try {
        const mm = mentorEnsureState();
        await fetch('/api/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                full_name: S.userName,
                group_code: S.group,
                avatar_url: S.avatarUrl && S.avatarUrl.length < 200000 ? S.avatarUrl : '',
                home_address: S.customHome || '',
                state: {
                    dormId: S.dormId,
                    campusId: S.campusId,
                    homeTravelMins: S.homeTravelMins,
                    role: S.role,
                    taskSort: S.taskSort,
                    subjectMultipliers: S.subjectMultipliers,
                    tasks: S.tasks,
                    customEvents: S.ev.filter(e => e.k === 'own'),
                    attendance: S.attendance,
                    mentor: {
                        subject: mm.subject || '',
                        checks: mm.checks || {}
                    }
                }
            })
        });
    } catch (_) { }
}

const getDorm = () => DORMS.find(d => d.id === S.dormId) || DORMS[0];
const getCampus = () => CAMPUSES.find(c => c.id === S.campusId) || CAMPUSES[0];

function getOriginCoords() {
    if (S.dormId === 'geo' && S.geoCoords) return S.geoCoords;
    if (S.dormId === 'home' && S.customHome) {
        const hit = ADDRESS_POOL.find(x => x.label.toLowerCase() === S.customHome.toLowerCase());
        if (hit) return { lat: hit.lat, lon: hit.lon };
    }
    const d = getDorm();
    return { lat: d.lat, lon: d.lon };
}

async function syncAutoRouteDuration() {
    S.autoRouteMins = null;
}

function getTopTwoRoutes() {
    const camp = getCampus();
    const dorm = getDorm();

    let base;
    if (S.dormId === 'geo' && S.geoMins) {
        base = S.geoMins;
    } else if (S.dormId === 'home') {
        const manual = Math.round(Number(S.homeTravelMins));
        if (Number.isFinite(manual) && manual > 0) {
            base = Math.max(1, Math.min(300, manual));
        } else if (S.customHome) {
            const hit = ADDRESS_POOL.find(x => x.label.toLowerCase() === S.customHome.toLowerCase());
            base = hit ? hit.mins : 36;
        } else {
            const row = TRAVEL_MATRIX[S.dormId] || TRAVEL_MATRIX.d1;
            base = row[S.campusId] || 30;
        }
    } else {
        const row = TRAVEL_MATRIX[S.dormId] || TRAVEL_MATRIX.d1;
        base = row[S.campusId] || 30;
    }

    const altMins = base + 6;
    const nowM = mins(hhmmNow());

    const originTitle = S.dormId === 'home'
        ? (S.customHome || 'Домашний адрес')
        : S.dormId === 'geo'
            ? 'Текущая геолокация'
            : `${dorm.name} · ${dorm.addr}`;

    const originMetroShort = (dorm.metro || 'м. Отправления').split('/')[0].trim();
    const campMetroShort = (camp.metro || 'м. Назначения').split('/')[0].trim();
    const busList = dorm.bus || 'Т22, 86';
    const mainBus = busList.split(',')[0].trim();
    const campLineShort = (camp.line || 'МЦК').split('/')[0].trim();

    if (base <= 12) {
        const halfWalk = Math.max(2, Math.floor(base / 2));
        return [
            {
                id: 0,
                mins: base,
                totalWithBuffer: base + SAFETY_BUFFER,
                tag: 'Оптимальный · Пешком',
                depart: fmt(nowM),
                arr: fmt(nowM + base),
                arrWithBuffer: fmt(nowM + base + SAFETY_BUFFER),
                cost: 'Бесплатно · без пересадок',
                walkTotal: `${base} мин пешком (${Math.round(base * 75)} м)`,
                steps: [{ type: 'walk', text: `${base} мин` }],
                nodes: [
                    { time: fmt(nowM), badge: 'Старт', title: originTitle, sub: 'Выход из здания' },
                    { time: fmt(nowM + halfWalk), badge: 'Пешком', title: 'Переход по кварталу', sub: `${halfWalk} мин пути` },
                    { time: fmt(nowM + base), badge: 'Финиш', title: camp.name, sub: camp.addr }
                ],
                legs: [
                    {
                        kind: 'walk',
                        icon: '🚶',
                        title: `Пешком от точки старта · ${base} мин`,
                        desc: `От «${originTitle}» до корпуса «${camp.name}» (${camp.addr}).`
                    },
                    {
                        kind: 'finish',
                        icon: '🏛',
                        title: `Прибытие к корпусу в ${fmt(nowM + base)}`,
                        desc: `С учётом запаса ${SAFETY_BUFFER} мин на вход и проход — к ${fmt(nowM + base + SAFETY_BUFFER)}.`
                    }
                ]
            },
            {
                id: 1,
                mins: base + 3,
                totalWithBuffer: base + 3 + SAFETY_BUFFER,
                tag: 'Наземный транспорт',
                depart: fmt(nowM),
                arr: fmt(nowM + base + 3),
                arrWithBuffer: fmt(nowM + base + 3 + SAFETY_BUFFER),
                cost: '67 ₽ по «Тройке» · 1 пересадка',
                walkTotal: '4 мин пешком',
                steps: [
                    { type: 'walk', text: '2 мин' },
                    { type: 'bus', badge: mainBus },
                    { type: 'walk', text: '2 мин' }
                ],
                nodes: [
                    { time: fmt(nowM), badge: '2 мин', title: 'Остановка рядом', sub: originTitle },
                    { time: fmt(nowM + 2), badge: `№ ${mainBus}`, title: `Автобус ${busList}`, sub: `До «${camp.name}»` },
                    { time: fmt(nowM + base + 3), badge: 'Финиш', title: camp.name, sub: `Прибытие в ${fmt(nowM + base + 3)}` }
                ],
                legs: [
                    {
                        kind: 'walk',
                        icon: '🚶',
                        title: 'Пешком до остановки · 2 мин',
                        desc: `Выход от «${originTitle}» на ближайшую остановку.`
                    },
                    {
                        kind: 'bus',
                        icon: '🚌',
                        title: `Автобус ${busList} · ${Math.max(3, base - 1)} мин`,
                        desc: `Проезд в сторону «${camp.name}» (${camp.addr}).`
                    },
                    {
                        kind: 'finish',
                        icon: '🏛',
                        title: `Пешком до корпуса · 2 мин (в ${fmt(nowM + base + 3)})`,
                        desc: `Вход в корпус «${camp.name}».`
                    }
                ]
            }
        ];
    }

    const walk1 = 6;
    const walk2 = 7;
    const metroRide = Math.max(5, base - walk1 - walk2);

    const altWalk1 = 4;
    const altWalk2 = 2;
    const altWalk3 = 3;
    const busRide = Math.max(4, Math.round((altMins - altWalk1 - altWalk2 - altWalk3) * 0.45));
    const metroAltRide = Math.max(4, altMins - altWalk1 - altWalk2 - altWalk3 - busRide);

    return [
        {
            id: 0,
            mins: base,
            totalWithBuffer: base + SAFETY_BUFFER,
            tag: 'Самый быстрый',
            depart: fmt(nowM),
            arr: fmt(nowM + base),
            arrWithBuffer: fmt(nowM + base + SAFETY_BUFFER),
            cost: '67 ₽ по «Тройке» · 0 пересадок',
            walkTotal: `${walk1 + walk2} мин пешком`,
            steps: [
                { type: 'walk', text: `${walk1} мин` },
                { type: 'metro', badge: campMetroShort.replace('м. ', '') },
                { type: 'walk', text: `${walk2} мин` }
            ],
            nodes: [
                { time: fmt(nowM), badge: `${walk1} мин`, title: originMetroShort, sub: 'Подход к метро' },
                { time: fmt(nowM + walk1), badge: 'Метро', title: campMetroShort, sub: `${metroRide} мин в пути` },
                { time: fmt(nowM + walk1 + metroRide), badge: `${walk2} мин`, title: camp.name, sub: `Прибытие в ${fmt(nowM + base)}` }
            ],
            legs: [
                {
                    kind: 'walk',
                    icon: '🚶',
                    title: `Пешком до ${originMetroShort} · ${walk1} мин`,
                    desc: `От: ${originTitle}.`
                },
                {
                    kind: 'metro',
                    icon: '🚇',
                    title: `Поездка до ${campMetroShort} · ${metroRide} мин`,
                    desc: `Линии: ${dorm.line} → ${camp.line}.`
                },
                {
                    kind: 'finish',
                    icon: '🏛',
                    title: `Пешком до корпуса «${camp.name}» · ${walk2} мин`,
                    desc: `Адрес: ${camp.addr}. Чистое время в пути ${base} мин (прибытие в ${fmt(nowM + base)}), с запасом ${SAFETY_BUFFER} мин — ${base + SAFETY_BUFFER} мин.`
                }
            ]
        },
        {
            id: 1,
            mins: altMins,
            totalWithBuffer: altMins + SAFETY_BUFFER,
            tag: 'Меньше пешком',
            depart: fmt(nowM),
            arr: fmt(nowM + altMins),
            arrWithBuffer: fmt(nowM + altMins + SAFETY_BUFFER),
            cost: '90 ₽ («90 минут») · 1 пересадка',
            walkTotal: `${altWalk1 + altWalk2 + altWalk3} мин пешком`,
            steps: [
                { type: 'walk', text: `${altWalk1} мин` },
                { type: 'bus', badge: mainBus },
                { type: 'walk', text: `${altWalk2} мин` },
                { type: 'metro', badge: campLineShort },
                { type: 'walk', text: `${altWalk3} мин` }
            ],
            nodes: [
                { time: fmt(nowM), badge: `${altWalk1} мин`, title: 'Остановка', sub: dorm.name },
                { time: fmt(nowM + altWalk1), badge: `№ ${mainBus}`, title: `Автобус ${mainBus}`, sub: `${busRide} мин до узла` },
                { time: fmt(nowM + altWalk1 + busRide + altWalk2), badge: campLineShort, title: campMetroShort, sub: `${metroAltRide} мин на линии` },
                { time: fmt(nowM + altMins), badge: 'Финиш', title: camp.name, sub: `Прибытие в ${fmt(nowM + altMins)}` }
            ],
            legs: [
                {
                    kind: 'walk',
                    icon: '🚶',
                    title: `Пешком до остановки · ${altWalk1} мин`,
                    desc: `От «${originTitle}» к остановке маршрута ${busList}.`
                },
                {
                    kind: 'bus',
                    icon: '🚌',
                    title: `Автобус ${busList} · ${busRide} мин`,
                    desc: `До пересадочного узла (${campLineShort}), далее переход ${altWalk2} мин.`
                },
                {
                    kind: 'metro',
                    icon: '🚇',
                    title: `Линия ${campLineShort} до ${campMetroShort} · ${metroAltRide} мин`,
                    desc: `Поездка до станции у корпуса.`
                },
                {
                    kind: 'finish',
                    icon: '🏛',
                    title: `Пешком до корпуса «${camp.name}» · ${altWalk3} мин`,
                    desc: `До ${camp.addr}. Прибытие в ${fmt(nowM + altMins)}, с запасом ${SAFETY_BUFFER} мин — ${altMins + SAFETY_BUFFER} мин.`
                }
            ]
        }
    ];
}

function baseTravelMins() {
    const routes = getTopTwoRoutes();
    const idx = S.selectedRouteIdx >= 0 ? S.selectedRouteIdx : 0;
    const chosen = routes[idx] || routes[0];
    return chosen.mins;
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
            widgetUrl: `https://yandex.ru/map-widget/v1/?rtext=${fromEnc}~${toEnc}&rtt=mt&z=12`,
            external: `https://yandex.ru/maps/?rtext=${fromEnc}~${toEnc}&rtt=mt`
        };
    }
    const orig = getOriginCoords();
    return {
        widgetUrl: `https://yandex.ru/map-widget/v1/?rtext=${orig.lat},${orig.lon}~${camp.lat},${camp.lon}&rtt=mt&z=12`,
        external: `https://yandex.ru/maps/?rtext=${orig.lat},${orig.lon}~${camp.lat},${camp.lon}&rtt=mt`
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
    const pool = S.knownTeachers || [];
    if (!q) return pool.slice(0, 10);
    return pool.filter(t => t.full.toLowerCase().includes(q) || t.short.toLowerCase().includes(q)).slice(0, 10);
}

function uniEventsForIso(iso) {
    return (S.uniEvents || [])
        .filter(u => u && u.dateIso === iso)
        .map((u, idx) => ({
            id: `uni-${u.id || idx}`,
            d: 0,
            s: '',
            e: '',
            t: u.title || 'Мероприятие',
            r: u.source || 'Мосполитех',
            k: 'uni',
            st: '',
            rep: '',
            w: 0,
            dateIso: iso,
            ty: 'Внеучебное мероприятие',
            desc: u.text || '',
            url: u.url || '',
            img: u.image || ''
        }));
}

async function loadUniEvents() {
    try {
        const res = await fetch('/api/events');
        if (!res.ok) return;
        const data = await res.json();
        const list = Array.isArray(data.events) ? data.events : [];
        S.uniEvents = list;
        S.uniLoaded = true;
        if (S.userName && S.group) render();
    } catch (_) {
        S.uniLoaded = true;
    }
}

function eventsForDate(monthIdx, dayNum, mode = S.calMode) {
    const iso = formatDateIso(monthIdx, dayNum);
    const wd = weekdayForDate(monthIdx, dayNum);
    const uni = mode === 'teacher' ? [] : uniEventsForIso(iso).map(x => ({ ...x, d: wd }));

    if (mode === 'uni') return sorted(uni);

    const remoteMap = mode === 'session'
        ? S.remoteSessionDays
        : mode === 'teacher'
            ? S.remoteTeacherDays
            : S.remoteStudyDays;

    if (remoteMap && Array.isArray(remoteMap[iso])) {
        const mapped = remoteMap[iso].map((item, idx) => ({
            ...remoteItemToEvent(item, iso, idx),
            id: `rem-${mode}-${iso}-${idx}`,
            d: wd
        }));
        const customOwn = mode === 'teacher' ? [] : S.ev.filter(x => x.k === 'own' && x.dateIso === iso);
        return sorted([...mapped, ...customOwn, ...uni]);
    }

    if (mode === 'teacher') {
        const needle = (S.selectedTeacher || S.teacherInput || '').trim().toLowerCase();
        if (!needle) return [];
        const shortNeedle = shortenFioClient(needle).toLowerCase();
        return sorted(S.ev.filter(x => x.d === wd && x.k === 'pair' && (x.t.toLowerCase().includes(needle) || x.t.toLowerCase().includes(shortNeedle))));
    }
    if (mode === 'session') {
        const baseSess = S.sessionEv.filter(x => x.d === wd);
        const customSess = S.ev.filter(x => x.k === 'own' && x.dateIso === iso);
        return sorted([...baseSess, ...customSess, ...uni]);
    }
    const wBucket = weekBucketForDate(monthIdx, dayNum);
    if (Object.keys(S.remoteStudyDays || {}).length) {
        return sorted([...S.ev.filter(x => x.k === 'own' && x.dateIso === iso), ...uni]);
    }
    return sorted([...S.ev.filter(x => x.d === wd && x.w === wBucket), ...uni]);
}

function getGroupSuggestionsState() {
    const q = S.groupSearch.trim().toLowerCase();
    const exactGroup = q
        ? S.allGroups.find(g => g.toLowerCase() === q)
        : '';
    const suggestions = exactGroup
        ? [exactGroup]
        : (q ? S.allGroups.filter(g => g.toLowerCase().includes(q)) : S.allGroups).slice(0, 5);
    const hasInvalidInput = q.length >= 3 && !exactGroup && !suggestions.length;
    const errorText = S.regError || (hasInvalidInput ? 'Такой группы нет в базе. Проверьте номер или выберите вариант из списка.' : '');
    return { q, exactGroup, suggestions, hasInvalidInput, errorText };
}

function updateGroupSuggestionsDom() {
    const input = $('#reg-group-input');
    const box = input?.closest('.addr-box');
    const errBox = $('#reg-error');
    if (!input || !box) return;

    const { q, exactGroup, suggestions, hasInvalidInput, errorText } = getGroupSuggestionsState();
    input.classList.toggle('is-invalid', hasInvalidInput);

    let listEl = box.querySelector('.auth-suggest-list');
    const showSugg = !S.regSuggestHidden && !!q && suggestions.length > 0;
    if (showSugg) {
        if (!listEl) {
            listEl = document.createElement('div');
            listEl.className = 'suggest-list auth-suggest-list';
            box.appendChild(listEl);
        }
        listEl.innerHTML = suggestions.map(g => `
            <button type="button" class="suggest-item ${exactGroup === g ? 'on' : ''}" data-a="pick-reg-group" data-v="${esc(g)}">
                <span><b>${esc(g)}</b></span>
                <small>${exactGroup === g ? 'Точное совпадение' : 'Выбрать группу'}</small>
            </button>
        `).join('');
    } else if (listEl) {
        listEl.remove();
    }

    const hintEl = box.parentElement?.querySelector('.auth-hint');
    if (!q && !S.allGroups.length) {
        if (!hintEl && errBox) {
            const h = document.createElement('span');
            h.className = 'auth-hint';
            h.textContent = 'Загружаем список групп...';
            box.parentElement.insertBefore(h, errBox);
        }
    } else if (hintEl) {
        hintEl.remove();
    }

    if (errBox) errBox.textContent = errorText;
}

async function fetchGroupsCatalog(q = '') {
    try {
        const res = await fetch(`/api/groups${q ? `?q=${encodeURIComponent(q)}` : ''}`);
        if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.groups)) S.allGroups = data.groups;
            const authBox = $('#auth');
            if (authBox && !authBox.hidden) {
                if ($('#reg-group-input')) {
                    updateGroupSuggestionsDom();
                } else {
                    renderAuthCard();
                }
            }
        }
    } catch (_) { }
}

let ctTeacherPolls = 0;

async function fetchTeachersCatalog(q = '') {
    try {
        const res = await fetch(`/api/teachers?q=${encodeURIComponent(q)}`);
        if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.teachers) && data.teachers.length) {
                const byName = new Map(S.knownTeachers.map(t => [t.full, t]));
                data.teachers.forEach(t => { if (t && t.full) byName.set(t.full, t); });
                S.knownTeachers = [...byName.values()].sort((a, b) => String(a.short).localeCompare(String(b.short), 'ru'));
                if (S.tab === 'cal' && S.calMode === 'teacher' && document.activeElement?.id !== 'teacher-input') render();
            }
            if (data.loading && ctTeacherPolls < 20) {
                ctTeacherPolls += 1;
                setTimeout(() => fetchTeachersCatalog(q), 5000);
            }
        }
    } catch (_) { }
}

async function loadBaseSchedule(group) {
    const grp = String(group || S.group || '').trim().replace(/\s+/g, '').toUpperCase();
    if (!grp) return;
    try {
        const res = await fetch(`/schedule?group=${encodeURIComponent(grp)}&mode=study&date=${encodeURIComponent(TODAY_ISO)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.days && typeof data.days === 'object') {
            S.baseStudyDays = { ...data.days };
            render();
        }
    } catch (_) { }
}

let ctTeacherSchedTimer = 0;
let ctTeacherInputTimer = 0;
let ctTeacherSchedPolls = 0;
let ctTeacherSchedKey = '';

async function loadSchedule(group, mode = S.calMode, startDateStr = '', teacherOverride = '') {
    const grp = String(group || S.group || '').trim().replace(/\s+/g, '').toUpperCase();
    const tQuery = (teacherOverride || S.selectedTeacher || S.teacherInput || '').trim();
    if (mode !== 'teacher' && !grp) return;
    if (mode === 'uni') return;
    if (mode === 'teacher' && !tQuery) return;

    const dateParam = startDateStr || formatDateIso(S.monthIdx, S.selectedDayNum);
    const teacherParam = mode === 'teacher' ? `&teacher=${encodeURIComponent(tQuery)}` : '';
    S.schedSeq = S.schedSeq && typeof S.schedSeq === 'object' ? S.schedSeq : {};
    const reqId = (S.schedSeq[mode] || 0) + 1;
    S.schedSeq[mode] = reqId;
    if (mode === 'teacher') {
        const keyNow = `${grp}|${tQuery.toLowerCase()}`;
        if (ctTeacherSchedKey !== keyNow) {
            clearTimeout(ctTeacherSchedTimer);
            ctTeacherSchedPolls = 0;
            ctTeacherSchedKey = keyNow;
        }
    }
    S.scheduleLoading = S.scheduleLoading || {};
    S.scheduleErrors = S.scheduleErrors || {};
    if (mode !== 'session') S.scheduleLoading[mode] = true;

    try {
        const url = `/schedule?group=${encodeURIComponent(grp)}&mode=${encodeURIComponent(mode)}&date=${encodeURIComponent(dateParam)}${teacherParam}`;
        const response = await fetch(url);
        const data = await response.json().catch(() => null);
        if (!response.ok) {
            throw new Error((data && data.error) || 'Не удалось загрузить расписание. Попробуйте позже.');
        }
        if (reqId !== S.schedSeq[mode] || !data) return;
        const groupChanged = mode === 'study' && grp !== S.group;

        if (Array.isArray(data.teachers) && data.teachers.length) {
            const byName = new Map(S.knownTeachers.map(t => [t.full, t]));
            data.teachers.forEach(t => { if (t && t.full) byName.set(t.full, t); });
            S.knownTeachers = [...byName.values()].sort((a, b) => String(a.short).localeCompare(String(b.short), 'ru'));
        }
        if (data && data.days && typeof data.days === 'object') {
            if (groupChanged) {
                S.remoteStudyDays = {};
                S.remoteSessionDays = {};
                S.remoteTeacherDays = {};
            }
            if (mode === 'session') S.remoteSessionDays = { ...data.days };
            else if (mode === 'teacher') S.remoteTeacherDays = { ...data.days };
            else S.remoteStudyDays = { ...data.days };
            S.scheduleMeta = S.scheduleMeta || {};
            S.scheduleMeta[mode] = {
                from: data.from || dateParam,
                to: data.to || dateParam,
                group: data.group || grp
            };
        }
        S.scheduleLoading[mode] = !!data.loading;
        S.scheduleErrors[mode] = data.error ? String(data.error) : '';
        if (mode === 'session') S.sessionLoading = false;
        if (mode === 'study') {
            S.ev = S.ev.filter(e => e.k === 'own');
            if (groupChanged) loadBaseSchedule(grp);
        }
        if (mode === 'teacher' && data.loading && !data.error && ctTeacherSchedPolls < 20) {
            ctTeacherSchedPolls += 1;
            clearTimeout(ctTeacherSchedTimer);
            ctTeacherSchedTimer = setTimeout(() => {
                if (S.calMode === 'teacher' && (S.selectedTeacher || S.teacherInput || '').trim() === tQuery) {
                    loadSchedule(S.group, 'teacher', dateParam, tQuery);
                }
            }, 5000);
        }
        if (grp && mode !== 'teacher') S.group = grp;
        const keepTeacherFocus = document.activeElement && document.activeElement.id === 'teacher-input';
        render();
        if (keepTeacherFocus) {
            const ti = document.getElementById('teacher-input');
            if (ti) {
                ti.focus();
                const len = ti.value.length;
                ti.setSelectionRange(len, len);
            }
        }
        return;
    } catch (err) {
        if (reqId !== S.schedSeq[mode]) return;
        S.scheduleLoading[mode] = false;
        const msg = err && err.message ? String(err.message) : '';
        S.scheduleErrors[mode] = msg || 'Не удалось загрузить расписание. Попробуйте позже.';
        if (mode === 'session') S.sessionLoading = false;
    }

    render();
}

async function loadAnnouncements(group) {
    if (!group) return;
    try {
        const res = await fetch(`/api/headman/announcements?group_code=${encodeURIComponent(group)}`);
        if (!res.ok) return;
        const data = await res.json();
        const list = Array.isArray(data.announcements) ? data.announcements : [];
        const mapped = list
            .filter(a => !a.expires_at || Date.parse(a.expires_at) > Date.now())
            .map(a => ({
                id: `ann-${a.id}`,
                kind: 'staff',
                title: `${a.tag || 'От старосты'}: ${a.title || ''}`,
                text: a.body || '',
                time: a.created_at ? `от ${a.created_at}` : '',
                expiresAt: a.expires_at ? Date.parse(a.expires_at) : 0,
                unread: false
            }));
        S.notifs = [...mapped, ...S.notifs.filter(n => !String(n.id).startsWith('ann-'))];
        saveLocalState();
        render();
    } catch (_) { }
}

const TOUR = [
    {
        title: 'Главная и расчёт подъёма',
        text: 'Главная подскажет время пробуждения и выхода: учитываются первая пара, запас на дорогу и время на сборы. После последней пары расписание само переключится на завтрашний день.',
        icon: 'home',
        section: 'Главная'
    },
    {
        title: 'Расписание и дедлайны',
        text: 'Календарь показывает занятия, сессию, преподавателей и мероприятия. Сроки заданий подсвечиваются прямо в календаре и подставляются к занятию по тому же предмету.',
        icon: 'cal',
        section: 'Расписание'
    },
    {
        title: 'Задания и импорт из СДО',
        text: 'Импортируйте сроки из СДО файлом или текстом: задачи создаются автоматически и привязываются к предмету. Ctrl или Alt + клик по карточке выделяет несколько заданий, чтобы сразу удалить или выполнить их.',
        icon: 'tasks',
        section: 'Задания'
    },
    {
        title: 'Маршруты до корпусов',
        text: 'Навигация предлагает два маршрута до нужного корпуса с пересадками и стоимостью. Время пути автоматически используется в расчёте подъёма и выхода.',
        icon: 'nav',
        section: 'Навигация'
    },
    {
        title: 'Профиль и время до вуза',
        text: 'В профиле можно указать домашний адрес и время в пути до вуза в минутах — тогда расчёт утра и маршруты станут точнее. Здесь же достижения, роль старосты и аватар.',
        icon: 'me',
        section: 'Профиль'
    },
    {
        title: 'Настройте всё под себя',
        text: 'Выберите тему, цвет акцента, спокойный или живой фон и компактный вид. Настройки сохраняются и применяются сразу — их всегда можно изменить в профиле.',
        icon: 'me',
        section: 'Персонализация',
        kind: 'personalize'
    }
];

function renderPersonalizationControls() {
    const currentTheme = getCurrentTheme();
    const currentAccent = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || ACCENT_SWATCHES[0];
    const ambient = getAmbientMode();
    const density = getDensityMode();
    return `<div class="pers-controls">
        <span class="pers-label">Тема оформления</span>
        <div class="theme-presets">
            ${THEMES.map(t => `<button type="button" class="theme-preset-btn ${currentTheme === t ? 'on' : ''}" data-a="set-theme" data-v="${t}">${esc(THEME_LABELS[t] || t)}</button>`).join('')}
        </div>
        <span class="pers-label">Цвет акцента</span>
        <div class="swatch-grid">
            ${ACCENT_SWATCHES.map(hex => `<button type="button" class="swatch-circle ${currentAccent.toLowerCase() === hex.toLowerCase() ? 'on' : ''}" style="background:${hex}" data-v="${hex}" data-a="set-accent" aria-label="Акцент ${hex}"></button>`).join('')}
        </div>
        <div class="pers-row">
            <span class="pers-label">Свой оттенок акцента</span>
            <input type="color" value="${esc(currentAccent)}" data-a="set-accent-picker" aria-label="Свой цвет акцента" style="width:42px; height:30px; padding:2px; border-radius:8px; cursor:pointer;">
        </div>
        <div class="pers-grid">
            <div>
                <span class="pers-label">Фон</span>
                <div class="mode-switch pers-mode" role="group" aria-label="Фон">
                    <button type="button" class="mode-btn ${ambient === 'live' ? 'on' : ''}" data-a="set-ambient" data-v="live">Живой</button>
                    <button type="button" class="mode-btn ${ambient === 'calm' ? 'on' : ''}" data-a="set-ambient" data-v="calm">Спокойный</button>
                </div>
            </div>
            <div>
                <span class="pers-label">Плотность</span>
                <div class="mode-switch pers-mode" role="group" aria-label="Плотность интерфейса">
                    <button type="button" class="mode-btn ${density === 'comfort' ? 'on' : ''}" data-a="set-density" data-v="comfort">Комфорт</button>
                    <button type="button" class="mode-btn ${density === 'compact' ? 'on' : ''}" data-a="set-density" data-v="compact">Компактно</button>
                </div>
            </div>
        </div>
    </div>`;
}

function syncPersonalizationControls() {
    const theme = getCurrentTheme();
    const accent = (getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || ACCENT_SWATCHES[0]).toLowerCase();
    const ambient = getAmbientMode();
    const density = getDensityMode();
    document.querySelectorAll('.pers-controls').forEach(box => {
        box.querySelectorAll('[data-a="set-theme"]').forEach(btn => btn.classList.toggle('on', btn.dataset.v === theme));
        box.querySelectorAll('[data-a="set-accent"]').forEach(btn => btn.classList.toggle('on', String(btn.dataset.v || '').toLowerCase() === accent));
        box.querySelectorAll('[data-a="set-ambient"]').forEach(btn => btn.classList.toggle('on', btn.dataset.v === ambient));
        box.querySelectorAll('[data-a="set-density"]').forEach(btn => btn.classList.toggle('on', btn.dataset.v === density));
        const picker = box.querySelector('[data-a="set-accent-picker"]');
        if (picker && String(picker.value || '').toLowerCase() !== accent && /^#[0-9a-f]{6}$/i.test(accent)) picker.value = accent;
    });
}

function refreshPersonalizationUi() {
    syncPersonalizationControls();
}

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
          <rect x="38" y="28" width="90" height="28" rx="8" fill="var(--s2)" stroke="var(--ln)"/>
          <text x="83" y="46" text-anchor="middle" fill="var(--tx)" font-family="Onest, sans-serif" font-size="11" font-weight="600">Сборы</text>
          <rect x="134" y="28" width="114" height="28" rx="8" fill="var(--blue-light)"/>
          <text x="191" y="46" text-anchor="middle" fill="var(--blue)" font-family="Onest, sans-serif" font-size="11" font-weight="700">Дорога 32 мин</text>
          <rect x="254" y="28" width="148" height="28" rx="8" fill="var(--rd)"/>
          <text x="328" y="46" text-anchor="middle" fill="#fff" font-family="Onest, sans-serif" font-size="11" font-weight="700">10:40 Программирование</text>
          <rect x="38" y="70" width="364" height="64" rx="14" fill="var(--s2)"/>
          <rect x="52" y="82" width="5" height="40" rx="2.5" fill="var(--rd)"/>
          <text x="70" y="100" fill="var(--tx)" font-family="Onest, sans-serif" font-size="14" font-weight="700">Программирование · Смирнова Е.В.</text>
          <rect x="70" y="108" width="132" height="20" rx="6" fill="var(--rd-light)"/>
          <text x="136" y="122" text-anchor="middle" fill="var(--rd)" font-family="Onest, sans-serif" font-size="10" font-weight="700">Сдать: ЛР №3 · 18:00</text>
        </svg>`;
    }
    if (i === 2) {
        return `<svg viewBox="0 0 440 165" fill="none">
          <rect x="18" y="12" width="404" height="140" rx="20" fill="var(--sf)" stroke="var(--ln)"/>
          <rect x="36" y="26" width="130" height="28" rx="9" fill="var(--rd)"/>
          <text x="101" y="44" text-anchor="middle" fill="#fff" font-family="Onest, sans-serif" font-size="12" font-weight="800">Из СДО</text>
          <text x="180" y="44" fill="var(--mu)" font-family="Onest, sans-serif" font-size="11" font-weight="600">задачи создаются сами</text>
          <rect x="36" y="64" width="368" height="72" rx="12" fill="var(--s2)"/>
          <rect x="52" y="76" width="5" height="48" rx="2.5" fill="var(--rd)"/>
          <text x="70" y="94" fill="var(--tx)" font-family="Onest, sans-serif" font-size="13" font-weight="700">Лабораторная работа №3</text>
          <text x="70" y="112" fill="var(--mu)" font-family="Onest, sans-serif" font-size="11">Офисные приложения · срок в расписании</text>
          <rect x="70" y="119" width="118" height="6" rx="3" fill="var(--ln)"/>
          <rect x="70" y="119" width="86" height="6" rx="3" fill="var(--rd)"/>
          <rect x="316" y="78" width="74" height="22" rx="7" fill="var(--rd-light)"/>
          <text x="353" y="93" text-anchor="middle" fill="var(--rd)" font-family="Onest, sans-serif" font-size="11" font-weight="700">Срочно</text>
        </svg>`;
    }
    if (i === 3) {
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
          <text x="233" y="125" text-anchor="middle" fill="var(--tx)" font-family="Onest, sans-serif" font-size="14" font-weight="800">24 мин · 67 ₽</text>
        </svg>`;
    }
    if (i === 4) {
        return `<svg viewBox="0 0 440 165" fill="none">
          <rect x="18" y="12" width="404" height="140" rx="20" fill="var(--sf)" stroke="var(--ln)"/>
          <circle cx="82" cy="66" r="28" fill="var(--rd-light)"/>
          <circle cx="82" cy="58" r="9" fill="var(--rd)"/>
          <path d="M64 84c3-10 11-14 18-14s15 4 18 14" fill="var(--rd)"/>
          <text x="126" y="56" fill="var(--tx)" font-family="Onest, sans-serif" font-size="16" font-weight="800">Профиль студента</text>
          <text x="126" y="76" fill="var(--mu)" font-family="Onest, sans-serif" font-size="11">Группа 261-333 · 1 курс</text>
          <rect x="36" y="104" width="174" height="32" rx="10" fill="var(--s2)" stroke="var(--ln)"/>
          <text x="123" y="124" text-anchor="middle" fill="var(--tx)" font-family="Onest, sans-serif" font-size="11" font-weight="700">Домашний адрес</text>
          <rect x="222" y="104" width="182" height="32" rx="10" fill="var(--blue-light)"/>
          <text x="313" y="124" text-anchor="middle" fill="var(--blue)" font-family="Onest, sans-serif" font-size="11" font-weight="700">До вуза: 35 мин</text>
        </svg>`;
    }
    return '';
}

function toast(t) {
    const e = $('#toast');
    if (!e) return;
    e.textContent = t;
    e.classList.add('on');
    clearTimeout(toast.h);
    toast.h = setTimeout(() => e.classList.remove('on'), 2800);
}

const sorted = a => a.slice().sort((x, y) => {
    const sx = x.s || '99:99', sy = y.s || '99:99';
    return sx < sy ? -1 : sx > sy ? 1 : 0;
});

function subjectCoeff(task) {
    return S.subjectMultipliers[task.c] || 1.0;
}

const est = k => Number((k.d * 1.5 * subjectCoeff(k)).toFixed(1));

const taskDueDate = k => {
    if (!k || !k.dlIso) return null;
    const d = new Date(`${k.dlIso}T${k.dlTime || '23:59'}`);
    return isNaN(d.getTime()) ? null : d;
};
const dayDiff = d => {
    const a = new Date(); a.setHours(0, 0, 0, 0);
    const b = new Date(d); b.setHours(0, 0, 0, 0);
    return Math.round((b - a) / 86400000);
};
const fmtDateTime = d => `${d.getDate()} ${RU_MONTHS_GEN[d.getMonth()]}, ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
const dlT = k => {
    const d = taskDueDate(k);
    if (!d) return 'без срока';
    const time = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    const diff = dayDiff(d);
    if (diff === 0) return `Сегодня, ${time}`;
    if (diff === 1) return `Завтра, ${time}`;
    if (diff === -1) return `Вчера, ${time}`;
    return `${d.getDate()} ${RU_MONTHS_GEN[d.getMonth()]}, ${time}`;
};

function prio(k) {
    const due = taskDueDate(k);
    const estH = est(k);
    if (!due) return { r: 0, lbl: 'Без срока', start: 'укажите срок' };
    const hoursLeft = Math.max(1, (due.getTime() - Date.now()) / 3600000);
    const r = estH / hoursLeft;
    const startAt = new Date(due.getTime() - estH * 120 * 60000);
    return {
        r,
        lbl: r >= .15 ? 'Срочно' : r >= .04 ? 'Скоро' : 'В планах',
        start: startAt.getTime() <= Date.now() ? 'уже пора начинать' : fmtDateTime(startAt)
    };
}

function ranked() {
    const list = S.tasks.filter(k => !k.done);
    if (S.taskSort === 'deadline') {
        return list.sort((a, b) => {
            const da = taskDueDate(a), db = taskDueDate(b);
            return (da ? da.getTime() : Infinity) - (db ? db.getTime() : Infinity);
        });
    }
    if (S.taskSort === 'diff') return list.sort((a, b) => b.d - a.d);
    if (S.taskSort === 'hours') return list.sort((a, b) => est(b) - est(a));
    return list.sort((a, b) => prio(b).r - prio(a).r);
}

const pairs = (d, w = 0) => sorted(S.ev.filter(x => x.d === d && x.w === w && x.k === 'pair' && x.st !== 'x'));

function remoteItemToEvent(item, iso, idx) {
    const parts = String(item.time || '09:00-10:30').split('-');
    return {
        id: `rem-${iso}-${idx}`,
        d: 0,
        s: (parts[0] || '09:00').trim(),
        e: (parts[1] || '10:30').trim(),
        t: item.subject || 'Занятие',
        r: Array.isArray(item.audience) && item.audience.length ? `ауд. ${item.audience.join(', ')}` : '',
        k: 'pair',
        st: '',
        rep: '',
        w: 0,
        dateIso: iso,
        ty: item.type || '',
        teachers: Array.isArray(item.teachers) ? item.teachers : [],
        link: typeof item.link === 'string' ? item.link.trim() : '',
        location: typeof item.location === 'string' ? item.location.trim() : ''
    };
}

function dayPairsForIso(iso) {
    const list = (S.baseStudyDays && S.baseStudyDays[iso]) || (S.remoteStudyDays && S.remoteStudyDays[iso]);
    if (!Array.isArray(list)) return [];
    return sorted(list.map((item, idx) => remoteItemToEvent(item, iso, idx)));
}

function isAiFocusEvent(x) {
    return !!(x && x.k === 'own' && (x.src === 'ai-focus' || x.r === AI_FOCUS_SOURCE));
}

function syncFocusEvents() {
    if (!Array.isArray(S.ev) || !S.ev.length) return;
    S.ev = S.ev.filter(x => {
        if (!isAiFocusEvent(x)) return true;
        let task = x.taskId != null ? S.tasks.find(t => String(t.id) === String(x.taskId)) : null;
        if (!task) {
            const m = String(x.t || '').match(/^Фокус:\s*(.+)$/);
            if (m) task = S.tasks.find(t => String(t.t || '').trim() === m[1].trim());
        }
        if (!task) return false;
        const iso = String(x.dateIso || '');
        if (!iso) return false;
        if (task.dlIso && iso > String(task.dlIso)) return false;
        x.taskId = task.id;
        x.src = 'ai-focus';
        x.r = '';
        x.t = `Фокус: ${task.t}`;
        return true;
    });
}

function nextLessonInfo() {
    const now = new Date();
    const nowAbs = now.getHours() * 60 + now.getMinutes();
    for (let off = 0; off < 10; off++) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + off);
        for (const p of dayPairsForIso(isoOfDate(d))) {
            const startAbs = off * 1440 + mins(p.s);
            if (startAbs > nowAbs) return { p, gap: startAbs - nowAbs, dayOffset: off };
        }
    }
    return null;
}

const isNotifExpired = n => !!(n && n.expiresAt && n.expiresAt <= Date.now());
const notifTimeLabel = n => {
    if (n && n.expiresAt) return `Временно · до ${fmtDateTime(new Date(n.expiresAt))}`;
    return (n && n.time) || '';
};

const headmanControl = () => `
  <label class="sw"><input type="checkbox" data-a="mod" class="mod2"><span>Режим старосты</span></label>
  ${S.role === 'm' ? `<button type="button" class="ghost" data-a="open-headman" style="justify-self:start; margin-top:4px;">Открыть панель старосты</button>` : ''}
`;

function typeLabel(ty) {
    const t = String(ty || '').trim();
    const low = t.toLowerCase();
    if (/exam|экзам/.test(low)) return 'Экзамен';
    if (/test|зач[её]т/.test(low)) return 'Зачёт';
    if (/lab|лаб/.test(low)) return 'Лабораторная работа';
    if (/lect|лекц/.test(low)) return 'Лекция';
    if (/pract|практ|семин/.test(low)) return 'Практика';
    if (/курс/.test(low)) return 'Курсовая работа';
    return t;
}
const isExamEvent = x => /exam|test|экзам|зач[её]т/i.test(`${x.ty || ''} ${x.t || ''}`);
const isLabEvent = x => /лаб/i.test(`${x.ty || ''} ${x.t || ''}`);
const evCat = x => (x.k === 'own' || x.k === 'uni')
    ? 'cat-event'
    : isExamEvent(x)
        ? 'cat-exam'
        : isLabEvent(x)
            ? 'cat-lab'
            : 'cat-class';

function pairLinkInfo(x) {
    const raw = x && x.k === 'pair' && typeof x.link === 'string' ? x.link.trim() : '';
    if (!/^https?:\/\//i.test(raw)) return null;
    const blob = `${x.location || ''} ${x.r || ''} ${x.t || ''}`.toLowerCase();
    const online = /webinar|вебинар|сдо|lms|online|онлайн|дистант|zoom|teams|mts-link|telemost|mirapolis|pruffme/.test(blob);
    return { url: raw, online };
}

function tasksForEvent(x, iso) {
    const date = iso || (x && x.dateIso) || '';
    if (!date || !x || x.k !== 'pair') return [];
    const due = S.tasks.filter(k => k && !k.done && k.dlIso === date && taskDueDate(k));
    if (!due.length) return [];
    const subj = String(x.t || '').split(' · ')[0].trim().toLowerCase();
    if (!subj) return [];
    return due.filter(k => {
        const c = String(k.c || '').trim().toLowerCase();
        if (!c || c === 'без предмета') return false;
        return c === subj || subj.includes(c) || c.includes(subj);
    });
}

function unlinkedDeadlinesForIso(iso, events) {
    const due = S.tasks.filter(k => k && !k.done && k.dlIso === iso && taskDueDate(k));
    if (!due.length) return [];
    const attached = new Set();
    (events || []).forEach(x => tasksForEvent(x, iso).forEach(k => attached.add(String(k.id))));
    return due.filter(k => !attached.has(String(k.id)));
}

function deadlineEventHtml(k) {
    const subj = String(k.c || 'Без предмета');
    const time = k.dlTime || '23:59';
    return `<li class="ev cat-deadline dl-standalone">
      <div class="t">${esc(time)}<br><small>срок</small></div>
      <div class="b">
        <b>${esc(k.t)}</b>
        <div class="ev-meta"><span class="mu">${esc(subj)}</span><em class="bd cat-deadline">Сдать</em></div>
      </div>
    </li>`;
}

const evH = (x, hl) => {
    if (x.k === 'uni') {
        return `<li class="ev uni cat-event">
          <div class="b">
            <div class="ev-uni-head"><b>${esc(x.t)}</b><em class="bd cat-event">Внеучебное мероприятие</em></div>
            <div class="ev-uni-text">${esc(x.desc || 'Мероприятие Московского Политеха')}</div>
            <div class="ev-uni-foot">
              <span class="mu">${esc(x.r || 'Мосполитех')}</span>
              ${x.url ? `<a class="link" href="${esc(x.url)}" target="_blank" rel="noopener">Подробнее ↗</a>` : ''}
            </div>
          </div>
        </li>`;
    }
    const cat = evCat(x);
    const focus = isAiFocusEvent(x);
    const typeText = x.ty ? typeLabel(x.ty) : '';
    const dlTasks = x.k === 'pair' ? tasksForEvent(x, x.dateIso) : [];
    const dlHtml = dlTasks.length ? `<div class="ev-deadlines">${dlTasks.map(k => `<span class="ev-deadline"><em>Сдать</em>${esc(k.t)}</span>`).join('')}</div>` : '';
    const linkInfo = pairLinkInfo(x);
    const linkHtml = linkInfo
        ? `<a class="ev-link" href="${esc(linkInfo.url)}" target="_blank" rel="noopener" title="${linkInfo.online ? 'Открыть онлайн-пару' : 'Открыть ссылку'}">${linkInfo.online ? 'Онлайн' : 'Ссылка'} ↗</a>`
        : '';
    return `<li class="ev ${cat} ${esc(x.k)} ${esc(x.st)} ${hl ? 'hl' : ''}"><div class="t">${esc(x.s)}<br><small>${esc(x.e)}</small></div><div class="b"><div class="ev-head"><b>${esc(x.t)}</b>${linkHtml}</div><div class="ev-meta">${x.r && !focus ? `<span class="mu">${esc(x.r)}</span>` : ''}${typeText ? `<em class="bd ev-bd ${cat}">${esc(typeText)}</em>` : ''}${x.k !== 'pair' ? `<em class="bd cat-event">${focus ? 'Фокус по заданию' : 'Личное событие'}</em>` : ''}${x.st === 'm' ? '<em class="bd w">перенесено</em>' : ''}${x.st === 'x' ? '<em class="bd w">отменено</em>' : ''}</div>${dlHtml}${S.role === 'm' && x.k === 'pair' && x.st !== 'x' ? `<div class="chips ev-actions"><button class="ghost" data-a="mv" data-v="${x.id}">+1 час</button><button class="ghost" data-a="cx" data-v="${x.id}">Отменить</button></div>` : ''}</div></li>`;
};

function wakeInfo() {
    const tmr = new Date();
    tmr.setDate(tmr.getDate() + 1);
    const p = dayPairsForIso(isoOfDate(tmr))[0];
    if (!p) return null;
    const baseWay = baseTravelMins();
    const minsWay = travelMins();
    const res = S.off ? 20 : 10;
    const prep = [20, 30, 40, 60].includes(+S.prepMins) ? +S.prepMins : 40;
    const rawDep = mins(p.s) - minsWay - res;
    const dep = floor5(rawDep);
    const up = floor5(dep - prep);
    return { p, baseWay, minsWay, res, dep, up, prep };
}

function workloadHours() {
    const now = new Date();
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
        const iso = isoOfDate(d);
        let hrs = dayPairsForIso(iso).length * 1.5;
        S.tasks.forEach(k => { if (!k.done && k.dlIso === iso) hrs += Math.min(4, est(k) / 2); });
        return Math.round(hrs * 10) / 10;
    });
}

function freeSlotSuggestion(taskOverride = null) {
    const now = new Date();
    const hasFutureDue = k => {
        const due = taskDueDate(k);
        return !!(due && due.getTime() > now.getTime());
    };
    let top = taskOverride && hasFutureDue(taskOverride) ? taskOverride : null;
    if (!top && !taskOverride) {
        top = S.tasks.filter(k => k && !k.done && hasFutureDue(k))
            .sort((a, b) => prio(b).r - prio(a).r)[0] || null;
    }
    if (!top) return null;
    const due = taskDueDate(top);
    const dueIso = String(top.dlIso || '');
    const dueMin = due.getHours() * 60 + due.getMinutes();
    const needMin = Math.max(60, Math.min(240, Math.round(est(top) * 60)));
    const slotLen = Math.min(120, needMin);
    for (let off = 0; off < 5; off++) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + off);
        const iso = isoOfDate(d);
        if (dueIso && iso > dueIso) break;
        const busy = sorted(dayPairsForIso(iso))
            .map(p => [mins(p.s), mins(p.e)])
            .filter(b => b[1] > b[0])
            .sort((a, b) => a[0] - b[0]);
        let cursor = off === 0
            ? Math.max(9 * 60, Math.ceil((now.getHours() * 60 + now.getMinutes() + 15) / 30) * 30)
            : 10 * 60;
        const dayEnd = 22 * 60;
        const windows = [];
        busy.forEach(([bs, be]) => {
            if (bs > cursor) windows.push([cursor, Math.min(bs, dayEnd)]);
            cursor = Math.max(cursor, be);
        });
        if (cursor < dayEnd) windows.push([cursor, dayEnd]);
        for (const [ws, we] of windows) {
            const start = Math.ceil(ws / 15) * 15;
            let limit = Math.min(we, dayEnd);
            if (dueIso && iso === dueIso) limit = Math.min(limit, dueMin);
            const end = Math.min(limit, start + slotLen);
            if (end - start >= 60) {
                const label = off === 0 ? 'Сегодня' : off === 1 ? 'Завтра' : DAYS_SHORT[(d.getDay() + 6) % 7];
                return { top, iso, label, start: fmt(start), end: fmt(end), needMin, slotLen };
            }
        }
    }
    return null;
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
    const totalEst = Number(S.tasks.reduce((acc, k) => acc + est(k), 0).toFixed(1));
    const withFb = S.tasks.filter(k => k.lastFeedback).length;
    const overdue = S.tasks.filter(k => { const d = taskDueDate(k); return d && d.getTime() < Date.now(); }).length;
    const loadPct = Math.min(100, Math.round((totalEst / 20) * 100));
    const fbPct = S.tasks.length ? Math.round((withFb / S.tasks.length) * 100) : 0;
    const controlPct = S.tasks.length ? Math.max(0, 100 - Math.round((overdue / S.tasks.length) * 100)) : 100;

    const ring = (pct, color, valueText, title, desc) => {
        const c = 2 * Math.PI * 30;
        const dash = Math.round((pct / 100) * c);
        return `<div class="stat-tile">
          <div class="stat-ring">
            <svg viewBox="0 0 76 76" width="76" height="76">
              <circle class="ring-track" cx="38" cy="38" r="30" fill="none" stroke="var(--ln)" stroke-width="7"/>
              <circle class="ring-value" cx="38" cy="38" r="30" fill="none" style="--ring-color:${color}" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${dash} ${c.toFixed(1)}" transform="rotate(-90 38 38)"/>
            </svg>
            <span>${esc(valueText)}</span>
          </div>
          <div class="stat-copy">
            <b>${esc(title)}</b>
            <p class="mu">${esc(desc)}</p>
          </div>
        </div>`;
    };

    return `<div class="growth-panel">
      <div class="growth-header">
        <h2>Твой прогресс</h2>
        <span class="mu">Только реальные данные по заданиям</span>
      </div>
      <div class="growth-grid-2x2">
        ${ring(loadPct, 'var(--acc)', `${totalEst} ч`, 'Объём заданий', `Расчётная трудоёмкость ${S.tasks.length} ${pl(S.tasks.length, ['задание', 'задания', 'заданий'])} с учётом сложности и коэффициентов предметов.`)}
        ${ring(fbPct, '#9164C9', `${withFb}/${S.tasks.length}`, 'Калибровка сложности', 'Отметьте «Было легче / сложнее» у задач — прогноз часов подстроится под вас.')}
        ${ring(controlPct, '#16A34A', String(overdue), 'Дедлайны под контролем', overdue ? `${overdue} ${pl(overdue, ['задача просрочена', 'задачи просрочены', 'задач просрочено'])} — проверьте список заданий.` : 'Ни одна задача не просрочена — сроки под контролем.')}
        ${ring((REWARDS.length / 8) * 100, '#6C7BFF', `${REWARDS.length}/8`, 'Коллекция наград', 'Достижения за дисциплину, вход и работу с расписанием.')}
      </div>
    </div>`;
}

function buildSmartAiRecommendation() {
    const top = ranked()[0];
    if (!top) {
        return { top: null, p: { lbl: '—', start: '—' }, estHours: 0, coeff: 1, freeDayName: DAYS_SHORT[5], rationale: '' };
    }
    const p = prio(top);
    const coeff = subjectCoeff(top);
    const estHours = est(top);
    let freeDayName = DAYS_SHORT[5];
    let bestLoad = Infinity;
    for (let i = 0; i < 7; i++) {
        const d = new Date();
        d.setDate(d.getDate() + i);
        const load = dayPairsForIso(isoOfDate(d)).length;
        if (load < bestLoad) {
            bestLoad = load;
            freeDayName = DAYS_SHORT[(d.getDay() + 6) % 7];
        }
    }

    let rationale = `Срок сдачи ${dlT(top).toLowerCase()}, трудоёмкость ~${estHours} ч (коэффициент предмета ${coeff.toFixed(2)}×).`;
    if (top.lastFeedback === 'hard') rationale += ' Оценка повышена после оценки «Сложно».';
    else if (top.lastFeedback === 'easy') rationale += ' Оценка понижена после оценки «Легко».';

    return { top, p, estHours, coeff, freeDayName, rationale };
}

const COMMAND_WEEKDAY_STEMS = [
    ['понедельник', 0, 'понедельник', 'понедельника'],
    ['вторник', 1, 'вторник', 'вторника'],
    ['среду', 2, 'среду', 'среды'],
    ['среды', 2, 'среду', 'среды'],
    ['среда', 2, 'среду', 'среды'],
    ['средой', 2, 'среду', 'среды'],
    ['четверг', 3, 'четверг', 'четверга'],
    ['пятниц', 4, 'пятницу', 'пятницы'],
    ['суббот', 5, 'субботу', 'субботы'],
    ['воскресен', 6, 'воскресенье', 'воскресенья']
];

function parseCommandDate(low, now) {
    const addIso = n => isoOfDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));
    const mk = (iso, label) => ({ iso, label });
    let m = low.match(/(?:^|\s)(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?(?=\s|$|[,.;!?])/);
    if (m) {
        const day = +m[1], mon = +m[2];
        if (day >= 1 && day <= 31 && mon >= 1 && mon <= 12) {
            let y = m[3] ? +m[3] : now.getFullYear();
            if (y < 100) y += 2000;
            const d = new Date(y, mon - 1, day);
            if (!isNaN(d.getTime()) && d.getDate() === day) return mk(isoOfDate(d), '');
        }
    }
    const monthWord = w => {
        w = String(w || '').toLowerCase();
        if (/^январ/.test(w)) return 0;
        if (/^феврал/.test(w)) return 1;
        if (/^март/.test(w)) return 2;
        if (/^апрел/.test(w)) return 3;
        if (/^ма[йя]/.test(w)) return 4;
        if (/^июн/.test(w)) return 5;
        if (/^июл/.test(w)) return 6;
        if (/^август/.test(w)) return 7;
        if (/^сентябр/.test(w)) return 8;
        if (/^октябр/.test(w)) return 9;
        if (/^ноябр/.test(w)) return 10;
        if (/^декабр/.test(w)) return 11;
        return -1;
    };
    m = low.match(/(?:^|\s)(\d{1,2})\s+(январ[а-яё]*|феврал[а-яё]*|март[а-яё]*|апрел[а-яё]*|ма[йя][а-яё]*|июн[а-яё]*|июл[а-яё]*|август[а-яё]*|сентябр[а-яё]*|октябр[а-яё]*|ноябр[а-яё]*|декабр[а-яё]*)/);
    if (m) {
        const day = +m[1], mi = monthWord(m[2]);
        if (mi >= 0 && day >= 1 && day <= 31) {
            let d = new Date(now.getFullYear(), mi, day);
            if (d.getMonth() !== mi) d = new Date(now.getFullYear(), mi + 1, 0);
            if (d.getTime() < new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) d = new Date(now.getFullYear() + 1, mi, day);
            return mk(isoOfDate(d), '');
        }
    }
    m = low.match(/через\s+(\d+)\s*(день|дня|дней|неделю|недели|недель)/);
    if (m) {
        const days = (+m[1]) * (/недел/.test(m[2]) ? 7 : 1);
        return mk(addIso(days || 1), '');
    }
    if (/послезавтра/.test(low)) return mk(addIso(2), 'послезавтра');
    if (/завтра/.test(low)) return mk(addIso(1), 'завтра');
    if (/сегодня/.test(low)) return mk(TODAY_ISO, 'сегодня');
    const wm = low.match(/(понедельник[а-яё]*|вторник[а-яё]*|среду|среды|среда|средой|четверг[а-яё]*|пятниц[а-яё]*|суббот[а-яё]*|воскресен[а-яё]*)/);
    if (wm) {
        const stemRow = COMMAND_WEEKDAY_STEMS.find(r => wm[1].startsWith(r[0])) || COMMAND_WEEKDAY_STEMS[0];
        const cur = (now.getDay() + 6) % 7;
        let diff = (stemRow[1] - cur + 7) % 7;
        const before = low.slice(0, wm.index);
        const isDue = /(?:^|\s)(?:до|к)\s*$/.test(before);
        if (diff === 0 && !isDue) diff = 7;
        return mk(addIso(diff), stemRow[3]);
    }
    return null;
}

function parseCommandTime(low) {
    let m = low.match(/(?:^|[^\d])([01]?\d|2[0-3]):([0-5]\d)(?:[^\d]|$)/);
    if (m) return `${pad2(+m[1])}:${m[2]}`;
    m = low.match(/(?:^|\s)в\s+([01]?\d|2[0-3])\.([0-5]\d)(?=\s|$|[,.;!?])/);
    if (m) return `${pad2(+m[1])}:${m[2]}`;
    m = low.match(/(?:^|\s)в\s+([01]?\d|2[0-3])(?:\s*(?:час(?:а|ов)?|ч))?(?=\s|$|[,.;!?])/);
    if (m) return `${pad2(+m[1])}:00`;
    return '';
}

function extractCommandSubject(q) {
    const m = String(q || '').match(/(?:^|\s)по\s+([^,.;!?]+)/i);
    if (!m) return { raw: '', norm: '' };
    let raw = m[1].trim();
    raw = raw.replace(/(?:^|\s)(?:в|во|на|к|до|с|со|сегодня|завтра|послезавтра|через|понедельник[а-яё]*|вторник[а-яё]*|среду|среды|среда|средой|четверг[а-яё]*|пятниц[а-яё]*|суббот[а-яё]*|воскресен[а-яё]*|очень|несложн[а-яё]*|сложно|сложн[а-яё]*|тяжело|тяжел[а-яё]*|трудно|хард|легко|легк[а-яё]*|просто|изи|средне|срочно|надо|нужно|сдать|сдавать|подготовиться|сделать)(?:\s|$).*$/i, '').trim();
    raw = raw.replace(/[.,:;!?]+$/g, '').trim();
    if (!raw) return { raw: '', norm: '' };
    return { raw, norm: normalizeSubjectName(raw) };
}

function normalizeSubjectName(raw) {
    const s = String(raw || '').trim().replace(/\s+/g, ' ');
    const low = s.toLowerCase().replace(/ё/g, 'е');
    const map = {
        'программирование': 'Программирование', 'программирования': 'Программирование', 'программированию': 'Программирование',
        'математика': 'Математика', 'математики': 'Математика', 'математике': 'Математика', 'математику': 'Математика',
        'физика': 'Физика', 'физики': 'Физика', 'физике': 'Физика',
        'химия': 'Химия', 'химии': 'Химия',
        'история': 'История', 'истории': 'История',
        'экономика': 'Экономика', 'экономики': 'Экономика', 'экономике': 'Экономика',
        'информатика': 'Информатика', 'информатики': 'Информатика', 'информатике': 'Информатика',
        'философия': 'Философия', 'философии': 'Философия',
        'право': 'Право', 'права': 'Право',
        'механика': 'Механика', 'механики': 'Механика', 'механике': 'Механика',
        'материаловедение': 'Материаловедение', 'материаловедения': 'Материаловедение',
        'электротехника': 'Электротехника', 'электротехники': 'Электротехника',
        'черчение': 'Черчение', 'черчения': 'Черчение',
        'физкультура': 'Физкультура', 'физкультуры': 'Физкультура',
        'английский язык': 'Английский язык', 'английский': 'Английский язык', 'английскому языку': 'Английский язык', 'английскому': 'Английский язык',
        'базы данных': 'Базы данных', 'базам данных': 'Базы данных', 'бд': 'Базы данных',
        'веб-разработка': 'Веб-разработка', 'веб-разработке': 'Веб-разработка', 'веб': 'Веб-разработка',
        'c++': 'C++', 'cpp': 'C++', 'си++': 'C++', 'c#': 'C#', 'python': 'Python', 'питон': 'Python', 'java': 'Java', 'sql': 'SQL'
    };
    if (map[low]) return map[low];
    const known = new Set();
    S.tasks.forEach(k => { if (k.c && k.c !== 'Без предмета') known.add(k.c); });
    Object.values(S.baseStudyDays || {}).forEach(list => {
        (list || []).forEach(i => { if (i && i.subject) known.add(i.subject); });
    });
    const probe = low.slice(0, Math.min(5, low.length));
    for (const sub of known) {
        const sl = String(sub).toLowerCase();
        if (sl === low || sl.startsWith(probe) || low.startsWith(sl.slice(0, Math.min(5, sl.length)))) return sub;
    }
    return capFirst(low);
}

function cleanCommandText(raw) {
    let s = String(raw || '').trim();
    s = s.replace(/^\s*(?:пожалуйста[,\s]+)?(?:добавь|добавить|создай|создать|поставь|поставить|запиши|записать|запланируй|запланировать|напомни|напомнить)(?:\s+мне)?\s*/i, '');
    s = s.replace(/^\s*(?:новую\s+|новое\s+)?(?:задачу|задача|задание|событие|встречу|напоминание)\s*(?:о том,?\s*)?(?:чтобы|что)?\s*/i, '');
    s = s.replace(/(?:^|\s)(?:сегодня|завтра|послезавтра)(?=\s|$|[,.;!?])/gi, ' ');
    s = s.replace(/(?:^|\s)(?:в|во|на|к|до)\s+(?:понедельник[а-яё]*|вторник[а-яё]*|среду|среды|среда|средой|четверг[а-яё]*|пятниц[а-яё]*|суббот[а-яё]*|воскресен[а-яё]*)(?=\s|$|[,.;!?])/gi, ' ');
    s = s.replace(/(?:^|\s)через\s+\d+\s*(?:день|дня|дней|недел[а-яё]*)(?=\s|$|[,.;!?])/gi, ' ');
    s = s.replace(/(?:^|\s)(?:до|к)\s+\d{1,2}[./]\d{1,2}(?:[./]\d{2,4})?(?=\s|$|[,.;!?])/g, ' ');
    s = s.replace(/(?:^|\s)\d{1,2}\s+(?:январ[а-яё]*|феврал[а-яё]*|март[а-яё]*|апрел[а-яё]*|ма[йя][а-яё]*|июн[а-яё]*|июл[а-яё]*|август[а-яё]*|сентябр[а-яё]*|октябр[а-яё]*|ноябр[а-яё]*|декабр[а-яё]*)(?=\s|$|[,.;!?])/gi, ' ');
    s = s.replace(/(?:^|\s)в\s+\d{1,2}(?::\d{2}|\.\d{2})?(?:\s*(?:час(?:а|ов)?|ч))?(?=\s|$|[,.;!?])/gi, ' ');
    s = s.replace(/(?:^|[^\d])\d{1,2}:\d{2}(?=[^\d]|$)/g, ' ');
    s = s.replace(/(?:^|\s)(?:очень\s+сложно|супер\s*сложно|максимально\s+сложно|очень\s+тяжело|несложно|несложн[а-яё]*|сложно|сложн[а-яё]*|тяжело|тяжел[а-яё]*|трудно|хард|средне|легко|легк[а-яё]*|просто|изи|срочно)(?=\s|$|[,.;!?])/gi, ' ');
    return s.replace(/[.,;:!?]+$/g, '').replace(/\s{2,}/g, ' ').trim();
}

function parseQuickCommand(raw) {
    const q = String(raw || '').trim();
    if (!q) return null;
    const low = q.toLowerCase().replace(/ё/g, 'е');
    const now = new Date();
    const dateInfo = parseCommandDate(low, now);
    const hasDate = !!dateInfo;
    const iso = dateInfo ? dateInfo.iso : TODAY_ISO;
    const startTime = parseCommandTime(low);
    const subjInfo = extractCommandSubject(q);
    const subjRaw = subjInfo.raw;
    const subjNorm = subjInfo.norm;

    const campusWords = { bs: ['семёновск', 'семеновск'], pk: ['корчагин'], av: ['автозаводск'], pr: ['прянишник'] };
    let campus = null;
    for (const [id, words] of Object.entries(campusWords)) {
        if (words.some(w => low.includes(w))) { campus = CAMPUSES.find(c => c.id === id); break; }
    }
    if (!campus && /корпус|вуз|универ|политех/.test(low)) {
        const firstPair = dayPairsForIso(iso)[0];
        if (firstPair && firstPair.r) campus = getCampus();
    }

    let diff = 3;
    if (/несложн|не\s+сложн/.test(low)) diff = 2;
    else if (/очень\s+сложн|супер\s*сложн|максимально\s+сложн|очень\s+тяжел|хардкор/.test(low)) diff = 5;
    else if (/сложн|тяжел|трудно|хард/.test(low)) diff = 4;
    else if (/средн/.test(low)) diff = 3;
    else if (/легк|просто|изи/.test(low)) diff = 2;

    const explicitTask = /задач[ауы]?|задани[ея]|напомн/.test(low);
    const explicitEvent = /(?:^|[^а-яё])событ|трениров|встреч|созвон|мероприят|консультац|бассейн|секци|кружок|кино|театр|концерт|стоматолог|(?:^|[^а-яё])врач/.test(low);
    const taskKind = /лаборатор|(?:^|[^а-яё])лаб|контрольн|домашк|(?:^|[^а-яё])дз(?:[^а-яё]|$)|реферат|курсов|эссе|коллоквиум|отчет|тест|проект|подготовит|сдать|сдавать|сделать|выполнить|написать|решить/.test(low);
    const planVerb = /(?:^|[^а-яё])(?:поставь|поставить|запланируй|запланировать|запиши|записать)(?:[^а-яё]|$)/.test(low);

    let type = 'scenario';
    if (explicitTask) type = 'task';
    else if (explicitEvent) type = 'event';
    else if (planVerb && (startTime || hasDate)) type = 'event';
    else if (taskKind) type = 'task';
    else if (startTime && (hasDate || campus)) type = 'event';
    else if (hasDate) type = 'task';

    const dateLabel = dateInfo && dateInfo.label ? dateInfo.label : '';

    if (type === 'task') {
        const kindRules = [
            [/лаборатор|(?:^|[^а-яё])лаб/, 'Лабораторная работа'],
            [/контрольн/, 'Контрольная работа'],
            [/домашк|(?:^|[^а-яё])дз(?:[^а-яё]|$)/, 'Домашнее задание'],
            [/курсов/, 'Курсовая работа'],
            [/реферат/, 'Реферат'],
            [/эссе/, 'Эссе'],
            [/тест/, 'Тест'],
            [/проект/, 'Проект']
        ];
        const kindHit = kindRules.find(([re]) => re.test(low));
        const numHit = q.match(/№\s*\d+/) || q.match(/(?:^|[^а-яё])номер\s+(\d+)/i);
        const num = numHit ? `№${String(numHit[0]).match(/\d+/)[0]}` : '';
        let title = '';
        if (kindHit) {
            title = `${kindHit[1]}${num ? ` ${num}` : ''}${subjRaw ? ` по ${subjRaw}` : ''}`;
        } else {
            title = capFirst(cleanCommandText(q)) || 'Новая задача';
        }
        title = title.slice(0, 90);
        const dueTime = startTime || '23:59';
        const task = {
            id: Date.now(), t: title, c: subjNorm || 'Без предмета', d: diff,
            dlIso: iso, dlTime: dueTime, n: 0, lastFeedback: '', done: false
        };
        return {
            type: 'task',
            task,
            meta: { title, subject: task.c, subjectRaw: subjRaw, diff, iso, time: dueTime, dateLabel, explicit: explicitTask }
        };
    }

    if (type === 'event') {
        const st = startTime || '10:00';
        const en = fmt(mins(st) + 90);
        const dObj = new Date(`${iso}T00:00:00`);
        const wd = (dObj.getDay() + 6) % 7;
        const title = capFirst(cleanCommandText(q) || 'Событие').slice(0, 80);
        const event = { wd, iso, st, en, title, campusId: campus ? campus.id : '' };
        return {
            type: 'event',
            event,
            meta: { title, iso, st, en, dateLabel, campus: campus ? campus.name : '', explicit: explicitEvent }
        };
    }

    let scenario = 'wake';
    if (/дорог|маршрут|корпус|метро|ехать|добраться/.test(low)) scenario = 'route';
    else if (/задан|лаб|срок|дедлайн|успе|успеть/.test(low)) scenario = 'tasks';
    else if (/аудитор|перенос|отмен|пар|коворкинг|учебн.*зон/.test(low)) scenario = 'rooms';
    return { type: 'scenario', scenario };
}

function applyQuickCommand(raw) {
    const res = parseQuickCommand(raw);
    if (!res) return toast('Напишите команду, например: «Добавь задачу сдать лабу по C++ в пятницу сложно»');
    if (res.type === 'task') {
        S.tasks.push(res.task);
        S.aiScenario = 'tasks';
        S.aiResult = {
            kind: 'task', id: res.task.id, title: res.task.t, subject: res.task.c,
            diff: res.task.d, iso: res.task.dlIso, time: res.task.dlTime,
            source: String(raw || '').trim(), openTab: 'tasks'
        };
        saveLocalState();
        persistSessionToServer();
        render();
        return toast(`Задача добавлена: ${res.task.t}`);
    }
    if (res.type === 'event') {
        const ev = res.event;
        const camp = ev.campusId ? CAMPUSES.find(c => c.id === ev.campusId) : null;
        const prevCampusId = S.campusId;
        const created = E(ev.wd, ev.st, ev.en, ev.title, camp ? `Корпус: ${camp.name}` : '', 'own', 0, ev.iso);
        S.ev.push(created);
        if (ev.campusId) S.campusId = ev.campusId;
        S.aiResult = {
            kind: 'event', id: created.id, title: ev.title, iso: ev.iso, st: ev.st, en: ev.en,
            campus: camp ? camp.name : '', prevCampusId, changedCampus: !!ev.campusId && prevCampusId !== S.campusId,
            source: String(raw || '').trim(), openTab: 'cal'
        };
        saveLocalState();
        persistSessionToServer();
        render();
        return toast(`Событие добавлено: ${ev.title}`);
    }
    S.aiScenario = res.scenario;
    render();
    toast('Сводка обновлена');
}

/* ---------- Наставник по предметам группы (локально + опциональный ИИ) ---------- */
const MENTOR_STOP = new Set([
    'что', 'как', 'где', 'кто', 'мне', 'меня', 'тебя', 'это', 'про', 'для', 'или', 'если',
    'можно', 'нужно', 'надо', 'расскажи', 'объясни', 'научи', 'помоги', 'покажи', 'дай',
    'подскажи', 'сделать', 'делать', 'лучше', 'почему', 'зачем', 'какой', 'какая', 'какие',
    'есть', 'нет', 'по', 'на', 'с', 'в', 'и', 'а', 'но', 'не', 'у', 'о', 'об', 'от', 'до',
    'из', 'за', 'к', 'ко', 'же', 'ли', 'бы', 'то', 'всё', 'все', 'нибудь', 'такое', 'такой',
    'такие', 'работает', 'работают', 'устроен', 'устроено', 'разобраться', 'понять',
    'изучить', 'почитать', 'посмотреть', 'найти', 'хочу', 'буду', 'могу', 'стоит', 'нужен',
    'нужна', 'нужны', 'план', 'составь', 'подготовиться', 'готовиться', 'начать', 'начинать',
    'самое', 'самый', 'самые', 'немного', 'кратко', 'просто', 'простыми', 'словами', 'пример',
    'примеры', 'сегодня', 'завтра', 'вечером', 'утром', 'сейчас', 'потом', 'день', 'дни',
    'неделя', 'неделю', 'месяц', 'тема', 'тему', 'темы', 'пара', 'пары', 'паре', 'занятие',
    'занятия', 'предмет', 'предмету', 'предмета', 'подготовка', 'подготовке', 'аттестации'
]);
let _aiStatusPromise = null;

function mentorNorm(s) {
    return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9+#]+/g, ' ').trim();
}

function mentorStem(w) {
    w = String(w || '');
    return w.length >= 7 ? w.slice(0, Math.max(5, w.length - 2)) : w;
}

function mentorEnsureState() {
    if (!S.mentor || typeof S.mentor !== 'object' || Array.isArray(S.mentor)) S.mentor = {};
    const m = S.mentor;
    if (typeof m.subject !== 'string') m.subject = '';
    if (!m.checks || typeof m.checks !== 'object' || Array.isArray(m.checks)) m.checks = {};
    if (typeof m.search !== 'string') m.search = '';
    if (!Array.isArray(m.chat)) m.chat = [];
    if (typeof m.loading !== 'boolean') m.loading = false;
    return m;
}

function mentorSubjectKey(s) {
    return mentorNorm(String(s || '').split(' · ')[0]);
}

function mentorSubjectMatch(raw, key) {
    const k = mentorSubjectKey(raw);
    if (!k || !key) return false;
    if (k === key) return true;
    if (k.length < 5 || key.length < 5) return false;
    return k.includes(key) || key.includes(k);
}

function mentorScheduleIndex() {
    const now = new Date();
    const nowIso = isoOfDate(now);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const dateSet = new Set();
    Object.keys(S.baseStudyDays || {}).forEach(iso => dateSet.add(iso));
    Object.keys(S.remoteStudyDays || {}).forEach(iso => dateSet.add(iso));
    const dates = [...dateSet].filter(iso => /^\d{4}-\d{2}-\d{2}$/.test(iso)).sort();
    const idx = new Map();
    dates.forEach(iso => {
        dayPairsForIso(iso).forEach(p => {
            const full = String(p.t || '');
            const name = full.split(' · ')[0].trim();
            if (!name || /^без предмета$/i.test(name)) return;
            const key = mentorSubjectKey(name);
            if (!key) return;
            if (!idx.has(key)) idx.set(key, { key, name, classes: [], teachers: new Set() });
            const rec = idx.get(key);
            const tList = Array.isArray(p.teachers) ? p.teachers.map(x => String(x || '').trim()).filter(Boolean) : [];
            tList.forEach(t => rec.teachers.add(t));
            if (!tList.length && full.includes(' · ')) {
                const tail = full.split(' · ').slice(1).join(' · ').trim();
                if (tail) rec.teachers.add(tail);
            }
            const ended = iso < nowIso || (iso === nowIso && mins(p.e) <= nowMin);
            if (!ended) {
                rec.classes.push({
                    iso,
                    s: p.s,
                    e: p.e,
                    ty: p.ty || '',
                    room: p.r || p.location || '',
                    link: p.link || '',
                    teachers: tList
                });
            }
        });
    });
    idx.forEach(rec => {
        rec.classes.sort((a, b) => a.iso.localeCompare(b.iso) || a.s.localeCompare(b.s));
    });
    return idx;
}

function mentorPrepChecks(subject) {
    const next = subject && subject.next;
    const ty = String(next && next.ty || '').toLowerCase();
    if (!next) {
        return [
            { id: 'topics', label: 'Найти список тем к аттестации в СДО' },
            { id: 'debts', label: 'Проверить долги по лабам и практикам' },
            { id: 'questions', label: 'Записать вопросы преподавателю' },
            { id: 'plan', label: 'Разбить подготовку на 3–4 подхода' }
        ];
    }
    if (/лаб/.test(ty)) {
        return [
            { id: 'method', label: 'Найти методичку и требования к работе' },
            { id: 'blank', label: 'Подготовить заготовку кода или отчёта' },
            { id: 'device', label: 'Взять ноутбук, зарядку и флешку' },
            { id: 'questions', label: 'Записать 1–2 вопроса по прошлой работе' }
        ];
    }
    if (/практ|семинар|упражн/.test(ty)) {
        return [
            { id: 'hw', label: 'Сделать домашнее задание к паре' },
            { id: 'notes', label: 'Повторить конспект прошлой пары' },
            { id: 'debts', label: 'Проверить, нет ли долгов по предмету' },
            { id: 'questions', label: 'Записать вопросы по непонятным темам' }
        ];
    }
    if (/лекц/.test(ty)) {
        return [
            { id: 'notes', label: 'Просмотреть конспект прошлой лекции за 5 минут' },
            { id: 'theme', label: 'Посмотреть тему следующей лекции в СДО' },
            { id: 'questions', label: 'Записать 2–3 вопроса преподавателю' }
        ];
    }
    if (/экзам|зачет|зачёт|аттестац|дифф/.test(ty)) {
        return [
            { id: 'list', label: 'Уточнить список тем и формат аттестации' },
            { id: 'debts', label: 'Закрыть долги по лабам и практикам' },
            { id: 'plan', label: 'Разбить подготовку на 3–4 подхода' },
            { id: 'questions', label: 'Записать вопросы преподавателю заранее' }
        ];
    }
    return [
        { id: 'notes', label: 'Проверить конспект прошлого занятия' },
        { id: 'hw', label: 'Сделать домашнее задание, если задавали' },
        { id: 'questions', label: 'Записать вопросы преподавателю' }
    ];
}

function mentorPrepKey(subject) {
    return `${subject.key}|${subject.next ? `${subject.next.iso}|${subject.next.s}` : 'prep'}`;
}

function mentorPrepState(subject) {
    const m = mentorEnsureState();
    const key = mentorPrepKey(subject);
    const raw = m.checks[key];
    const doneMap = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
    const items = mentorPrepChecks(subject).map(it => ({ ...it, done: !!doneMap[it.id] }));
    const done = items.filter(it => it.done).length;
    return { key, items, done, total: items.length, pct: items.length ? Math.round((done / items.length) * 100) : 0 };
}

function mentorSubjects() {
    const idx = mentorScheduleIndex();
    const map = new Map();
    const add = raw => {
        const name = String(raw || '').split(' · ')[0].trim();
        if (!name || /^без предмета$/i.test(name)) return;
        const key = mentorSubjectKey(name);
        if (!key || map.has(key)) return;
        const rec = idx.get(key);
        map.set(key, {
            key,
            name: rec ? rec.name : name,
            classes: rec ? rec.classes : [],
            next: rec && rec.classes[0] ? rec.classes[0] : null,
            teachers: rec ? [...rec.teachers] : []
        });
    };
    (S.groupSubjects || []).forEach(add);
    idx.forEach(rec => add(rec.name));
    const list = [...map.values()];
    list.forEach(s => {
        s.tasks = S.tasks.filter(k => !k.done && mentorSubjectMatch(k.c, s.key));
        s.prep = mentorPrepState(s);
    });
    list.sort((a, b) => {
        if (a.next && b.next) return a.next.iso.localeCompare(b.next.iso) || a.next.s.localeCompare(b.next.s) || a.name.localeCompare(b.name, 'ru');
        if (a.next) return -1;
        if (b.next) return 1;
        return a.name.localeCompare(b.name, 'ru');
    });
    return list;
}

function mentorSubjectByKey(key, list) {
    const k = String(key || '');
    const arr = Array.isArray(list) ? list : mentorSubjects();
    return arr.find(s => s.key === k) || null;
}

function mentorDayLabel(iso) {
    const now = new Date();
    if (iso === isoOfDate(now)) return 'Сегодня';
    if (iso === isoOfDate(addDays(now, 1))) return 'Завтра';
    const d = parseIsoDate(iso);
    return `${DAYS_SHORT[(d.getDay() + 6) % 7]}, ${fmtDayMonth(iso)}`;
}

function mentorTypeShort(ty) {
    const s = String(ty || '').trim();
    if (!s) return '';
    if (/лаб/i.test(s)) return 'Лаба';
    if (/практ/i.test(s)) return 'Практика';
    if (/лекц/i.test(s)) return 'Лекция';
    if (/семинар/i.test(s)) return 'Семинар';
    if (/экзам/i.test(s)) return 'Экзамен';
    if (/зач[её]т/i.test(s)) return 'Зачёт';
    return s;
}

function mentorSubjectQuestions(subject) {
    const ty = String(subject && subject.next && subject.next.ty || '').toLowerCase();
    const qs = [];
    if (/лаб/.test(ty)) qs.push('Какие требования к отчёту и когда защита?', 'Что нужно принести на лабу?', 'Можно ли доделать работу дома?');
    else if (/практ|семинар|упражн/.test(ty)) qs.push('Что будет на следующей паре?', 'Как учитывается домашнее задание?', 'Какие темы лучше повторить заранее?');
    else if (/лекц/.test(ty)) qs.push('Будет ли эта тема на аттестации?', 'Где брать материалы и конспект?', 'Что почитать дополнительно?');
    else if (/экзам|зачет|зачёт|аттестац/.test(ty)) qs.push('Какие темы обязательны для допуска?', 'Какая структура билета или задания?', 'Как учитываются лабы и посещение?');
    qs.push('Что нужно сдать до конца семестра?');
    return qs;
}

function mentorSearchSubjects(q, list) {
    const arr = Array.isArray(list) ? list : mentorSubjects();
    const norm = mentorNorm(q);
    if (!norm) return [];
    const words = [...new Set(norm.split(/\s+/).filter(w => w.length >= 2 && !MENTOR_STOP.has(w)))];
    const stems = [...new Set(words.map(mentorStem).filter(st => st.length >= 2))];
    if (!stems.length) return [];
    return arr.map(s => {
        const nameN = mentorNorm(s.name);
        const teacherN = mentorNorm((s.teachers || []).join(' '));
        const nameWords = nameN.split(/\s+/).filter(Boolean).map(mentorStem);
        const teacherWords = teacherN.split(/\s+/).filter(Boolean).map(mentorStem);
        let matched = 0;
        let score = 0;
        stems.forEach(st => {
            let hit = false;
            if (nameWords.some(w => w.startsWith(st) || st.startsWith(w))) { hit = true; score += 4; }
            else if (teacherWords.some(w => w.startsWith(st) || st.startsWith(w))) { hit = true; score += 3; }
            else if (nameN.includes(st) || teacherN.includes(st)) { hit = true; score += 2; }
            if (hit) matched += 1;
        });
        if (norm.length >= 3 && (nameN === norm || teacherN === norm)) score += 6;
        return { subject: s, score, ratio: stems.length ? matched / stems.length : 0 };
    }).filter(x => x.score > 0).sort((a, b) => b.score - a.score || a.subject.name.localeCompare(b.subject.name, 'ru'));
}

function mentorNextSlot(lenMin = 30) {
    const now = new Date();
    const len = Math.max(15, Math.min(180, +lenMin || 30));
    const dayEnd = 22 * 60 + 30;
    for (let off = 0; off < 7; off++) {
        const d = addDays(now, off);
        const iso = isoOfDate(d);
        const busy = [];
        dayPairsForIso(iso).forEach(p => {
            const a = mins(p.s), b = mins(p.e);
            if (b > a) busy.push([a, b]);
        });
        S.ev.filter(e => e && e.k === 'own' && e.st !== 'x').forEach(e => {
            const wd = (d.getDay() + 6) % 7;
            if (e.dateIso === iso || (!e.dateIso && e.d === wd)) {
                const a = mins(e.s), b = mins(e.e);
                if (b > a) busy.push([a, b]);
            }
        });
        busy.sort((a, b) => a[0] - b[0]);
        let cursor = off === 0
            ? Math.max(9 * 60, Math.ceil((now.getHours() * 60 + now.getMinutes() + 10) / 15) * 15)
            : 10 * 60;
        const mk = startMin => {
            const wd = (d.getDay() + 6) % 7;
            const label = off === 0 ? 'Сегодня' : off === 1 ? 'Завтра' : DAYS_SHORT[wd];
            return { iso, wd, label, start: fmt(startMin), end: fmt(startMin + len), startMin, endMin: startMin + len };
        };
        for (const [bs, be] of busy) {
            if (be <= cursor) continue;
            const gapStart = Math.ceil(cursor / 15) * 15;
            if (bs - gapStart >= len) return mk(gapStart);
            cursor = Math.max(cursor, be);
        }
        const gapStart = Math.ceil(cursor / 15) * 15;
        if (dayEnd - gapStart >= len) return mk(gapStart);
    }
    return null;
}

function mentorSubjectAnswer(subjectKey) {
    const subject = mentorSubjectByKey(subjectKey);
    if (!subject) return '';
    const m = mentorEnsureState();
    m.subject = subject.key;
    const prep = subject.prep;
    const lines = [`Предмет «${subject.name}».`];
    if (subject.teachers.length) lines.push(`Преподаватель: ${subject.teachers.join(', ').replace(/\.+$/, '')}.`);
    if (subject.next) {
        lines.push(`Ближайшая пара: ${mentorDayLabel(subject.next.iso).toLowerCase()}, ${subject.next.s}–${subject.next.e}${subject.next.ty ? ` (${subject.next.ty})` : ''}${subject.next.room ? `, ${subject.next.room}` : ''}.`);
        const later = subject.classes.slice(1, 3);
        if (later.length) lines.push(`Дальше: ${later.map(c => `${mentorDayLabel(c.iso).toLowerCase()} ${c.s}${c.ty ? ` (${c.ty})` : ''}`).join('; ')}.`);
    } else {
        lines.push('В загруженном расписании пар по этому предмету пока нет.');
    }
    if (subject.tasks.length) {
        lines.push('', 'Твои задачи по предмету:', ...subject.tasks.slice(0, 4).map(k => `- «${k.t}» — срок ${dlT(k)}, ~${est(k)} ч`));
    } else {
        lines.push('', 'Активных задач по предмету нет.');
    }
    lines.push('', `Чек-лист подготовки (${prep.done}/${prep.total}):`, ...prep.items.map(it => `- ${it.done ? '✓' : '○'} ${it.label}`));
    lines.push('', 'О чём спросить преподавателя:', ...mentorSubjectQuestions(subject).slice(0, 3).map(q => `- ${q}`));
    lines.push('', 'Карточка предмета открыта ниже, в блоке «Предметы группы».');
    return lines.join('\n');
}

function mentorLocalDayAnswer(iso, label) {
    const pairs = dayPairsForIso(iso);
    let out = `${label}: `;
    if (pairs.length) {
        out += `занятий ${pairs.length}.\n` + pairs.map(p => `- ${p.s}–${p.e} — ${p.t}${p.r ? ` (${p.r})` : ''}${p.ty ? ` · ${p.ty}` : ''}`).join('\n');
    } else {
        out += 'занятий нет (если расписание ещё не загрузилось — открой вкладку «Расписание»).';
    }
    const due = S.tasks.filter(k => !k.done && k.dlIso === iso);
    if (due.length) {
        out += `\n\nДедлайны на этот день:\n` + due.map(k => `- «${k.t}» (${k.c}) — до ${k.dlTime || '23:59'}, ~${est(k)} ч`).join('\n');
    } else {
        out += '\n\nЗадач с дедлайном на этот день нет.';
    }
    return out;
}

function mentorLocalTasksAnswer() {
    const open = ranked();
    if (!open.length) {
        return 'Активных заданий нет. Добавь задачу командой вроде «Добавь задачу сдать лабу по C++ в пятницу сложно» или открой карточку предмета ниже и нажми «Добавить задачу по предмету».';
    }
    const top = open.slice(0, 3).map(k => {
        const p = prio(k);
        return `- «${k.t}» (${k.c}) — срок ${dlT(k)}, ~${est(k)} ч, приоритет: ${p.lbl}, старт: ${p.start}`;
    }).join('\n');
    const first = open[0];
    const slot = freeSlotSuggestion(first);
    let out = `Сейчас в работе ${open.length} ${pl(open.length, ['задание', 'задания', 'заданий'])}. Первым лучше взять «${first.t}».\n\n${top}`;
    if (slot) out += `\n\nСвободное окно под фокус: ${slot.label.toLowerCase()}, ${slot.start}–${slot.end}.`;
    else out += '\n\nОкна на 60+ минут до дедлайна не нашлось — разбей работу на короткие подходы по 25 минут.';
    return out;
}

function mentorLocalPlanAnswer() {
    const todayIso = isoOfDate(new Date());
    const pairs = dayPairsForIso(todayIso);
    const open = ranked();
    const subjects = mentorSubjects();
    const subj = subjects.find(s => s.prep.done < s.prep.total) || subjects[0] || null;
    const slot = mentorNextSlot(30);
    const lines = ['План на сегодня:'];
    if (pairs.length) lines.push(`1. Пары: ${pairs[0].s}–${pairs[pairs.length - 1].e}, первая — «${pairs[0].t}»${pairs[0].r ? ` (${pairs[0].r})` : ''}.`);
    else lines.push('1. Пар сегодня нет — день удобно отдать задачам и учёбе.');
    if (open.length) {
        const k = open[0];
        const p = prio(k);
        const s = freeSlotSuggestion(k);
        lines.push(`2. Главная задача: «${k.t}» (${k.c}), срок ${dlT(k)}, ~${est(k)} ч. ${s ? `Окно под фокус: ${s.label.toLowerCase()} ${s.start}–${s.end}.` : `Старт: ${p.start}.`}`);
        if (open[1]) lines.push(`   Ещё в работе: ${open.slice(1, 3).map(x => `«${x.t}»`).join(', ')}.`);
    } else {
        lines.push('2. Задач нет — добавь дедлайн на вкладке «Задания».');
    }
    if (subj) {
        const left = Math.max(0, subj.prep.total - subj.prep.done);
        lines.push(`3. Учёба: «${subj.name}» — ${left ? `осталось ${left} ${pl(left, ['пункт', 'пункта', 'пунктов'])} чек-листа` : 'чек-лист уже закрыт'} на 25–30 минут${slot ? `, свободное окно ${slot.label.toLowerCase()} ${slot.start}–${slot.end}` : ''}.`);
    }
    lines.push('\nВ карточке предмета ниже можно нажать «Подготовка 30 мин в календарь» — блок появится в расписании.');
    return lines.join('\n');
}

function mentorLocalExamAnswer() {
    const subjects = mentorSubjects();
    if (!subjects.length) return 'Предметы группы ещё не загрузились. Открой вкладку «Расписание», затем вернись сюда.';
    const withTasks = subjects.filter(s => s.tasks.length);
    const lines = [`Подготовка к аттестации по группе ${S.group || ''}:`];
    if (withTasks.length) {
        lines.push('', 'Сначала закрой долги по предметам:', ...withTasks.map(s => `- ${s.name}: ${s.tasks.map(k => `«${k.t}» до ${dlT(k)}`).join('; ')}`));
    } else {
        lines.push('', 'Активных задач по предметам нет.');
    }
    lines.push('', 'В каждой карточке ниже есть чек-лист и вопросы преподавателю. Начни с предмета, где меньше всего закрыто пунктов. Уточни у преподавателя список тем и формат аттестации — в СДО обычно выкладывают вопросы или литературу.');
    return lines.join('\n');
}

function mentorLocalRouteAnswer() {
    const camp = getCampus();
    const base = baseTravelMins();
    const total = travelMins();
    const w = wakeInfo();
    let out = `Дорога от ${fromLabel()} до ${camp.name} (${camp.addr}, ${camp.metro}) занимает около ${base} мин. С буфером ${SAFETY_BUFFER} мин закладывай ${total} мин.`;
    if (w) {
        out += `\n\nЗавтра первая пара — «${w.p.t}» в ${w.p.s}${w.p.r ? ` (${w.p.r})` : ''}. Выходить нужно в ${fmt(w.dep)}, вставать в ${fmt(w.up)} (сборы ${w.prep} мин, резерв ${w.res} мин).`;
    } else {
        out += '\n\nНа завтра занятий в расписании нет, так что ранний подъём не нужен.';
    }
    return out;
}

function buildLocalMentorAnswer(q) {
    const norm = mentorNorm(q);
    const subjects = mentorSubjects();
    const hits = mentorSearchSubjects(q, subjects);
    const strongSubject = hits[0] && (hits[0].ratio >= 0.6 || hits[0].score >= 8);
    if (strongSubject) return mentorSubjectAnswer(hits[0].subject.key);

    if (/^(привет|здравствуй|доброе утро|добрый день|добрый вечер|хай|ку|hello|hi)(?:\s|$)/.test(norm)) {
        return 'Привет! Я наставник CampusTime. Разбираю расписание и задачи, подсказываю по предметам твоей группы: что готовить к следующей паре, какие задачи горят и о чём спросить преподавателя. Напиши, например: «Что у меня сегодня?» или «Что по линейной алгебре?».';
    }
    if (/что ты умеешь|кто ты|что можешь|помощь|команды|как тобой пользоваться/.test(norm)) {
        return 'Я работаю в двух режимах. Локальный — всегда: расписание, дедлайны, маршрут, подъём и карточки предметов твоей группы (ближайшая пара, чек-лист, задачи, вопросы преподавателю). Нейросетевой — если на сервере добавлен ключ Gemini или OpenRouter: тогда можно задавать любые вопросы по учёбе.\n\nКоманды для задач и событий: «Добавь задачу сдать лабу по C++ в пятницу сложно», «Напомни сделать отчёт до воскресенья», «Поставь событие тренировка в среду в 19:00».';
    }

    if (/план на день|распорядок|спланировать день|составь план/.test(norm)) return mentorLocalPlanAnswer();

    if (/что делать|первым|приоритет|дедлайн|сдать|успеть|задани|задач|фокус/.test(norm)) return mentorLocalTasksAnswer();

    if (/аттестац|сесси|экзамен|зачет|зачёт/.test(norm)) return mentorLocalExamAnswer();

    if (/что у меня|расписан|пары|пара|занят|когда первая|во сколько|сегодня|завтра/.test(norm)) {
        const now = new Date();
        const todayIso = isoOfDate(now);
        const tomorrowIso = isoOfDate(addDays(now, 1));
        if (/завтра/.test(norm) && !/сегодня/.test(norm)) {
            const w = wakeInfo();
            let out = mentorLocalDayAnswer(tomorrowIso, 'Завтра');
            if (w) out += `\n\nПодъём в ${fmt(w.up)}, выход в ${fmt(w.dep)}.`;
            return out;
        }
        return mentorLocalDayAnswer(todayIso, 'Сегодня');
    }

    if (/маршрут|дорог|добраться|корпус|ехать|выход|выйти|подъем|вставать|будильник/.test(norm)) {
        return mentorLocalRouteAnswer();
    }

    if (hits[0]) return mentorSubjectAnswer(hits[0].subject.key);

    const first = subjects.find(s => s.next) || subjects[0];
    return `Я пока в локальном режиме: точно отвечаю по расписанию, задачам, маршруту и предметам твоей группы, без ключа и без интернета.\n\nПопробуй так:\n- «Что у меня сегодня?» — пары и дедлайны\n- «Что делать первым?» — приоритет задач\n- «Во сколько выходить?» — маршрут и подъём\n- ${first ? `«Что по ${first.name}?» — ближайшая пара, задачи и чек-лист` : '«Как подготовиться к аттестации?» — план по предметам'}\n\n${first ? `Карточка «${first.name}» уже открыта ниже, в блоке «Предметы группы».` : 'Предметы группы подгружаются из расписания — загляни в раздел ниже.'}`;
}

function mentorContextPayload() {
    try {
        const now = new Date();
        const todayIso = isoOfDate(now);
        const tomorrowIso = isoOfDate(addDays(now, 1));
        const m = mentorEnsureState();
        const subjects = mentorSubjects();
        const cur = subjects.find(s => s.key === m.subject) || null;
        const pairsLine = iso => {
            const list = dayPairsForIso(iso);
            return list.length ? list.map(p => `${p.s}-${p.e} ${p.t}${p.r ? ` (${p.r})` : ''}`).join('; ') : 'занятий нет';
        };
        const tasksLine = ranked().slice(0, 6).map(k => `${k.t} [${k.c}; срок ${dlT(k)}; ~${est(k)} ч]`).join('; ') || 'задач нет';
        const subjList = subjects.map(s => `${s.name}${s.teachers.length ? ` (${s.teachers.join(', ')})` : ''}${s.next ? `, след. пара ${mentorDayLabel(s.next.iso)} ${s.next.s}-${s.next.e}${s.next.ty ? ` (${s.next.ty})` : ''}` : ', пар в расписании нет'}`).join('; ');
        const curLine = cur
            ? `${cur.name}${cur.teachers.length ? `, преподаватель ${cur.teachers.join(', ')}` : ''}; ближайшие пары: ${cur.classes.slice(0, 3).map(c => `${mentorDayLabel(c.iso)} ${c.s}-${c.e}${c.ty ? ` ${c.ty}` : ''}${c.room ? ` (${c.room})` : ''}`).join('; ') || 'нет'}; задачи: ${cur.tasks.map(k => `${k.t} [срок ${dlT(k)}]`).join('; ') || 'нет'}; чек-лист: ${cur.prep.items.map(i => `${i.done ? '[x]' : '[ ]'} ${i.label}`).join('; ')}`
            : 'не выбран';
        const lines = [
            `Пользователь: студент Московского Политеха, группа ${S.group || 'не указана'}.`,
            `Сейчас: ${now.toLocaleString('ru-RU')}.`,
            `Сегодня (${todayIso}) пары: ${pairsLine(todayIso)}.`,
            `Завтра (${tomorrowIso}) пары: ${pairsLine(tomorrowIso)}.`,
            `Предметы группы (реальные из расписания): ${subjList || 'пока не загрузились'}.`,
            `Открытый предмет: ${curLine}.`,
            `Активные задачи: ${tasksLine}.`,
            `Корпус: ${getCampus().name}; дорога от ${fromLabel()}: ~${baseTravelMins()} мин.`
        ];
        return lines.join('\n').slice(0, 6000);
    } catch (_) {
        return '';
    }
}

function loadAiStatus(force = false) {
    if (S.aiStatus.loaded && !force) return Promise.resolve(S.aiStatus);
    if (_aiStatusPromise) return _aiStatusPromise;
    _aiStatusPromise = (async () => {
        try {
            const res = await fetch('/api/ai/status', { headers: { Accept: 'application/json' } });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data && data.ok) {
                S.aiStatus = {
                    loaded: true,
                    configured: !!data.configured,
                    provider: data.provider || '',
                    model: data.model || '',
                    mode: data.mode || (data.configured ? 'ai' : 'local'),
                    offline: false
                };
            } else {
                S.aiStatus = { loaded: true, configured: false, provider: '', model: '', mode: 'local', offline: true };
            }
        } catch (_) {
            S.aiStatus = { loaded: true, configured: false, provider: '', model: '', mode: 'local', offline: true };
        } finally {
            _aiStatusPromise = null;
        }
        if (S.tab === 'ai' && S.userName && S.group) render();
        return S.aiStatus;
    })();
    return _aiStatusPromise;
}

function mdToSafeHtml(src) {
    const blocks = [];
    let t = esc(String(src || ''));
    t = t.replace(/```[a-zA-Z0-9+#-]*\n?([\s\S]*?)```/g, (_, code) => {
        blocks.push(`<pre class="mentor-code"><code>${code.replace(/^\n+|\n+$/g, '')}</code></pre>`);
        return `\u0000B${blocks.length - 1}\u0000`;
    });
    const inline = s => String(s)
        .replace(/`([^`\n]+)`/g, '<code class="mentor-inline">$1</code>')
        .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
        .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a class="link" href="$2" target="_blank" rel="noopener">$1</a>');
    const lines = t.split(/\r?\n/);
    const out = [];
    let list = '';
    const closeList = () => { if (list) { out.push(`</${list}>`); list = ''; } };
    lines.forEach(line => {
        const raw = line.trim();
        const blockOnly = raw.match(/^\u0000B(\d+)\u0000$/);
        if (blockOnly) {
            closeList();
            out.push(blocks[+blockOnly[1]] || '');
            return;
        }
        if (!raw) { closeList(); return; }
        const h = raw.match(/^#{1,4}\s+(.+)$/);
        if (h) {
            closeList();
            out.push(`<b class="mentor-md-h">${inline(h[1])}</b>`);
            return;
        }
        const ul = raw.match(/^[-*•]\s+(.+)$/);
        if (ul) {
            if (list !== 'ul') { closeList(); out.push('<ul>'); list = 'ul'; }
            out.push(`<li>${inline(ul[1])}</li>`);
            return;
        }
        const ol = raw.match(/^\d+[.)]\s+(.+)$/);
        if (ol) {
            if (list !== 'ol') { closeList(); out.push('<ol>'); list = 'ol'; }
            out.push(`<li>${inline(ol[1])}</li>`);
            return;
        }
        closeList();
        out.push(`<p>${inline(raw)}</p>`);
    });
    closeList();
    let html = out.join('');
    blocks.forEach((b, i) => { html = html.replace(`\u0000B${i}\u0000`, b); });
    return html;
}

function mentorScrollTo(sel) {
    requestAnimationFrame(() => {
        const el = document.querySelector(sel);
        if (!el) return;
        const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
}

async function askMentor(rawQ, opts = {}) {
    const q = String(rawQ || '').trim();
    if (!q) return toast('Напиши вопрос наставнику');
    const m = mentorEnsureState();
    if (m.loading) return toast('Наставник уже отвечает…');
    if (S.tab !== 'ai') S.tab = 'ai';
    m.chat.push({ role: 'user', text: q.slice(0, 1500), ts: Date.now() });
    if (m.chat.length > 40) m.chat = m.chat.slice(-40);
    m.loading = true;
    if (S.tab === 'ai') render();
    if (opts.scroll) mentorScrollTo('#mentor-chat');

    if (!S.aiStatus.loaded) {
        await loadAiStatus();
    }

    let answer = '';
    let source = 'локальный режим';
    let provider = false;
    let localFallback = false;
    if (S.aiStatus.configured) {
        const history = m.chat.slice(0, -1).slice(-8).map(x => ({
            role: x.role === 'user' ? 'user' : 'assistant',
            content: String(x.text || '').slice(0, 1500)
        }));
        try {
            const res = await fetch('/api/ai/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({ message: q, history, context: mentorContextPayload() })
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data && data.ok && typeof data.answer === 'string' && data.answer.trim()) {
                answer = data.answer.trim();
                provider = true;
                source = `ИИ · ${data.provider || S.aiStatus.provider || 'модель'}${data.model ? ` · ${data.model}` : ''}`;
            } else {
                localFallback = true;
                if (data && data.code === 'not_configured') {
                    S.aiStatus.configured = false;
                    S.aiStatus.loaded = true;
                }
                const note = data && data.code === 'rate_limited'
                    ? 'Лимит запросов к ИИ исчерпан — отвечаю локально.'
                    : 'Нейросеть сейчас недоступна — отвечаю локально.';
                answer = `${note}\n\n${buildLocalMentorAnswer(q)}`;
            }
        } catch (_) {
            localFallback = true;
            answer = `Не получилось связаться с сервером ИИ — отвечаю локально.\n\n${buildLocalMentorAnswer(q)}`;
        }
    } else {
        localFallback = true;
        await new Promise(r => setTimeout(r, 140));
        answer = buildLocalMentorAnswer(q);
    }

    m.chat.push({
        role: 'assistant',
        text: answer,
        source,
        provider,
        localFallback,
        ts: Date.now()
    });
    if (m.chat.length > 40) m.chat = m.chat.slice(-40);
    m.loading = false;
    saveLocalState();
    if (S.tab === 'ai') {
        render();
        mentorScrollTo('#mentor-chat');
    }
    return answer;
}

function handleAiInput(raw) {
    const q = String(raw || '').trim();
    if (!q) return toast('Напиши команду или вопрос наставнику');
    const low = q.toLowerCase().replace(/ё/g, 'е');
    const actionVerb = /(?:^|[^а-я])(добавь|добавить|создай|создать|напомни|напомнить|поставь|поставить|запланируй|запланировать|запиши|записать)(?:[^а-я]|$)/.test(low);
    const scenarioOnly = /^(утренний расчет|утренний расчёт|приоритет задач|сводка расписания|маршрут до корпуса)$/.test(low);
    if (actionVerb || scenarioOnly) return applyQuickCommand(q);
    return askMentor(q);
}

function renderMentorSearchResults() {
    const m = mentorEnsureState();
    const q = String(m.search || '').trim();
    if (!q) return '';
    const hits = mentorSearchSubjects(q).slice(0, 6);
    if (!hits.length) {
        return `<div class="mentor-search-empty"><span class="mu">По запросу «${esc(q)}» предмет не нашёлся. Попробуй название предмета или фамилию преподавателя: «линейная алгебра», «Шурыгин».</span></div>`;
    }
    return `<div class="mentor-search-list">${hits.map(({ subject }) => {
        const nextTxt = subject.next ? `${mentorDayLabel(subject.next.iso)}, ${subject.next.s}–${subject.next.e}` : 'пар пока нет';
        const teachers = subject.teachers.length ? subject.teachers.join(', ') : 'Преподаватель не указан';
        return `<button type="button" class="mentor-search-hit" data-a="mentor-subject" data-v="${esc(subject.key)}">
          <span class="mentor-search-hit-copy"><b>${esc(subject.name)}</b><small>${esc(teachers)}</small></span>
          <span class="mentor-search-hit-meta">${esc(nextTxt)}</span>
        </button>`;
    }).join('')}</div>`;
}

function renderMentorChat() {
    const m = mentorEnsureState();
    if (!m.chat.length && !m.loading) return '';
    const status = !S.aiStatus.loaded
        ? 'Проверяю режим…'
        : S.aiStatus.configured
            ? `Нейросеть на связи${S.aiStatus.provider ? ` · ${S.aiStatus.provider}` : ''}`
            : 'Локальный режим';
    return `<div class="card mentor-chat" id="mentor-chat">
      <div class="mentor-chat-head">
        <div>
          <span class="kicker">Диалог с наставником</span>
          <b class="mentor-chat-status"><i class="mentor-dot ${S.aiStatus.configured ? 'online' : ''}"></i>${esc(status)}</b>
        </div>
        <button type="button" class="ghost sm" data-a="mentor-clear">Очистить</button>
      </div>
      <div class="mentor-chat-log" aria-live="polite">
        ${m.chat.map(msg => `<div class="mentor-msg ${msg.role === 'user' ? 'user' : 'assistant'} ${msg.provider ? 'ai' : 'local'}">
          <span class="mentor-msg-avatar" aria-hidden="true">${msg.role === 'user' ? ic('me') : ic('ai')}</span>
          <div class="mentor-msg-body">
            ${msg.role === 'user' ? `<p>${esc(msg.text)}</p>` : mdToSafeHtml(msg.text)}
            ${msg.role !== 'user' && msg.source ? `<span class="mentor-msg-src">${esc(msg.source)}</span>` : ''}
          </div>
        </div>`).join('')}
        ${m.loading ? `<div class="mentor-msg assistant loading">
          <span class="mentor-msg-avatar" aria-hidden="true">${ic('ai')}</span>
          <div class="mentor-msg-body">
            <span class="mentor-typing" aria-label="Наставник печатает"><i></i><i></i><i></i></span>
            <span class="mu">${S.aiStatus.configured ? 'Думаю…' : 'Ищу ответ…'}</span>
          </div>
        </div>` : ''}
      </div>
    </div>`;
}

function renderMentorHub() {
    const subjects = mentorSubjects();
    const m = mentorEnsureState();
    const statusLoaded = S.aiStatus.loaded;
    const modeHtml = !statusLoaded
        ? `<span class="bd">Проверяю режим…</span>`
        : S.aiStatus.configured
            ? `<span class="bd ok">ИИ подключён</span><span class="mentor-mode-text">${esc(S.aiStatus.provider || 'модель')}${S.aiStatus.model ? ` · ${esc(S.aiStatus.model)}` : ''}. Если ключ перестанет работать, наставник вернётся в локальный режим.</span>`
            : `<span class="bd">Локальный режим</span><span class="mentor-mode-text">Бесплатно и без ключа: карточки предметов, чек-листы, задачи и ответы по расписанию уже работают. Чтобы включить свободные ответы нейросети, добавьте бесплатный ключ Gemini или OpenRouter в переменные окружения на сервере.</span><button type="button" class="ghost sm" data-a="ai-status-refresh">Проверить</button>`;
    const modeBlock = `<div class="mentor-mode ${S.aiStatus.configured ? 'online' : 'local'}">
        <i class="mentor-dot ${S.aiStatus.configured ? 'online' : ''}"></i>
        ${modeHtml}
      </div>`;

    if (!subjects.length) {
        return `<section class="mentor-hub mentor-subjects" aria-labelledby="mentor-hub-title">
          <div class="mentor-hero">
            <div class="mentor-hero-copy">
              <span class="kicker">Предметы группы ${esc(S.group || '')}</span>
              <h2 id="mentor-hub-title">Подготовка к парам</h2>
              <p>Карточки строятся из реального расписания и задач вашей группы.</p>
            </div>
          </div>
          ${modeBlock}
          <div class="card mentor-subjects-empty">
            <b>Предметы группы ещё не загрузились</b>
            <p class="mu">Они подтягиваются из расписания Мосполитеха. Если так и осталось пусто — обнови данные.</p>
            <button type="button" class="btn sm" data-a="mentor-refresh">Обновить предметы</button>
          </div>
        </section>`;
    }

    if (!subjects.some(s => s.key === m.subject)) m.subject = subjects[0].key;
    const subj = subjects.find(s => s.key === m.subject) || subjects[0];
    const prep = subj.prep;
    const totalDone = subjects.reduce((n, s) => n + s.prep.done, 0);
    const totalItems = subjects.reduce((n, s) => n + s.prep.total, 0);
    const pct = totalItems ? Math.round((totalDone / totalItems) * 100) : 0;
    const withNext = subjects.filter(s => s.next).length;

    return `<section class="mentor-hub mentor-subjects" aria-labelledby="mentor-hub-title">
      <div class="mentor-hero">
        <div class="mentor-hero-copy">
          <span class="kicker">Предметы группы ${esc(S.group || '')}</span>
          <h2 id="mentor-hub-title">Подготовка к парам <span class="mu">· ${subjects.length} ${pl(subjects.length, ['предмет', 'предмета', 'предметов'])}</span></h2>
          <p>Карточки собраны из реального расписания и твоих задач. Выбери предмет: что подготовить к следующей паре, чек-лист, вопросы преподавателю и дедлайны.</p>
        </div>
        <div class="mentor-level">
          <span class="mentor-level-badge">${pct}% готово</span>
          <div class="mentor-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Готовность чек-листов"><i style="width:${pct}%"></i></div>
          <span class="mu">${totalDone} из ${totalItems} пунктов подготовки</span>
        </div>
      </div>

      ${modeBlock}

      <div class="mentor-tools">
        <label class="mentor-search">
          <span class="mentor-search-ico" aria-hidden="true">${ic('search')}</span>
          <input id="mentor-search" type="search" value="${esc(m.search || '')}" placeholder="Найти предмет или преподавателя: линейная алгебра, Шурыгин…" autocomplete="off" aria-label="Поиск по предметам группы">
        </label>
        <div id="mentor-search-results" class="mentor-search-results">${renderMentorSearchResults()}</div>
      </div>

      <div class="mentor-layout">
        <div class="mentor-rail" role="navigation" aria-label="Предметы группы ${esc(S.group || '')}">
          <div class="mentor-rail-head">
            <span class="kicker">${esc(S.group || '')}</span>
            <span class="mu">${withNext} с парами · ${subjects.length} ${pl(subjects.length, ['предмет', 'предмета', 'предметов'])}</span>
          </div>
          <div class="mentor-topic-list">
            ${subjects.map((s, i) => {
                const on = s.key === subj.key;
                const allDone = s.prep.total > 0 && s.prep.done >= s.prep.total;
                const label = s.next ? `${mentorDayLabel(s.next.iso)}, ${s.next.s}` : 'пар пока нет';
                const typeLabel = s.next ? (mentorTypeShort(s.next.ty) || 'Пара') : 'Без пар';
                return `<button type="button" class="mentor-topic mentor-subject ${on ? 'on' : ''} ${allDone ? 'done' : ''}" data-a="mentor-subject" data-v="${esc(s.key)}" aria-current="${on ? 'true' : 'false'}">
                  <span class="mentor-topic-num">${allDone ? ic('check') : String(i + 1).padStart(2, '0')}</span>
                  <span class="mentor-topic-copy"><b>${esc(s.name)}</b><small>${esc(label)}${s.tasks.length ? ` · ${s.tasks.length} ${pl(s.tasks.length, ['задача', 'задачи', 'задач'])}` : ''}</small></span>
                  <span class="mentor-topic-meta"><em>${esc(typeLabel)}</em><small>${s.prep.done}/${s.prep.total}</small></span>
                </button>`;
            }).join('')}
          </div>
        </div>

        <article class="card mentor-guide mentor-subject-card">
          <div class="mentor-guide-head">
            <div class="mentor-guide-badges">
              <span class="bd mentor-bd">${esc(S.group || '')}</span>
              ${subj.next ? `<span class="bd">${esc(subj.next.ty || mentorTypeShort(subj.next.ty) || 'Пара')}</span>` : `<span class="bd">Пар пока нет</span>`}
              ${subj.tasks.length ? `<span class="bd w">${subj.tasks.length} ${pl(subj.tasks.length, ['задача', 'задачи', 'задач'])}</span>` : ''}
              ${prep.total && prep.done >= prep.total ? `<span class="bd ok">Чек-лист готов</span>` : ''}
            </div>
            <h3>${esc(subj.name)}</h3>
            <p class="mentor-guide-sub">${subj.teachers.length ? `Преподаватель: ${esc(subj.teachers.join(', '))}` : 'Преподаватель появится, когда в расписании будут пары'}</p>
          </div>

          ${subj.next ? `<div class="mentor-next-class">
            <div class="mentor-next-when">
              <span class="kicker">Ближайшая пара</span>
              <b>${esc(mentorDayLabel(subj.next.iso))}, ${esc(subj.next.s)}–${esc(subj.next.e)}</b>
            </div>
            <div class="mentor-next-meta">
              ${subj.next.ty ? `<span class="bd">${esc(subj.next.ty)}</span>` : ''}
              ${subj.next.room ? `<span class="bd">${esc(subj.next.room)}</span>` : ''}
              ${subj.next.link ? `<a class="link" href="${esc(subj.next.link)}" target="_blank" rel="noopener">Ссылка на занятие ↗</a>` : ''}
            </div>
          </div>` : `<div class="mentor-next-class empty"><span class="mu">В загруженном расписании пар по этому предмету нет — загляни в СДО или уточни у преподавателя.</span></div>`}

          <div class="mentor-why">
            <span class="mentor-why-ico" aria-hidden="true">${ic('bulb')}</span>
            <p>${subj.next ? `Следующая пара — ${esc((mentorTypeShort(subj.next.ty) || 'занятие').toLowerCase())} ${esc(mentorDayLabel(subj.next.iso).toLowerCase())}. Отметь пункты ниже, чтобы не прийти неподготовленным.` : 'Пар в расписании пока нет, поэтому чек-лист помогает держать предмет в поле зрения и готовиться к аттестации.'}</p>
          </div>

          <div class="mentor-checklist">
            <div class="mentor-block-head">
              <span class="kicker">${subj.next ? 'Что сделать до пары' : 'Что сделать по предмету'}</span>
              <span class="mu">${prep.done}/${prep.total} готово</span>
            </div>
            <div class="mentor-checks" role="group" aria-label="Чек-лист подготовки">
              ${prep.items.map(it => `<button type="button" class="mentor-check ${it.done ? 'on' : ''}" data-a="mentor-check" data-v="${esc(prep.key)}" data-i="${esc(it.id)}" aria-pressed="${it.done}">
                <span class="mentor-check-box" aria-hidden="true">${it.done ? ic('check') : ''}</span>
                <span class="mentor-check-text">${esc(it.label)}</span>
              </button>`).join('')}
            </div>
          </div>

          ${subj.classes.length > 1 ? `<div class="mentor-upcoming">
            <span class="kicker">Дальше в расписании</span>
            <div class="mentor-class-list">
              ${subj.classes.slice(1, 4).map(c => `<span class="mentor-class-chip"><b>${esc(mentorDayLabel(c.iso))}</b> ${esc(c.s)}–${esc(c.e)}${c.ty ? ` · ${esc(mentorTypeShort(c.ty))}` : ''}${c.room ? ` · ${esc(c.room)}` : ''}</span>`).join('')}
            </div>
          </div>` : ''}

          <div class="mentor-subj-tasks">
            <div class="mentor-block-head">
              <span class="kicker">Твои задачи по предмету</span>
              <span class="mu">${subj.tasks.length ? `${subj.tasks.length} в работе` : 'активных нет'}</span>
            </div>
            ${subj.tasks.length
                ? `<div class="mentor-task-list">${subj.tasks.slice(0, 4).map(k => {
                    const p = prio(k);
                    return `<button type="button" class="mentor-task" data-a="tab" data-v="tasks">
                      <b>${esc(k.t)}</b>
                      <small>${esc(dlT(k))} · ~${est(k)} ч · ${esc(p.lbl)}</small>
                    </button>`;
                }).join('')}</div>`
                : `<p class="mu mentor-empty-line">Дедлайнов по предмету нет. Если задали работу — добавь её, и она появится здесь с приоритетом и сроком.</p>`}
          </div>

          <div class="mentor-questions">
            <div class="mentor-block-head">
              <span class="kicker">О чём спросить преподавателя</span>
              <span class="mu">${subj.teachers.length ? esc(subj.teachers[0]) : 'до пары'}</span>
            </div>
            <ul class="mentor-q-list">
              ${mentorSubjectQuestions(subj).map(q => `<li>${esc(q)}</li>`).join('')}
            </ul>
          </div>

          <div class="mentor-guide-actions">
            <button type="button" class="btn" data-a="mentor-subject-task" data-v="${esc(subj.key)}">Добавить задачу по предмету</button>
            <button type="button" class="ghost" data-a="mentor-subject-plan" data-v="${esc(subj.key)}">Подготовка 30 мин в календарь</button>
            <button type="button" class="ghost" data-a="mentor-ask-subject" data-v="${esc(subj.key)}">Спросить наставника ${ic('arrow')}</button>
            <button type="button" class="ghost" data-a="tab" data-v="cal">Открыть расписание</button>
          </div>
        </article>
      </div>
    </section>`;
}

function getAiScenarioInsight(code) {
    const off = S.off;
    const cp = off ? 'Копия расписания' : 'Расписание Мосполитеха';
    const sd = off ? 'Копия заданий' : 'План заданий';
    const camp = getCampus(), baseWay = baseTravelMins(), minsWay = travelMins();

    if (code === 'route') {
        return {
            title: `Оптимальный маршрут до ${camp.dat}`,
            text: `Дорога от ${fromLabel()} до адреса ${camp.addr} (${camp.metro}) занимает ~${baseWay} мин, с учётом буфера ${SAFETY_BUFFER} мин — ровно ${minsWay} мин.`,
            src: ['Навигация и Яндекс.Карты', camp.metro],
            conf: 94,
            act: ['tab', 'nav', 'Открыть карту и варианты']
        };
    }
    if (code === 'tasks') {
        const k = ranked()[0];
        if (!k) {
            return {
                title: 'Заданий пока нет',
                text: 'Добавьте свои задания с датой сдачи на вкладке «Задания» — приложение рассчитает приоритет, трудоёмкость и время старта.',
                src: [sd],
                conf: off ? 70 : 97,
                act: ['tab', 'tasks', 'Перейти к заданиям']
            };
        }
        const p = prio(k);
        return {
            title: `Разбор дедлайна: ${k.t}`,
            text: `Предмет «${k.c}», сдача ${dlT(k).toLowerCase()}. Прогноз трудоёмкости ~${est(k)} ч (сложность ${k.d.toFixed(1)} из 5, коэф. ${subjectCoeff(k).toFixed(2)}×). Начать стоит не позже: ${p.start}.`,
            src: [sd, 'Калибровка сложности'],
            conf: off ? 62 : 91,
            act: ['tab', 'tasks', 'Перейти к заданиям']
        };
    }
    if (code === 'rooms') {
        const c = S.ev.filter(x => x.st);
        const changesTxt = c.length
            ? 'Зафиксированы изменения: ' + c.map(x => `«${x.t}» (${DAYS[x.d][0]}) — ${x.st === 'x' ? 'отменено' : 'перенесено на ' + x.s}`).join('; ') + '.'
            : 'Переносов и отмен в расписании не обнаружено. Аудитории указаны в карточках занятий.';
        return {
            title: 'Сводка расписания',
            text: `Сегодня занятий: ${dayPairsForIso(TODAY_ISO).length}. ${changesTxt} Основной учебный корпус: ${camp.name} (${camp.addr}).`,
            src: [cp, 'Уведомления старосты'],
            conf: off ? 60 : 95,
            act: ['tab', 'cal', 'Открыть расписание']
        };
    }
    const w = wakeInfo();
    if (!w) {
        return {
            title: 'Режим сна и утреннего выхода',
            text: 'На завтра занятий в расписании не стоит — будильник можно не ставить на раннее утро.',
            src: [cp],
            conf: 96,
            act: ['tab', 'cal', 'Проверить календарь']
        };
    }
    return {
        title: `Подъём в ${fmt(w.up)} · Выход в ${fmt(w.dep)}`,
        text: `Завтра первое занятие — «${w.p.t}» в ${w.p.s}. С учётом дороги (${w.minsWay} мин) и утреннего резерва (${w.res} мин) выходить нужно в ${fmt(w.dep)}, а вставать в ${fmt(w.up)}.`,
        src: [cp, 'Авторасчёт маршрута'],
        conf: off ? 64 : 93,
        act: ['alarm', fmt(w.up), `Поставить напоминание на ${fmt(w.up)}`]
    };
}

const parseIsoDate = iso => {
    const [y, m, d] = String(iso || '').split('-').map(Number);
    return new Date(y || 1970, (m || 1) - 1, d || 1);
};
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const fmtDayMonth = iso => {
    const d = parseIsoDate(iso);
    return `${d.getDate()} ${RU_MONTHS_GEN[d.getMonth()]}`;
};
const fullDateLabel = iso => {
    const d = parseIsoDate(iso);
    return `${d.getDate()} ${RU_MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}`;
};
const capFirst = s => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);

const FB_KEYS = ['easy', 'norm', 'hard', 'xhard'];
const FB_LABELS = { easy: 'Легко', norm: 'Норма', hard: 'Сложно', xhard: 'Очень сложно' };
const fbKey = v => {
    if (FB_KEYS.includes(v)) return v;
    if (v === 'easier') return 'easy';
    if (v === 'harder') return 'hard';
    if (v === 'expected') return 'norm';
    return '';
};
const FB_DELTA = { easy: -0.6, norm: 0, hard: 0.5, xhard: 1.0 };
const FB_SUBJ_DELTA = { easy: -0.03, norm: 0, hard: 0.03, xhard: 0.06 };

function attSubjects() {
    const map = new Map();
    const seen = new Set();
    [S.baseStudyDays || {}, S.remoteStudyDays || {}].forEach(src => {
        Object.keys(src).forEach(iso => {
            (src[iso] || []).forEach(item => {
                if (!item || !item.subject) return;
                const parts = String(item.time || '').split('-');
                const s = (parts[0] || '').trim();
                const e = (parts[1] || '').trim();
                const key = `${iso}|${item.subject}|${s}`;
                if (seen.has(key)) return;
                seen.add(key);
                if (!map.has(item.subject)) map.set(item.subject, { subject: item.subject, lessons: [] });
                map.get(item.subject).lessons.push({
                    key, iso, s, e,
                    type: item.type || '',
                    room: Array.isArray(item.audience) ? item.audience.join(', ') : ''
                });
            });
        });
    });
    return Array.from(map.values()).map(g => {
        g.lessons.sort((a, b) => a.iso.localeCompare(b.iso) || a.s.localeCompare(b.s));
        g.total = g.lessons.length;
        g.present = g.lessons.filter(l => S.attendance[l.key] === 'p').length;
        g.missed = g.lessons.filter(l => S.attendance[l.key] === 'm').length;
        g.marked = g.present + g.missed;
        return g;
    }).sort((a, b) => b.total - a.total || a.subject.localeCompare(b.subject, 'ru'));
}

function attMark(subject, status) {
    const group = attSubjects().find(g => g.subject === subject);
    if (!group) return toast('Предмет не найден в расписании');
    const next = group.lessons.find(l => !S.attendance[l.key]);
    if (!next) return toast('Все занятия по предмету уже отмечены');
    S.attendance[next.key] = status === 'm' ? 'm' : 'p';
    saveLocalState();
    persistSessionToServer();
    render();
    toast(`${subject}: ${status === 'm' ? 'пропуск' : 'посещение'} · ${fmtDayMonth(next.iso)}, ${next.s}`);
}

function attWarning(total, missed) {
    const required = Math.ceil(total * 0.75);
    const allowed = total - required;
    const safe = allowed - missed;
    if (missed > allowed) {
        return { danger: true, text: `Порог допуска превышен: пропущено ${missed} из ${total} занятий, допустимо ${allowed} (75%).` };
    }
    if (allowed === 0) {
        return { danger: false, text: `Допустимых пропусков нет: порог 75% требует посетить все ${total} ${pl(total, ['занятие', 'занятия', 'занятий'])}.` };
    }
    if (safe === 0) {
        return { danger: true, text: 'Порог допуска (75%) на границе: безопасных пропусков не осталось.' };
    }
    return {
        danger: false,
        text: `Остал${safe === 1 ? 'ся' : 'ось'} ${safe} безопасн${safe === 1 ? 'ый' : 'ых'} пропуск${safe === 1 ? '' : 'ов'} до порога допуска к зачёту (75%).`
    };
}

function renderAttendanceCard() {
    const subjects = attSubjects();
    const openAttr = S.attOpen ? ' open' : '';
    if (!subjects.length) {
        return `<details class="card att-card att-collapse"${openAttr}>
          <summary class="att-summary">
            <span class="att-summary-main"><span class="kicker">Посещаемость</span><b>Допуск к зачёту</b></span>
            <span class="att-summary-right"><em class="bd">Порог 75%</em><span class="att-chevron">▾</span></span>
          </summary>
          <div class="att-body"><p class="mu att-empty">Расписание группы ещё не загружено — посещаемость появится автоматически после его загрузки.</p></div>
        </details>`;
    }
    const worst = subjects.reduce((acc, g) => {
        const pct = g.total ? g.present / g.total : 0;
        return !acc || pct < acc.pct ? { pct, subject: g.subject } : acc;
    }, null);
    return `<details class="card att-card att-collapse"${openAttr}>
      <summary class="att-summary">
        <span class="att-summary-main">
          <span class="kicker">Посещаемость</span>
          <b>Допуск к зачёту</b>
          <small class="mu">${subjects.length} ${pl(subjects.length, ['предмет', 'предмета', 'предметов'])} · минимум ${Math.round((worst ? worst.pct : 0) * 100)}% посещений</small>
        </span>
        <span class="att-summary-right"><em class="bd">Порог 75%</em><span class="att-chevron">▾</span></span>
      </summary>
      <div class="att-body">
        <div class="att-head">
          <div><p class="mu">Отмечайте занятие в один клик. Порог допуска — 75%.</p></div>
        </div>
        <div class="att-list">
          ${subjects.map(g => {
              const pct = g.total ? Math.round((g.present / g.total) * 100) : 0;
              const warn = attWarning(g.total, g.missed);
              const next = g.lessons.find(l => !S.attendance[l.key]);
              const enc = encodeURIComponent(g.subject);
              return `<div class="att-row">
                <div class="att-row-head">
                  <b>${esc(g.subject)}</b>
                  <span>${g.present} из ${g.total} занятий · ${pct}%</span>
                </div>
                <div class="bar att-bar"><i style="width:${pct}%"></i></div>
                <div class="att-foot">
                  <span class="att-warn ${warn.danger ? 'danger' : ''}">${esc(warn.text)}</span>
                  <div class="att-actions">
                    <button type="button" class="ghost att-btn" data-a="att-mark" data-v="${enc}:p" ${next ? '' : 'disabled'}>Посещено</button>
                    <button type="button" class="ghost att-btn" data-a="att-mark" data-v="${enc}:m" ${next ? '' : 'disabled'}>Пропуск</button>
                  </div>
                </div>
                ${next ? `<small class="att-next mu">Следующее для отметки: ${esc(fmtDayMonth(next.iso))}, ${esc(next.s)}–${esc(next.e)}${next.room ? ` · ${esc(next.room)}` : ''}</small>` : '<small class="att-next mu">Все занятия в загруженном расписании отмечены.</small>'}
              </div>`;
          }).join('')}
        </div>
      </div>
    </details>`;
}

function isLastFridayOfMonth(d) {
    if (d.getDay() !== 5) return false;
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return d.getDate() + 7 > last.getDate();
}

function zoneStatus(z) {
    const now = new Date();
    if (z.sanitary && isLastFridayOfMonth(now)) return { cls: 'warn', label: 'Санитарный день' };
    if (!z.days) return { cls: 'info', label: 'Пн–Пт · режим библиотеки' };
    const day = now.getDay();
    const span = z.days[day];
    const minsNow = now.getHours() * 60 + now.getMinutes();
    if (!span) return { cls: 'closed', label: 'Закрыто · выходной' };
    if (minsNow < span[0]) return { cls: 'soon', label: `Откроется в ${fmt(span[0])}` };
    if (minsNow >= span[1]) return { cls: 'closed', label: 'Закрыто до следующего рабочего дня' };
    return { cls: 'open', label: `Открыто до ${fmt(span[1])}` };
}

function isTaskSelected(k) {
    return S.selectedTasks.some(id => String(id) === String(k.id));
}

function renderTaskBulkBar() {
    const ids = new Set(S.selectedTasks.map(String));
    const chosen = S.tasks.filter(k => ids.has(String(k.id)));
    if (!chosen.length) return '';
    return `<div class="card task-bulk-bar">
      <div class="task-bulk-info"><b>Выбрано заданий: ${chosen.length}</b><span class="mu">Ctrl / Alt + клик по карточке добавляет и убирает задания из выделения.</span></div>
      <div class="task-bulk-actions">
        <button type="button" class="ghost sm" data-a="task-bulk-done">Выполнить выбранные</button>
        <button type="button" class="ghost sm task-del" data-a="task-bulk-del">Удалить выбранные (${chosen.length})</button>
        <button type="button" class="ghost sm" data-a="task-bulk-clear">Снять выделение</button>
      </div>
    </div>`;
}

function renderTaskCard(k, doneMode = false) {
    const p = prio(k);
    const due = taskDueDate(k);
    const overdue = !doneMode && due && due.getTime() < Date.now();
    const fb = fbKey(k.lastFeedback);
    const sel = isTaskSelected(k);
    const srcBadge = k.src === 'sdo' ? ' <em class="task-src">из СДО</em>' : '';
    const selBadge = sel ? '<em class="bd task-sel-badge">✓ Выбрано</em>' : '';
    const effortBtns = FB_KEYS.map(key => `<button type="button" class="effort-btn ${fb === key ? 'on' : ''}" data-a="fb" data-v="${k.id}:${key}" aria-pressed="${fb === key}">${FB_LABELS[key]}</button>`).join('');
    if (doneMode) {
        return `<div class="card task done ${sel ? 'selected' : ''}" data-task-id="${esc(String(k.id))}">
          <div class="task-top">
            <div>
              <b class="task-title">${esc(k.t)}</b>
              <div class="task-meta">${esc(k.c)}${srcBadge} · Срок был: ${esc(dlT(k))}</div>
            </div>
            <span class="task-badges">${selBadge}<em class="bd ok">Выполнено</em></span>
          </div>
          <div class="task-foot">
            <span class="mu">${k.doneAt ? `Отмечено ${fmtDateTime(new Date(k.doneAt))}` : 'Завершено'}</span>
            <div class="task-actions">
              <button type="button" class="ghost sm task-act task-done-btn" data-a="toggle-task" data-v="${k.id}">Вернуть</button>
              <button type="button" class="ghost sm task-act task-del" data-a="del-task" data-v="${k.id}">Удалить</button>
            </div>
          </div>
        </div>`;
    }
    return `<div class="card task ${overdue ? 'overdue' : ''} ${sel ? 'selected' : ''}" data-task-id="${esc(String(k.id))}">
      <div class="task-top">
        <div>
          <b class="task-title">${esc(k.t)}</b>
          <div class="task-meta">${esc(k.c)}${srcBadge} · Срок: ${esc(dlT(k))}</div>
        </div>
        <span class="task-badges">${selBadge}<em class="bd ${p.lbl === 'Срочно' || overdue ? 'w' : 'ok'}">${overdue ? 'Просрочено' : esc(p.lbl)}</em></span>
      </div>
      <div class="bar task-bar"><i style="width:${Math.min(100, Math.round(k.d * 20))}%"></i></div>
      <div class="task-meta">Оценка трудоёмкости: ~${est(k)} ч · Начать не позже: ${esc(p.start)}</div>
      <div class="effort-wrap">
        <small class="effort-caption">Оцените фактическую сложность после выполнения</small>
        <div class="effort-scale" role="group" aria-label="Фактическая сложность">${effortBtns}</div>
      </div>
      <div class="task-foot">
        <span class="mu">Сложность ${k.d.toFixed(1)} из 5</span>
        <div class="task-actions">
          <button type="button" class="ghost sm task-act task-done-btn" data-a="toggle-task" data-v="${k.id}">Готово</button>
          <button type="button" class="ghost sm task-act" data-a="task-edit" data-v="${k.id}">Изменить</button>
          <button type="button" class="ghost sm task-act task-del" data-a="del-task" data-v="${k.id}">Удалить</button>
        </div>
      </div>
    </div>`;
}

function sessionPlan() {
    const raw = S.remoteSessionDays || {};
    const exams = [];
    Object.keys(raw).sort().forEach(iso => {
        if (iso < TODAY_ISO) return;
        (raw[iso] || []).forEach(item => {
            const parts = String(item.time || '').split('-');
            exams.push({
                iso,
                s: (parts[0] || '').trim(),
                e: (parts[1] || '').trim(),
                subject: item.subject || 'Аттестация',
                type: typeLabel(item.type) || 'Аттестация',
                room: Array.isArray(item.audience) ? item.audience.join(', ') : ''
            });
        });
    });
    exams.sort((a, b) => a.iso.localeCompare(b.iso) || a.s.localeCompare(b.s));
    const dates = Array.from(new Set(exams.map(e => e.iso))).sort();
    const windows = [];
    for (let i = 0; i < dates.length - 1; i++) {
        const startIso = isoOfDate(addDays(parseIsoDate(dates[i]), 1));
        const endIso = isoOfDate(addDays(parseIsoDate(dates[i + 1]), -1));
        const days = Math.round((parseIsoDate(endIso) - parseIsoDate(startIso)) / 86400000) + 1;
        if (days >= 2) windows.push({ startIso, endIso, days, afterExam: dates[i], beforeExam: dates[i + 1] });
    }
    const lastExam = dates[dates.length - 1] || '';
    const meta = (S.scheduleMeta && S.scheduleMeta.session) || {};
    if (lastExam && meta.to) {
        const startIso = isoOfDate(addDays(parseIsoDate(lastExam), 1));
        if (startIso <= meta.to) {
            const days = Math.round((parseIsoDate(meta.to) - parseIsoDate(startIso)) / 86400000) + 1;
            if (days >= 2) windows.push({ startIso, endIso: meta.to, days, afterLast: true });
        }
    }
    windows.sort((a, b) => b.days - a.days || a.startIso.localeCompare(b.startIso));
    return { exams, dates, windows, best: windows[0] || null, lastExam, horizonTo: meta.to || '' };
}

function renderSessionPlanner() {
    if (S.sessionLoading && !Object.keys(S.remoteSessionDays || {}).length) {
        return `<div class="card session-card">
          <div class="session-head"><div><span class="kicker">Планировщик сессии</span><h2>Загружаем расписание сессии…</h2></div></div>
        </div>`;
    }
    const plan = sessionPlan();
    if (!plan.exams.length) {
        return `<div class="card session-card">
          <div class="session-head"><div><span class="kicker">Планировщик сессии</span><h2>Аттестации не найдены</h2><p class="mu">В расписании сессии вашей группы нет экзаменов и зачётов на ближайший период.</p></div></div>
        </div>`;
    }
    const best = plan.best;
    const lastLabel = plan.lastExam ? fmtDayMonth(plan.lastExam) : '—';
    return `<div class="card session-card">
      <div class="session-head">
        <div>
          <span class="kicker">Планировщик сессии</span>
          <h2>${best ? `Свободное окно для поездки домой: с ${esc(fmtDayMonth(best.startIso))} по ${esc(fmtDayMonth(best.endIso))} (${best.days} ${pl(best.days, ['день', 'дня', 'дней'])} без экзаменов)` : 'Свободных интервалов для поездки нет'}</h2>
          <p class="mu">${best ? `Начало окна: ${DAYS_SHORT[(parseIsoDate(best.startIso).getDay() + 6) % 7]}, ${esc(fmtDayMonth(best.startIso))}` : 'Между аттестациями нет интервалов от двух дней'} · Последний экзамен: ${esc(lastLabel)} · Всего аттестаций: ${plan.exams.length}</p>
        </div>
        <div class="session-actions">
          ${best ? `<button type="button" class="btn sm" data-a="export-window" data-v="${best.startIso}|${best.endIso}|${best.days}">Экспортировать даты (.ics)</button>` : ''}
          ${best ? `<button type="button" class="ghost" data-a="show-window" data-v="${best.startIso}">Показать в календаре</button>` : ''}
        </div>
      </div>
      ${plan.windows.length > 1 ? `<div class="session-windows">${plan.windows.slice(0, 4).map((w, i) => `<div class="session-win ${i === 0 ? 'best' : ''}"><b>${esc(fmtDayMonth(w.startIso))} — ${esc(fmtDayMonth(w.endIso))}</b><span>${w.days} ${pl(w.days, ['день', 'дня', 'дней'])}</span></div>`).join('')}</div>` : ''}
    </div>`;
}

function icsEsc(s) {
    return String(s ?? '')
        .replace(/\\/g, '\\\\')
        .replace(/\r?\n/g, '\\n')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,');
}
function icsFold(line) {
    const enc = new TextEncoder();
    const out = [];
    let cur = '';
    let bytes = 0;
    for (const ch of String(line)) {
        const b = enc.encode(ch).length;
        if (bytes + b > 73) {
            out.push(cur);
            cur = ' ' + ch;
            bytes = 1 + b;
        } else {
            cur += ch;
            bytes += b;
        }
    }
    out.push(cur);
    return out.join('\r\n');
}
const icsUtcStamp = (d = new Date()) => `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}Z`;
const icsLocalStamp = (iso, hm) => `${String(iso).replace(/-/g, '')}T${String(hm || '00:00').replace(':', '')}00`;
const ICS_TZ = [
    'BEGIN:VTIMEZONE',
    'TZID:Europe/Moscow',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0300',
    'TZOFFSETTO:+0300',
    'TZNAME:MSK',
    'END:STANDARD',
    'END:VTIMEZONE'
];
function campusForRoom(room) {
    const r = String(room || '').toLowerCase().replace(/^ауд\.?\s*/i, '').replace(/\s+/g, '');
    if (/^ав|автозавод/.test(r)) return CAMPUSES.find(c => c.id === 'av') || CAMPUSES[0];
    if (/^пр|пряниш/.test(r)) return CAMPUSES.find(c => c.id === 'pr') || CAMPUSES[0];
    if (/^пк|корчагин/.test(r)) return CAMPUSES.find(c => c.id === 'pk') || CAMPUSES[0];
    return CAMPUSES.find(c => c.id === 'bs') || CAMPUSES[0];
}

function buildScheduleIcs(days = 7) {
    const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Московский Политех//Учебный портал//RU',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'X-WR-CALNAME:Московский Политех — занятия',
        'X-WR-TIMEZONE:Europe/Moscow',
        ...ICS_TZ
    ];
    const now = new Date();
    const stamp = icsUtcStamp(now);
    const travel = travelMins();
    let count = 0;
    for (let off = 0; off < days; off++) {
        const iso = isoOfDate(addDays(now, off));
        dayPairsForIso(iso).forEach((p, idx) => {
            const startAbs = mins(p.s);
            const depAbs = startAbs - travel;
            const roomRaw = String(p.r || '').replace(/^ауд\.?\s*/i, '').trim();
            const campus = campusForRoom(roomRaw || p.r);
            const location = `${roomRaw ? `аудитория ${roomRaw}, ` : ''}${campus.name}, ${campus.addr}`;
            const summary = `${p.t}${p.ty ? ` — ${typeLabel(p.ty)}` : ''}`;
            const descParts = [];
            if (p.ty) descParts.push(`Тип: ${typeLabel(p.ty)}`);
            if (Array.isArray(p.teachers) && p.teachers.length) descParts.push(`Преподаватель: ${p.teachers.join(', ')}`);
            descParts.push(`Выход из дома: ${fmt(depAbs)}`);
            descParts.push(`Дорога с запасом: ${travel} мин`);
            lines.push(
                'BEGIN:VEVENT',
                `UID:mp-${iso}-${idx}-${Math.abs(startAbs)}@mospolytech`,
                `DTSTAMP:${stamp}`,
                `DTSTART;TZID=Europe/Moscow:${icsLocalStamp(iso, p.s)}`,
                `DTEND;TZID=Europe/Moscow:${icsLocalStamp(iso, p.e)}`,
                `SUMMARY:${icsEsc(summary)}`,
                `LOCATION:${icsEsc(location)}`,
                `DESCRIPTION:${icsEsc(descParts.join('\n'))}`,
                'BEGIN:VALARM',
                'ACTION:DISPLAY',
                `DESCRIPTION:${icsEsc(`Выход из дома в ${fmt(depAbs)} — пора собираться`)}`,
                `TRIGGER:-PT${travel + 45}M`,
                'END:VALARM',
                'END:VEVENT'
            );
            count++;
        });
    }
    lines.push('END:VCALENDAR');
    return { ics: lines.map(icsFold).join('\r\n') + '\r\n', count };
}

function buildWindowIcs(startIso, endIso) {
    const stamp = icsUtcStamp(new Date());
    const endExclusive = isoOfDate(addDays(parseIsoDate(endIso), 1));
    const startDate = String(startIso).replace(/-/g, '');
    const endDate = String(endExclusive).replace(/-/g, '');
    const days = Math.round((parseIsoDate(endIso) - parseIsoDate(startIso)) / 86400000) + 1;
    const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Московский Политех//Учебный портал//RU',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        `UID:mp-window-${startDate}-${endDate}@mospolytech`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${startDate}`,
        `DTEND;VALUE=DATE:${endDate}`,
        `SUMMARY:${icsEsc('Свободное окно для поездки домой')}`,
        `DESCRIPTION:${icsEsc(`${days} ${pl(days, ['день', 'дня', 'дней'])} без экзаменов: с ${fmtDayMonth(startIso)} по ${fmtDayMonth(endIso)}`)}`,
        'END:VEVENT',
        'END:VCALENDAR'
    ];
    return lines.map(icsFold).join('\r\n') + '\r\n';
}

function downloadFile(filename, content, mime) {
    try {
        const blob = new Blob([content], { type: mime || 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (_) {
        toast('Не удалось сохранить файл');
    }
}

const DAYS_FULL = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
const DAYS_TO_PREP = ['воскресенье', 'понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу'];
const formatCountdown = m => {
    const v = Math.max(0, Math.round(m));
    if (v >= 1440) {
        const d = Math.floor(v / 1440);
        const h = Math.floor((v % 1440) / 60);
        return `${d} д ${h} ч`;
    }
    return v >= 60 ? `${Math.floor(v / 60)} ч ${pad2(v % 60)} мин` : `${v} мин`;
};
function nextLessonWhenLabel(nx, now = new Date()) {
    if (!nx) return 'до следующего занятия';
    const off = nx.dayOffset || 0;
    if (off <= 0) return 'до следующего занятия';
    if (off === 1) return 'до занятия завтра';
    if (off >= 2 && off <= 6) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + off);
        return `до занятия в ${DAYS_TO_PREP[d.getDay()]}`;
    }
    return `до занятия через ${off} ${pl(off, ['день', 'дня', 'дней'])}`;
}
function homeScheduleTarget(now = new Date()) {
    const todayIso = isoOfDate(now);
    const nowM = now.getHours() * 60 + now.getMinutes();
    const todayPairs = dayPairsForIso(todayIso);
    const lastEnd = todayPairs.length ? Math.max(...todayPairs.map(p => mins(p.e))) : -1;
    const switched = todayPairs.length > 0 && nowM >= lastEnd + 60;
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (switched ? 1 : 0));
    return { iso: isoOfDate(d), isTomorrow: switched, date: d, todayIso };
}
function dayCardState(now = new Date()) {
    const nowM = now.getHours() * 60 + now.getMinutes();
    const list = dayPairsForIso(TODAY_ISO);
    return {
        list,
        nowM,
        current: list.find(p => mins(p.s) <= nowM && mins(p.e) > nowM),
        next: list.find(p => mins(p.s) > nowM)
    };
}
function renderDayCard() {
    const box = $('#daycard');
    if (!box) return;
    const now = new Date();
    const st = dayCardState(now);
    const w = wakeInfo();
    const travel = travelMins();
    const dateTitle = `${DAYS_FULL[now.getDay()]}, ${now.getDate()} ${RU_MONTHS_GEN[now.getMonth()]}`;
    let statusMain = '';
    let statusSub = '';
    if (st.current) {
        statusMain = 'Сейчас идёт';
        statusSub = `${st.current.t} · до ${st.current.e}`;
    } else if (st.next) {
        statusMain = `До занятия ${formatCountdown(mins(st.next.s) - st.nowM)}`;
        statusSub = `${st.next.t} · ${st.next.r || 'аудитория уточняется'}`;
    } else if (st.list.length) {
        statusMain = 'Занятия завершены';
        statusSub = w ? `Завтра первое занятие в ${w.p.s} · ${w.p.t}` : 'Завтра занятий нет';
    } else {
        statusMain = 'Сегодня занятий нет';
        statusSub = w ? `Завтра первое занятие в ${w.p.s} · ${w.p.t}` : 'Завтра занятий тоже нет';
    }
    const exitTime = st.next ? fmt(mins(st.next.s) - travel) : (w ? fmt(w.dep) : '');
    box.innerHTML = `
      <div class="dc-top">
        <div class="dc-who"><span class="dc-date">${esc(dateTitle)}</span><span class="dc-group">Группа ${esc(S.group)}</span></div>
        <button type="button" class="dc-close" data-a="close-day-card" aria-label="Закрыть карточку дня">✕</button>
      </div>
      <div class="dc-hero">
        <div class="dc-clock" data-dc-clock>${hhmmNow(now)}</div>
        <div class="dc-status"><b>${esc(statusMain)}</b><span>${esc(statusSub)}</span></div>
        ${exitTime ? `<div class="dc-exit">${st.next ? 'Выход из дома' : 'Выход завтра'}: <b>${exitTime}</b> · дорога ${travel} мин</div>` : ''}
      </div>
      <div class="dc-list">
        ${st.list.length ? st.list.map(p => {
            const cat = evCat({ ...p, k: 'pair' });
            const isCur = st.current && p === st.current;
            const isNext = st.next && p === st.next;
            return `<div class="dc-row ${isCur ? 'now' : ''} ${isNext ? 'next' : ''} ${cat}">
              <div class="dc-time">${esc(p.s)}<small>${esc(p.e)}</small></div>
              <div class="dc-info"><b>${esc(p.t)}</b><span>${esc(p.r || 'Аудитория уточняется')}${p.ty ? ` · ${esc(typeLabel(p.ty))}` : ''}</span></div>
              ${isCur ? '<em class="dc-chip">сейчас</em>' : isNext ? `<em class="dc-chip">через ${esc(formatCountdown(mins(p.s) - st.nowM))}</em>` : ''}
            </div>`;
        }).join('') : `<div class="dc-empty"><b>Свободный день</b><span>${w ? `Завтра первое занятие в ${fmt(w.p.s)} · ${esc(w.p.t)}. Подъём в ${fmt(w.up)}, выход в ${fmt(w.dep)}.` : 'На завтра занятия не назначены.'}</span></div>`}
      </div>
      <div class="dc-foot"><span>Московский Политех · ${esc(getCampus().name)}</span><span>${st.list.length ? `Занятий сегодня: ${st.list.length}` : 'Расписание на сегодня'}</span></div>
    `;
}
function openDayCard() {
    S.dayCardOpen = true;
    const ov = $('#daycard-overlay');
    if (ov) ov.hidden = false;
    document.body.classList.add('modal-open');
    renderDayCard();
    clearInterval(S.dayCardTimer);
    S.dayCardTimer = setInterval(() => { if (S.dayCardOpen) renderDayCard(); }, 15000);
}
function closeDayCard() {
    S.dayCardOpen = false;
    clearInterval(S.dayCardTimer);
    S.dayCardTimer = null;
    const ov = $('#daycard-overlay');
    if (ov) ov.hidden = true;
    document.body.classList.remove('modal-open');
}

async function loadFreeRooms(force = false) {
    if (S.freeRoomsLoading && !force) return;
    clearTimeout(S.freeRoomsTimer);
    S.freeRoomsLoading = true;
    if (S.tab === 'nav') render();
    const campusAtRequest = S.campusId;
    try {
        const res = await fetch(`/api/rooms/free?campus=${encodeURIComponent(campusAtRequest)}&date=${encodeURIComponent(TODAY_ISO)}&at=${encodeURIComponent(hhmmNow())}&duration=90&group=${encodeURIComponent(S.group || '')}${force ? '&refresh=1' : ''}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Сервис аудиторий временно недоступен');
        S.freeRooms = { ...data, campus: campusAtRequest, error: '' };
        S.freeRoomsLoading = !!data.loading;
    } catch (e) {
        S.freeRooms = { campus: campusAtRequest, rooms: [], loading: false, error: e.message || 'Не удалось загрузить аудитории', scanned: 0, total: 0, at: hhmmNow(), duration: 90 };
        S.freeRoomsLoading = false;
    }
    if (S.tab === 'nav') render();
    if (S.freeRooms && S.freeRooms.loading && S.tab === 'nav') {
        S.freeRoomsTimer = setTimeout(() => {
            if (S.tab === 'nav' && S.freeRooms && S.freeRooms.loading) loadFreeRooms(false);
        }, 1600);
    }
}

function renderZonesCard() {
    const camp = getCampus();
    const zones = STUDY_ZONES[S.campusId] || [];
    const data = S.freeRooms && S.freeRooms.campus === S.campusId ? S.freeRooms : null;
    const loading = S.freeRoomsLoading || !!(data && data.loading);
    const scanned = data ? (data.scanned || 0) : 0;
    const total = data ? (data.total || 0) : 0;
    const failed = data ? (data.failed || 0) : 0;
    const targets = data && Array.isArray(data.targets) ? data.targets : [];
    const totalGroups = total || targets.length;
    const ownGroup = String(S.group || '').trim();
    const ownIncluded = !!ownGroup && (targets.length ? targets.includes(ownGroup) : true);
    const othersCnt = targets.length
        ? targets.filter(g => !ownGroup || g !== ownGroup).length
        : Math.max(0, totalGroups - (ownIncluded ? 1 : 0));
    const groupsWord = n => `${n} ${pl(n, ['группа', 'группы', 'групп'])}`;
    const sampleText = loading
        ? `Проверено ${scanned} из ${totalGroups || '…'} ${pl(totalGroups || 0, ['группы', 'групп', 'групп'])}`
        : (totalGroups
            ? `Проверено ${groupsWord(scanned)}${failed ? ` · не ответили: ${failed}` : ''}`
            : 'Расписание групп пока не проверено');
    const scopeText = ownGroup && ownIncluded
        ? `ваша группа ${ownGroup}${othersCnt ? ` и ещё ${othersCnt} ${pl(othersCnt, ['группа', 'группы', 'групп'])} из других направлений` : ''}`
        : `${totalGroups ? groupsWord(totalGroups) : 'выборка групп'} из разных направлений`;
    const at = data && data.at ? data.at : hhmmNow();
    const duration = (data && data.duration) || 90;
    const endWin = fmt(mins(at) + duration);
    const rooms = data && Array.isArray(data.rooms) ? data.rooms : [];
    const roomsByCorpus = loading
        ? 'проверяем свободные аудитории…'
        : data && data.error
            ? 'данные по аудиториям временно недоступны'
            : rooms.length
                ? `свободно ${rooms.length} ${pl(rooms.length, ['аудитория', 'аудитории', 'аудиторий'])} по расписанию`
                : 'свободных аудиторий по расписанию не найдено';
    const liveBadge = loading
        ? 'Проверяем аудитории…'
        : data && data.error
            ? 'Аудитории недоступны'
            : rooms.length
                ? `${rooms.length} ${pl(rooms.length, ['свободная аудитория', 'свободные аудитории', 'свободных аудиторий'])}`
                : 'Свободных аудиторий нет';
    const groupsDetails = targets.length ? `<details class="quiet-groups">
        <summary>Какие группы проверялись <span>${targets.length === totalGroups ? `все ${targets.length}` : `${targets.length} из ${totalGroups}`}</span></summary>
        <div class="quiet-group-list">${targets.map(g => `<span class="quiet-group ${ownGroup && g === ownGroup ? 'own' : ''}">${esc(g)}${ownGroup && g === ownGroup ? ' · ваша' : ''}</span>`).join('')}</div>
      </details>` : '';
    return `<div class="card zones-card">
      <div class="zones-head">
        <div>
          <span class="kicker">Учебные пространства</span>
          <h2>Коворкинги и учебные зоны корпусов</h2>
          <p class="mu">Официальные библиотечные зоны и свободные аудитории по расписанию групп.</p>
        </div>
        <span class="bd ${!loading && !(data && data.error) && rooms.length ? 'ok' : ''}">${esc(liveBadge)}</span>
      </div>
      <div class="zones-switch" role="group" aria-label="Выбор корпуса">
        ${CAMPUSES.map(c => `<button type="button" class="campus-chip ${c.id === S.campusId ? 'on' : ''}" data-a="campus" data-v="${c.id}" aria-pressed="${c.id === S.campusId}">${esc(c.name)}</button>`).join('')}
      </div>
      ${zones.length ? `<div class="zones-grid">${zones.map(z => {
          const st = zoneStatus(z);
          return `<div class="zone-card ${esc(z.tone || 'quiet')}">
            <div class="zone-head">
              <div>
                <b class="zone-name">${esc(z.name)}</b>
                <div class="zone-place">${esc(camp.name)} · ${esc(z.place)}</div>
              </div>
              <em class="zone-status ${st.cls}">${esc(st.label)}</em>
            </div>
            <div class="zone-type"><span class="zone-type-dot"></span>${esc(z.type)}</div>
            <div class="zone-features">${(z.features || []).map(f => `<span class="zone-feat">${esc(f)}</span>`).join('')}</div>
            <div class="zone-meta">
              <span>Режим работы: <b>${esc(z.hoursLabel)}</b></span>
              <span>Загруженность корпуса: <b>${esc(roomsByCorpus)}</b></span>
              ${z.note ? `<span class="zone-note">${esc(z.note)}</span>` : ''}
            </div>
            <div class="zone-foot">
              <span class="zone-live">Окно проверки ${esc(at)}–${esc(endWin)}</span>
              <button type="button" class="btn sm zone-route" data-a="zone-route" data-v="${camp.id}">Построить маршрут</button>
            </div>
          </div>`;
      }).join('')}</div>` : `<div class="zones-empty"><b>Отдельные библиотечные зоны не указаны</b><span>Для корпуса «${esc(camp.name)}» в официальном справочнике нет отдельных учебных зон. Свободные аудитории ниже рассчитаны по реальному расписанию групп.</span></div>`}
      <div class="zones-live">
        <div class="zones-live-head">
          <div>
            <span class="kicker">Свободные аудитории корпуса</span>
            <b>Где сейчас тихо · ${esc(camp.name)}</b>
            <p class="mu">Окно ${esc(at)}–${esc(endWin)} · сверяем расписание: ${esc(scopeText)}</p>
          </div>
          <div class="quiet-actions">
            <span class="bd ${!loading && scanned && !failed ? 'ok' : ''}">${esc(sampleText)}</span>
            <button type="button" class="ghost" data-a="quiet-refresh">Обновить</button>
          </div>
        </div>
        ${groupsDetails}
        ${data && data.error
            ? `<div class="quiet-empty">${esc(data.error)}</div>`
            : rooms.length
                ? `<div class="quiet-grid">${rooms.map(r => `<div class="quiet-room"><b>${esc(r.room)}</b><span>свободна до ${esc(r.freeUntil || endWin)}</span></div>`).join('')}</div>`
                : `<div class="quiet-empty">${loading
                    ? `Ищем свободные аудитории в корпусе «${esc(camp.name)}». Список появится через несколько секунд, как только ответят группы.`
                    : `В расписании проверенных групп в корпусе «${esc(camp.name)}» не нашлось аудитории, свободной в окне ${esc(at)}–${esc(endWin)}.`}</div>`}
      </div>
      <p class="zones-note"><b>Как считается:</b> проверяем ${totalGroups ? groupsWord(totalGroups) : 'выборку групп'}${ownIncluded && ownGroup ? ` — вашу ${esc(ownGroup)} и ещё ${othersCnt} ${pl(othersCnt, ['группу', 'группы', 'групп'])} из других направлений` : ''}. Аудитория попадает в список, если она есть в их расписании и в это окно там нет пары. Это выборка, а не полное расписание всех групп вуза. Статус «Открыто / Закрыто» у зон — по официальному режиму работы.</p>
    </div>`;
}

function renderQuietCard() {
    return renderZonesCard();
}

function renderAiCommandResult() {
    const r = S.aiResult;
    if (!r) return '';
    const isTask = r.kind === 'task';
    const fields = isTask
        ? [
            ['Предмет', r.subject || 'Без предмета'],
            ['Срок', `${fullDateLabel(r.iso)}, ${r.time}`],
            ['Сложность', `${Number(r.diff).toFixed(1)} из 5`]
        ]
        : [
            ['Дата', fullDateLabel(r.iso)],
            ['Время', `${r.st}–${r.en}`],
            ['Место', r.campus ? `Корпус: ${r.campus}` : 'Без привязки к корпусу']
        ];
    return `<div class="card ai-confirm ${isTask ? 'task' : 'event'}">
      <div class="ai-result-head">
        <div><span class="kicker">${isTask ? 'Задача создана' : 'Событие добавлено'}</span><b class="ai-result-title">${esc(r.title)}</b></div>
        <em class="bd ok">${isTask ? 'В задачах' : 'В календаре'}</em>
      </div>
      <div class="ai-confirm-fields">
        ${fields.map(([k, v]) => `<div class="ai-confirm-field"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}
      </div>
      <p class="ai-confirm-note mu">Распознано детерминированным парсером (правила, регулярные выражения и словари, без LLM): тип, название, ${isTask ? 'предмет, срок и сложность' : 'дата, время и корпус'}.</p>
      <div class="ai-confirm-actions">
        <button type="button" class="btn sm" data-a="ai-open">${isTask ? 'Открыть в задачах' : 'Открыть в календаре'}</button>
        <button type="button" class="ghost sm" data-a="ai-undo">Отменить</button>
      </div>
    </div>`;
}

function renderAiScenarioCard() {
    const code = S.aiScenario;
    const w = wakeInfo();
    const camp = getCampus();
    const top = ranked()[0];
    const slot = top ? freeSlotSuggestion(top) : null;

    if (code === 'wake') {
        if (!w) {
            return `<div class="card ai-result">
              <div class="ai-result-head"><div><span class="kicker">Утренний расчёт</span><b class="ai-result-title">Завтра занятий нет</b></div></div>
              <div class="ai-result-foot"><span class="mu">Будильник можно не ставить — проверьте расписание на другие дни.</span><button type="button" class="btn sm" data-a="tab" data-v="cal">Открыть расписание</button></div>
            </div>`;
        }
        return `<div class="card ai-result">
          <div class="ai-result-head">
            <div><span class="kicker">Утренний расчёт</span><b class="ai-result-title">${esc(w.p.t)} · ${esc(w.p.s)}${w.p.r ? ` · ${esc(w.p.r)}` : ''}</b></div>
            <label class="prep-select">Сборы
              <select data-a="prep-mins" aria-label="Время на утренние сборы">
                ${[20, 30, 40, 60].map(n => `<option value="${n}"${(S.prepMins || 40) === n ? ' selected' : ''}>${n} мин</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="ai-result-nums">
            <div class="ai-metric"><span>Подъём</span><b>${fmt(w.up)}</b><small>будильник</small></div>
            <div class="ai-metric"><span>Выход</span><b>${fmt(w.dep)}</b><small>из дома</small></div>
            <div class="ai-metric"><span>Дорога</span><b>${w.minsWay} мин</b><small>с запасом ${SAFETY_BUFFER} мин</small></div>
          </div>
          <div class="ai-result-foot">
            <span class="mu">Сборы ${w.prep} мин · резерв ${w.res} мин на вход</span>
            <button type="button" class="btn sm" data-a="alarm" data-v="${fmt(w.up)}">Будильник на ${fmt(w.up)}</button>
          </div>
        </div>`;
    }
    if (code === 'tasks') {
        if (!top) {
            return `<div class="card ai-result">
              <div class="ai-result-head"><div><span class="kicker">Приоритет задач</span><b class="ai-result-title">Заданий пока нет</b></div></div>
              <div class="ai-result-foot"><span class="mu">Добавьте работу — оценка и время старта появятся сразу.</span><button type="button" class="btn sm" data-a="tab" data-v="tasks">Добавить задание</button></div>
            </div>`;
        }
        const p = prio(top);
        return `<div class="card ai-result">
          <div class="ai-result-head"><div><span class="kicker">Приоритет задач</span><b class="ai-result-title">${esc(top.t)}</b></div><em class="bd ${p.lbl === 'Срочно' ? 'w' : 'ok'}">${esc(p.lbl)}</em></div>
          <div class="ai-result-nums">
            <div class="ai-metric"><span>Оценка</span><b>~${est(top)} ч</b><small>${esc(top.c)}</small></div>
            <div class="ai-metric"><span>Срок</span><b>${esc(dlT(top))}</b><small>срок сдачи</small></div>
            <div class="ai-metric"><span>Старт</span><b>${esc(p.start)}</b><small>${slot ? `${esc(slot.label)} ${esc(slot.start)}–${esc(slot.end)}` : 'свободный интервал'}</small></div>
          </div>
          <div class="ai-result-foot">
            <span class="mu">${slot ? `Свободный интервал: ${esc(slot.label)}, ${esc(slot.start)}–${esc(slot.end)}` : 'Свободный интервал не найден'}</span>
            <button type="button" class="btn sm" data-a="tab" data-v="tasks">Открыть задания</button>
          </div>
        </div>`;
    }
    if (code === 'route') {
        const baseWay = baseTravelMins();
        const ways = travelMins();
        return `<div class="card ai-result">
          <div class="ai-result-head"><div><span class="kicker">Маршрут до корпуса</span><b class="ai-result-title">${esc(capFirst(camp.dat))}</b></div></div>
          <div class="ai-result-nums">
            <div class="ai-metric"><span>В пути</span><b>${baseWay} мин</b><small>${esc(getTopTwoRoutes()[0].tag.split(' · ')[0])}</small></div>
            <div class="ai-metric"><span>С запасом</span><b>${ways} мин</b><small>+${SAFETY_BUFFER} мин на вход</small></div>
            <div class="ai-metric"><span>Выход</span><b>${w ? fmt(w.dep) : '—'}</b><small>${w ? `занятие в ${esc(w.p.s)}` : 'завтра занятий нет'}</small></div>
          </div>
          <div class="ai-result-foot">
            <span class="mu">${esc(capFirst(fromLabel()))} → ${esc(camp.addr)}</span>
            <button type="button" class="btn sm" data-a="tab" data-v="nav">Открыть карту</button>
          </div>
        </div>`;
    }
    const todayList = dayPairsForIso(TODAY_ISO);
    const changes = S.ev.filter(x => x.st);
    const nx = nextLessonInfo();
    const todayCnt = todayList.length;
    const dayWord = nx ? (nx.dayOffset === 0 ? 'сегодня' : nx.dayOffset === 1 ? 'завтра' : `через ${nx.dayOffset} дн.`) : '';
    const nextWhen = nx ? `${dayWord} · ${nx.p.t || 'занятие'}${nx.p.r ? ` · ${nx.p.r}` : ''}` : '';
    const changeItems = changes.slice(0, 2).map(x => `${x.t} — ${x.st === 'x' ? 'отменено' : `перенос на ${x.s}`}`).join('; ');
    const footText = changes.length
        ? changeItems
        : todayCnt
            ? `Первое занятие сегодня в ${todayList[0].s}${todayList[0].t ? ` · ${todayList[0].t}` : ''}${todayList[0].r ? ` · ${todayList[0].r}` : ''}`
            : nx
                ? `Ближайшее занятие: ${nextWhen}`
                : 'В ближайшие дни занятий нет';
    return `<div class="card ai-result">
      <div class="ai-result-head">
        <div><span class="kicker">Сводка расписания</span><b class="ai-result-title">${todayCnt ? `Сегодня ${todayCnt} ${pl(todayCnt, ['занятие', 'занятия', 'занятий'])}` : 'Сегодня занятий нет'}</b></div>
        <em class="bd ${changes.length ? 'w' : 'ok'}">${changes.length ? `Изменений: ${changes.length}` : 'Без переносов и отмен'}</em>
      </div>
      <div class="ai-result-nums">
        <div class="ai-metric"><span>Сегодня</span><b>${todayCnt}</b><small>${todayCnt ? `первое в ${esc(todayList[0].s)}` : 'свободный день'}</small></div>
        <div class="ai-metric"><span>Ближайшая пара</span><b>${nx ? `${esc(nx.p.s)}–${esc(nx.p.e)}` : '—'}</b><small>${nx ? esc(nextWhen) : 'в ближайшие 10 дней пар нет'}</small></div>
        <div class="ai-metric"><span>Переносы и отмены</span><b>${changes.length ? changes.length : 'Нет'}</b><small>${changes.length ? 'подробности ниже' : 'всё идёт по расписанию'}</small></div>
      </div>
      <div class="ai-result-foot">
        <span class="mu">${esc(footText)}</span>
        <button type="button" class="btn sm" data-a="tab" data-v="cal">Открыть расписание</button>
      </div>
    </div>`;
}

let persistSessionTimer = null;
function schedulePersistSession() {
    clearTimeout(persistSessionTimer);
    persistSessionTimer = setTimeout(() => { persistSessionToServer(); }, 500);
}

async function loadGroupSubjects(group) {
    const grp = String(group || S.group || '').trim().replace(/\s+/g, '').toUpperCase();
    if (!grp) return;
    try {
        const res = await fetch(`/api/subjects?group=${encodeURIComponent(grp)}`);
        if (!res.ok) return;
        const data = await res.json().catch(() => ({}));
        if (!data || !Array.isArray(data.subjects)) return;
        const list = data.subjects.map(x => String(x || '').trim()).filter(Boolean);
        if (!list.length) return;
        S.groupSubjects = list;
        const active = document.activeElement;
        const busy = active && active.closest && active.closest('.sdo-card, .task-form-card');
        if (!busy && (S.tab === 'tasks' || S.tab === 'ai') && !S.tourOpen) render();
    } catch (_) { }
}

function sdoSubjects() {
    const map = new Map();
    const add = s => {
        const v = String(s || '').split(' · ')[0].trim();
        if (!v || v === 'Без предмета') return;
        const k = v.toLowerCase();
        if (!map.has(k)) map.set(k, v);
    };
    (S.groupSubjects || []).forEach(add);
    Object.values(S.baseStudyDays || {}).flat().forEach(i => add(i && i.subject));
    Object.values(S.remoteStudyDays || {}).flat().forEach(i => add(i && i.subject));
    Object.values(S.remoteSessionDays || {}).flat().forEach(i => add(i && i.subject));
    S.tasks.forEach(t => add(t && t.c));
    return [...map.values()].sort((a, b) => a.localeCompare(b, 'ru'));
}

function guessSdoSubject(title) {
    const subjects = sdoSubjects();
    if (!subjects.length) return '';
    const text = String(title || '').toLowerCase();
    const hints = [
        [/word|ворд|excel|эксел|powerpoint|поверпоинт|access|офисн|office/i, [/офисн/i, /информатик/i]],
        [/презентац|слайд|доклад/i, [/презентац/i, /офисн/i]],
        [/документац|гост|стандарт|техническ.*документ/i, [/документац/i]],
        [/введени.*професс|професси|специальност/i, [/професс/i, /введен/i]],
        [/c\+\+|с\+\+|python|питон|java|javascript|программи|код|алгоритм|консол|visual studio|pascal|паскал|разработк/i, [/программир/i, /алгоритм/i, /информатик/i]],
        [/sql|базы данных|база данных|mysql|postgres|бд\b/i, [/баз.*данн/i, /программир/i]],
        [/матем|интеграл|дифференц|производн|предел|алгебр|геометр|матриц|вероятност/i, [/математик/i, /алгебр/i, /геометр/i]],
        [/физик|механик|термодинам|электрич|оптик|кинематик/i, [/физик/i]],
        [/хими/i, [/хими/i]],
        [/истор/i, [/истори/i]],
        [/философ/i, [/философ/i]],
        [/эконом|финанс|маркетинг|менеджмент/i, [/эконом/i, /менеджмент/i, /маркетинг/i, /финанс/i]],
        [/англ|english|немец|франц|иностран/i, [/иностран/i, /английск/i, /язык/i]],
        [/русск|сочинен|литератур/i, [/русск/i, /литератур/i]],
        [/инженерн.*граф|черчен|начертател|компас|autocad/i, [/инженерн.*граф/i, /черчен/i, /начертат/i]],
        [/физкульт|спорт/i, [/физ.*культ/i, /спорт/i]],
        [/безопасн.*жизнедеят|бжд/i, [/безопасн/i]],
        [/прав|юрид/i, [/прав/i]]
    ];
    let best = '';
    let bestScore = 0;
    subjects.forEach(subj => {
        const low = subj.toLowerCase();
        if (text.includes(low)) { best = subj; bestScore = 100; return; }
        let score = 0;
        const words = low.replace(/[^a-zа-яё0-9\s]/g, ' ').split(/\s+/).filter(w => w.length >= 4 && !['для', 'при', 'или', 'курс', 'основы', 'язык'].includes(w));
        words.forEach(w => {
            const stem = w.slice(0, Math.min(w.length, 5)).replace(/[аоеиуыяюёй]$/, '');
            if (stem.length >= 4 && text.includes(stem)) score += 2;
        });
        hints.forEach(([re, targets]) => {
            if (re.test(text) && targets.some(t => t.test(low))) score += 5;
        });
        if (score > bestScore) { bestScore = score; best = subj; }
    });
    return bestScore >= 5 ? best : '';
}

function sdoMatchKnownSubject(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const subjects = sdoSubjects();
    const low = s.toLowerCase();
    const exact = subjects.find(x => x.toLowerCase() === low);
    if (exact) return exact;
    return subjects.find(x => x.toLowerCase().includes(low) || low.includes(x.toLowerCase())) || s;
}

function sdoSuggestedSubject(title, serverSubject) {
    const fromServer = String(serverSubject || '').trim();
    if (fromServer) {
        const hit = sdoMatchKnownSubject(fromServer);
        if (hit) return hit;
    }
    return guessSdoSubject(title);
}

function sdoNewTaskId() {
    const used = new Set(S.tasks.map(t => String(t.id)));
    let id = Date.now();
    while (used.has(String(id))) id += 1;
    return id;
}

function sdoTaskForRow(row) {
    if (!row || row.taskId == null) return null;
    return S.tasks.find(t => String(t.id) === String(row.taskId)) || null;
}

function sdoRowValid(row) {
    return !!(row && /^\d{4}-\d{2}-\d{2}$/.test(String(row.date || '')) && String(row.title || '').trim());
}

function sdoSyncRowTask(row) {
    if (!row || !sdoRowValid(row)) return { task: null, created: false, updated: false };
    const title = String(row.title || '').trim().slice(0, 120);
    const subject = String(row.subject || '').trim() || 'Без предмета';
    const date = String(row.date || '').trim();
    let task = sdoTaskForRow(row);
    if (task) {
        const changed = task.t !== title || task.c !== subject || task.dlIso !== date;
        if (changed) {
            task.t = title;
            task.c = subject;
            task.dlIso = date;
        }
        return { task, created: false, updated: changed };
    }
    const dup = S.tasks.find(t => String(t.t || '').trim().toLowerCase() === title.toLowerCase() && t.dlIso === date && String(t.c || '').trim().toLowerCase() === subject.toLowerCase());
    if (dup) {
        row.taskId = dup.id;
        return { task: dup, created: false, updated: false, duplicate: true };
    }
    const id = sdoNewTaskId();
    task = { id, t: title, c: subject, d: 3, dlIso: date, dlTime: '23:59', n: 0, lastFeedback: '', done: false, doneAt: 0, src: 'sdo' };
    S.tasks.push(task);
    row.taskId = id;
    return { task, created: true, updated: false };
}

function sdoRowsSummary() {
    const total = S.sdoRows.length;
    const linked = S.sdoRows.filter(r => sdoTaskForRow(r)).length;
    return { total, linked, missing: total - linked };
}

function sdoApplyRowSubject(row, subj) {
    if (!row) return;
    row.subject = subj;
    const task = sdoTaskForRow(row);
    if (task) {
        task.c = String(subj || '').trim() || 'Без предмета';
        saveLocalState();
        schedulePersistSession();
    }
}

function renderSdoPreview() {
    const rows = S.sdoRows;
    const subjects = sdoSubjects();
    const selectedCnt = rows.filter(r => r.checked).length;
    const allChecked = rows.length > 0 && selectedCnt === rows.length;
    const summary = sdoRowsSummary();
    const subjectOptions = cur => {
        const curVal = String(cur || '');
        const list = subjects.slice();
        if (curVal && !list.some(s => s.toLowerCase() === curVal.toLowerCase())) list.push(curVal);
        return `<option value="">Без предмета</option>` + list.map(s => `<option value="${esc(s)}" ${s.toLowerCase() === curVal.toLowerCase() ? 'selected' : ''}>${esc(s)}</option>`).join('');
    };
    return `<div class="sdo-preview">
        <div class="sdo-preview-head">
            <label class="sdo-check"><input type="checkbox" id="sdo-check-all" ${allChecked ? 'checked' : ''}> <span>Выбрать все</span></label>
            <label class="sdo-bulk"><span class="mu" id="sdo-bulk-label">${selectedCnt ? `Предмет для выбранных (${selectedCnt})` : 'Предмет для всех'}</span>
                <select id="sdo-bulk-subject" class="sdo-bulk-select">
                    <option value="">— выбрать —</option>
                    <option value="__none__">Без предмета</option>
                    ${subjects.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}
                </select>
            </label>
        </div>
        <div class="sdo-auto-note">
            <span class="sdo-auto-pill">Автоматически</span>
            Задачи создаются сами и привязываются к предмету: меняете дату, название или предмет — задача и расписание обновляются сразу.
            <span class="sdo-hint">Ctrl / Alt + клик по строке — выбрать несколько для массовых действий.</span>
        </div>
        <div class="sdo-preview-list">
            ${rows.map((r, idx) => `<div class="sdo-row ${r.checked ? 'sel' : 'off'}" data-sdo-id="${esc(r.id)}">
                <label class="sdo-check"><input type="checkbox" data-sdo-check ${r.checked ? 'checked' : ''} aria-label="Выбрать срок ${idx + 1}"></label>
                <input type="date" class="sdo-date ${r.date ? '' : 'sdo-missing'}" data-sdo-date value="${esc(r.date || '')}" aria-label="Дата сдачи">
                <input type="text" class="sdo-title ${String(r.title || '').trim() ? '' : 'sdo-missing'}" data-sdo-title value="${esc(r.title || '')}" maxlength="120" aria-label="Название работы" placeholder="Название работы">
                <select class="sdo-subject" data-sdo-subject aria-label="Предмет">${subjectOptions(r.subject)}</select>
                <button type="button" class="ghost sm sdo-row-del" data-a="sdo-del-row" data-v="${esc(r.id)}" title="Удалить срок и задачу" aria-label="Удалить срок и задачу">✕</button>
            </div>`).join('')}
        </div>
        <div class="sdo-add-row">
            <span class="mu sdo-selected-count">${selectedCnt} из ${rows.length} выбрано</span>
            <span class="mu sdo-linked-count">${summary.missing ? `Осталось без задачи: ${summary.missing} — заполните дату и название.` : `Все сроки уже в заданиях (${summary.linked}).`}</span>
            <div class="sdo-add-btns">
                <button type="button" class="ghost sm" data-a="sdo-clear-selection" ${selectedCnt ? '' : 'disabled'}>Снять выделение</button>
                <button type="button" class="ghost sm task-del" data-a="sdo-del-selected" ${selectedCnt ? '' : 'disabled'}>Удалить выбранные (${selectedCnt})</button>
                <button type="button" class="btn sm" data-a="sdo-close">Готово</button>
            </div>
        </div>
        <div class="err" id="sdo-err-bottom"></div>
    </div>`;
}

function renderSdoImportCard() {
    return `<div class="card form-card sdo-card">
        <div class="row" style="margin-bottom:4px;">
            <div>
                <h2>Импорт сроков из СДО</h2>
                <p class="mu sdo-lead">Откройте страницу со сроками в СДО и сохраните её (Ctrl+S → «Веб-страница, только HTML») или просто скопируйте таблицу и вставьте ниже. Предметы берутся из всего семестра, а задачи создаются автоматически и сразу появляются в расписании у нужного предмета — их можно поправить или удалить массово.</p>
            </div>
            <button type="button" class="ghost" data-a="sdo-toggle" aria-label="Закрыть импорт">✕</button>
        </div>
        <div class="sdo-inputs">
            <div class="sdo-field">
                <span class="sdo-field-label">Файл со страницы СДО</span>
                <input type="file" id="sdo-file" class="sdo-file" accept=".html,.htm,.docx,.xlsx,.csv,.tsv,.txt,.json,text/html,text/plain,application/json">
                <small class="field-hint">Подойдут HTML, DOCX, XLSX, CSV, TXT или JSON — файл разбирается на сервере и никуда не сохраняется.</small>
            </div>
            <div class="sdo-field">
                <span class="sdo-field-label">Или вставьте таблицу / текст со сроками</span>
                <textarea id="sdo-text" rows="3" placeholder="Например: 24.09.2026    Word, ЛР1. «Ввод текста»">${esc(S.sdoText || '')}</textarea>
            </div>
        </div>
        <div class="sdo-actions">
            <button type="button" class="btn sm" data-a="sdo-parse-text" ${S.sdoLoading ? 'disabled' : ''}>${S.sdoLoading ? 'Разбираем…' : 'Разобрать текст'}</button>
            ${(S.sdoRows.length || S.sdoFileName || S.sdoText) ? '<button type="button" class="ghost sm" data-a="sdo-clear">Очистить поле</button>' : ''}
            <span class="mu sdo-status">${S.sdoLoading ? 'Читаем и ищем сроки…' : S.sdoFileName ? `Файл: ${esc(S.sdoFileName)}` : ''}</span>
        </div>
        <div class="err" id="sdo-err">${esc(S.sdoError || '')}</div>
        ${S.sdoRows.length ? renderSdoPreview() : ''}
    </div>`;
}

function syncSdoPreviewMeta() {
    const rows = S.sdoRows;
    document.querySelectorAll('.sdo-row').forEach(rowEl => {
        const r = rows.find(x => String(x.id) === rowEl.dataset.sdoId);
        if (!r) return;
        rowEl.classList.toggle('off', !r.checked);
        rowEl.classList.toggle('sel', !!r.checked);
    });
    const cnt = rows.filter(r => r.checked).length;
    const countEl = document.querySelector('.sdo-add-row .sdo-selected-count');
    if (countEl) countEl.textContent = `${cnt} из ${rows.length} выбрано`;
    const bulkLabel = document.getElementById('sdo-bulk-label');
    if (bulkLabel) bulkLabel.textContent = cnt ? `Предмет для выбранных (${cnt})` : 'Предмет для всех';
    const clearBtn = document.querySelector('[data-a="sdo-clear-selection"]');
    if (clearBtn) clearBtn.disabled = cnt === 0;
    const delBtn = document.querySelector('[data-a="sdo-del-selected"]');
    if (delBtn) {
        delBtn.textContent = `Удалить выбранные (${cnt})`;
        delBtn.disabled = cnt === 0;
    }
    const all = document.getElementById('sdo-check-all');
    if (all) all.checked = rows.length > 0 && cnt === rows.length;
    const linked = document.querySelector('.sdo-linked-count');
    if (linked) {
        const summary = sdoRowsSummary();
        linked.textContent = summary.missing ? `Осталось без задачи: ${summary.missing} — заполните дату и название.` : `Все сроки уже в заданиях (${summary.linked}).`;
    }
}

function sdoSetAllChecked(flag) {
    S.sdoRows.forEach(r => { r.checked = !!flag; });
    document.querySelectorAll('.sdo-row').forEach(rowEl => {
        const cb = rowEl.querySelector('[data-sdo-check]');
        if (cb) cb.checked = !!flag;
    });
    syncSdoPreviewMeta();
}

function sdoDeleteRows(rowsToDelete) {
    const list = Array.isArray(rowsToDelete) ? rowsToDelete.filter(Boolean) : [];
    if (!list.length) return 0;
    const ids = new Set(list.map(r => String(r.id)));
    const taskIds = new Set(list.map(r => r.taskId != null ? String(r.taskId) : '').filter(Boolean));
    S.sdoRows = S.sdoRows.filter(r => !ids.has(String(r.id)));
    if (taskIds.size) {
        S.tasks = S.tasks.filter(t => !taskIds.has(String(t.id)));
        S.selectedTasks = S.selectedTasks.filter(id => !taskIds.has(String(id)));
    }
    saveLocalState();
    persistSessionToServer();
    render();
    return list.length;
}

function sdoApplyParsedRows(rawRows) {
    const normalized = (Array.isArray(rawRows) ? rawRows : []).map((r, idx) => {
        const title = String((r && (r.title || r.t || r.name)) || '').trim();
        const dateRaw = String((r && (r.date || r.dlIso)) || '').trim();
        const date = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : '';
        const subject = sdoSuggestedSubject(title, r && r.subject);
        return {
            id: 'sdo-' + Date.now().toString(36) + '-' + idx,
            date,
            title: title || ('Работа ' + (idx + 1)),
            subject: subject || '',
            checked: false,
            taskId: null
        };
    });
    if (!normalized.length) throw new Error('Не получилось распознать сроки — проверьте файл или вставьте текст.');
    S.sdoRows = normalized;
    S.sdoAnchorId = '';
    let created = 0;
    let duplicates = 0;
    normalized.forEach(row => {
        const res = sdoSyncRowTask(row);
        if (res.created) created += 1;
        else if (res.duplicate) duplicates += 1;
    });
    S.sdoLoading = false;
    S.sdoError = '';
    if (created || duplicates) {
        saveLocalState();
        persistSessionToServer();
    }
    render();
    const parts = [`Найдено сроков: ${normalized.length}`];
    if (created) parts.push(`создано задач: ${created}`);
    if (duplicates) parts.push(`уже были в заданиях: ${duplicates}`);
    toast(parts.join(' · '));
}

async function sdoParseFile(file) {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
        S.sdoError = 'Файл слишком большой — максимум 6 МБ.';
        render();
        return;
    }
    S.sdoLoading = true;
    S.sdoError = '';
    S.sdoFileName = file.name || 'файл';
    render();
    try {
        const fd = new FormData();
        fd.append('file', file, file.name || 'file');
        const res = await fetch('/api/sdo/parse', { method: 'POST', body: fd });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || `Не удалось разобрать файл (код ${res.status}).`);
        sdoApplyParsedRows(data.rows || []);
    } catch (err) {
        S.sdoLoading = false;
        S.sdoError = err && err.message ? err.message : 'Не удалось разобрать файл.';
        render();
    }
}

async function sdoParseTextRequest() {
    const ta = document.getElementById('sdo-text');
    S.sdoText = ta ? ta.value : (S.sdoText || '');
    if (!String(S.sdoText).trim()) {
        S.sdoError = 'Вставьте таблицу или текст со сроками.';
        render();
        return;
    }
    S.sdoLoading = true;
    S.sdoError = '';
    S.sdoFileName = '';
    render();
    try {
        const res = await fetch('/api/sdo/parse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: S.sdoText })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || `Не удалось разобрать текст (код ${res.status}).`);
        sdoApplyParsedRows(data.rows || []);
    } catch (err) {
        S.sdoLoading = false;
        S.sdoError = err && err.message ? err.message : 'Не удалось разобрать текст.';
        render();
    }
}

const REVIEW_SORTS = ['name', 'rating', 'count'];
const REVIEW_RATE_LABELS = ['Плохо', 'Слабо', 'Нормально', 'Хорошо', 'Отлично'];

function reviewKey(name) {
    return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function reviewScore(value) {
    const n = Math.round(Number(value));
    if (!Number.isFinite(n) || n < 1) return 0;
    return Math.min(5, n);
}

function reviewDateLabel(iso) {
    const d = new Date(iso || '');
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getDate()} ${RU_MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}`;
}

function reviewStarsHtml(rating) {
    const n = reviewScore(rating);
    return `<span class="rev-item-rating" aria-label="Оценка ${n} из 5">${[1, 2, 3, 4, 5].map(i => `<span class="${i <= n ? '' : 'off'}">★</span>`).join('')}</span>`;
}

function mergeKnownTeachers(list) {
    const byName = new Map((S.knownTeachers || []).map(t => [String(t.full || ''), t]));
    (list || []).forEach(t => {
        if (t && t.full) byName.set(String(t.full), { full: String(t.full), short: t.short || shortenFioClient(t.full) });
    });
    S.knownTeachers = [...byName.values()].sort((a, b) => String(a.short || a.full).localeCompare(String(b.short || b.full), 'ru'));
}

function reviewCatalog(applySearch = true) {
    const stats = new Map();
    (S.reviews || []).forEach(r => {
        if (!r || !r.teacher_full) return;
        const key = reviewKey(r.teacher_full);
        let st = stats.get(key);
        if (!st) {
            st = { key, full: r.teacher_full, short: r.teacher_short || shortenFioClient(r.teacher_full), sum: 0, count: 0 };
            stats.set(key, st);
        }
        st.sum += reviewScore(r.rating);
        st.count += 1;
    });
    const byKey = new Map();
    (S.knownTeachers || []).forEach(t => {
        if (!t || !t.full) return;
        const key = reviewKey(t.full);
        const st = stats.get(key);
        byKey.set(key, { key, full: t.full, short: t.short || shortenFioClient(t.full), sum: st ? st.sum : 0, count: st ? st.count : 0 });
    });
    stats.forEach(st => {
        if (!byKey.has(st.key)) byKey.set(st.key, { key: st.key, full: st.full, short: st.short, sum: st.sum, count: st.count });
    });
    let list = [...byKey.values()].map(x => ({ ...x, avg: x.count ? x.sum / x.count : 0 }));
    const q = String(S.reviewSearch || '').trim().toLowerCase();
    if (applySearch && q) {
        list = list.filter(x => String(x.full).toLowerCase().includes(q) || String(x.short).toLowerCase().includes(q));
    }
    if (S.reviewSort === 'rating') list.sort((a, b) => (b.avg - a.avg) || (b.count - a.count) || a.short.localeCompare(b.short, 'ru'));
    else if (S.reviewSort === 'count') list.sort((a, b) => (b.count - a.count) || (b.avg - a.avg) || a.short.localeCompare(b.short, 'ru'));
    else list.sort((a, b) => a.short.localeCompare(b.short, 'ru') || a.full.localeCompare(b.full, 'ru'));
    return list;
}

function renderReviewPanel(t, revs) {
    const rating = reviewScore(S.reviewRating);
    const stars = [1, 2, 3, 4, 5].map(n => `<button type="button" class="rev-star ${n <= rating ? 'on' : ''}" data-a="rev-rate" data-v="${n}" aria-label="${n} из 5" aria-pressed="${n <= rating}">★</button>`).join('');
    const formOpen = S.reviewFormOpen;
    const listHtml = revs.length
        ? `<div class="rev-reviews">${revs.map(rv => `<div class="rev-item">
            <div class="rev-item-head">
              <b>Анонимный студент</b>
              <span class="rev-item-meta">${reviewStarsHtml(rv.rating)}<span class="mu">${esc(reviewDateLabel(rv.created_at))}</span></span>
            </div>
            ${rv.text ? `<p>${esc(rv.text)}</p>` : '<p class="mu">Без комментария</p>'}
          </div>`).join('')}</div>`
        : '<div class="rev-empty">Отзывов пока нет. Будьте первым — это анонимно.</div>';

    return `<div class="rev-panel">
      <div class="rev-panel-head">
        <b>Отзывы${t.count ? ` · ${t.count}` : ''}</b>
        <button type="button" class="ghost sm" data-a="rev-close">Свернуть</button>
      </div>
      ${formOpen ? `<div class="rev-form">
        <div class="rev-form-head">
          <b>Ваш отзыв о преподавателе</b>
          <button type="button" class="ghost sm" data-a="rev-cancel-form" aria-label="Закрыть форму">✕</button>
        </div>
        <p class="mu">Анонимно: имя, группа и аккаунт не сохраняются. Видны только оценка, текст и дата.</p>
        <div class="rev-rate-row">
          <div class="rev-stars" role="group" aria-label="Оценка преподавателя">${stars}</div>
          <span class="rev-rate-label" id="rev-rate-label">${rating ? REVIEW_RATE_LABELS[rating - 1] : 'Выберите оценку'}</span>
        </div>
        <label class="rev-text-label">Комментарий <span class="mu">(необязательно)</span>
          <textarea id="rev-text" maxlength="1200" placeholder="Что понравилось или что стоит улучшить?">${esc(S.reviewText || '')}</textarea>
        </label>
        <div class="err" id="rev-error">${esc(S.reviewError || '')}</div>
        <div class="rev-form-foot">
          <small class="mu">До 1200 символов · без оскорблений и личных данных</small>
          <button type="button" class="btn sm" data-a="rev-submit" ${S.reviewSending ? 'disabled' : ''}>${S.reviewSending ? 'Отправляем…' : 'Отправить анонимно'}</button>
        </div>
      </div>` : ''}
      ${listHtml}
    </div>`;
}

function renderReviewTeacherCard(t) {
    const activeKey = S.reviewTeacher ? reviewKey(S.reviewTeacher) : '';
    const isOpen = activeKey === t.key;
    const formOpen = isOpen && S.reviewFormOpen;
    const revs = isOpen ? (S.reviews || []).filter(r => r && reviewKey(r.teacher_full) === t.key) : [];
    const avgText = t.count ? (Math.round(t.avg * 10) / 10).toFixed(1).replace('.', ',') : '';
    const sub = t.count
        ? `<span class="rev-score"><i>★</i>${esc(avgText)}</span><span>· ${t.count} ${pl(t.count, ['отзыв', 'отзыва', 'отзывов'])}</span>`
        : '<span>Пока без отзывов</span>';
    const countLabel = t.count ? `Отзывы (${t.count})` : 'Отзывы';

    return `<article class="card rev-teacher ${isOpen ? 'open' : ''}" data-rev-key="${esc(t.key)}">
      <div class="rev-teacher-head">
        <span class="rev-avatar" aria-hidden="true">${esc(getInitials(t.full))}</span>
        <div class="rev-teacher-main">
          <b>${esc(t.full)}</b>
          <span class="rev-teacher-sub">${sub}</span>
        </div>
        <div class="rev-teacher-actions">
          <button type="button" class="ghost sm" data-a="rev-open" data-v="${esc(t.full)}">${isOpen && !S.reviewFormOpen ? 'Скрыть' : esc(countLabel)}</button>
          <button type="button" class="btn sm" data-a="rev-write" data-v="${esc(t.full)}">${formOpen ? 'Закрыть форму' : 'Оставить отзыв'}</button>
        </div>
      </div>
      ${isOpen ? renderReviewPanel(t, revs) : ''}
    </article>`;
}

function renderReviewResults() {
    const all = reviewCatalog(false);
    const filtered = reviewCatalog(true);
    const limit = Math.max(30, Number(S.reviewLimit) || 30);
    const shown = filtered.slice(0, limit);
    const totalReviews = (S.reviews || []).length;
    const searchQ = String(S.reviewSearch || '').trim();
    const loadingNow = S.revLoading && !S.revLoaded;
    const pollNote = (S.revLoading || S.revTeachersLoading)
        ? `<span class="rev-loading-note"><i></i>${S.revTeachersLoading ? 'Список преподавателей ещё пополняется…' : 'Загружаем отзывы…'}</span>`
        : '';
    const meta = `<div class="rev-meta">
      <span>Преподавателей: <b>${all.length}</b>${searchQ ? ` · найдено: <b>${filtered.length}</b>` : ''} · отзывов: <b>${totalReviews}</b></span>
      ${pollNote}
    </div>`;
    let body = '';
    if (loadingNow && !shown.length) {
        body = `<div class="card mu empty-state rev-state"><b>Загружаем преподавателей…</b><span>Собираем список со всех групп Мосполитеха. Обычно это занимает несколько секунд.</span></div>`;
    } else if (S.revError && !shown.length) {
        body = `<div class="card mu empty-state rev-state"><b>Не удалось загрузить отзывы</b><span>${esc(S.revError)}</span><button type="button" class="btn sm" data-a="rev-refresh">Повторить</button></div>`;
    } else if (!shown.length) {
        body = `<div class="card mu empty-state rev-state">
          <b>${searchQ ? 'Преподаватель не найден' : 'Список преподавателей пуст'}</b>
          <span>${searchQ ? 'Проверьте фамилию или попробуйте другой запрос.' : (S.revTeachersLoading ? 'Список ещё загружается — загляните через несколько секунд.' : 'Пока не удалось получить преподавателей из расписания.')}</span>
          ${searchQ ? '<button type="button" class="ghost sm" data-a="rev-clear-search">Сбросить поиск</button>' : ''}
        </div>`;
    } else {
        body = `<div class="rev-list-wrap">${shown.map(renderReviewTeacherCard).join('')}</div>`;
        if (filtered.length > shown.length) {
            const remain = filtered.length - shown.length;
            body += `<div class="rev-more-row"><button type="button" class="ghost rev-more" data-a="rev-more">Показать ещё ${Math.min(30, remain)}</button></div>`;
        }
    }
    return meta + body;
}

function renderReviewsListDom() {
    const box = document.getElementById('rev-results');
    if (box) box.innerHTML = renderReviewResults();
}

let ctRevPollTimer = 0;
let ctRevPollCount = 0;

async function loadReviewsData() {
    if (S.revLoading) return;
    S.revLoading = true;
    const active = document.activeElement;
    const typing = active && (active.id === 'rev-text' || active.id === 'rev-search');
    if (S.tab === 'reviews' && !typing) render();
    try {
        const [tRes, rRes] = await Promise.all([
            fetch('/api/teachers').catch(() => null),
            fetch('/api/reviews').catch(() => null)
        ]);
        let okAny = false;
        if (tRes && tRes.ok) {
            const tData = await tRes.json().catch(() => null);
            if (tData) {
                okAny = true;
                if (Array.isArray(tData.teachers) && tData.teachers.length) mergeKnownTeachers(tData.teachers);
                S.revTeachersLoading = !!tData.loading;
            }
        }
        if (rRes && rRes.ok) {
            const rData = await rRes.json().catch(() => null);
            if (rData) {
                okAny = true;
                if (Array.isArray(rData.reviews)) S.reviews = rData.reviews;
            }
        }
        if (okAny) { S.revLoaded = true; S.revError = ''; }
        else S.revError = 'Сервер не отвечает. Попробуйте обновить ещё раз.';
    } catch (_) {
        S.revError = 'Сервер не отвечает. Попробуйте обновить ещё раз.';
    }
    S.revLoading = false;
    const activeAfter = document.activeElement;
    if (S.tab === 'reviews') {
        if (activeAfter && activeAfter.id === 'rev-text') {
            // keep the form focused and its draft intact while data refreshes
            const rb = document.querySelector('.page-actions [data-a="rev-refresh"]');
            if (rb) { rb.disabled = false; rb.textContent = 'Обновить'; }
        } else if (activeAfter && activeAfter.id === 'rev-search') {
            renderReviewsListDom();
        } else {
            render();
        }
    }
    clearTimeout(ctRevPollTimer);
    if (S.revTeachersLoading && S.tab === 'reviews' && ctRevPollCount < 15) {
        ctRevPollCount += 1;
        ctRevPollTimer = setTimeout(() => {
            if (S.tab === 'reviews' && S.revTeachersLoading) loadReviewsData();
        }, 7000);
    }
}

const V = {
    home() {
        const target = homeScheduleTarget();
        const todayIso = target.iso;
        const isTomorrow = target.isTomorrow;
        const dayWord = isTomorrow ? 'завтра' : 'сегодня';
        const nowHM = hhmmNow();
        const td = sorted([
            ...dayPairsForIso(todayIso),
            ...S.ev.filter(x => x.k === 'own' && x.dateIso === todayIso),
            ...uniEventsForIso(todayIso).map(x => ({ ...x, d: (target.date.getDay() + 6) % 7 }))
        ]);
        const homeDeadlines = unlinkedDeadlinesForIso(todayIso, td);
        const nx = nextLessonInfo();
        const first = td.find(x => x.k === 'pair' && (isTomorrow || x.e > nowHM));
        const top = ranked()[0];
        const p = top ? prio(top) : { lbl: '', start: '' };
        const w = wakeInfo();
        const todayCount = dayPairsForIso(todayIso).length;
        const gapTxt = nx ? formatCountdown(nx.gap) : '—';
        const greeting = getDayGreeting();
        const firstName = getFirstName(S.userName);
        const activeCnt = S.tasks.filter(t => !t.done).length;

        return `
        <div class="page-head">
            <div>
                <h1 class="home-greeting"><span class="greet-dot" aria-hidden="true"></span>${esc(greeting)}, ${esc(firstName)}</h1>
                <p class="mu">Группа ${esc(S.group)} · ${td.length ? `${dayWord} ${td.length} ${pl(td.length, ['событие', 'события', 'событий'])}` : homeDeadlines.length ? `${dayWord} ${homeDeadlines.length} ${pl(homeDeadlines.length, ['срок', 'срока', 'сроков'])}` : `${dayWord} свободный день`}.</p>
            </div>
            <div class="page-actions">
                <button type="button" class="ghost" data-a="day-card">Карточка дня</button>
                <button type="button" class="ghost" data-a="export-ics">В календарь (.ics)</button>
            </div>
        </div>

        <div class="stats">
            <div class="card stat stat-class"><span class="ico">${ic('cal')}</span><div><b data-countup="${todayCount}" data-countup-key="home-today">${todayCount}</b><span>${pl(todayCount, ['занятие', 'занятия', 'занятий'])} ${dayWord}</span></div></div>
            <div class="card stat stat-deadline"><span class="ico">${ic('tasks')}</span><div><b data-countup="${activeCnt}" data-countup-key="home-active">${activeCnt}</b><span>${pl(activeCnt, ['задание', 'задания', 'заданий'])} в работе</span></div></div>
            <div class="card stat stat-event"><span class="ico">${ic('clock')}</span><div><b>${gapTxt}</b><span>${esc(nextLessonWhenLabel(nx))}</span></div></div>
        </div>

        <div class="cols">
            <div class="card">
                <div class="row card-head"><h2>${isTomorrow ? 'Расписание на завтра' : 'Расписание на сегодня'}</h2><button class="link" data-a="tab" data-v="cal">Календарь →</button></div>
                <ul class="ev-list">${(td.length || homeDeadlines.length) ? td.map(x => evH(x, x === first)).join('') + homeDeadlines.map(deadlineEventHtml).join('') : `<li class="mu home-empty">${isTomorrow ? 'Завтра' : 'Сегодня'} занятий нет — свободный интервал для самостоятельной работы.</li>`}</ul>
            </div>
            <div class="stack">
                <div class="card">
                    <div class="row card-head"><h2>Ближайшее задание</h2><button class="link" data-a="tab" data-v="tasks">Все →</button></div>
                    ${top ? `<div class="dl">
                        <span class="ico">${ic('clock')}</span>
                        <div><b>${esc(top.t)}</b><br><span class="mu" style="font-size:13px">${esc(top.c)}</span><br><em class="rd" style="font-size:13px; margin-top:4px; display:block;">${esc(dlT(top))}</em></div>
                    </div>
                    <p class="mu" style="margin:12px 0 0;font-size:13px">${esc(p.lbl)}. Начать не позже: ${esc(p.start)}.</p>` : `<div class="dl">
                        <span class="ico">${ic('tasks')}</span>
                        <div><b>Заданий пока нет</b><br><span class="mu" style="font-size:13px">Добавьте работу или опишите её в командной строке ИИ-помощника.</span></div>
                    </div>
                    <button type="button" class="btn sm" data-a="tab" data-v="tasks" style="margin-top:12px; width:100%;">+ Добавить задание</button>`}
                </div>

                ${w ? `<div class="card wake-mini">
                    <div class="row card-head"><h2>Завтра утром</h2><button class="link" data-a="tab" data-v="ai">Расчёт →</button></div>
                    <div class="wake-mini-row">
                        <div><span class="mu">Подъём</span><b>${fmt(w.up)}</b></div>
                        <div><span class="mu">Выход</span><b>${fmt(w.dep)}</b></div>
                        <div><span class="mu">Занятие</span><b>${esc(w.p.s)}</b></div>
                    </div>
                    <p class="mu" style="font-size:13px; margin:10px 0 0;">${esc(w.p.t)}${w.p.r ? ` · ${esc(w.p.r)}` : ''}</p>
                </div>` : `
                <div class="card dark">
                    <div style="z-index:1"><h2>ИИ-помощник</h2><p>Утренний расчёт, приоритет задач и маршрут до корпуса.</p></div>
                    <button class="go" data-a="tab" data-v="ai" aria-label="Открыть ИИ-помощника">→</button>
                </div>`}
            </div>
        </div>`;
    },
    ai() {
        const w = wakeInfo();
        const top = ranked()[0];
        const p = top ? prio(top) : null;
        const slot = top ? freeSlotSuggestion(top) : null;
        const scenarios = [
            ['wake', 'clock', 'Утренний расчёт', 'Подъём и выход из дома'],
            ['tasks', 'tasks', 'Приоритет задач', 'Что делать в первую очередь'],
            ['route', 'nav', 'Маршрут до корпуса', 'Время в пути и выход'],
            ['rooms', 'cal', 'Сводка расписания', 'Сегодня, пара и изменения']
        ];
        const focusAction = (slot && top)
            ? `<button type="button" class="btn" data-a="schedule-block">Запланировать фокус-блок</button>`
            : w
                ? `<button type="button" class="btn" data-a="alarm" data-v="${fmt(w.up)}">Будильник на ${fmt(w.up)}</button>`
                : `<button type="button" class="btn" data-a="tab" data-v="tasks">Добавить задание</button>`;
        const askSubjects = mentorSubjects();
        const askSubj = askSubjects.find(s => s.next) || askSubjects[0] || null;
        const askChipLabel = askSubj
            ? `Что по ${askSubj.name.length > 24 ? `${askSubj.name.slice(0, 22).trim()}…` : askSubj.name}?`
            : 'Что по моим предметам?';
        const askChipPrompt = askSubj ? `Что по предмету «${askSubj.name}»?` : 'Что по моим предметам?';

        return `
        <div class="page-head ai-head">
          <div>
            <h1>ИИ-помощник</h1>
            <p class="mu">Команды, расписание, дорога — и наставник по предметам твоей группы.</p>
          </div>
          <span class="ai-mode-pill ${S.aiStatus.configured ? 'online' : 'local'}" title="${S.aiStatus.configured ? 'Свободные вопросы отвечает нейросеть' : 'Карточки предметов и ответы по расписанию работают без ключа'}">
            <i class="mentor-dot ${S.aiStatus.configured ? 'online' : ''}"></i>
            ${!S.aiStatus.loaded ? 'Проверяю режим…' : S.aiStatus.configured ? `ИИ подключён${S.aiStatus.provider ? ` · ${esc(S.aiStatus.provider)}` : ''}` : 'Локальный режим'}
          </span>
        </div>

        <div class="ai-command">
          <span class="ai-command-ico">${ic('ai')}</span>
          <input id="ai-quick" type="text" autocomplete="off" placeholder="Например: добавь задачу… или спроси: что у меня завтра?" aria-label="Команда или вопрос ИИ-помощнику">
          <div class="ai-help-wrap">
            <button type="button" class="ai-help-btn" data-a="ai-help" aria-label="Подсказки по командам" aria-expanded="${S.aiHelpOpen}" title="Что умеет помощник">?</button>
            ${S.aiHelpOpen ? `<div class="ai-help-pop" role="dialog" aria-label="Подсказки по командам">
              <b>Что умеет помощник</b>
              <p class="mu">Гибрид: команды для задач и событий + наставник по предметам группы. Карточки предметов, чек-листы и ответы по расписанию работают локально, а свободные вопросы — через ИИ, если на сервере подключён ключ.</p>
              <ul>
                <li><code>добавь задачу…</code> / <code>создай задачу…</code> — новая задача</li>
                <li><code>напомни…</code> — задача с дедлайном</li>
                <li><code>поставь событие…</code> — событие в календаре</li>
                <li>День: <code>сегодня</code>, <code>завтра</code>, <code>в пятницу</code>, <code>до воскресенья</code>, <code>20.12</code></li>
                <li>Время: <code>в 18:00</code>; сложность: <code>легко</code>, <code>сложно</code>, <code>очень сложно</code></li>
                <li>Предмет: <code>по C++</code>, <code>по математике</code>, <code>по программированию</code></li>
                <li>Вопросы наставнику: <code>что у меня сегодня</code>, <code>что по линейной алгебре</code>, <code>что делать первым</code></li>
              </ul>
              <span class="ai-help-note">Пример: «Создай задачу подготовиться к коллоквиуму завтра в 18:00».</span>
            </div>` : ''}
          </div>
          <button type="button" class="btn" data-a="ai-quick-send">Спросить</button>
        </div>
        <div class="ai-chips">
          <button type="button" class="chip" data-a="ai-example" data-v="Добавь задачу сдать лабу по C++ в пятницу сложно">Лаба по C++ в пятницу</button>
          <button type="button" class="chip" data-a="ai-example" data-v="Создай задачу подготовиться к коллоквиуму завтра в 18:00">Коллоквиум завтра в 18:00</button>
          <button type="button" class="chip" data-a="ai-example" data-v="Поставь событие тренировка в среду в 19:00">Тренировка в среду в 19:00</button>
          <button type="button" class="chip" data-a="ai-example" data-v="Напомни сделать отчёт до воскресенья">Отчёт до воскресенья</button>
        </div>
        <div class="mentor-quick" aria-label="Быстрые вопросы наставнику">
          <span class="mentor-quick-label">Наставник:</span>
          <button type="button" class="chip" data-a="mentor-prompt" data-v="Что у меня сегодня?">Что у меня сегодня?</button>
          <button type="button" class="chip" data-a="mentor-prompt" data-v="Что делать первым?">Что делать первым?</button>
          <button type="button" class="chip" data-a="mentor-prompt" data-v="${esc(askChipPrompt)}">${esc(askChipLabel)}</button>
          <button type="button" class="chip" data-a="mentor-prompt" data-v="Как подготовиться к аттестации?">Подготовка к аттестации</button>
        </div>

        ${renderMentorChat()}
        ${renderAiCommandResult()}

        <div class="card ai-focus">
          <div class="ai-focus-head">
            <span class="kicker">Фокус дня</span>
            ${w ? `<span class="mu">${esc(w.p.t)} · ${esc(w.p.s)}</span>` : `<span class="mu">Занятий завтра нет</span>`}
          </div>
          <div class="ai-focus-grid">
            <div class="ai-times">
              <div class="ai-time-block"><span>Подъём</span><b>${w ? fmt(w.up) : '—'}</b></div>
              <div class="ai-time-block"><span>Выход</span><b>${w ? fmt(w.dep) : '—'}</b></div>
              <div class="ai-time-block"><span>Дорога</span><b>${w ? `${w.minsWay} мин` : '—'}</b></div>
            </div>
            <div class="ai-focus-task">
              ${top
                ? `<span class="kicker">Главная задача</span>
                   <b>${esc(top.t)}</b>
                   <span class="mu">${esc(top.c)} · ${esc(dlT(top))} · старт не позже ${esc(p.start)}</span>`
                : `<span class="kicker">Главная задача</span>
                   <b>Заданий пока нет</b>
                   <span class="mu">Опишите работу в командной строке выше.</span>`}
            </div>
            <div class="ai-focus-action">${focusAction}</div>
          </div>
        </div>

        <div class="ai-sc-grid">
          ${scenarios.map(([id, iconName, title, sub]) => `
            <button type="button" class="ai-sc-tile ${S.aiScenario === id ? 'on' : ''}" data-a="ai-scenario" data-v="${id}">
              <span class="ai-sc-ico">${ic(iconName)}</span>
              <b>${esc(title)}</b>
              <span>${esc(sub)}</span>
            </button>`).join('')}
        </div>

        ${renderAiScenarioCard()}

        ${renderMentorHub()}`;
    },
    cal() {
        const m = MONTHS[S.monthIdx] || MONTHS[0];
        const safeDay = Math.min(S.selectedDayNum, m.totalDays);
        const wd = weekdayForDate(S.monthIdx, safeDay);
        const list = eventsForDate(S.monthIdx, safeDay, S.calMode);
        const selIso = formatDateIso(S.monthIdx, safeDay);
        const dayDeadlines = unlinkedDeadlinesForIso(selIso, list);
        const totalDay = list.length + dayDeadlines.length;
        const fp = list.find(x => x.k === 'pair' && x.st !== 'x');
        const isToday = S.monthIdx === todayMonthIdx() && safeDay === new Date().getDate();
        const first = (isToday && S.calMode === 'study') ? list.find(x => x.k === 'pair' && x.e > hhmmNow()) : null;
        const w = wakeInfo();
        const minsWay = travelMins();
        const plan = S.calMode === 'session' ? sessionPlan() : null;
        const bestWin = plan && plan.best ? plan.best : null;
        const nextExamIso = plan && plan.exams.length ? plan.exams[plan.exams.length - 1].iso : null;

        const cells = [];
        for (let b = 0; b < m.startBlank; b++) {
            cells.push(`<div class="cal-cell muted"></div>`);
        }
        for (let day = 1; day <= m.totalDays; day++) {
            const iso = formatDateIso(S.monthIdx, day);
            const dayEvs = eventsForDate(S.monthIdx, day, S.calMode).filter(x => x.st !== 'x');
            const hasEv = dayEvs.length > 0;
            const hasPair = dayEvs.some(x => x.k === 'pair');
            const hasLab = dayEvs.some(x => x.k === 'pair' && /лаб/i.test(`${x.ty || ''} ${x.t || ''}`));
            const hasExam = dayEvs.some(x => x.k === 'pair' && isExamEvent(x));
            const hasOwn = dayEvs.some(x => x.k === 'own');
            const hasUni = dayEvs.some(x => x.k === 'uni');
            const hasDl = S.tasks.some(k => !k.done && k.dlIso === iso && taskDueDate(k));
            const isFreeWin = bestWin && iso >= bestWin.startIso && iso <= bestWin.endIso;
            const isSel = day === safeDay;
            const marks = [
                hasPair && !hasExam ? '<i class="cal-mark dot" title="Занятия"></i>' : '',
                hasExam ? '<i class="cal-mark exam" title="Экзамен или зачёт"></i>' : '',
                hasLab ? '<i class="cal-mark bang" title="Лабораторная работа">!</i>' : '',
                hasOwn ? '<i class="cal-mark sq own" title="Личное событие"></i>' : '',
                hasUni ? '<i class="cal-mark uni" title="Внеучебное мероприятие"></i>' : '',
                hasDl ? '<i class="cal-mark tri" title="Срок задания"></i>' : '',
                isFreeWin && !hasExam ? '<i class="cal-mark free" title="Свободный интервал в сессию"></i>' : ''
            ].join('');
            const tip = isFreeWin ? ` title="Свободный интервал для поездки домой"` : '';
            cells.push(`<button type="button" class="cal-cell ${hasEv ? 'has-ev' : ''} ${isFreeWin ? 'free-win' : ''} ${isSel ? 'on' : ''}" data-a="pick-date" data-v="${day}"${tip}>${day}${marks ? `<span class="cal-marks">${marks}</span>` : ''}</button>`);
        }

        const prepMins = 40;
        const travelTotal = minsWay + (w ? w.res : 10);
        const pairMins = fp ? Math.max(45, mins(fp.e) - mins(fp.s)) : 90;
        const tSuggestions = filteredTeachers();
        const teacherQueryNow = (S.selectedTeacher || S.teacherInput || '').trim();
        const curErr = (S.scheduleErrors && S.scheduleErrors[S.calMode]) || '';
        const teacherEmptyMsg = !teacherQueryNow
            ? 'Выберите преподавателя выше, чтобы увидеть его занятия.'
            : curErr
                ? curErr
                : (S.scheduleLoading && S.scheduleLoading.teacher)
                    ? 'Загружаем занятия преподавателя…'
                    : 'В этот день занятий у преподавателя нет.';
        const studyEmptyMsg = curErr && S.calMode === 'study'
            ? curErr
            : 'В этот день занятий и событий нет.';

        return `<div class="page-head">
 <div>
   <h1>Расписание</h1>
   <p class="mu">Занятия, экзамены, мероприятия и личные события в одном календаре.</p>
 </div>
 <div class="page-actions cal-actions">
   <div class="mode-switch" role="group" aria-label="Режим расписания">
     <button type="button" class="mode-btn ${S.calMode === 'study' ? 'on' : ''}" data-a="cal-mode" data-v="study">Занятия</button>
     <button type="button" class="mode-btn ${S.calMode === 'session' ? 'on' : ''}" data-a="cal-mode" data-v="session">Сессия</button>
     <button type="button" class="mode-btn ${S.calMode === 'teacher' ? 'on' : ''}" data-a="cal-mode" data-v="teacher">Преподаватели</button>
     <button type="button" class="mode-btn ${S.calMode === 'uni' ? 'on' : ''}" data-a="cal-mode" data-v="uni">Мероприятия</button>
   </div>
   <button type="button" class="ghost" data-a="export-ics">В календарь (.ics)</button>
   <button type="button" class="ghost" data-a="day-card">Карточка дня</button>
   <button type="button" class="btn sm" data-a="form">${S.form ? 'Закрыть' : '+ Событие'}</button>
 </div>
</div>

${S.calMode === 'session' ? renderSessionPlanner() : ''}
${S.calMode === 'teacher' ? `<div class="card" style="margin-bottom:18px;">
  <div class="row" style="margin-bottom:8px;">
    <b style="font-size:14px;">Поиск преподавателя</b>
    <span class="mu" style="font-size:12px;">Показываются занятия выбранного преподавателя</span>
  </div>
  <div class="addr-box">
    <input type="text" id="teacher-input" value="${esc(S.teacherInput || S.selectedTeacher || '')}" placeholder="Начните вводить фамилию преподавателя" autocomplete="off" spellcheck="false">
    <small class="field-hint">Например: Иванов — появятся подсказки из базы преподавателей вуза.</small>
    ${S.showTeacherSuggest && tSuggestions.length ? `<div class="suggest-list" id="teacher-suggest">${tSuggestions.map(t => `<button type="button" class="suggest-item" data-a="pick-teacher-item" data-v="${esc(t.full)}"><span><b>${esc(t.short)}</b> <span class="mu">(${esc(t.full)})</span></span><small>Показать занятия</small></button>`).join('')}</div>` : ''}
  </div>
</div>` : ''}

${S.form ? `<div class="card form-card" style="margin-bottom:18px">
  <div class="row" style="margin-bottom:4px;"><h2>Новое событие</h2><button type="button" class="ghost" data-a="form">✕</button></div>
  <p class="mu" style="font-size:13px;">Событие появится в выбранный день — ${esc(safeDay)} ${esc(m.genName)}. При пересечении с занятиями появится предупреждение.</p>
  <div class="f" style="margin-top:12px">
    <label>Название
      <input id="f-t" placeholder="Например: подготовка к экзамену" maxlength="80">
      <small class="field-hint">Коротко и понятно — будет видно в календаре и на главной.</small>
    </label>
    <div class="f2">
      <label>Начало<input id="f-s" type="time" value="16:00"></label>
      <label>Конец<input id="f-e" type="time" value="17:00"></label>
    </div>
    <label>Повтор
      <select id="f-r"><option value="">Не повторять</option><option value="каждую неделю">Каждую неделю</option></select>
    </label>
    <div class="err" id="f-err"></div>
    <button class="btn" data-a="add">Сохранить событие</button>
  </div>
</div>` : ''}

<div class="cal-layout">
  <div class="card">
    <div class="cal-head">
      <button type="button" class="ghost" data-a="month" data-v="-1">← ${esc(m.prevLabel)}</button>
      <span class="cal-month-title">${esc(m.name)}</span>
      <button type="button" class="ghost" data-a="month" data-v="1">${esc(m.nextLabel)} →</button>
    </div>
    <div class="cal-weekdays">${DAYS_SHORT.map(d => `<span>${d}</span>`).join('')}</div>
    <div class="cal-grid">${cells.join('')}</div>
    <div class="cal-legend">
      <span><i class="cal-mark dot"></i>Занятия</span>
      <span><i class="cal-mark bang">!</i>Лабораторные</span>
      <span><i class="cal-mark exam"></i>Экзамены и зачёты</span>
      <span><i class="cal-mark tri"></i>Срок задания</span>
      <span><i class="cal-mark sq own"></i>Личные события</span>
      <span><i class="cal-mark uni"></i>Внеучебные мероприятия</span>
      ${S.calMode === 'session' ? '<span><i class="cal-mark free"></i>Свободный интервал</span>' : ''}
    </div>
  </div>
  <div class="card cal-day-card">
    <div class="row">
      <h2>${DAYS_SHORT[wd]}, ${safeDay} ${esc(m.genName)}</h2>
      <span class="bd">${totalDay ? `${totalDay} ${pl(totalDay, ['событие', 'события', 'событий'])}` : 'Свободно'}</span>
    </div>
    ${fp && S.calMode !== 'teacher' ? `<div class="cal-plan-box">
      <div class="strip" aria-label="План утра перед первым занятием">
        <i class="h" style="flex:${prepMins}">Сборы · ${prepMins}м</i>
        <i class="h" style="flex:${travelTotal}">Дорога · ${travelTotal}м</i>
        <i class="p" style="flex:${pairMins}">${S.calMode === 'session' ? 'Экзамен' : '1-е занятие'} · ${esc(fp.s)}</i>
      </div>
    </div>` : ''}
    <ul style="margin-top:10px">${totalDay ? list.map(x => evH(x, x.k === 'pair' && (!isToday || x === first))).join('') + dayDeadlines.map(deadlineEventHtml).join('') : `<li class="mu cal-empty">${S.calMode === 'session' ? (curErr || 'На этот день экзамены и зачёты не назначены.') : S.calMode === 'teacher' ? teacherEmptyMsg : S.calMode === 'uni' ? (S.uniLoaded ? 'В этот день внеучебных мероприятий нет.' : 'Загружаем внеучебные мероприятия Мосполитеха…') : studyEmptyMsg}</li>`}</ul>
  </div>
</div>`;
    },
    tasks() {
        const list = ranked();
        const doneList = S.tasks.filter(k => k.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
        const activeCnt = S.tasks.filter(k => !k.done).length;
        const totalCnt = S.tasks.length;
        const doneCnt = doneList.length;
        const pct = totalCnt ? Math.round(doneCnt / totalCnt * 100) : 0;
        const editing = S.taskEditId ? S.tasks.find(k => k.id === S.taskEditId) : null;
        const editDiff = editing ? Math.max(1, Math.min(5, Math.round(editing.d))) : 3;
        const diffOptions = [1, 2, 3, 4, 5].map(n => `<option value="${n}" ${n === editDiff ? 'selected' : ''}>${n} из 5${n === 1 ? ' — легко' : n === 5 ? ' — очень сложно' : ''}</option>`).join('');
        const subjects = sdoSubjects().slice(0, 60);
        return `<div class="page-head">
          <div>
            <h1>Задания</h1>
            <p class="mu">Срок, оценка трудоёмкости и рекомендуемое время старта — по каждому предмету.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn sm" data-a="sdo-toggle" aria-expanded="${S.sdoOpen}">${S.sdoOpen ? 'Скрыть СДО' : 'Из СДО'}</button>
            <button type="button" class="btn sm" data-a="task-form">${S.taskForm ? 'Закрыть' : '+ Задание'}</button>
          </div>
        </div>
        <div class="tasks-toolbar">
          <div class="mode-switch" role="group" aria-label="Сортировка заданий">
            <button type="button" class="mode-btn ${S.taskSort === 'prio' ? 'on' : ''}" data-a="task-sort" data-v="prio">По приоритету</button>
            <button type="button" class="mode-btn ${S.taskSort === 'deadline' ? 'on' : ''}" data-a="task-sort" data-v="deadline">По сроку</button>
            <button type="button" class="mode-btn ${S.taskSort === 'diff' ? 'on' : ''}" data-a="task-sort" data-v="diff">По сложности</button>
            <button type="button" class="mode-btn ${S.taskSort === 'hours' ? 'on' : ''}" data-a="task-sort" data-v="hours">По часам</button>
          </div>
          <div class="tasks-summary" aria-label="Прогресс по заданиям">
            <span class="tasks-summary-txt"><b data-countup="${doneCnt}" data-countup-key="tasks-done">${doneCnt}</b> из ${totalCnt} выполнено</span>
            <span class="bar tasks-summary-bar"><i style="width:${pct}%"></i></span>
          </div>
        </div>
        <p class="mu task-multi-hint">Ctrl / Alt + клик по карточке задания — выделить несколько и удалить или выполнить сразу.</p>
        ${S.sdoOpen ? renderSdoImportCard() : ''}
        ${S.taskForm ? `<div class="card form-card task-form-card">
          <div class="row" style="margin-bottom:4px;"><h2>${editing ? 'Редактировать задание' : 'Новое задание'}</h2><button type="button" class="ghost" data-a="task-form" aria-label="Закрыть форму">✕</button></div>
          <p class="mu" style="font-size:13px;">${editing ? 'Измените поля и сохраните — приоритет и оценка часов пересчитаются.' : 'Заполните поля — подсказки под полями объяснят, на что влияет каждое значение.'}</p>
          <div class="f" style="margin-top:12px">
            <label>Название работы
              <input id="tk-t" placeholder="Например: Лабораторная работа №4" maxlength="90" value="${editing ? esc(editing.t) : ''}">
              <small class="field-hint">Как назвать задачу в списке.</small>
            </label>
            <div class="f2">
              <label>Предмет
                <input id="tk-c" list="tk-subjects" placeholder="Например: Программирование" autocomplete="off" value="${editing && editing.c !== 'Без предмета' ? esc(editing.c) : ''}">
                <datalist id="tk-subjects">${subjects.map(s => `<option value="${esc(s)}"></option>`).join('')}</datalist>
                <small class="field-hint">Подсказки — из ваших задач и расписания.</small>
              </label>
              <label>Сложность
                <select id="tk-d">${diffOptions}</select>
                <small class="field-hint">Влияет на оценку трудоёмкости.</small>
              </label>
            </div>
            <div class="f2">
              <label>Дата сдачи
                <input id="tk-date" type="date" value="${editing ? esc(editing.dlIso) : TODAY_ISO}">
                <small class="field-hint">День дедлайна.</small>
              </label>
              <label>Время сдачи
                <input id="tk-time" type="time" value="${editing ? esc(editing.dlTime || '23:59') : '23:59'}">
                <small class="field-hint">Обычно 23:59.</small>
              </label>
            </div>
            <div class="err" id="tk-err"></div>
            <button type="button" class="btn" data-a="add-task">${editing ? 'Сохранить изменения' : 'Сохранить задание'}</button>
          </div>
        </div>` : ''}
        ${renderTaskBulkBar()}
        <div class="task-list">
          ${list.length ? list.map(k => renderTaskCard(k)).join('') : `<div class="card mu empty-state"><b>${activeCnt ? 'Все задания выполнены' : 'Заданий пока нет'}</b><span>${activeCnt ? 'Отличная работа — активных дедлайнов не осталось.' : 'Нажмите «+ Задание» или опишите работу в командной строке ИИ-помощника.'}</span>${activeCnt ? '' : '<button type="button" class="btn sm" data-a="task-form">+ Добавить задание</button>'}</div>`}
        </div>
        ${doneCnt ? `<section class="task-done-section" aria-label="Выполненные задания">
          <div class="task-done-head"><b>Выполнено</b><span class="bd ok">${doneCnt}</span></div>
          <div class="task-done-list">${doneList.map(k => renderTaskCard(k, true)).join('')}</div>
        </section>` : ''}
        <div class="att-bottom">${renderAttendanceCard()}</div>`;
    },
    reviews() {
        const sortBtn = (v, label) => `<button type="button" class="mode-btn ${S.reviewSort === v ? 'on' : ''}" data-a="rev-sort" data-v="${v}">${label}</button>`;
        return `<div class="page-head">
          <div>
            <h1>Отзывы о преподавателях</h1>
            <p class="mu">Анонимные отзывы студентов обо всех преподавателях Мосполитеха. Автор не отображается и не сохраняется.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="ghost sm" data-a="rev-refresh" ${S.revLoading ? 'disabled' : ''}>${S.revLoading ? 'Обновляем…' : 'Обновить'}</button>
          </div>
        </div>
        <div class="rev-toolbar">
          <div class="rev-search">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>
            <input type="search" id="rev-search" placeholder="Найти преподавателя по фамилии или ФИО" value="${esc(S.reviewSearch || '')}" autocomplete="off" spellcheck="false" aria-label="Поиск преподавателя">
          </div>
          <div class="mode-switch rev-sort" role="group" aria-label="Сортировка преподавателей">
            ${sortBtn('name', 'По алфавиту')}${sortBtn('rating', 'По оценке')}${sortBtn('count', 'По отзывам')}
          </div>
        </div>
        <div id="rev-results">${renderReviewResults()}</div>`;
    },
    nav() {
        const w = wakeInfo();
        const camp = getCampus();
        const ymap = yandexMapUrls();
        const routes = getTopTwoRoutes();
        const activeIdx = S.selectedRouteIdx >= 0 ? S.selectedRouteIdx : 0;
        const chosen = routes[activeIdx] || routes[0];
        const totalWithBuf = chosen.mins + SAFETY_BUFFER;

        return `<div class="page-head">
 <div>
   <h1>Навигация</h1>
   <p class="mu">Маршрут до корпуса, коворкинги, учебные зоны и свободные аудитории.</p>
 </div>
</div>
${renderQuietCard()}
 <div class="nav-grid">
   <div class="card" style="padding:14px">
     <div class="row" style="margin-bottom:12px; padding: 0 6px;">
       <div><b>Маршрут до ${esc(camp.dat)}</b><br><span class="mu" style="font-size:13px">${esc(camp.addr)} · ${esc(camp.metro)}</span></div>
       <em class="bd ok" id="route-time-badge">В пути: ~${chosen.mins} мин</em>
     </div>

     <div class="live-map-wrap">
       <div class="map-hud">
         <span class="map-hud-pill"><span class="map-hud-dot"></span>Яндекс.Карты · ${esc(camp.name)}</span>
         <span class="map-hud-pill">Прибытие ~${esc(chosen.arr)}</span>
       </div>
       <iframe
         id="ymap-frame"
         src="${esc(ymap.widgetUrl)}"
         width="100%"
         height="100%"
         frameborder="0"
         allowfullscreen="true"
         style="border:0; display:block; width:100%; height:100%;"
         title="Маршрут в Яндекс.Картах">
       </iframe>
     </div>

     <div id="ym-routes-container" class="ym-routes">
       ${routes.map((r, idx) => {
            const isOpen = S.selectedRouteIdx === idx;
            const badgeClass = t => t === 'metro' ? 'metro' : t === 'bus' ? 'bus' : 'mcd';
            return `
             <button type="button" class="ym-route-card ${isOpen ? 'on' : ''}" data-a="pick-route" data-v="${idx}" aria-expanded="${isOpen}">
               <div class="ym-head-row">
                 <div>
                   <div class="ym-duration">${r.mins} мин</div>
                   <span class="ym-tag-pill">${esc(r.tag)}</span>
                 </div>
                 <div class="ym-arrival-box">
                   <span class="ym-arrival">Приедете в ${esc(r.arr)}</span>
                   <span class="ym-depart">Выход в ${esc(r.depart)}</span>
                 </div>
               </div>

               <div class="ym-chain">
                 ${r.steps.map((st, sIdx) => `
                   ${sIdx > 0 ? '<span class="ym-arr">→</span>' : ''}
                   <span class="ym-step">
                     ${st.badge ? `<span class="ym-badge ${badgeClass(st.type)}">${esc(st.badge)}</span>` : ''}
                     <span>${esc(st.text)}</span>
                   </span>
                 `).join('')}
               </div>

               <div class="ym-meta-row">
                 <span>${esc(r.cost)} · ${esc(r.walkTotal)}</span>
                 <span class="ym-expand-hint">${isOpen ? 'Скрыть шаги' : 'Подробнее'} <span class="ym-chevron">▾</span></span>
               </div>

               <div class="ym-details-anim">
                 <div class="ym-details-inner">
                   <div class="ym-timeline">
                     ${r.legs.map(leg => `
                       <div class="ym-leg">
                         <div class="ym-leg-track">
                           <div class="ym-leg-dot ${esc(leg.kind)}">${leg.icon}</div>
                           <div class="ym-leg-line"></div>
                         </div>
                         <div class="ym-leg-body">
                           <b>${esc(leg.title)}</b>
                           <span>${esc(leg.desc)}</span>
                         </div>
                       </div>
                     `).join('')}
                   </div>
                 </div>
               </div>
             </button>
           `;
        }).join('')}
     </div>

     <div style="margin-top:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding: 0 4px;">
       <span class="mu" style="font-size: 12px;">В расчёт заложен запас +${SAFETY_BUFFER} мин на дорогу и вход.</span>
       <a class="btn sm" href="${esc(ymap.external)}" target="_blank" rel="noopener">Открыть в Яндекс.Картах ↗</a>
     </div>
   </div>

   <div class="card">
     <h2>Параметры поездки</h2>
     <div class="f">
       <label>Откуда вы едете
         <select data-a="dorm">
           ${S.dormId === 'geo' ? `<option value="geo" selected>По геолокации</option>` : ''}
           ${DORMS.map(d => {
            const label = d.id === 'home'
                ? (S.customHome ? `Из дома: ${S.customHome}` : 'Из дома (укажите адрес в Профиле)')
                : `${d.name} — ${d.addr}`;
            return `<option value="${d.id}"${S.dormId === d.id ? ' selected' : ''}>${esc(label)}</option>`;
        }).join('')}
         </select>
       </label>
       <label>Куда вы едете
         <select data-a="campus">
           ${CAMPUSES.map(c => `<option value="${c.id}"${S.campusId === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}
         </select>
       </label>
     </div>
     <div class="chips" style="margin-bottom:16px;">
       <button class="ghost" data-a="geo">По геолокации</button>
       <button class="ghost" data-a="tab" data-v="me">Адрес дома</button>
     </div>
     <div class="route-summary">
       <div class="row" style="margin:0 0 10px"><span class="mu">Время в пути (+${SAFETY_BUFFER} мин запас)</span><b style="font-size:18px; color:var(--rd)" id="total-time-text">${totalWithBuf} мин</b></div>
       ${w ? `<div class="row" style="margin:0; padding-top:10px; border-top:1px solid var(--ln); gap:8px;"><span class="mu" style="font-size:13px">Завтра 1-е занятие в ${esc(w.p.s)}</span><span style="font-size:13px" id="nav-wake-text">подъём в <b>${fmt(w.up)}</b>, выход в <b>${fmt(w.dep)}</b></span></div>` : '<span class="mu">Завтра занятий нет.</span>'}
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
        const initials = getInitials(S.userName);

        return `<h1>Профиль</h1>
 <div class="me">
    <div class="av-wrap">
      <div class="av-squircle">${S.avatarUrl ? `<img src="${esc(S.avatarUrl)}" alt="Аватар">` : esc(initials)}</div>
      <button type="button" class="av-plus" data-a="pick-avatar" aria-label="Загрузить аватар" title="Загрузить аватар">+</button>
      <input type="file" id="avatar-file" accept="image/*" hidden>
    </div>
    <b style="font-size:20px; margin-top:4px;">${esc(S.userName)}</b>
    <span class="mu" style="font-size:14px;">Группа ${esc(S.group)} · 1 курс · <span class="streak-chip"><i aria-hidden="true"></i>Серия ${STREAK_DAYS} дн.</span></span>
 </div>
 <div class="cols">
    <div class="card">
        <div class="me-r me-home-row">
            <div class="me-home-head">
                <span class="ico">${ic('nav')}</span>
                <div><b>Домашний адрес и время до вуза</b><span class="mu">Адрес, минуты до корпуса и расчёт утра</span></div>
            </div>
            <div class="addr-box">
                <input type="text" id="home-addr" value="${esc(S.customHome || '')}" placeholder="Например: Бескудниково, Электрозаводская, ВДНХ..." autocomplete="off" spellcheck="false">
                <small class="field-hint">Введите район или станцию метро — покажем подходящие адреса.</small>
                ${matches.length ? `<div class="suggest-list" id="addr-suggest">${matches.map(m => `<button type="button" class="suggest-item" data-a="pick-home" data-v="${esc(m.label)}"><span>${esc(m.label)}</span><small>${esc(m.tag)}</small></button>`).join('')}</div>` : ''}
            </div>
            <div class="home-travel-row">
                <label for="home-travel-mins">Время до вуза</label>
                <div class="home-travel-input">
                    <input type="number" id="home-travel-mins" min="1" max="300" step="1" inputmode="numeric" value="${S.homeTravelMins != null ? esc(String(S.homeTravelMins)) : ''}" placeholder="35">
                    <span>мин</span>
                </div>
            </div>
            <small class="field-hint">Сколько минут занимает дорога до корпуса? Это время подставится в Навигацию, расчёт подъёма и выхода.</small>
            <button class="btn sm" data-a="save-home" style="width:100%;">Сохранить адрес и время</button>
        </div>

        <div class="card me-personal-card">
            <div class="me-personal-head">
                <b>Персонализация</b>
                <button type="button" class="ghost sm" data-a="tour-replay">Подсказки заново</button>
            </div>
            ${renderPersonalizationControls()}
        </div>
    </div>
    <div class="stack">
        <div class="card">
            <div class="row">
                <h2>Достижения</h2>
                <button type="button" class="link" data-a="show-all-rewards">Показать все</button>
            </div>
            <div class="rewards-grid">
                ${visibleRewards.map(r => `<div class="reward-tile kind-${esc(r.kind)}" tabindex="0">
                    <span class="reward-sticker" aria-hidden="true">${rewardSticker(r.kind)}</span>
                    <span class="reward-kicker">Достижение</span>
                    <span class="reward-title">${esc(r.title)}</span>
                    <div class="reward-popover">${esc(r.tip)}</div>
                </div>`).join('')}
            </div>
        </div>
        <div class="card">
            <h2 style="margin-bottom:14px">Роль в группе</h2>
            <div class="dm" style="display:grid; gap:10px;">${headmanControl()}</div>
        </div>
        <button class="btn" style="background:var(--sf); color:var(--tx); box-shadow:none; border:1px solid var(--ln);" data-a="logout">Выйти из аккаунта</button>
    </div>
 </div>`;
    }
};

function renderAllRewardsModal() {
    const box = $('#nc');
    const overlay = $('#notif-overlay');
    if (!box || !overlay) return;
    S.notifOpen = true;
    S.allRewardsOpen = true;
    document.body.classList.add('modal-open');
    overlay.hidden = false;

    box.innerHTML = `
      <div class="row">
        <div><h2>Все достижения</h2></div>
        <button type="button" class="ghost" data-a="close-notifs">✕</button>
      </div>
      <div class="modal-rewards-grid">
        ${REWARDS.map(r => `<div class="reward-tile kind-${esc(r.kind)}" tabindex="0">
          <span class="reward-sticker" aria-hidden="true">${rewardSticker(r.kind)}</span>
          <span class="reward-kicker">Достижение</span>
          <span class="reward-title">${esc(r.title)}</span>
          <div class="reward-popover">${esc(r.tip)}</div>
        </div>`).join('')}
      </div>
      <div class="row" style="gap:10px; margin-top:14px;">
        <button type="button" class="btn sm" data-a="close-notifs" style="width:100%;">Закрыть</button>
      </div>
    `;
}

function renderNotifsModal() {
    const box = $('#nc');
    if (!box) return;
    S.notifs = S.notifs.filter(n => !isNotifExpired(n));
    const ordered = S.notifs.slice().sort((a, b) => (b.kind === 'staff' ? 1 : 0) - (a.kind === 'staff' ? 1 : 0));

    if (S.allRewardsOpen) {
        renderAllRewardsModal();
        return;
    }

    box.innerHTML = `
      <div class="row">
        <div>
          <h2>Уведомления</h2>
          <span class="mu" style="font-size:12px;">Сообщения старосты сверху, ниже — напоминания. Временные исчезают сами.</span>
        </div>
        <button type="button" class="ghost" data-a="close-notifs">✕</button>
      </div>
      <div class="notif-list">
        ${ordered.length ? ordered.map(n => `<div class="notif-item ${n.kind === 'lab' ? 'lab' : 'staff'} ${n.unread ? 'unread' : ''}">
          <div class="notif-meta">
            <em class="bd ${n.kind === 'lab' ? 'w' : 'ok'}">${n.kind === 'lab' ? 'Задание' : 'От старосты'}</em>
            <span class="notif-meta-right">
              <span>${esc(notifTimeLabel(n))}</span>
              <button type="button" class="ghost notif-del" data-a="del-notif" data-v="${esc(String(n.id))}" title="Удалить уведомление" aria-label="Удалить уведомление">✕</button>
            </span>
          </div>
          <b style="font-size:14px;">${esc(n.title)}</b>
          <span class="mu" style="font-size:13px;">${esc(n.text)}</span>
        </div>`).join('') : '<div class="mu" style="padding:18px 4px; text-align:center;">Уведомлений нет.</div>'}
      </div>
      <div class="row" style="gap:10px;">
        <button type="button" class="ghost" data-a="read-notifs" style="flex:1;">Отметить прочитанным</button>
        <button type="button" class="btn sm" data-a="close-notifs">Закрыть</button>
      </div>
    `;
}

function defaultAnnounceExpiry() {
    const d = new Date(Date.now() + 24 * 3600000);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T23:59`;
}

function renderHeadmanModal() {
    const box = $('#hc');
    if (!box) return;
    box.innerHTML = `
      <div class="row">
        <div>
          <h2>Панель старосты · ${esc(S.group)}</h2>
          <span class="mu" style="font-size:12px;">Объявление уйдёт в ленту группы, а после указанного времени исчезнет из уведомлений</span>
        </div>
        <button type="button" class="ghost" data-a="close-headman">✕</button>
      </div>
      <div class="f">
        <label>Тег объявления
          <select id="hm-tag">
            <option value="От старосты">От старосты</option>
            <option value="Перенос занятия">Перенос занятия</option>
            <option value="Зачёт / Экзамен">Зачёт / Экзамен</option>
            <option value="Важно">Важно</option>
          </select>
        </label>
        <label>Заголовок
          <input id="hm-title" placeholder="Например: Перенос практики по программированию">
        </label>
        <label>Текст сообщения
          <textarea id="hm-body" rows="3" placeholder="Укажите аудиторию, время или детали для группы..."></textarea>
        </label>
        <label>Уведомление временное — действует до
          <input id="hm-until" type="datetime-local" value="${defaultAnnounceExpiry()}">
        </label>
        <div class="err" id="hm-err"></div>
      </div>
      <div class="row" style="gap:10px;">
        <button type="button" class="ghost" data-a="close-headman">Отмена</button>
        <button type="button" class="btn sm" data-a="send-headman">Опубликовать объявление</button>
      </div>
    `;
}

function addEv() {
    const t = $('#f-t')?.value.trim(), s = $('#f-s')?.value, e = $('#f-e')?.value, er = $('#f-err');
    if (!er) return;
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
    n.rep = $('#f-r')?.value || '';
    S.ev.push(n);
    S.form = false;
    S.force = 0;
    saveLocalState();
    persistSessionToServer();
    render();
    toast('Событие добавлено');
}

const byId = v => S.ev.find(x => x.id == v);

function tourSeenStorageKey() {
    return avatarKeyFor(S.userName, S.group).toLowerCase();
}

function hasSeenTour() {
    try {
        const map = JSON.parse(localStorage.getItem(TOUR_SEEN_KEY) || '{}');
        return !!(map && map[tourSeenStorageKey()]);
    } catch (_) { return false; }
}

function markTourSeen() {
    try {
        const map = JSON.parse(localStorage.getItem(TOUR_SEEN_KEY) || '{}') || {};
        map[tourSeenStorageKey()] = Date.now();
        localStorage.setItem(TOUR_SEEN_KEY, JSON.stringify(map));
    } catch (_) { }
}

function openTour(start = 0) {
    const overlay = $('#tour-overlay');
    if (!overlay) return;
    S.tourOpen = true;
    S.tourStep = Math.max(0, Math.min(TOUR.length - 1, Number(start) || 0));
    document.body.classList.add('modal-open');
    overlay.hidden = false;
    renderTourSlide(S.tourStep);
}

function closeTour(markSeen = true) {
    S.tourOpen = false;
    if (markSeen) markTourSeen();
    const overlay = $('#tour-overlay');
    if (overlay) overlay.hidden = true;
    document.body.classList.remove('modal-open');
}

function maybeShowTour() {
    try {
        if (S.tourOpen) return;
        if (!S.userName || !S.group) return;
        const authBox = $('#auth');
        if (!authBox || !authBox.hidden) return;
        if (hasSeenTour()) return;
        setTimeout(() => {
            if (!S.tourOpen && S.userName && S.group && $('#app') && !$('#app').hidden) openTour(0);
        }, 450);
    } catch (_) { }
}

function renderTourSlide(i) {
    const step = TOUR[i] || TOUR[0];
    const isPersonal = step.kind === 'personalize';
    const last = i === TOUR.length - 1;
    const actionsHtml = `<div class="tour-actions">
        ${i > 0 ? `<button type="button" class="ghost" data-a="tour" data-v="${i - 1}">Назад</button>` : ''}
        <button type="button" class="btn" data-a="tour" data-v="${last ? TOUR.length : i + 1}">${last ? 'Начать работу' : 'Далее'}</button>
    </div>`;
    $('#tc').innerHTML = `
        <div class="tour-slide ${isPersonal ? 'tour-personalize' : ''}" key="${i}">
            <div class="tour-content">
                <div class="tour-top">
                    <div class="tour-dots">${TOUR.map((_, idx) => `<i class="${idx === i ? 'on' : ''}"></i>`).join('')}</div>
                    <button type="button" class="link" data-a="tour" data-v="${TOUR.length}">Пропустить</button>
                </div>
                <div class="tour-badge">${ic(step.icon)}<span>${isPersonal ? 'Персонализация' : `Раздел «${esc(step.section)}»`} · Шаг ${i + 1} из ${TOUR.length}</span></div>
                <h1>${esc(step.title)}</h1>
                <p class="mu tour-desc">${esc(step.text)}</p>
                ${isPersonal ? renderPersonalizationControls() : ''}
                ${isPersonal ? '' : actionsHtml}
            </div>
            ${isPersonal ? actionsHtml : `<div class="tour-illustration">${tourIllustration(i)}</div>`}
        </div>`;
}

function renderAuthCard() {
    const c = $('#ac');
    if (!c) return;

    const tabsHtml = `
      <div class="auth-tabs" role="tablist" aria-label="Способ входа">
        <button type="button" class="auth-tab ${S.authMode === 'login' ? 'on' : ''}" data-a="auth-tab" data-v="login" role="tab" aria-selected="${S.authMode === 'login'}">Вход</button>
        <button type="button" class="auth-tab ${S.authMode === 'register' ? 'on' : ''}" data-a="auth-tab" data-v="register" role="tab" aria-selected="${S.authMode === 'register'}">Выбор группы</button>
      </div>
    `;

    if (S.authMode === 'login') {
        c.innerHTML = `
            <div class="auth-card-head">
                <div class="logo auth-card-logo">${getLogoSvg()}</div>
                <span class="auth-step-label">Учебный портал</span>
            </div>
            <h2 class="auth-title">Добро пожаловать!</h2>
            <p class="auth-subtitle">Цифровой помощник студента Московского Политеха: расписание, дедлайны и дорога до корпуса — в одном месте.</p>
            ${tabsHtml}
            <div class="auth-steps-mini">
                <div><span>1</span><b>Выберите свою группу</b><small>Найдите номер в базе Мосполитеха</small></div>
                <div><span>2</span><b>Укажите себя</b><small>ФИО появится в профиле и на главной</small></div>
            </div>
            <button type="button" class="btn" data-a="reg-start">Выбрать свою группу</button>
        `;
        return;
    }

    if (S.regStep === 1) {
        const { q, exactGroup, suggestions, hasInvalidInput, errorText } = getGroupSuggestionsState();

        c.innerHTML = `
            <div class="auth-card-head">
                <div class="logo auth-card-logo">${getLogoSvg()}</div>
                <span class="auth-step-label">Шаг 1 из 2</span>
            </div>
            <div class="auth-progress" aria-hidden="true"><i class="on"></i><i></i></div>
            <h2 class="auth-title">Найдите свою группу</h2>
            <p class="auth-subtitle">Начните вводить номер — подскажем группы из базы Московского Политеха.</p>
            <div class="f auth-form-block">
                <label>Номер учебной группы
                    <div class="addr-box">
                        <input type="text" id="reg-group-input" class="${hasInvalidInput ? 'is-invalid' : ''}" value="${esc(S.groupSearch)}" placeholder="Например: 261-333" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="next" inputmode="text">
                        ${suggestions.length ? `<div class="suggest-list auth-suggest-list">${suggestions.map(g => `
                            <button type="button" class="suggest-item ${exactGroup === g ? 'on' : ''}" data-a="pick-reg-group" data-v="${esc(g)}">
                                <span><b>${esc(g)}</b></span>
                                <small>${exactGroup === g ? 'Точное совпадение' : 'Выбрать группу'}</small>
                            </button>`).join('')}</div>` : ''}
                    </div>
                    <small class="field-hint">Формат: 261-333. Выберите вариант из списка или нажмите «Продолжить».</small>
                </label>
                ${!q && !S.allGroups.length ? '<span class="auth-hint">Загружаем список групп…</span>' : ''}
                <div class="err" id="reg-error">${esc(errorText)}</div>
            </div>
            <button class="btn" data-a="reg-check-group">Продолжить →</button>
            <button type="button" class="auth-secondary" data-a="auth-tab" data-v="login">← Назад ко входу</button>
        `;
        return;
    }

    const students = Array.isArray(S.groupStudents) ? S.groupStudents : [];

    c.innerHTML = `
        <div class="auth-card-head">
            <div class="logo auth-card-logo">${getLogoSvg()}</div>
            <span class="auth-step-label">Шаг 2 из 2</span>
        </div>
        <div class="auth-progress" aria-hidden="true"><i class="on"></i><i class="on"></i></div>
        <div class="row auth-group-row">
            <button type="button" class="link" data-a="reg-back">← Группа ${esc(S.regGroup)}</button>
            <span class="bd ok">Список найден</span>
        </div>
        <h2 class="auth-title">Кто вы в группе?</h2>
        <p class="auth-subtitle">Выберите ФИО из списка — вручную вводить имя не нужно.</p>
        <div class="student-list auth-student-list" role="listbox" aria-label="Студенты группы ${esc(S.regGroup)}">
            ${students.length ? students.map((st, idx) => `
                <button type="button" role="option" aria-selected="${S.selectedStudent === st}" class="student-pick ${S.selectedStudent === st ? 'on' : ''}" data-a="pick-student" data-v="${esc(st)}">
                    <span class="student-index">${String(idx + 1).padStart(2, '0')}</span>
                    <span>${esc(st)}</span>
                    ${S.selectedStudent === st ? '<span class="student-check">✓</span>' : ''}
                </button>
            `).join('') : '<div class="auth-empty-list">Не удалось загрузить студентов. Вернитесь и проверьте группу.</div>'}
        </div>
        <div class="auth-choice-summary" aria-live="polite">
            ${S.selectedStudent ? `Выбрано: <b>${esc(S.selectedStudent)}</b>` : 'Выберите себя, чтобы активировать расписание.'}
        </div>
        <button class="btn" data-a="reg-finish" ${S.selectedStudent ? '' : 'disabled'}>Открыть мой портал</button>
        <p class="auth-microcopy">Аватар и домашний адрес можно добавить позже в профиле.</p>
    `;
}

function auth() {
    const authBox = $('#auth');
    const appBox = $('#app');
    const ac = $('#ac');
    if (!authBox || !appBox || !ac) return;

    syncLogos();

    if (S.userName && S.group) {
        document.documentElement.classList.remove('auth-open');
        document.body.classList.remove('auth-open');
        authBox.hidden = true;
        appBox.hidden = false;
        render();
        maybeShowTour();
        return;
    }

    if (!S.group) S.userName = '';
    document.documentElement.classList.add('auth-open');
    document.body.classList.add('auth-open');
    authBox.hidden = false;
    appBox.hidden = true;
    renderAuthCard();
}

function enterAppWithUser(fullName, groupCode) {
    const name = String(fullName || '').trim();
    const group = String(groupCode || '').trim();
    if (!name || !group) {
        S.regError = 'Сначала выберите группу и ФИО из списка.';
        auth();
        return;
    }

    S.userName = name;
    S.group = group;
    S.avatarUrl = avatarFor(name, group);
    S.showWelcomeBadge = true;
    S.selectedTasks = [];
    S.taskAnchorId = '';
    S.sdoAnchorId = '';
    S.groupSubjects = [];
    saveLocalState();
    persistSessionToServer();
    fetchProfileAvatar(name, group);
    loadAnnouncements(group);
    if (!S.uniLoaded) loadUniEvents();
    auth();
    const dateStr = formatDateIso(S.monthIdx, S.selectedDayNum);
    loadBaseSchedule(S.group);
    loadGroupSubjects(S.group);
    loadSchedule(S.group, 'study', dateStr);
    syncAutoRouteDuration();
}

function askQuestion(rawQ) {
    const q = String(rawQ || '').trim();
    if (!q) {
        toast('Введите вопрос для ИИ-помощника');
        return;
    }
    return handleAiInput(q);
}

const A = {
    logout() {
        if (S.tourOpen) closeTour(false);
        S.userName = '';
        S.group = '';
        S.avatarUrl = '';
        S.selectedStudent = '';
        S.manualName = '';
        S.groupStudents = [];
        S.regStep = 1;
        S.authMode = 'login';
        S.regError = '';
        S.regSuggestHidden = false;
        S.groupSearch = '';
        saveLocalState();
        auth();
    },
    'reg-start'() {
        S.authMode = 'register';
        S.regStep = 1;
        S.regError = '';
        auth();
    },
    'auth-tab'(v) {
        S.authMode = v === 'register' ? 'register' : 'login';
        S.regStep = 1;
        S.regError = '';
        auth();
    },
    'pick-reg-group'(v) {
        S.groupSearch = v;
        S.regGroup = v;
        S.regError = '';
        updateGroupSuggestionsDom();
        const input = $('#reg-group-input');
        if (input) {
            input.value = v;
            input.focus();
        }
    },
    async 'reg-check-group'() {
        const input = document.getElementById('reg-group-input');
        const errBox = document.getElementById('reg-error');
        const rawGroup = input ? input.value.trim() : '';
        const group = rawGroup.replace(/\s+/g, '').toUpperCase();

        if (!group) {
            S.regError = 'Введите номер учебной группы.';
            renderAuthCard();
            return;
        }

        S.regGroup = group;
        S.groupSearch = group;
        if (errBox) errBox.textContent = 'Проверяем группу и список студентов...';

        try {
            const res = await fetch(`/api/students?group=${encodeURIComponent(group)}`);
            const data = await res.json().catch(() => ({}));
            if (!res.ok || data.exists === false) throw new Error(data.error || 'Такой группы нет в базе. Выберите вариант из списка.');

            const students = Array.isArray(data.students) ? data.students.filter(Boolean) : [];
            if (!students.length) throw new Error('Список студентов для группы пуст.');

            S.groupStudents = students;
            S.selectedStudent = '';
            S.manualName = '';
            S.regStep = 2;
            S.regError = '';
            auth();
        } catch (error) {
            S.regError = `Ошибка ввода: ${error.message || 'не удалось получить список студентов'}`;
            renderAuthCard();
        }
    },
    'pick-student'(name) {
        if (!name) return;
        S.selectedStudent = name;
        S.manualName = '';
        S.regError = '';
        renderAuthCard();
    },
    'reg-back'() {
        S.regStep = 1;
        S.selectedStudent = '';
        S.manualName = '';
        S.regError = '';
        renderAuthCard();
    },
    'reg-finish'() {
        if (!S.selectedStudent || !S.regGroup) {
            S.regError = 'Сначала выберите группу и ФИО из списка.';
            renderAuthCard();
            return;
        }
        enterAppWithUser(S.selectedStudent, S.regGroup);
        toast(`Добро пожаловать, ${getFirstName(S.userName)}!`);
    },

    tab(v) {
        if (S.tab !== v) {
            S.tab = v;
            render(true);
            scrollTo(0, 0);
            if (v === 'ai' && !S.aiStatus.loaded) loadAiStatus();
            if (v === 'nav') {
                setTimeout(initInteractiveMap, 50);
                loadFreeRooms(false);
            }
            if (v === 'reviews') {
                ctRevPollCount = 0;
                loadReviewsData();
            }
        }
    },
    'pick-date'(v) {
        S.selectedDayNum = +v;
        render();
        const err = S.scheduleErrors && S.scheduleErrors[S.calMode];
        if (err && (S.group || S.calMode === 'teacher') && S.calMode !== 'uni') {
            loadSchedule(S.group, S.calMode, formatDateIso(S.monthIdx, S.selectedDayNum));
        }
    },
    month(v) {
        const n = S.monthIdx + (+v);
        if (n >= 0 && n < MONTHS.length) {
            S.monthIdx = n;
            S.selectedDayNum = 1;
            render();
            const err = S.scheduleErrors && S.scheduleErrors[S.calMode];
            if (err && (S.group || S.calMode === 'teacher') && S.calMode !== 'uni') {
                loadSchedule(S.group, S.calMode, formatDateIso(S.monthIdx, S.selectedDayNum));
            }
        }
    },
    'cal-mode'(v) {
        S.calMode = v;
        if (v !== 'teacher') {
            clearTimeout(ctTeacherInputTimer);
            clearTimeout(ctTeacherSchedTimer);
        }
        if (v === 'teacher' && !S.knownTeachers.length) {
            fetchTeachersCatalog();
        }
        if (v === 'session' && !Object.keys(S.remoteSessionDays || {}).length) {
            S.sessionLoading = true;
        }
        render();
        if (v === 'teacher') {
            const tq = (S.selectedTeacher || S.teacherInput || '').trim();
            if (tq) {
                clearTimeout(ctTeacherSchedTimer);
                ctTeacherSchedPolls = 0;
                ctTeacherSchedKey = '';
                loadSchedule(S.group, 'teacher', formatDateIso(S.monthIdx, S.selectedDayNum), tq);
            }
        } else if (v === 'study' || v === 'session') {
            const loaded = Object.keys((v === 'session' ? S.remoteSessionDays : S.remoteStudyDays) || {}).length;
            const err = S.scheduleErrors && S.scheduleErrors[v];
            if (!loaded || err) {
                loadSchedule(S.group, v, formatDateIso(S.monthIdx, S.selectedDayNum));
            }
        }
    },
    'att-mark'(v) {
        const str = String(v || '');
        const idx = str.lastIndexOf(':');
        if (idx < 0) return;
        const subject = decodeURIComponent(str.slice(0, idx));
        const status = str.slice(idx + 1);
        attMark(subject, status);
    },
    'export-ics'() {
        const { ics, count } = buildScheduleIcs(7);
        if (!count) return toast('В расписании на ближайшие 7 дней занятий нет');
        downloadFile(`mos-polytech-zanyatiya-${TODAY_ISO}.ics`, ics, 'text/calendar;charset=utf-8');
        toast(`Файл календаря сохранён: занятий — ${count}`);
    },
    'export-window'(v) {
        const parts = String(v || '').split('|');
        const startIso = parts[0], endIso = parts[1];
        if (!startIso || !endIso) return;
        const days = parseIsoDate(endIso) && parseIsoDate(startIso)
            ? Math.round((parseIsoDate(endIso) - parseIsoDate(startIso)) / 86400000) + 1
            : (+parts[2] || 0);
        downloadFile('mos-polytech-svobodnoe-okno.ics', buildWindowIcs(startIso, endIso, days), 'text/calendar;charset=utf-8');
        toast('Свободный интервал добавлен в файл календаря');
    },
    'show-window'(v) {
        const iso = String(v || '');
        if (!parseIsoDate(iso)) return;
        const [y, mo, d] = iso.split('-').map(Number);
        const idx = MONTHS.findIndex(m => m && m.year === y && m.month0 === mo - 1);
        if (idx < 0) return toast('Этот месяц вне отображаемого диапазона календаря');
        S.monthIdx = idx;
        S.selectedDayNum = d;
        render();
    },
    'quiet-refresh'() {
        loadFreeRooms(true);
    },
    'day-card'() {
        openDayCard();
    },
    'close-day-card'() {
        closeDayCard();
    },
    'pick-teacher-item'(v) {
        S.selectedTeacher = v;
        S.teacherInput = v;
        S.showTeacherSuggest = false;
        clearTimeout(ctTeacherInputTimer);
        clearTimeout(ctTeacherSchedTimer);
        ctTeacherSchedPolls = 0;
        ctTeacherSchedKey = '';
        render();
        loadSchedule(S.group, 'teacher', formatDateIso(S.monthIdx, S.selectedDayNum), v);
    },
    'task-sort'(v) {
        S.taskSort = v;
        saveLocalState();
        render();
    },
    'ai-scenario'(v) {
        S.aiScenario = v;
        saveLocalState();
        render();
    },
    'graph-day'(v) {
        S.activeGraphDay = +v;
        render();
    },
    'prep-mins'(v, b) {
        const n = Number(b && b.value) || 40;
        S.prepMins = [20, 30, 40, 60].includes(n) ? n : 40;
        saveLocalState();
        render();
        toast(`Время сборов: ${S.prepMins} мин`);
    },
    'ai-quick-send'() {
        const inp = document.getElementById('ai-quick');
        const val = inp ? inp.value : '';
        handleAiInput(val);
    },
    'ai-example'(v) {
        const inp = document.getElementById('ai-quick');
        if (inp) inp.value = v || '';
        applyQuickCommand(v);
    },
    'mentor-prompt'(v) {
        askMentor(v, { scroll: true });
    },
    'mentor-clear'() {
        const m = mentorEnsureState();
        m.chat = [];
        m.loading = false;
        render();
        toast('Диалог очищен');
    },
    'mentor-subject'(v) {
        const s = mentorSubjectByKey(v);
        if (!s) return;
        const m = mentorEnsureState();
        m.subject = s.key;
        m.search = '';
        saveLocalState();
        render();
        mentorScrollTo('.mentor-subject-card');
    },
    'mentor-check'(v, el) {
        const prepKey = String(v || '');
        const itemId = el && el.dataset ? String(el.dataset.i || '') : '';
        if (!prepKey || !itemId) return;
        const m = mentorEnsureState();
        const prev = (m.checks[prepKey] && typeof m.checks[prepKey] === 'object' && !Array.isArray(m.checks[prepKey])) ? m.checks[prepKey] : {};
        const next = { ...prev };
        if (next[itemId]) delete next[itemId];
        else next[itemId] = true;
        if (Object.keys(next).length) m.checks[prepKey] = next;
        else delete m.checks[prepKey];
        saveLocalState();
        schedulePersistSession();
        render();
    },
    'mentor-refresh'() {
        if (!S.group) return toast('Сначала укажи группу');
        toast('Обновляю предметы группы…');
        render();
        loadBaseSchedule(S.group);
        loadGroupSubjects(S.group);
        loadSchedule(S.group, 'study', TODAY_ISO);
    },
    'mentor-subject-task'(v) {
        const s = mentorSubjectByKey(v);
        if (!s) return;
        const title = `Подготовиться: ${s.name}`;
        if (S.tasks.some(k => !k.done && k.t === title)) return toast('Задача по этому предмету уже есть');
        const dueIso = s.next ? s.next.iso : isoOfDate(new Date());
        const dueTime = s.next ? fmt(Math.max(0, mins(s.next.s) - 30)) : '23:59';
        S.tasks.push({
            id: Date.now(),
            t: title,
            c: s.name,
            d: 2,
            dlIso: dueIso,
            dlTime: dueTime,
            n: 0,
            lastFeedback: '',
            done: false
        });
        saveLocalState();
        schedulePersistSession();
        render();
        toast(`Задача добавлена: до ${mentorDayLabel(dueIso).toLowerCase()}, ${dueTime}`);
    },
    'mentor-subject-plan'(v) {
        const s = mentorSubjectByKey(v);
        if (!s) return;
        const slot = mentorNextSlot(30);
        if (!slot) return toast('Свободного окна на 30 минут не нашлось');
        const dup = S.ev.find(e => e && e.k === 'own' && e.src === 'mentor-subject' && e.subjectKey === s.key && e.dateIso === slot.iso);
        if (dup) return toast('Подготовка по этому предмету уже запланирована на этот день');
        const ev = E(slot.wd, slot.start, slot.end, `Подготовка: ${s.name}`, '', 'own', 0, slot.iso);
        ev.src = 'mentor-subject';
        ev.subjectKey = s.key;
        S.ev.push(ev);
        saveLocalState();
        schedulePersistSession();
        render();
        toast(`${slot.label} ${slot.start}–${slot.end}: подготовка по «${s.name}»`);
    },
    'mentor-ask-subject'(v) {
        const s = mentorSubjectByKey(v);
        if (!s) return;
        const m = mentorEnsureState();
        m.subject = s.key;
        saveLocalState();
        askMentor(`Что по предмету «${s.name}»?`, { scroll: true });
    },
    async 'ai-status-refresh'() {
        await loadAiStatus(true);
        toast(S.aiStatus.configured ? `ИИ подключён: ${S.aiStatus.provider || 'модель'}` : 'Локальный режим: ключ не подключён');
    },
    'ai-help'() {
        S.aiHelpOpen = !S.aiHelpOpen;
        render();
    },
    'ai-undo'() {
        const r = S.aiResult;
        if (!r) return;
        if (r.kind === 'task') {
            S.tasks = S.tasks.filter(t => String(t.id) !== String(r.id));
        } else if (r.kind === 'event') {
            S.ev = S.ev.filter(e => !(e.k === 'own' && String(e.id) === String(r.id)));
            if (r.changedCampus && CAMPUSES.some(c => c.id === r.prevCampusId)) {
                S.campusId = r.prevCampusId;
                if (S.freeRooms && S.freeRooms.campus !== S.campusId) S.freeRooms = null;
            }
        }
        S.aiResult = null;
        saveLocalState();
        persistSessionToServer();
        render();
        toast('Добавление отменено');
    },
    'ai-open'() {
        const r = S.aiResult;
        if (!r) return;
        if (r.openTab === 'cal') {
            if (r.iso) {
                const [y, mo, d] = r.iso.split('-').map(Number);
                const idx = MONTHS.findIndex(m => m && m.year === y && m.month0 === mo - 1);
                if (idx >= 0) {
                    S.monthIdx = idx;
                    S.selectedDayNum = d;
                }
            }
            S.tab = 'cal';
            saveLocalState();
            render(true);
            scrollTo(0, 0);
            return;
        }
        S.tab = 'tasks';
        saveLocalState();
        render(true);
        scrollTo(0, 0);
    },
    'zone-route'(v) {
        const camp = CAMPUSES.find(c => c.id === v) || getCampus();
        S.campusId = camp.id;
        if (S.freeRooms && S.freeRooms.campus !== S.campusId) S.freeRooms = null;
        S.freeRoomsLoading = false;
        S.selectedRouteIdx = 0;
        S.tab = 'nav';
        saveLocalState();
        render(true);
        scrollTo(0, 0);
        setTimeout(() => {
            initInteractiveMap();
            loadFreeRooms(false);
            const ymap = document.querySelector('#ymap-frame');
            if (ymap) ymap.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 80);
        toast(`Маршрут до корпуса: ${camp.name}`);
    },
    'schedule-block'() {
        const sug = freeSlotSuggestion();
        if (!sug) return toast('Свободного окна до дедлайна не нашлось');
        const dObj = new Date(`${sug.iso}T00:00:00`);
        const wd = (dObj.getDay() + 6) % 7;
        const focus = E(wd, sug.start, sug.end, `Фокус: ${sug.top.t}`, '', 'own', 0, sug.iso);
        focus.src = 'ai-focus';
        focus.taskId = sug.top.id;
        S.ev.push(focus);
        saveLocalState();
        persistSessionToServer();
        render();
        toast(`${sug.label} ${sug.start}–${sug.end} добавлено в календарь`);
    },
    'open-headman'() {
        S.headmanOpen = true;
        $('#headman-overlay').hidden = false;
        renderHeadmanModal();
    },
    'close-headman'() {
        S.headmanOpen = false;
        $('#headman-overlay').hidden = true;
    },
    'send-headman'() {
        A.announce();
    },

    dorm(v, b) {
        S.dormId = b.value;
        saveLocalState();
        render();
        if (S.tab === 'nav') setTimeout(initInteractiveMap, 50);
    },
    campus(v, b) {
        const next = (v && CAMPUSES.some(c => c.id === v)) ? v : ((b && b.value) || S.campusId);
        S.campusId = next;
        saveLocalState();
        if (S.freeRooms && S.freeRooms.campus !== S.campusId) S.freeRooms = null;
        S.freeRoomsLoading = false;
        render();
        if (S.tab === 'nav') {
            setTimeout(initInteractiveMap, 50);
            loadFreeRooms(false);
        }
    },
    'pick-route'(v) {
        S.selectedRouteIdx = +v;
        render();
        if (S.tab === 'nav') {
            setTimeout(initInteractiveMap, 50);
        }
    },
    geo() {
        try {
            if (!navigator.geolocation) throw 0;
            navigator.geolocation.getCurrentPosition(pos => {
                S.dormId = 'geo';
                S.geoMins = 35;
                S.geoCoords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
                render();
                if (S.tab === 'nav') setTimeout(initInteractiveMap, 50);
                toast('Местоположение определено');
            }, () => toast('Нет доступа к геолокации.'), { timeout: 4000 });
        } catch (_) {
            toast('Геолокация недоступна.');
        }
    },

    'pick-home'(v) {
        S.customHome = v;
        S.addrQuery = v;
        S.showSuggest = false;
        S.dormId = 'home';
        S.selectedRouteIdx = 0;
        saveLocalState();
        persistSessionToServer();
        render();
    },
    'save-home'() {
        const input = document.getElementById('home-addr');
        const travelInput = document.getElementById('home-travel-mins');
        if (travelInput) {
            const raw = travelInput.value.trim();
            if (raw) {
                const n = Math.round(Number(raw));
                if (!Number.isFinite(n) || n < 1 || n > 300) {
                    toast('Время до вуза — целое число минут от 1 до 300');
                    travelInput.focus();
                    return;
                }
                S.homeTravelMins = n;
            } else {
                S.homeTravelMins = null;
            }
        }
        if (input) {
            S.customHome = input.value.trim();
            S.addrQuery = S.customHome;
            S.showSuggest = false;
        }
        if (S.customHome || S.homeTravelMins != null) {
            S.dormId = 'home';
            S.selectedRouteIdx = 0;
        }
        saveLocalState();
        persistSessionToServer();
        toast(S.customHome || S.homeTravelMins ? 'Адрес и время до вуза сохранены' : 'Данные сохранены');
        render();
    },
    'pick-avatar'() {
        const inp = $('#avatar-file');
        if (inp) inp.click();
    },
    theme() {
        const r = document.documentElement;
        const current = r.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        const next = THEMES[(THEMES.indexOf(current) + 1) % THEMES.length];
        applyTheme(next);
    },
    off(v, b) {
        S.off = b.checked;
        render();
    },
    mod(v, b) {
        S.role = b.checked ? 'm' : 's';
        saveLocalState();
        render();
    },

    'load-group'() {
        const input = document.getElementById('group-input');
        if (input) loadSchedule(input.value.trim());
    },
    add: addEv,
    mv(v) {
        const x = byId(v);
        if (!x) return;
        x.s = fmt(mins(x.s) + 60);
        x.e = fmt(mins(x.e) + 60);
        x.st = 'm';
        saveLocalState();
        render();
        toast('Занятие перенесено');
    },
    cx(v) {
        const x = byId(v);
        if (!x) return;
        x.st = 'x';
        saveLocalState();
        render();
        toast('Занятие отменено');
    },
    fb(v) {
        const a = String(v || '').split(':');
        const k = S.tasks.find(t => t.id == a[0]);
        if (!k) return;
        const key = fbKey(a[1]);
        if (!FB_KEYS.includes(key)) return;
        k.d = Math.max(1, Math.min(5, Number((k.d + FB_DELTA[key]).toFixed(1))));
        const subj = k.c || 'Без предмета';
        const cur = subjectCoeff(k);
        S.subjectMultipliers[subj] = Math.max(0.7, Math.min(1.4, Number((cur + FB_SUBJ_DELTA[key]).toFixed(2))));
        k.lastFeedback = key;
        k.n = (k.n || 0) + 1;
        saveLocalState();
        persistSessionToServer();
        render();
        toast(`Оценка учтена: «${FB_LABELS[key]}»`);
    },
    ask(v) { askQuestion(v); },
    send() { askQuestion($('#q')?.value); },
    alarm(v) { toast('Будильник на ' + v + ' поставлен'); },
    ask2() { toast('Вопрос отправлен старосте'); },
    form() { S.form = !S.form; S.force = 0; render(); },

    alerts() {
        S.notifOpen = true;
        S.allRewardsOpen = false;
        document.body.classList.add('modal-open');
        $('#notif-overlay').hidden = false;
        renderNotifsModal();
    },
    'close-notifs'() {
        S.notifOpen = false;
        S.allRewardsOpen = false;
        document.body.classList.remove('modal-open');
        $('#notif-overlay').hidden = true;
    },
    'read-notifs'() {
        S.notifs.forEach(n => { n.unread = false; });
        saveLocalState();
        renderNotifsModal();
        render();
        toast('Все уведомления прочитаны');
    },
    'del-notif'(v) {
        const id = String(v || '');
        S.notifs = S.notifs.filter(n => String(n.id) !== id);
        if (id.startsWith('ann-')) {
            fetch(`/api/headman/announce/${id.slice(4)}?group_code=${encodeURIComponent(S.group)}`, { method: 'DELETE' }).catch(() => { });
        }
        saveLocalState();
        renderNotifsModal();
        render();
        toast('Уведомление удалено');
    },
    'task-form'() {
        S.taskForm = !S.taskForm;
        S.taskEditId = null;
        render();
        if (S.taskForm) setTimeout(() => document.getElementById('tk-t')?.focus(), 30);
    },
    'task-edit'(v) {
        const k = S.tasks.find(x => String(x.id) === String(v));
        if (!k) return;
        S.taskEditId = k.id;
        S.taskForm = true;
        render();
        setTimeout(() => {
            const inp = document.getElementById('tk-t');
            if (inp) { inp.focus(); inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        }, 30);
    },
    'add-task'() {
        const t = ($('#tk-t')?.value || '').trim();
        const c = ($('#tk-c')?.value || '').trim() || 'Без предмета';
        const date = $('#tk-date')?.value || '';
        const time = $('#tk-time')?.value || '23:59';
        const d = Math.max(1, Math.min(5, Number($('#tk-d')?.value) || 3));
        const err = $('#tk-err');
        if (!t) { if (err) err.textContent = 'Введите название задания.'; return; }
        if (!date) { if (err) err.textContent = 'Выберите дату сдачи.'; return; }
        const editing = S.taskEditId ? S.tasks.find(x => String(x.id) === String(S.taskEditId)) : null;
        if (editing) {
            editing.t = t;
            editing.c = c;
            editing.d = d;
            editing.dlIso = date;
            editing.dlTime = time;
            S.taskEditId = null;
            S.taskForm = false;
            saveLocalState();
            persistSessionToServer();
            render();
            toast('Задание обновлено');
            return;
        }
        S.tasks.push({ id: Date.now(), t, c, d, dlIso: date, dlTime: time, n: 0, lastFeedback: '', done: false, doneAt: 0 });
        S.taskForm = false;
        saveLocalState();
        persistSessionToServer();
        render();
        toast('Задание добавлено');
    },
    'toggle-task'(v) {
        const k = S.tasks.find(x => String(x.id) === String(v));
        if (!k) return;
        k.done = !k.done;
        k.doneAt = k.done ? Date.now() : 0;
        if (!k.done) k.lastFeedback = '';
        if (S.taskEditId && String(S.taskEditId) === String(k.id)) {
            S.taskEditId = null;
            S.taskForm = false;
        }
        saveLocalState();
        persistSessionToServer();
        render();
        toast(k.done ? 'Задание выполнено' : 'Задание возвращено в работу');
    },
    'del-task'(v) {
        S.tasks = S.tasks.filter(t => String(t.id) !== String(v));
        S.selectedTasks = S.selectedTasks.filter(id => String(id) !== String(v));
        if (S.taskEditId && String(S.taskEditId) === String(v)) {
            S.taskEditId = null;
            S.taskForm = false;
        }
        if (S.aiResult && S.aiResult.kind === 'task' && String(S.aiResult.id) === String(v)) S.aiResult = null;
        saveLocalState();
        persistSessionToServer();
        render();
        toast('Задание удалено');
    },
    'task-bulk-done'() {
        const ids = new Set(S.selectedTasks.map(String));
        const chosen = S.tasks.filter(k => ids.has(String(k.id)));
        if (!chosen.length) return;
        const now = Date.now();
        chosen.forEach(k => { k.done = true; k.doneAt = now; });
        S.selectedTasks = [];
        S.taskAnchorId = '';
        saveLocalState();
        persistSessionToServer();
        render();
        toast(`Выполнено заданий: ${chosen.length}`);
    },
    'task-bulk-del'() {
        const ids = new Set(S.selectedTasks.map(String));
        const before = S.tasks.length;
        S.tasks = S.tasks.filter(k => !ids.has(String(k.id)));
        const removed = before - S.tasks.length;
        if (S.taskEditId && ids.has(String(S.taskEditId))) {
            S.taskEditId = null;
            S.taskForm = false;
        }
        if (S.aiResult && S.aiResult.kind === 'task' && ids.has(String(S.aiResult.id))) S.aiResult = null;
        S.selectedTasks = [];
        S.taskAnchorId = '';
        saveLocalState();
        persistSessionToServer();
        render();
        toast(removed ? `Удалено заданий: ${removed}` : 'Ничего не удалено');
    },
    'task-bulk-clear'() {
        S.selectedTasks = [];
        S.taskAnchorId = '';
        render();
    },
    'sdo-toggle'() {
        S.sdoOpen = !S.sdoOpen;
        S.sdoError = '';
        if (S.sdoOpen) loadGroupSubjects(S.group);
        render();
        if (S.sdoOpen) setTimeout(() => document.getElementById('sdo-file')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 30);
    },
    'sdo-close'() {
        S.sdoOpen = false;
        S.sdoError = '';
        render();
    },
    'sdo-parse-text'() {
        return sdoParseTextRequest();
    },
    'sdo-clear'() {
        S.sdoRows = [];
        S.sdoFileName = '';
        S.sdoText = '';
        S.sdoError = '';
        S.sdoLoading = false;
        S.sdoAnchorId = '';
        render();
        toast('Поле и предпросмотр очищены — созданные задачи остались в списке');
    },
    'sdo-clear-selection'() {
        S.sdoAnchorId = '';
        sdoSetAllChecked(false);
    },
    'sdo-del-row'(v) {
        const row = S.sdoRows.find(r => String(r.id) === String(v));
        if (!row) return;
        sdoDeleteRows([row]);
        toast('Срок и задача удалены');
    },
    'sdo-del-selected'() {
        const chosen = S.sdoRows.filter(r => r.checked);
        if (!chosen.length) {
            const errEl = document.getElementById('sdo-err-bottom');
            if (errEl) errEl.textContent = 'Отметьте хотя бы один срок.';
            return;
        }
        const n = sdoDeleteRows(chosen);
        toast(`Удалено сроков и задач: ${n}`);
    },
    'show-all-rewards'() {
        renderAllRewardsModal();
    },
    'close-all-rewards'() {
        S.allRewardsOpen = false;
        S.notifOpen = false;
        document.body.classList.remove('modal-open');
        $('#notif-overlay').hidden = true;
        render();
    },
    announce() {
        const title = (document.getElementById('hm-title')?.value || document.getElementById('ann-title')?.value || '').trim();
        const body = (document.getElementById('hm-body')?.value || document.getElementById('ann-body')?.value || '').trim();
        const tag = document.getElementById('hm-tag')?.value || 'От старосты';
        const untilVal = document.getElementById('hm-until')?.value || '';
        const errBox = document.getElementById('hm-err');
        if (!title || !body) {
            if (errBox) errBox.textContent = 'Заполните заголовок и текст сообщения.';
            return toast('Заполните заголовок и текст');
        }
        const expiresAt = untilVal ? new Date(untilVal).getTime() : Date.now() + 24 * 3600000;
        if (!(expiresAt > Date.now())) {
            if (errBox) errBox.textContent = 'Время действия должно быть в будущем.';
            return toast('Укажите будущее время действия');
        }

        fetch('/api/headman/announce', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                group_code: S.group,
                author_name: S.userName,
                title,
                body,
                tag,
                expires_at: new Date(expiresAt).toISOString()
            })
        })
            .then(res => res.json())
            .then(data => {
                const ann = data && data.announcement;
                S.notifs.unshift({
                    id: ann && ann.id ? `ann-${ann.id}` : Date.now(),
                    kind: 'staff',
                    title: `${tag}: ${title}`,
                    text: body,
                    time: 'Только что',
                    expiresAt,
                    unread: true
                });
                saveLocalState();
                toast('Объявление опубликовано');
                A['close-headman']();
                render();
            })
            .catch(() => {
                S.notifs.unshift({
                    id: Date.now(),
                    kind: 'staff',
                    title: `${tag}: ${title}`,
                    text: body,
                    time: 'Локально',
                    expiresAt,
                    unread: true
                });
                saveLocalState();
                toast('Сохранено локально');
                A['close-headman']();
                render();
            });
    },
    'set-theme'(v) {
        if (!THEMES.includes(v)) return;
        applyTheme(v);
        refreshPersonalizationUi();
        toast(`Тема: ${THEME_LABELS[v] || v}`);
    },
    'set-accent'(v) {
        if (!v) return;
        applyAccent(v);
        refreshPersonalizationUi();
        toast('Цвет акцента обновлён');
    },
    'set-ambient'(v) {
        applyAmbientMode(v);
        refreshPersonalizationUi();
        toast(v === 'calm' ? 'Фон: спокойный' : 'Фон: живой');
    },
    'set-density'(v) {
        applyDensityMode(v);
        refreshPersonalizationUi();
        toast(v === 'compact' ? 'Вид: компактный' : 'Вид: комфортный');
    },
    tour(v) {
        const n = Number(v);
        if (!Number.isFinite(n) || n >= TOUR.length) {
            closeTour(true);
            toast('Подсказки завершены — всё можно изменить в профиле');
            return;
        }
        openTour(Math.max(0, n));
    },
    'tour-replay'() {
        closeTour(false);
        openTour(0);
    }
};

function handleMultiSelectClick(el, e) {
    e.preventDefault();
    if (el.classList.contains('sdo-row')) {
        const row = S.sdoRows.find(x => String(x.id) === el.dataset.sdoId);
        if (!row) return;
        const idx = S.sdoRows.findIndex(x => String(x.id) === String(row.id));
        if (e.shiftKey && S.sdoAnchorId) {
            const aIdx = S.sdoRows.findIndex(x => String(x.id) === String(S.sdoAnchorId));
            if (aIdx >= 0) {
                const lo = Math.min(aIdx, idx);
                const hi = Math.max(aIdx, idx);
                for (let i = lo; i <= hi; i++) S.sdoRows[i].checked = true;
            }
        } else {
            row.checked = !row.checked;
        }
        S.sdoAnchorId = row.id;
        const rowEl = document.querySelector(`.sdo-row[data-sdo-id="${row.id}"]`);
        if (rowEl) {
            const cb = rowEl.querySelector('[data-sdo-check]');
            if (cb) cb.checked = !!row.checked;
        }
        syncSdoPreviewMeta();
        return;
    }
    if (el.classList.contains('task')) {
        const id = String(el.dataset.taskId || '');
        if (!id) return;
        if (e.shiftKey && S.taskAnchorId) {
            const ids = Array.from(document.querySelectorAll('.card.task[data-task-id]')).map(c => String(c.dataset.taskId));
            const a = ids.indexOf(String(S.taskAnchorId));
            const b = ids.indexOf(id);
            if (a >= 0 && b >= 0) {
                const lo = Math.min(a, b);
                const hi = Math.max(a, b);
                for (let i = lo; i <= hi; i++) {
                    if (!S.selectedTasks.some(x => String(x) === ids[i])) S.selectedTasks.push(ids[i]);
                }
            }
        } else {
            const existing = S.selectedTasks.some(x => String(x) === id);
            if (existing) S.selectedTasks = S.selectedTasks.filter(x => String(x) !== id);
            else S.selectedTasks.push(id);
        }
        S.taskAnchorId = id;
        render();
    }
}

document.addEventListener('click', e => {
    if (e.target.id === 'tour-overlay') {
        closeTour(true);
        return;
    }
    if (e.target.id === 'daycard-overlay') {
        closeDayCard();
        return;
    }
    if (e.target.id === 'notif-overlay') {
        S.notifOpen = false;
        S.allRewardsOpen = false;
        document.body.classList.remove('modal-open');
        $('#notif-overlay').hidden = true;
        return;
    }
    if (e.target.id === 'headman-overlay') {
        S.headmanOpen = false;
        $('#headman-overlay').hidden = true;
        return;
    }
    if (S.aiHelpOpen && !e.target.closest('.ai-help-wrap')) {
        S.aiHelpOpen = false;
        if (!e.target.closest('[data-a]')) {
            render();
            return;
        }
    }
    const selEl = e.target.closest('.card.task, .sdo-row');
    if (selEl && (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey)) {
        const isControl = e.target.closest('button, select, textarea, a, label, [data-sdo-check]');
        const isTextInput = e.target.closest('input');
        if (!isControl && (!isTextInput || e.altKey)) {
            e.preventDefault();
            handleMultiSelectClick(selEl, e);
            return;
        }
    }
    const b = e.target.closest('[data-a]');
    if (!b || b.tagName === 'SELECT' || b.type === 'checkbox') {
        if (!e.target.closest('.addr-box')) {
            if (S.showSuggest) {
                S.showSuggest = false;
                $('#addr-suggest')?.remove();
            }
            if (S.showTeacherSuggest) {
                S.showTeacherSuggest = false;
                $('#teacher-suggest')?.remove();
            }
        }
        return;
    }
    const f = A[b.dataset.a];
    if (f) f(b.dataset.v, b);
});

document.addEventListener('input', e => {
    if (e.target.id === 'home-travel-mins') {
        const raw = e.target.value.trim();
        const n = Math.round(Number(raw));
        S.homeTravelMins = raw && Number.isFinite(n) && n > 0 ? Math.max(1, Math.min(300, n)) : null;
        if (S.homeTravelMins != null) {
            S.dormId = 'home';
            S.selectedRouteIdx = 0;
        }
        saveLocalState();
        schedulePersistSession();
        return;
    }
    if (e.target.dataset?.a === 'set-accent-picker') {
        applyAccent(e.target.value);
        try { localStorage.setItem('campustime_accent_v2', e.target.value); } catch (_) { }
        refreshPersonalizationUi();
        return;
    }
    if (e.target.id === 'reg-group-input') {
        S.groupSearch = e.target.value;
        S.regError = '';
        S.regSuggestHidden = false;
        updateGroupSuggestionsDom();
        clearTimeout(groupCatalogTimer);
        groupCatalogTimer = setTimeout(async () => {
            await fetchGroupsCatalog(S.groupSearch.trim());
            const latest = $('#reg-group-input');
            if (latest && document.activeElement === latest) {
                updateGroupSuggestionsDom();
            }
        }, 160);
    } else if (e.target.id === 'home-addr') {
        S.addrQuery = e.target.value;
        S.customHome = e.target.value;
        S.showSuggest = true;
        if (S.customHome.trim()) {
            S.dormId = 'home';
            S.selectedRouteIdx = 0;
        }
        render();
        const freshInput = $('#home-addr');
        if (freshInput) {
            freshInput.focus();
            const len = freshInput.value.length;
            freshInput.setSelectionRange(len, len);
        }
    } else if (e.target.id === 'mentor-search') {
        const m = mentorEnsureState();
        m.search = e.target.value || '';
        const box = document.getElementById('mentor-search-results');
        if (box) box.innerHTML = renderMentorSearchResults();
    } else if (e.target.id === 'teacher-input') {
        S.teacherInput = e.target.value;
        S.selectedTeacher = e.target.value;
        S.showTeacherSuggest = true;
        fetchTeachersCatalog(S.teacherInput);
        render();
        const freshTeacher = $('#teacher-input');
        if (freshTeacher) {
            freshTeacher.focus();
            const len = freshTeacher.value.length;
            freshTeacher.setSelectionRange(len, len);
        }
        clearTimeout(ctTeacherInputTimer);
        const tq = S.teacherInput.trim();
        if (S.calMode === 'teacher' && tq.length >= 3) {
            ctTeacherInputTimer = setTimeout(() => {
                if (S.calMode === 'teacher' && (S.teacherInput || '').trim() === tq) {
                    clearTimeout(ctTeacherSchedTimer);
                    ctTeacherSchedPolls = 0;
                    ctTeacherSchedKey = '';
                    loadSchedule(S.group, 'teacher', formatDateIso(S.monthIdx, S.selectedDayNum), tq);
                }
            }, 650);
        }
    }
});

document.addEventListener('focusin', e => {
    if (e.target.id === 'reg-group-input' && S.regSuggestHidden) {
        S.regSuggestHidden = false;
        updateGroupSuggestionsDom();
        return;
    }
    if (e.target.id === 'home-addr' && !S.showSuggest) {
        S.showSuggest = true;
        render();
        $('#home-addr')?.focus();
    } else if (e.target.id === 'teacher-input' && !S.showTeacherSuggest) {
        S.showTeacherSuggest = true;
        if (!S.knownTeachers.length) fetchTeachersCatalog();
        render();
        $('#teacher-input')?.focus();
    }
});

document.addEventListener('toggle', e => {
    if (e.target && e.target.classList && e.target.classList.contains('att-collapse')) {
        S.attOpen = !!e.target.open;
    }
}, true);

document.addEventListener('change', e => {
    if ((e.target.id === 'avatar-file' || e.target.id === 'reg-avatar-file') && e.target.files && e.target.files[0]) {
        const reader = new FileReader();
        reader.onload = ev => {
            S.avatarUrl = ev.target.result;
            saveAvatarFor(S.userName, S.group, S.avatarUrl);
            saveLocalState();
            persistSessionToServer();
            if (!$('#auth').hidden) renderAuthCard();
            else render();
            toast('Фото профиля загружено');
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
    if (e.key === 'Escape') {
        if (S.tourOpen) {
            closeTour(true);
            return;
        }
        if (S.aiHelpOpen) {
            S.aiHelpOpen = false;
            render();
        }
        if (S.dayCardOpen) closeDayCard();
        if (S.notifOpen) {
            S.notifOpen = false;
            S.allRewardsOpen = false;
            document.body.classList.remove('modal-open');
            $('#notif-overlay').hidden = true;
        }
        if (S.headmanOpen) {
            S.headmanOpen = false;
            $('#headman-overlay').hidden = true;
        }
    }
    if (e.key === 'Enter' && e.target.id === 'reg-group-input') {
        e.preventDefault();
        A['reg-check-group']();
    }
    if (e.key === 'Enter' && e.target.id === 'reg-manual-name') {
        e.preventDefault();
        A['reg-finish']();
    }
    if (e.key === 'Enter' && e.target.id === 'ai-quick') {
        e.preventDefault();
        A['ai-quick-send']();
    }
});

let leafletMapInstance = null;
let routingControl = null;

function initInteractiveMap() {
    const container = document.getElementById('live-map');
    if (!container || typeof L === 'undefined') return;

    if (leafletMapInstance) {
        leafletMapInstance.remove();
        leafletMapInstance = null;
    }

    const orig = getOriginCoords();
    const camp = getCampus();

    leafletMapInstance = L.map('live-map').setView([(orig.lat + camp.lat) / 2, (orig.lon + camp.lon) / 2], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
    }).addTo(leafletMapInstance);

    const startIcon = L.divIcon({ className: 'ct-pin start', html: 'А', iconSize: [30, 30] });
    const endIcon = L.divIcon({ className: 'ct-pin end', html: 'Б', iconSize: [30, 30] });

    L.marker([orig.lat, orig.lon], { icon: startIcon }).addTo(leafletMapInstance);
    L.marker([camp.lat, camp.lon], { icon: endIcon }).addTo(leafletMapInstance);

    if (!L.Routing) return;

    routingControl = L.Routing.control({
        waypoints: [
            L.latLng(orig.lat, orig.lon),
            L.latLng(camp.lat, camp.lon)
        ],
        router: L.Routing.osrmv1({
            serviceUrl: 'https://router.project-osrm.org/route/v1',
            profile: 'foot'
        }),
        lineOptions: {
            styles: [{ color: '#2C5BBA', weight: 5, opacity: 0.8 }]
        },
        show: false,
        addWaypoints: false,
        routeWhileDragging: false,
        fitSelectedRoutes: true
    }).addTo(leafletMapInstance);

    routingControl.on('routesfound', function (e) {
        const route = e.routes[0];
        const totalTimeSec = route.summary.totalTime;
        const totalTimeMin = Math.floor(totalTimeSec / 60);

        const badge = document.getElementById('route-time-badge');
        if (badge) badge.textContent = `В пути: ${totalTimeMin} мин`;

        const totalText = document.getElementById('total-time-text');
        if (totalText) totalText.textContent = `${totalTimeMin + SAFETY_BUFFER} мин`;

        const w = wakeInfo();
        const wakeText = document.getElementById('nav-wake-text');
        if (w && wakeText) {
            const rawDep = mins(w.p.s) - (totalTimeMin + SAFETY_BUFFER) - 10;
            const dep = floor5(rawDep);
            const up = floor5(dep - 40);
            wakeText.innerHTML = `подъём в <b>${fmt(up)}</b>, выход в <b>${fmt(dep)}</b>`;
        }
    });
}

function ctPrefersReduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function ctDaypart(hour = new Date().getHours()) {
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 18) return 'day';
    if (hour >= 18 && hour < 23) return 'evening';
    return 'night';
}

function ensureAmbientBg() {
    let el = document.querySelector('.bg-ambient');
    if (el) return el;
    el = document.createElement('div');
    el.className = 'bg-ambient';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<span class="bg-spot bg-spot-1"></span><span class="bg-spot bg-spot-2"></span><span class="bg-spot bg-spot-3"></span>';
    document.body.insertBefore(el, document.body.firstChild);
    return el;
}

function initSnow() {
    const cv = document.getElementById('snow-canvas');
    if (!cv || !cv.getContext) return null;
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, flakes = [], raf = 0, last = 0, running = false;
    let coldRgb = '255,255,255', warmRgb = '255,161,46';

    const hexRgb = hex => {
        const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
        if (!m) return '';
        const n = parseInt(m[1], 16);
        return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
    };

    function readPalette() {
        const light = document.documentElement.dataset.theme === 'light';
        coldRgb = light ? '96,110,135' : '255,255,255';
        warmRgb = hexRgb(getComputedStyle(document.documentElement).getPropertyValue('--acc')) || '255,161,46';
    }

    function makeFlake(spread, i) {
        const r = 0.7 + Math.pow(Math.random(), 1.8) * 1.9;
        return {
            x: Math.random() * W,
            y: spread ? Math.random() * H : -10,
            r,
            vy: 12 + r * 14 + Math.random() * 18,
            vx: (Math.random() - 0.5) * 12,
            sway: 6 + Math.random() * 14,
            phase: Math.random() * Math.PI * 2,
            pf: 0.25 + Math.random() * 0.55,
            alpha: 0.16 + Math.random() * 0.34,
            warm: i % 8 === 0
        };
    }

    function resize() {
        const rect = cv.getBoundingClientRect();
        const w = Math.max(1, Math.round(rect.width || window.innerWidth));
        const h = Math.max(1, Math.round(rect.height || window.innerHeight));
        const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
        if (w === W && h === H && nextDpr === dpr) return;
        W = w;
        H = h;
        dpr = nextDpr;
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const count = Math.max(16, Math.min(78, Math.round((W * H) / 26000)));
        flakes = Array.from({ length: count }, (_, i) => makeFlake(true, i));
    }

    function active() {
        return !ctPrefersReduced() && document.documentElement.dataset.ambient !== 'calm' && !document.hidden;
    }

    function clear() {
        ctx.clearRect(0, 0, W, H);
    }

    function frame(now) {
        if (!running) return;
        if (!active()) {
            clear();
            raf = requestAnimationFrame(frame);
            return;
        }
        const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
        last = now;
        clear();
        for (const f of flakes) {
            f.phase += f.pf * dt;
            f.y += f.vy * dt;
            f.x += (f.vx + Math.sin(f.phase) * f.sway) * dt;
            if (f.y > H + 8) { f.y = -8; f.x = Math.random() * W; }
            if (f.x > W + 8) f.x = -8;
            else if (f.x < -8) f.x = W + 8;
            const a = f.warm ? Math.min(0.62, f.alpha * 1.25) : f.alpha;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${f.warm ? warmRgb : coldRgb},${a.toFixed(3)})`;
            ctx.fill();
        }
        raf = requestAnimationFrame(frame);
    }

    function start() {
        if (running) return;
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(frame);
    }

    function stop() {
        running = false;
        cancelAnimationFrame(raf);
        clear();
    }

    const api = {
        refresh() {
            readPalette();
            if (active()) {
                resize();
                start();
            } else {
                stop();
            }
        }
    };
    window.ctSnow = api;

    readPalette();
    resize();
    if (active()) start();
    let resizeTimer = 0;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => { if (active()) { resize(); clear(); } }, 120);
    }, { passive: true });
    document.addEventListener('visibilitychange', () => {
        if (active() && running) last = performance.now();
        else clear();
    });
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener) {
        window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => api.refresh());
    }
    return api;
}

const _ctCounterPrev = new Map();
function animateCounters(root) {
    if (!root || ctPrefersReduced()) return;
    root.querySelectorAll('[data-countup]').forEach(el => {
        const target = Number(el.dataset.countup) || 0;
        const key = el.dataset.countupKey || el.dataset.countup;
        const prev = _ctCounterPrev.has(key) ? _ctCounterPrev.get(key) : 0;
        _ctCounterPrev.set(key, target);
        if (prev === target) return;
        const start = performance.now();
        const dur = 560;
        const tick = now => {
            const t = Math.min(1, (now - start) / dur);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = String(Math.round(prev + (target - prev) * eased));
            if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    });
}

let _ctViewAnimated = false;

function render(isTabChange = false) {
    try {
        document.body.dataset.daypart = ctDaypart();
        syncLogos();
        syncThemeButtons();
        if (S.tab === 'ai' && !S.aiStatus.loaded) loadAiStatus();
        $('#nav').innerHTML = NAV.map(n => `<button data-a="tab" data-v="${n[0]}" class="${n[0] === S.tab ? 'on' : ''}">${ic(n[0])}<span class="l">${n[1]}</span><span class="s">${n[2]}</span></button>`).join('');

        const profBtn = $('#top-profile-btn');
        if (profBtn) profBtn.classList.toggle('active-profile', S.tab === 'me');

        const dot = $('#notif-dot');
        if (dot) dot.hidden = !S.notifs.some(n => n.unread && !isNotifExpired(n));

        const view = $('#view');
        view.innerHTML = V[S.tab]();

        const animateView = isTabChange || !_ctViewAnimated;
        _ctViewAnimated = true;
        if (animateView) {
            view.classList.remove('animate-tab');
            void view.offsetWidth;
            view.classList.add('animate-tab');
            clearTimeout(render._animTimer);
            render._animTimer = setTimeout(() => view.classList.remove('animate-tab'), 850);
        }
        animateCounters(view);

        document.querySelectorAll('.dm').forEach(d => { d.innerHTML = headmanControl(); });
        document.querySelectorAll('.mod2').forEach(c => { c.checked = S.role === 'm'; });
        $('#bn').hidden = !S.off;
    } catch (e) {
        console.error('Ошибка рендера:', e);
        $('#view').innerHTML = `<div class="card"><h2>Что-то пошло не так :(</h2><p class="mu">Попробуйте обновить страницу.</p><pre style="font-size:10px; color:red; margin-top:10px;">${esc(e.message)}\n${esc(e.stack || '')}</pre></div>`;
    }
}

function ctNormGroupCode(g) {
    return String(g || '').trim().replace(/\s+/g, '').toUpperCase();
}

function ctGetRoster(group) {
    const g = ctNormGroupCode(group);
    if (!g) return [];
    try {
        const raw = localStorage.getItem('campustime_roster_v1');
        const map = raw ? JSON.parse(raw) : {};
        return Array.isArray(map[g]) ? map[g] : [];
    } catch (_) {
        return [];
    }
}

function ctSaveToRoster(group, fullName) {
    const g = ctNormGroupCode(group);
    const name = String(fullName || '').trim();
    if (!g || !name) return;
    try {
        const raw = localStorage.getItem('campustime_roster_v1');
        const map = raw && typeof JSON.parse(raw) === 'object' ? JSON.parse(raw) : {};
        const list = Array.isArray(map[g]) ? map[g] : [];
        if (!list.some(x => String(x).toLowerCase() === name.toLowerCase())) {
            list.push(name);
            map[g] = list;
            localStorage.setItem('campustime_roster_v1', JSON.stringify(map));
        }
    } catch (_) { }
}

const ctBaseRenderAuthCard = renderAuthCard;
renderAuthCard = function () {
    const c = $('#ac');
    if (!c) return;
    const q = String(S.groupSearch || '').trim();
    const { exactGroup, suggestions, hasInvalidInput, errorText } = getGroupSuggestionsState();
    const showSugg = !S.regSuggestHidden && !!q && suggestions.length > 0;
    c.innerHTML = `
        <div class="auth-card-head auth-card-head-center">
            <div class="logo auth-card-logo">${getLogoSvg()}</div>
        </div>
        <h2 class="auth-title">Вход в учебный портал</h2>
        <div class="f auth-form-block">
            <label>Номер группы
                <div class="addr-box">
                    <input type="text" id="reg-group-input" class="${hasInvalidInput ? 'is-invalid' : ''}" value="${esc(S.groupSearch || '')}" placeholder="Например: 261-333" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="next">
                    ${showSugg ? `<div class="suggest-list auth-suggest-list" id="reg-suggest-list">${suggestions.map(g => `
                        <button type="button" class="suggest-item ${exactGroup === g ? 'on' : ''}" data-a="pick-reg-group" data-v="${esc(g)}">
                            <span><b>${esc(g)}</b></span>
                            <small>${exactGroup === g ? 'Точное совпадение' : 'Выбрать группу'}</small>
                        </button>`).join('')}</div>` : ''}
                </div>
            </label>
            <label>Имя или ФИО
                <input type="text" id="reg-manual-name" value="${esc(S.manualName || '')}" placeholder="Например: Иванов Иван" autocomplete="name" autocapitalize="words" spellcheck="false" enterkeyhint="go">
            </label>
            <div class="err" id="reg-error">${esc(errorText)}</div>
            <button type="button" class="btn" data-a="reg-finish" ${S.regBusy ? 'disabled' : ''}>${S.regBusy ? 'Проверяем…' : 'Войти'}</button>
        </div>`;
};

A['pick-reg-group'] = function (v) {
    if (!v) return;
    S.groupSearch = v;
    S.regGroup = v;
    S.regError = '';
    S.regSuggestHidden = true;
    const input = $('#reg-group-input');
    if (input) {
        input.value = v;
        input.classList.remove('is-invalid');
    }
    updateGroupSuggestionsDom();
    const nameEl = $('#reg-manual-name');
    if (nameEl) nameEl.focus();
};

A['reg-check-group'] = async function () {
    const input = document.getElementById('reg-group-input');
    const errBox = document.getElementById('reg-error');
    const group = ctNormGroupCode(input ? input.value : S.groupSearch);
    if (!group) {
        S.regError = 'Введите номер учебной группы.';
        S.regSuggestHidden = false;
        renderAuthCard();
        document.getElementById('reg-group-input')?.focus();
        return;
    }
    S.regGroup = group;
    S.groupSearch = group;
    if (errBox) errBox.textContent = 'Проверяем группу…';
    const result = await fetchStudentsForGroup(group);
    if (result && result.exists === false) {
        S.regGroup = '';
        S.regError = `Группы «${group}» нет в базе Московского Политеха — проверьте номер.`;
        S.regSuggestHidden = false;
        renderAuthCard();
        document.getElementById('reg-group-input')?.focus();
        return;
    }
    S.groupStudents = Array.isArray(result?.students) ? result.students : [];
    S.selectedStudent = '';
    S.regError = '';
    S.regSuggestHidden = true;
    if (input) {
        input.value = group;
        input.classList.remove('is-invalid');
    }
    updateGroupSuggestionsDom();
    const nameEl = $('#reg-manual-name');
    if (nameEl) { nameEl.focus(); return; }
    renderAuthCard();
    setTimeout(() => document.getElementById('reg-manual-name')?.focus(), 30);
};

A['reg-finish'] = async function () {
    if (S.regBusy) return;
    const groupInput = document.getElementById('reg-group-input');
    const nameInput = document.getElementById('reg-manual-name');
    const group = ctNormGroupCode(groupInput ? groupInput.value : S.groupSearch);
    const name = String((nameInput ? nameInput.value : S.manualName) || '').trim().replace(/\s+/g, ' ');
    if (!group) {
        S.regError = 'Введите номер учебной группы.';
        S.regSuggestHidden = true;
        renderAuthCard();
        setTimeout(() => document.getElementById('reg-group-input')?.focus(), 30);
        return;
    }
    if (!name) {
        S.groupSearch = group;
        S.regGroup = group;
        S.manualName = '';
        S.regError = 'Введите имя или ФИО.';
        S.regSuggestHidden = true;
        renderAuthCard();
        setTimeout(() => document.getElementById('reg-manual-name')?.focus(), 30);
        return;
    }
    S.groupSearch = group;
    S.regGroup = group;
    S.manualName = name;
    S.regError = '';
    S.regSuggestHidden = true;
    S.regBusy = true;
    const btn = document.querySelector('#ac [data-a="reg-finish"]');
    if (btn) { btn.disabled = true; btn.textContent = 'Проверяем…'; }
    let result = null;
    try {
        result = await fetchStudentsForGroup(group);
    } catch (_) { }
    S.regBusy = false;
    if (result && result.exists === false) {
        S.regGroup = '';
        S.regError = `Группы «${group}» нет в базе Московского Политеха — проверьте номер.`;
        S.regSuggestHidden = false;
        renderAuthCard();
        setTimeout(() => document.getElementById('reg-group-input')?.focus(), 30);
        return;
    }
    S.groupStudents = Array.isArray(result?.students) ? result.students : [];
    S.selectedStudent = '';
    ctSaveToRoster(group, name);
    enterAppWithUser(name, group);
    toast(`Добро пожаловать, ${getFirstName(S.userName)}!`);
};

A['rev-refresh'] = function () {
    if (S.revLoading) return;
    ctRevPollCount = 0;
    loadReviewsData();
};

A['rev-sort'] = function (v) {
    const next = REVIEW_SORTS.includes(v) ? v : 'name';
    if (S.reviewSort === next) return;
    S.reviewSort = next;
    S.reviewLimit = 30;
    render();
};

A['rev-open'] = function (v) {
    const full = String(v || '');
    if (!full) return;
    const same = S.reviewTeacher && reviewKey(S.reviewTeacher) === reviewKey(full);
    if (same) {
        if (S.reviewFormOpen) {
            S.reviewFormOpen = false;
            S.reviewError = '';
            render();
            return;
        }
        S.reviewTeacher = '';
        S.reviewFormOpen = false;
        S.reviewError = '';
        render();
        return;
    }
    S.reviewTeacher = full;
    S.reviewFormOpen = false;
    S.reviewRating = 0;
    S.reviewText = '';
    S.reviewError = '';
    S.reviewSending = false;
    render();
};

A['rev-write'] = function (v) {
    const full = String(v || '');
    if (!full) return;
    const same = S.reviewTeacher && reviewKey(S.reviewTeacher) === reviewKey(full);
    if (same && S.reviewFormOpen) {
        S.reviewFormOpen = false;
        S.reviewError = '';
        render();
        return;
    }
    S.reviewTeacher = full;
    S.reviewFormOpen = true;
    S.reviewRating = 0;
    S.reviewText = '';
    S.reviewError = '';
    S.reviewSending = false;
    render();
    setTimeout(() => {
        const ta = document.getElementById('rev-text');
        if (ta && window.innerWidth > 760) ta.focus({ preventScroll: true });
    }, 50);
};

A['rev-cancel-form'] = function () {
    S.reviewFormOpen = false;
    S.reviewRating = 0;
    S.reviewText = '';
    S.reviewError = '';
    S.reviewSending = false;
    render();
};

A['rev-close'] = function () {
    S.reviewTeacher = '';
    S.reviewFormOpen = false;
    S.reviewRating = 0;
    S.reviewText = '';
    S.reviewError = '';
    S.reviewSending = false;
    render();
};

A['rev-rate'] = function (v) {
    const n = Math.round(Number(v));
    if (!Number.isFinite(n) || n < 1 || n > 5) return;
    S.reviewRating = n;
    S.reviewError = '';
    document.querySelectorAll('.rev-stars .rev-star').forEach(btn => {
        const active = Number(btn.dataset.v) <= n;
        btn.classList.toggle('on', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const lbl = document.getElementById('rev-rate-label');
    if (lbl) lbl.textContent = REVIEW_RATE_LABELS[n - 1] || '';
    const err = document.getElementById('rev-error');
    if (err) err.textContent = '';
};

A['rev-more'] = function () {
    S.reviewLimit = (Number(S.reviewLimit) || 30) + 30;
    render();
};

A['rev-clear-search'] = function () {
    S.reviewSearch = '';
    S.reviewLimit = 30;
    const input = document.getElementById('rev-search');
    if (input) {
        input.value = '';
        renderReviewsListDom();
        input.focus();
    } else {
        render();
    }
};

A['rev-submit'] = async function () {
    const ta = document.getElementById('rev-text');
    if (ta) S.reviewText = ta.value;
    const full = String(S.reviewTeacher || '').trim();
    if (!full) return;
    if (!S.reviewRating) {
        S.reviewError = 'Поставьте оценку от 1 до 5.';
        const err = document.getElementById('rev-error');
        if (err) err.textContent = S.reviewError;
        return;
    }
    if (S.reviewSending) return;
    const teacher = (S.knownTeachers || []).find(t => t && reviewKey(t.full) === reviewKey(full));
    const teacherShort = teacher && teacher.short ? teacher.short : shortenFioClient(full);
    S.reviewSending = true;
    S.reviewError = '';
    const btn = document.querySelector('.rev-form [data-a="rev-submit"]');
    if (btn) { btn.disabled = true; btn.textContent = 'Отправляем…'; }
    const errBox = document.getElementById('rev-error');
    if (errBox) errBox.textContent = '';
    try {
        const res = await fetch('/api/reviews', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                teacher_full: full,
                teacher_short: teacherShort,
                rating: S.reviewRating,
                text: S.reviewText || ''
            })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Не удалось отправить отзыв. Попробуйте ещё раз.');
        if (data.review) {
            const rev = data.review;
            S.reviews = [rev, ...(S.reviews || []).filter(r => String(r.id) !== String(rev.id))];
        }
        if (!S.knownTeachers.some(t => t && reviewKey(t.full) === reviewKey(full))) {
            mergeKnownTeachers([{ full, short: teacherShort }]);
        }
        S.reviewSending = false;
        S.reviewFormOpen = false;
        S.reviewRating = 0;
        S.reviewText = '';
        S.reviewError = '';
        S.reviewLimit = Math.max(Number(S.reviewLimit) || 30, 30);
        render();
        toast('Анонимный отзыв отправлен');
    } catch (err) {
        S.reviewSending = false;
        const raw = err && err.message ? String(err.message) : '';
        S.reviewError = /[А-Яа-я]/.test(raw) ? raw : 'Не удалось отправить отзыв. Проверьте соединение и попробуйте ещё раз.';
        const btnNow = document.querySelector('.rev-form [data-a="rev-submit"]');
        if (btnNow) { btnNow.disabled = false; btnNow.textContent = 'Отправить анонимно'; }
        const errNow = document.getElementById('rev-error');
        if (errNow) errNow.textContent = S.reviewError;
    }
};

document.addEventListener('input', e => {
    const t = e.target;
    if (!t) return;
    if (t.id === 'rev-search') {
        S.reviewSearch = t.value;
        S.reviewLimit = 30;
        renderReviewsListDom();
        return;
    }
    if (t.id === 'rev-text') {
        S.reviewText = t.value;
        if (S.reviewError) {
            S.reviewError = '';
            const err = document.getElementById('rev-error');
            if (err) err.textContent = '';
        }
    }
});

document.addEventListener('input', e => {
    if (e.target && e.target.id === 'reg-manual-name') {
        S.manualName = e.target.value;
        S.selectedStudent = '';
        S.regError = '';
    }
});

document.addEventListener('input', e => {
    const t = e.target;
    if (!t) return;
    if (t.id === 'sdo-text') { S.sdoText = t.value; return; }
    const rowEl = t.closest && t.closest('.sdo-row');
    if (!rowEl) return;
    const row = S.sdoRows.find(x => String(x.id) === rowEl.dataset.sdoId);
    if (!row) return;
    if (t.matches && t.matches('[data-sdo-title]')) {
        row.title = t.value;
        t.classList.toggle('sdo-missing', !t.value.trim());
        const res = sdoSyncRowTask(row);
        if (res.created || res.updated) {
            saveLocalState();
            schedulePersistSession();
            syncSdoPreviewMeta();
        }
    } else if (t.matches && t.matches('[data-sdo-date]')) {
        row.date = t.value;
        t.classList.toggle('sdo-missing', !t.value);
        const res = sdoSyncRowTask(row);
        if (res.created || res.updated) {
            saveLocalState();
            schedulePersistSession();
            syncSdoPreviewMeta();
        }
    }
});

document.addEventListener('change', e => {
    const t = e.target;
    if (!t) return;
    if (t.id === 'sdo-file') {
        const file = t.files && t.files[0];
        t.value = '';
        if (file) sdoParseFile(file);
        return;
    }
    if (t.id === 'sdo-bulk-subject') {
        const val = t.value;
        if (!val) return;
        const subj = val === '__none__' ? '' : val;
        const selectedRows = S.sdoRows.filter(r => r.checked);
        const targets = selectedRows.length ? selectedRows : S.sdoRows;
        const targetIds = new Set(targets.map(r => String(r.id)));
        targets.forEach(r => {
            r.subject = subj;
            const task = sdoTaskForRow(r);
            if (task) task.c = subj || 'Без предмета';
        });
        document.querySelectorAll('.sdo-row').forEach(rowEl => {
            if (!targetIds.has(String(rowEl.dataset.sdoId))) return;
            const r = S.sdoRows.find(x => String(x.id) === rowEl.dataset.sdoId);
            const sel = rowEl.querySelector('[data-sdo-subject]');
            if (!r || !sel) return;
            if (subj && !Array.from(sel.options).some(o => o.value === subj)) {
                const opt = document.createElement('option');
                opt.value = subj;
                opt.textContent = subj;
                sel.appendChild(opt);
            }
            sel.value = subj;
        });
        saveLocalState();
        persistSessionToServer();
        syncSdoPreviewMeta();
        t.value = '';
        return;
    }
    if (t.id === 'sdo-check-all') {
        S.sdoRows.forEach(r => { r.checked = t.checked; });
        document.querySelectorAll('.sdo-row [data-sdo-check]').forEach(cb => { cb.checked = t.checked; });
        S.sdoAnchorId = '';
        syncSdoPreviewMeta();
        return;
    }
    if (t.matches && t.matches('[data-sdo-check]')) {
        const rowEl = t.closest('.sdo-row');
        const row = rowEl && S.sdoRows.find(x => String(x.id) === rowEl.dataset.sdoId);
        if (row) { row.checked = t.checked; S.sdoAnchorId = row.id; syncSdoPreviewMeta(); }
        return;
    }
    if (t.matches && t.matches('[data-sdo-subject]')) {
        const rowEl = t.closest('.sdo-row');
        const row = rowEl && S.sdoRows.find(x => String(x.id) === rowEl.dataset.sdoId);
        if (row) {
            sdoApplyRowSubject(row, t.value);
            syncSdoPreviewMeta();
        }
        return;
    }
    if (t.matches && t.matches('[data-sdo-date]')) {
        const rowEl = t.closest('.sdo-row');
        const row = rowEl && S.sdoRows.find(x => String(x.id) === rowEl.dataset.sdoId);
        if (row) {
            row.date = t.value;
            t.classList.toggle('sdo-missing', !t.value);
            const res = sdoSyncRowTask(row);
            if (res.created || res.updated) {
                saveLocalState();
                schedulePersistSession();
                syncSdoPreviewMeta();
            }
        }
    }
});

(function init() {
    try {
        const savedTheme = localStorage.getItem('campustime_theme');
        applyTheme(savedTheme === 'forest' || THEMES.includes(savedTheme) ? savedTheme : 'dark');

        const savedAccent = localStorage.getItem('campustime_accent_v2');
        if (savedAccent) applyAccent(savedAccent);
    } catch (_) {
        applyTheme('dark');
    }
    applyAmbientMode(getAmbientMode());
    applyDensityMode(getDensityMode());
    initSnow();

    loadLocalState();

    document.body.dataset.daypart = ctDaypart();
    const ambient = ensureAmbientBg();
    if (!ctPrefersReduced()) {
        let ambRaf = 0, ambX = 0, ambY = 0;
        window.addEventListener('pointermove', e => {
            if (e.pointerType && e.pointerType !== 'mouse') return;
            ambX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * -26;
            ambY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * -18;
            if (ambRaf) return;
            ambRaf = requestAnimationFrame(() => {
                ambRaf = 0;
                ambient.style.transform = `translate3d(${ambX.toFixed(1)}px, ${ambY.toFixed(1)}px, 0)`;
            });
        }, { passive: true });
        document.addEventListener('mouseleave', () => {
            ambient.style.transform = 'translate3d(0, 0, 0)';
        }, { passive: true });
    }

    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js').catch(() => { });
    }

    fetchGroupsCatalog();
    fetchTeachersCatalog();
    loadUniEvents();
    auth();
    if (S.userName && S.group) {
        loadBaseSchedule(S.group);
        loadGroupSubjects(S.group);
        loadSchedule(S.group, 'study', TODAY_ISO);
        fetchProfileAvatar(S.userName, S.group);
        loadAnnouncements(S.group);
    }
    setInterval(() => {
        if (document.hidden) return;
        if (!S.userName || !S.group) return;
        if (S.tab !== 'home') return;
        const authBox = $('#auth');
        if (authBox && !authBox.hidden) return;
        if (S.dayCardOpen || S.notifOpen || S.headmanOpen) return;
        render();
    }, 60000);
})();