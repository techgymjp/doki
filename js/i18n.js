// 15 言語の切りかえ。文言は js/lang/<言語>.js にあり、使う言語のファイルだけを読み込む。
// 選び方：URL の ?lang= → 前に選んだ言語 → 端末の言語（対応していなければ英語）。タイトル画面の「言語」で切りかえられる。
// 画面の固定の文字は index.html の data-i18n="キー"（innerHTML）、data-i18n-title="キー"（title 属性）、data-i18n-href="キー"（href）で指定する
const KEY = 'fukugen-lang';

// 対応する言語（コード → ネイティブ名）。並び順は言語メニューの順
export const LANGS = {
  ja: '日本語',
  en: 'English',
  es: 'Español',
  'pt-BR': 'Português (Brasil)',
  de: 'Deutsch',
  fr: 'Français',
  it: 'Italiano',
  ko: '한국어',
  'zh-TW': '繁體中文',
  id: 'Bahasa Indonesia',
  ru: 'Русский',
  vi: 'Tiếng Việt',
  tr: 'Türkçe',
  th: 'ไทย',
  ar: 'العربية',
};
const RTL = new Set(['ar']);

// 端末の言語コード（ja-JP、pt-PT、zh-Hant-HK、in など）を対応する言語に合わせる
export function normalize(code) {
  if (!code) return null;
  const c = String(code).trim();
  if (LANGS[c]) return c;
  const low = c.toLowerCase();
  const base = low.split(/[-_]/)[0];
  if (base === 'pt') return 'pt-BR';
  if (base === 'zh') return 'zh-TW';
  if (base === 'in') return 'id';
  return Object.keys(LANGS).find((k) => k.toLowerCase() === base) || null;
}

function detect() {
  const q = normalize(new URLSearchParams(location.search).get('lang'));
  if (q) return q;
  try { const s = normalize(localStorage.getItem(KEY)); if (s) return s; } catch { /* 保存できなくてもよい */ }
  const langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'];
  for (const l of langs) { const n = normalize(l); if (n) return n; }
  return 'en';
}

export let lang = detect();
let pack = null; // いまの言語
let fallback = null; // 英語（訳がないキーの予備）

async function loadPack(code) {
  return (await import(`./lang/${code}.js`)).default;
}

// 最初に一度だけ呼ぶ
export async function initLang() {
  fallback = await loadPack('en');
  pack = lang === 'en' ? fallback : await loadPack(lang);
  applyStatic();
}

export function t(key, vars = {}) {
  const s = pack?.ui[key] ?? fallback?.ui[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : ''));
}

// 出土品の名前・説明（その言語の訳がなければ英語）
export function artifactText(id) {
  return { ...(fallback?.artifacts[id] || {}), ...(pack?.artifacts[id] || {}) };
}

export const isRTL = () => RTL.has(lang);

// 画面の固定の文字を書きかえる
export function applyStatic(root = document) {
  document.documentElement.lang = lang;
  document.documentElement.dir = isRTL() ? 'rtl' : 'ltr';
  document.title = t('doc.title');
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll('[data-i18n-href]').forEach((el) => { el.href = t(el.dataset.i18nHref); });
}

export async function setLang(code) {
  const n = normalize(code);
  if (!n) return;
  pack = n === 'en' ? fallback : await loadPack(n);
  lang = n;
  try { localStorage.setItem(KEY, n); } catch { /* 保存できなくてもよい */ }
  applyStatic();
}
