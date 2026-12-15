const THEMES = [
    { id: 'ln',   label: 'Leo/need' },
    { id: 'mmj', label: 'MORE MORE JUMP!' },
    { id: 'vbs', label: 'Vivid BAD SQUAD' },
    { id: 'wxs',    label: 'ワンダーランズ×ショウタイム' },
    { id: 'niigo', label: '25時、ナイトコードで。' },
];
const THEME_KEY = 'ivo-roms-theme';

function getTheme() {
    let t = null;
    try { t = localStorage.getItem(THEME_KEY); } catch (e) { }
    return THEMES.some(x => x.id === t) ? t : THEMES[0].id;
}

function setTheme(id) {
    document.documentElement.dataset.theme = id;
    try { localStorage.setItem(THEME_KEY, id); } catch (e) { }
}

document.documentElement.dataset.theme = getTheme();

function addThemePicker() {
    const header = document.querySelector('.site-header');
    if (!header || header.querySelector('.theme-picker')) return;
    const label = document.createElement('label');
    label.className = 'theme-picker';
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Theme');
    for (const t of THEMES) {
        const o = document.createElement('option');
        o.value = t.id;
        o.textContent = t.label;
        select.append(o);
    }
    select.value = getTheme();
    select.addEventListener('change', () => setTheme(select.value));
    label.append('theme:', select);
    header.append(label);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addThemePicker);
else addThemePicker();
