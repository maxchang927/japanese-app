// 日文單字 Widget（Scriptable）
// 用法：在 Scriptable 新增腳本，命名為「日文單字Widget」，貼上本檔內容。
// ① 只要改下面這一行 SITE（你的網頁版 App 網址，結尾要有 /）
const SITE = 'https://maxchang927.github.io/japanese-app/';

// ---- 以下不用改 ----
const fm = FileManager.local();
const FILE = fm.joinPath(fm.documentsDirectory(), 'jp-widget-state.json');
const load = () => {
  let s = null;
  try { if (fm.fileExists(FILE)) s = JSON.parse(fm.readString(FILE)); } catch (e) { s = null; }
  if (!s || typeof s !== 'object') s = {};
  if (!Array.isArray(s.learned)) s.learned = [];
  if (!Array.isArray(s.words)) s.words = [];
  return s;
};
const save = s => fm.writeString(FILE, JSON.stringify(s));

async function fetchWords(state) {
  try { state.words = await new Request(SITE + 'words.json?t=' + Date.now()).loadJSON(); save(state); } catch (e) { /* 離線就用舊的 */ }
  return state;
}

// 從 App 按「同步到 Widget」進來：存下已學單字的編號
if (args.queryParameters && args.queryParameters.learned !== undefined) {
  const state = load();
  const raw = args.queryParameters.learned;
  state.learned = raw ? raw.split(',').map(Number).filter(n => !isNaN(n)) : [];
  state.syncedAt = Date.now();
  await fetchWords(state);
  const a = new Alert();
  a.title = '同步完成';
  a.message = `已學單字 ${state.learned.length} 個，之後桌面 Widget 會隨機顯示這些字。\n請回到「日語入門」App。`;
  a.addAction('好');
  await a.present();
  Script.complete();
} else {
  await main();
}

async function build() {
  const state = load();
  if (!state.words.length) await fetchWords(state);
  const w = new ListWidget();
  w.url = SITE;
  w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000); // iOS 實際更新頻率由系統決定
  const dark = Device.isUsingDarkAppearance();
  w.backgroundColor = dark ? new Color('#1e222b') : new Color('#fffdf9');
  const ink = dark ? new Color('#eef0f5') : new Color('#1f2a44'), mut = new Color('#8b93a7'), pri = new Color('#e4572e');
  const fam = config.widgetFamily || 'medium';

  const pool = state.learned.filter(i => state.words[i]);
  const total = state.learned.length;
  const head = w.addText(`📖 累計單字 ${total}`);
  head.font = Font.boldSystemFont(12); head.textColor = pri;
  w.addSpacer(fam === 'small' ? 4 : 8);

  if (!pool.length) {
    const t = w.addText(state.words.length ? '還沒同步學過的單字。\n打開 App → 更多 → 同步到 Widget' : '打開 App → 更多 → 同步到 Widget');
    t.font = Font.systemFont(13); t.textColor = mut;
    return w;
  }
  const [jp, kana, zh] = state.words[pool[Math.floor(Math.random() * pool.length)]];
  const big = fam === 'small' ? 26 : fam === 'medium' ? 34 : 46;
  const t1 = w.addText(jp); t1.font = Font.boldSystemFont(jp.length > 8 ? big * 0.55 : jp.length > 4 ? big * 0.75 : big); t1.textColor = ink; t1.minimumScaleFactor = 0.5; t1.lineLimit = 2;
  if (kana !== jp) { const t2 = w.addText(kana); t2.font = Font.systemFont(fam === 'small' ? 12 : 15); t2.textColor = mut; t2.minimumScaleFactor = 0.6; t2.lineLimit = 1; }
  w.addSpacer(4);
  const t3 = w.addText(zh); t3.font = Font.mediumSystemFont(fam === 'small' ? 13 : 17); t3.textColor = ink; t3.minimumScaleFactor = 0.6; t3.lineLimit = 2;
  return w;
}

async function main() {
  const widget = await build();
  if (config.runsInWidget) Script.setWidget(widget); else await widget.presentMedium();
  Script.complete();
}
