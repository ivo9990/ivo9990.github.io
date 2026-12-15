const SITE = {
    deviceFallback: {
        muyu: 'Xiaomi Pad 7 Pro',
        a51: 'Samsung Galaxy A51',
    },
    deviceApi: 'https://raw.githubusercontent.com/androidtrackers/certified-android-devices/master/by_device.json',
    cacheKey: 'ivo-roms-device-names-v1',
    cacheDays: 7,
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];

function ordinal(n) {
    const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

const pad = n => String(n).padStart(2, '0');

function parsePostDate(str) {
    const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/.exec((str || '').trim());
    if (!m) return null;
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)));
}

function formatPostDate(date) {
    if (!date) return 'unknown date';
    let d = new Date(date.getTime());
    let hour = d.getUTCHours();
    if (hour === 1) {
        d = new Date(d.getTime() - 24 * 3600 * 1000);
        hour = 25;
    }
    return `${MONTHS[d.getUTCMonth()]} ${ordinal(d.getUTCDate())} ${d.getUTCFullYear()} - ` +
        `${pad(hour)}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} GMT`;
}

function readPostMeta(doc, file) {
    const get = n => (doc.querySelector(`meta[name="rom-${n}"]`)?.content || '').trim();
    const device = get('device').toLowerCase();
    const tags = get('tags').toLowerCase().split(/\s+/).filter(Boolean);
    return {
        file,
        title: get('title') || doc.title || file,
        device,
        deviceName: get('device-name'),
        tags,
        date: parsePostDate(get('date')),
        rawDate: get('date'),
    };
}

function niceName(entry) {
    if (!entry) return '';
    const { brand = '', name = '' } = entry;
    return name.toLowerCase().startsWith(brand.toLowerCase()) ? name : `${brand} ${name}`.trim();
}

function readCache() {
    try {
        const c = JSON.parse(localStorage.getItem(SITE.cacheKey) || 'null');
        if (c && Date.now() - c.time < SITE.cacheDays * 864e5) return c.names;
    } catch (e) { }
    return null;
}

function writeCache(names) {
    try { localStorage.setItem(SITE.cacheKey, JSON.stringify({ time: Date.now(), names })); }
    catch (e) { }
}

async function loadDeviceNames(codenames) {
    const names = { ...SITE.deviceFallback };
    const cached = readCache();
    if (cached && codenames.every(c => c in cached)) return { ...names, ...cached };
    try {
        const res = await fetch(SITE.deviceApi);
        if (!res.ok) throw new Error(res.status);
        const all = await res.json();
        const wanted = new Set(codenames.map(c => c.toLowerCase()));
        const byLower = {};
        for (const key of Object.keys(all)) {
            const low = key.toLowerCase();
            if (wanted.has(low)) (byLower[low] ||= []).push(key);
        }
        const found = {};
        for (const c of codenames) {
            const keys = (byLower[c.toLowerCase()] || []).sort((a, b) => (b === c) - (a === c));
            const n = niceName(keys.length ? all[keys[0]][0] : null);
            if (n) found[c] = n;
        }
        writeCache({ ...(cached || {}), ...found });
        return { ...names, ...cached, ...found };
    } catch (e) {
        return { ...names, ...(cached || {}) };
    }
}

function deviceLabel(post, names) {
    return post.deviceName || names[post.device] || post.device;
}

function el(tag, attrs = {}, ...children) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (k === 'class') e.className = v;
        else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
        else e.setAttribute(k, v);
    }
    for (const c of children) e.append(c);
    return e;
}

function footer() {
    return el('footer', { class: 'site-footer' },
        el('a', { class: 'chip', href: 'https://ivo9990.github.io/' }, 'BACK'),
        el('span', {}, `(c) ivo9990 ${new Date().getFullYear()}`),
        el('span', { class: 'credits' }, 'heavily inspired by ',
            el('a', { href: 'https://irawansprjkt.my.id', rel: 'external' }, 'Irawans Projekt'),
            ' and ',
            el('a', { href: 'https://eyalkalderon.com', rel: 'external' }, 'eyal kalderon'),
            ' websites'));
}

function addCopyButtons(root = document) {
    root.querySelectorAll('pre').forEach(pre => {
        if (pre.parentElement.classList.contains('code-wrap')) return;
        const wrap = el('div', { class: 'code-wrap' });
        pre.replaceWith(wrap);
        const btn = el('button', { class: 'copy-btn', type: 'button' }, 'copy');
        btn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(pre.innerText.trim());
                btn.textContent = 'copied';
            } catch (e) { btn.textContent = 'failed'; }
            setTimeout(() => { btn.textContent = 'copy'; }, 1500);
        });
        wrap.append(pre, btn);
    });
}

function plainDate(d) {
    return d ? `${pad(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}` : '';
}

async function renderPostPage() {
    const post = readPostMeta(document, location.pathname.split('/').pop());
    const header = document.getElementById('post-header');
    let names = { ...SITE.deviceFallback };

    const body = document.querySelector('.post-body');
    const words = (body?.innerText || '').split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.round(words / 200));

    const draw = () => {
        const fullTitle = `${post.title} for ${deviceLabel(post, names)} (${post.device})`;
        header.replaceChildren(
            el('h1', { class: 'post-title' }, fullTitle),
            el('p', { class: 'meta-line' }, formatPostDate(post.date),
                el('span', { class: 'meta-sep' }, '::'), `${minutes} min read`),
            el('p', { class: 'meta-line' }, el('span', { class: 'k' }, 'TAGS: '),
                ...[...post.tags, post.device].map(t =>
                    el('a', { class: 'tag', href: `../index.html?tags:${encodeURIComponent(t)}` }, t))));
        document.title = `${fullTitle} | ivo's roms`;

        const auto = {
            'device': post.device,
            'device-name': deviceLabel(post, names),
            'build-date': plainDate(post.date),
        };
        document.querySelectorAll('[data-auto]').forEach(n => {
            if (n.dataset.auto in auto) n.textContent = auto[n.dataset.auto];
        });
    };

    draw();
    addCopyButtons();
    document.body.append(footer());
    names = await loadDeviceNames([post.device]);
    draw();
}
