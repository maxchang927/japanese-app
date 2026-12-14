'use strict';
/* ====== 工具 ====== */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.random() * a.length | 0];
const DAY = 864e5;
const dkey = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

/* ====== 羅馬拼音轉換（由假名自動產生，避免人工抄錯） ====== */
const RT = {};
'あa いi うu えe おo かka きki くku けke こko さsa しshi すsu せse そso たta ちchi つtsu てte とto なna にni ぬnu ねne のno はha ひhi ふfu へhe ほho まma みmi むmu めme もmo やya ゆyu よyo らra りri るru れre ろro わwa をo んn がga ぎgi ぐgu げge ごgo ざza じji ずzu ぜze ぞzo だda ぢji づzu でde どdo ばba びbi ぶbu べbe ぼbo ぱpa ぴpi ぷpu ぺpe ぽpo ゔvu ぁa ぃi ぅu ぇe ぉo'
  .split(' ').forEach(p => RT[p[0]] = p.slice(1));
const toHira = s => [...s].map(c => { const n = c.charCodeAt(0); return n >= 0x30A1 && n <= 0x30F6 ? String.fromCharCode(n - 0x60) : c; }).join('');
function romaji(str) {
  const s = toHira(str), out = [];
  const SV = { 'ぁ': 'a', 'ぃ': 'i', 'ぅ': 'u', 'ぇ': 'e', 'ぉ': 'o' }, YO = { 'ゃ': 'a', 'ゅ': 'u', 'ょ': 'o' };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === ' ') { out.push(' '); continue; }
    if (c === '、') { out.push(','); continue; }
    if (c === '。') { out.push('.'); continue; }
    if (c === 'っ') { out.push('*'); continue; }
    if (c === 'ー') { out.push('-'); continue; }
    let r = RT[c];
    if (r === undefined) { out.push(c); continue; }
    // 助詞「は」讀 wa：句子中獨立成詞，或單字結尾（こんにちは／こんばんは）
    if (c === 'は' && ((s[i - 1] === ' ' && (i + 1 >= s.length || s[i + 1] === ' ')) || (i > 0 && i === s.length - 1 && s[i - 1] !== ' ' && !'おご'.includes(s[i - 1])))) r = 'wa';
    const n = s[i + 1];
    if (YO[n]) { r = ['shi', 'chi', 'ji'].includes(r) ? r.slice(0, -1) + YO[n] : r.slice(0, -1) + 'y' + YO[n]; i++; }
    else if (SV[n]) {
      const v = SV[n];
      if (r === 'fu') r = 'f' + v; else if (['shi', 'chi', 'ji'].includes(r)) r = r.slice(0, -1) + v;
      else if (r === 'u') r = 'w' + v; else if (r === 'te' || r === 'de') r = r[0] + v; else if (r === 'tsu') r = 'ts' + v;
      else r = r.slice(0, -1) + v;
      i++;
    }
    out.push(r);
  }
  let res = '';
  out.forEach((t, k) => {
    if (t === '*') { const nx = out[k + 1] || ''; res += nx.startsWith('ch') ? 't' : (/^[a-z]/.test(nx) ? nx[0] : ''); }
    else if (t === '-') { const l = res.slice(-1); res += /[aiueo]/.test(l) ? l : ''; }
    else res += t;
  });
  return res.replace(/desuka/g, 'desu ka').replace(/\s+/g, ' ').trim();
}

/* ====== 課程建置 ====== */
const ITEMS = {};            // id -> item
const LESSONS = [];          // 依學習順序
const PHASES = [];           // {title, lessons:[idx]}
const kataOf = s => [...s].map(c => { const n = c.charCodeAt(0); return n >= 0x3041 && n <= 0x3096 ? String.fromCharCode(n + 0x60) : c; }).join('');

function kanaChunks(str, pair) { const a = [...str]; if (!pair) return a; const o = []; for (let i = 0; i < a.length; i += 2) o.push(a[i] + a[i + 1]); return o; }
function addKana(script, str, pair) {
  return kanaChunks(str, pair).map(ch => {
    const jp = script === 'kata' ? kataOf(ch) : ch;
    if (!ITEMS[jp]) ITEMS[jp] = { id: jp, type: 'kana', script, jp, kana: jp, zh: '', rom: romaji(jp) };
    return jp;
  });
}
function addWords(list, type) {
  return list.map(([jp, kana, zh]) => {
    if (!ITEMS[jp]) { const k = kana || jp; ITEMS[jp] = { id: jp, type, jp, kana: k, zh, rom: romaji(k), hasKanji: /[一-鿿]/.test(jp) }; }
    return jp;
  });
}
function addPhase(title, desc, lessons) { PHASES.push({ title, desc, lessons: lessons.map(l => { LESSONS.push(l); return LESSONS.length - 1; }) }); }
function kanaLessons(script) {
  return KANA_ROWS.map(([name, str], i) => ({
    id: (script === 'hira' ? 'h' : 'k') + (i + 1), kind: 'kana', icon: script === 'hira' ? 'あ' : 'ア',
    title: (script === 'hira' ? '平假名｜' : '片假名｜') + name, note: i === 11 ? '小字 ゃゅょ 與前一個字合起來唸成一個音' : (i >= 9 ? '加上「゛」「゜」會變音' : '先聽、再看筆順、再臨摹'),
    items: addKana(script, str, i === 11)
  }));
}
const wl = id => { const l = WORD_LESSONS.find(x => x.id === id); return { id: l.id, kind: 'word', icon: l.icon, title: l.title, note: l.note, items: addWords(l.words, 'word') }; };
const pl = id => { const l = PHRASE_LESSONS.find(x => x.id === id); return { id: l.id, kind: 'phrase', icon: l.icon, title: l.title, note: l.note, items: addWords(l.words, 'phrase') }; };
addPhase('① 平假名', '日語最基本的 46 個音，先把它們寫熟', kanaLessons('hira'));
addPhase('② 打招呼與自我介紹', '用剛學會的假名認字、開口說第一句話', [wl('v1'), wl('v2')]);
addPhase('③ 片假名', '外來語、菜單、店名都靠它', kanaLessons('kata'));
addPhase('④ 日常基礎', '數字、金額、時間：旅行最常聽到的', [wl('v3'), wl('v4'), wl('v5')]);
addPhase('⑤ 旅遊情境', '餐廳、購物、交通、問路、飯店、緊急狀況', [wl('v6'), wl('v7'), wl('v8'), wl('v9'), wl('v10'), wl('v11')]);
addPhase('⑥ 句型與動詞', '開始造句：萬用句型讓你用幾十個字說上百句話', [pl('p1'), pl('p2'), pl('p3'), wl('v12')]);
addPhase('⑦ 進階', '更多形容詞、食物，以及更完整的對話句型', [wl('v13'), wl('v14'), pl('p4'), pl('p5')]);
const ALL_IDS = Object.keys(ITEMS);
const idsOf = t => ALL_IDS.filter(i => ITEMS[i].type === t);
const NONKANA = ALL_IDS.filter(i => ITEMS[i].type !== 'kana'); // widget 的單字索引（順序固定）

/* ====== 狀態與儲存 ====== */
const KEY = 'nihongo.v1';
const defaults = () => ({ srs: {}, done: {}, log: {}, written: {}, set: { goal: 20, speak: true, rate: 0.8, unlock: false }, created: Date.now() });
let S = (() => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); const d = defaults(); return { ...d, ...o, set: { ...d.set, ...(o.set || {}) } }; } catch (e) { return defaults(); } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('儲存失敗，儲存空間可能已滿'); } };
const logToday = () => S.log[dkey()] || (S.log[dkey()] = { r: 0, c: 0, n: 0, w: 0 });
const INTERVALS = [0, 1, 3, 7, 14, 30];
function answer(id, ok) {
  const r = S.srs[id] || (S.srs[id] = { box: 0, due: 0, right: 0, wrong: 0, first: dkey() });
  const L = logToday(); L.r++;
  if (!r.right && !r.wrong) L.n++;
  if (ok) { r.right++; L.c++; r.box = Math.min(5, r.box + 1); r.due = Date.now() + INTERVALS[r.box] * DAY; }
  else { r.wrong++; r.box = 1; r.due = Date.now() + 10 * 60e3; }
  save();
}
const isLearned = id => !!S.srs[id];
const dueIds = () => Object.keys(S.srs).filter(i => ITEMS[i] && S.srs[i].due <= Date.now());
const mistakeIds = () => Object.keys(S.srs).filter(i => ITEMS[i] && S.srs[i].wrong > 0 && (S.srs[i].box < 4 || S.srs[i].wrong > S.srs[i].right)).sort((a, b) => (S.srs[b].wrong - S.srs[b].right) - (S.srs[a].wrong - S.srs[a].right));
const lessonDone = l => !!S.done[l.id];
const lessonUnlocked = i => S.set.unlock || i === 0 || lessonDone(LESSONS[i - 1]);
const nextLesson = () => LESSONS.find((l, i) => !lessonDone(l) && lessonUnlocked(i));
function streak() {
  let n = 0, t = Date.now();
  const act = k => { const l = S.log[k]; return l && (l.r + l.w) > 0; };
  if (!act(dkey(t))) t -= DAY;
  while (act(dkey(t))) { n++; t -= DAY; }
  return n;
}
const counts = () => {
  const c = { kana: [0, 0], word: [0, 0], phrase: [0, 0] };
  ALL_IDS.forEach(i => { const t = ITEMS[i].type; c[t][1]++; if (isLearned(i)) c[t][0]++; });
  return c;
};

/* ====== 發音 ====== */
let jaVoice = null;
function loadVoice() { if (!('speechSynthesis' in window)) return; jaVoice = speechSynthesis.getVoices().find(v => v.lang && v.lang.replace('_', '-').toLowerCase() === 'ja-jp') || null; }
if ('speechSynthesis' in window) { loadVoice(); speechSynthesis.onvoiceschanged = loadVoice; }
function speak(text) {
  if (!('speechSynthesis' in window)) { toast('這個瀏覽器不支援發音'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; u.rate = S.set.rate; if (jaVoice) u.voice = jaVoice;
  speechSynthesis.speak(u);
}
const say = id => speak(ITEMS[id].jp);

/* ====== 路由 ====== */
let cur = { v: 'home', p: {} }, stack = [];
const TABS = [['home', '🏠', '首頁'], ['learn', '📚', '課程'], ['trace', '✍️', '臨摹'], ['review', '🔁', '複習'], ['more', '⚙️', '更多']];
const FULL = ['quiz', 'study'];
function go(v, p = {}) { stack.push(cur); cur = { v, p }; render(); window.scrollTo(0, 0); }
function back() { cur = stack.pop() || { v: 'home', p: {} }; render(); }
function tab(v) { stack = []; cur = { v, p: {} }; render(); window.scrollTo(0, 0); }
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200); }

function render() {
  const f = FULL.includes(cur.v);
  const main = $('#main');
  main.innerHTML = (VIEWS[cur.v] || VIEWS.home)(cur.p);
  $('#tabs').style.display = f ? 'none' : '';
  main.classList.toggle('pad', !f);
  $('#tabs').innerHTML = TABS.map(([k, ic, n]) => `<button data-act="tab" data-v="${k}" class="${(cur.v === k || (cur.v === 'lesson' && k === 'learn') || (cur.v === 'words' && k === 'review')) ? 'on' : ''}"><span>${ic}</span>${n}</button>`).join('');
  if (AFTER[cur.v]) AFTER[cur.v](cur.p);
}
const topbar = (title, right = '') => `<div class="top"><button class="ghostbtn" data-act="back">‹ 返回</button><b>${esc(title)}</b><span class="r">${right}</span></div>`;
const bar = (a, b) => `<div class="pbar"><i style="width:${b ? Math.min(100, a / b * 100) : 0}%"></i></div>`;
const dots = box => `<span class="box">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= box ? 'on' : ''}"></i>`).join('')}</span>`;

/* ====== 視圖 ====== */
const VIEWS = {};
const AFTER = {};

VIEWS.home = () => {
  const L = logToday(), goal = S.set.goal, c = counts(), due = dueIds().length, nl = nextLesson();
  const learnedWords = NONKANA.filter(isLearned);
  const pool = learnedWords.length ? learnedWords : (LESSONS.find(l => l.kind === 'word') || { items: [] }).items;
  const dayN = Math.floor(Date.now() / DAY);
  const wid = pool.length ? pool[dayN % pool.length] : null, w = wid && ITEMS[wid];
  const hr = new Date().getHours();
  return `<h1>${hr < 11 ? 'おはよう' : hr < 18 ? 'こんにちは' : 'こんばんは'} 👋</h1>
  <div class="sub">${new Date().toLocaleDateString('zh-TW', { month: 'long', day: 'numeric', weekday: 'long' })}</div>
  <div class="row2">
    <div class="card stat"><div class="big">🔥 ${streak()}</div><div class="lbl">連續學習天數</div></div>
    <div class="card stat"><div class="big">${L.r}<small>/${goal}</small></div><div class="lbl">今日練習題數</div>${bar(L.r, goal)}</div>
  </div>
  <div class="card">
    <div class="lbl">累計學會</div>
    <div class="row3"><div><b class="n">${c.kana[0]}</b><small>/${c.kana[1]} 假名</small></div><div><b class="n">${c.word[0]}</b><small>/${c.word[1]} 單字</small></div><div><b class="n">${c.phrase[0]}</b><small>/${c.phrase[1]} 句子</small></div></div>
  </div>
  ${due ? `<button class="btn primary" data-act="review">🔁 今天有 ${due} 個項目要複習</button>` : `<div class="card ok">🎉 目前沒有待複習項目</div>`}
  ${nl ? `<button class="btn" data-act="lesson" data-i="${LESSONS.indexOf(nl)}">▶ 繼續課程：${esc(nl.title)}</button>` : `<div class="card ok">🏆 全部課程都完成了！</div>`}
  ${w ? `<div class="card word" data-act="say" data-id="${esc(wid)}"><div class="lbl">今日單字　${learnedWords.length ? '' : '（先預覽，學完後會換成你學過的字）'}</div><div class="jp big">${esc(w.jp)}</div>${w.kana !== w.jp ? `<div class="kana">${esc(w.kana)}</div>` : ''}<div class="rom">${esc(w.rom)}</div><div class="zh">${esc(w.zh)}</div><div class="hint">🔊 點一下聽發音</div></div>` : ''}`;
};

VIEWS.learn = () => PHASES.map(ph => {
  const done = ph.lessons.filter(i => lessonDone(LESSONS[i])).length;
  return `<div class="phase"><h2>${ph.title}</h2><div class="sub">${ph.desc}　<b>${done}/${ph.lessons.length}</b></div>
  ${ph.lessons.map(i => {
    const l = LESSONS[i], ul = lessonUnlocked(i), d = S.done[l.id];
    return `<button class="lcard ${ul ? '' : 'lock'} ${d ? 'done' : ''}" data-act="${ul ? 'lesson' : 'locked'}" data-i="${i}"><span class="ic">${esc(l.icon)}</span><span class="tx"><b>${esc(l.title)}</b><small>${l.items.length} 個項目${d ? '　最佳 ' + d.score + '%' : ''}</small></span><span class="st">${d ? '✅' : ul ? '›' : '🔒'}</span></button>`;
  }).join('')}</div>`;
}).join('');

VIEWS.lesson = ({ i }) => {
  const l = LESSONS[i], d = S.done[l.id];
  const traceable = l.kind !== 'phrase';
  return `${topbar(l.title)}
  <div class="card"><div class="lessonhead"><span class="ic big">${esc(l.icon)}</span><div><div class="sub">${esc(l.note)}</div><div class="sub">${l.items.length} 個項目${d ? '・最佳 ' + d.score + '%' : ''}</div></div></div></div>
  <div class="steps">
    <button class="btn primary" data-act="study" data-i="${i}">① 學習卡片</button>
    ${traceable ? `<button class="btn" data-act="lessontrace" data-i="${i}">② 臨摹練習</button>` : ''}
    <button class="btn" data-act="lessonquiz" data-i="${i}">${traceable ? '③' : '②'} 小測驗（答對 70% 以上過關）</button>
  </div>
  <h3>本課內容（點一下可聽發音）</h3>
  <div class="items ${l.kind}">${l.items.map(id => { const t = ITEMS[id]; return `<button class="it" data-act="say" data-id="${esc(id)}"><span class="jp">${esc(t.jp)}</span>${t.type !== 'kana' && t.kana !== t.jp ? `<span class="kana">${esc(t.kana)}</span>` : ''}<span class="rom">${esc(t.rom)}</span>${t.zh ? `<span class="zh">${esc(t.zh)}</span>` : ''}${isLearned(id) ? dots(S.srs[id].box) : ''}</button>`; }).join('')}</div>`;
};

/* --- 學習卡片 --- */
let ST = null;
VIEWS.study = ({ i }) => {
  const l = LESSONS[i]; ST = ST && ST.i === i ? ST : { i, k: 0 };
  const id = l.items[ST.k], t = ITEMS[id], last = ST.k === l.items.length - 1;
  return `<div class="top"><button class="ghostbtn" data-act="back">✕ 關閉</button><b>${esc(l.title)}</b><span class="r">${ST.k + 1}/${l.items.length}</span></div>
  ${bar(ST.k + 1, l.items.length)}
  <div class="study">
    <div class="card flash">
      <div class="jp huge">${esc(t.jp)}</div>
      ${t.type !== 'kana' && t.kana !== t.jp ? `<div class="kana">${esc(t.kana)}</div>` : ''}
      <div class="rom">${esc(t.rom)}</div>
      ${t.zh ? `<div class="zh">${esc(t.zh)}</div>` : ''}
      <button class="btn small" data-act="say" data-id="${esc(id)}">🔊 發音</button>
      ${t.type === 'kana' ? `<div id="anim" class="animbox"></div><button class="btn small" data-act="replay">▶ 重播筆順</button>` : ''}
    </div>
    <div class="nav2"><button class="btn" data-act="sprev" ${ST.k ? '' : 'disabled'}>‹ 上一個</button>
    ${last ? `<button class="btn primary" data-act="sdone" data-i="${i}">完成，去練習 ›</button>` : `<button class="btn primary" data-act="snext">下一個 ›</button>`}</div>
  </div>`;
};
AFTER.study = ({ i }) => {
  const l = LESSONS[i], id = l.items[ST.k], t = ITEMS[id];
  if (t.type === 'kana') drawAnim();
  if (S.set.speak) say(id);
};
function drawAnim() { const l = LESSONS[ST.i], t = ITEMS[l.items[ST.k]]; const b = $('#anim'); if (b) b.innerHTML = ghostSVG(t.jp, 'anim', 1); }

/* --- 測驗 --- */
let Q = null;
function pool(id) {
  const t = ITEMS[id], same = ALL_IDS.filter(i => ITEMS[i].type === t.type && (t.type !== 'kana' || ITEMS[i].script === t.script));
  const lrn = same.filter(i => isLearned(i) || (Q && Q.cfg.ids.includes(i)));
  return lrn.length >= 6 ? lrn : same;
}
function makeQ(id) {
  const t = ITEMS[id], isK = t.type === 'kana';
  const canSay = 'speechSynthesis' in window;
  const types = isK ? ['jp2rom', 'rom2jp', ...(canSay ? ['listen'] : [])] : ['jp2zh', 'zh2jp', ...(canSay ? ['listen'] : [])];
  const type = Q.cfg.only || pick(types);
  const show = { jp2rom: i => ITEMS[i].rom, rom2jp: i => ITEMS[i].jp, jp2zh: i => ITEMS[i].zh, zh2jp: i => ITEMS[i].jp, listen: i => ITEMS[i].jp }[type];
  const ans = show(id);
  let ds = shuffle(pool(id).filter(i => i !== id && show(i) !== ans && (!isK || ITEMS[i].rom !== t.rom)));
  const seen = new Set([ans]); const opts = [id];
  for (const i of ds) { const s = show(i); if (!seen.has(s)) { seen.add(s); opts.push(i); } if (opts.length >= 4) break; }
  return { id, type, opts: shuffle(opts), show };
}
function startQuiz(cfg) {
  const all = cfg.all || cfg.ids, ids = shuffle(all).slice(0, cfg.count || 12);
  if (ids.length < 1) { toast('沒有可以測驗的項目'); return; }
  Q = { cfg: { ...cfg, all, ids }, queue: ids.slice(), k: 0, right: 0, total: 0, wrong: [], retry: new Set(), q: null, picked: null };
  Q.q = makeQ(Q.queue[0]);
  go('quiz');
}
VIEWS.quiz = () => {
  if (!Q) return '';
  if (Q.done) return quizDone();
  const q = Q.q, t = ITEMS[q.id], isListen = q.type === 'listen';
  const prompt = { jp2rom: `<div class="jp huge">${esc(t.jp)}</div><div class="q">這個字怎麼唸？</div>`, rom2jp: `<div class="rom huge">${esc(t.rom)}</div><div class="q">哪一個字唸這個音？</div>`, jp2zh: `<div class="jp huge sm">${esc(t.jp)}</div><div class="q">這是什麼意思？</div>`, zh2jp: `<div class="zh huge">${esc(t.zh)}</div><div class="q">日文怎麼說？</div>`, listen: `<button class="speakbig" data-act="say" data-id="${esc(q.id)}">🔊</button><div class="q">聽聽看，是哪一個？</div>` }[q.type];
  const p = Q.picked;
  return `<div class="top"><button class="ghostbtn" data-act="back">✕ 結束</button><b>${esc(Q.cfg.title)}</b><span class="r">${Q.k + 1}/${Q.queue.length}</span></div>${bar(Q.k, Q.queue.length)}
  <div class="quiz"><div class="card qcard">${prompt}</div>
  <div class="opts">${q.opts.map(i => {
    const o = ITEMS[q.type === 'jp2rom' || q.type === 'jp2zh' ? i : i], txt = q.show(i);
    const cls = p === null ? '' : (i === q.id ? 'right' : (i === p ? 'wrong' : 'dim'));
    const small = (q.type === 'zh2jp' || q.type === 'listen') && o.type !== 'kana' && o.kana !== o.jp ? `<small>${p === null ? '' : esc(o.kana)}</small>` : '';
    return `<button class="opt ${cls} ${(q.type === 'jp2zh' || q.type === 'zh2jp' || q.type === 'listen') && o.type !== 'kana' ? 'txt' : ''}" data-act="pick" data-id="${esc(i)}" ${p !== null ? 'disabled' : ''}>${esc(txt)}${small}</button>`;
  }).join('')}</div>
  ${p !== null ? `<div class="card fb ${p === q.id ? 'ok' : 'bad'}"><b>${p === q.id ? '✅ 答對了！' : '❌ 再記一下'}</b>
    <div class="jp big">${esc(t.jp)}</div>${t.type !== 'kana' && t.kana !== t.jp ? `<div class="kana">${esc(t.kana)}</div>` : ''}<div class="rom">${esc(t.rom)}</div>${t.zh ? `<div class="zh">${esc(t.zh)}</div>` : ''}
    <div class="nav2"><button class="btn small" data-act="say" data-id="${esc(q.id)}">🔊</button><button class="btn primary" data-act="qnext">${Q.k + 1 >= Q.queue.length ? '看結果' : '下一題 ›'}</button></div></div>` : ''}</div>`;
};
AFTER.quiz = () => { if (Q && !Q.done && Q.picked === null && (Q.q.type === 'listen' || (S.set.speak && Q.q.type === 'jp2rom'))) setTimeout(() => say(Q.q.id), 250); };
function quizDone() {
  const pct = Math.round(Q.right / Q.total * 100), c = Q.cfg, pass = pct >= 70;
  let extra = '';
  if (c.lessonId) {
    const d = S.done[c.lessonId];
    extra = pass ? `<div class="card ok">🎉 過關！${d && d.fresh ? '下一課已解鎖' : ''}</div>` : `<div class="card bad">需要 70% 才能過關，再挑戰一次吧！</div>`;
  }
  const wr = [...new Set(Q.wrong)];
  return `<div class="top"><span></span><b>測驗結果</b><span></span></div>
  <div class="result"><div class="score ${pass ? 'pass' : ''}">${pct}<small>%</small></div><div class="sub">答對 ${Q.right} / ${Q.total} 題</div>${extra}
  ${wr.length ? `<h3>需要加強</h3><div class="items">${wr.map(id => { const t = ITEMS[id]; return `<button class="it" data-act="say" data-id="${esc(id)}"><span class="jp">${esc(t.jp)}</span>${t.type !== 'kana' && t.kana !== t.jp ? `<span class="kana">${esc(t.kana)}</span>` : ''}<span class="rom">${esc(t.rom)}</span>${t.zh ? `<span class="zh">${esc(t.zh)}</span>` : ''}</button>`; }).join('')}</div>` : '<div class="card ok">全部答對 👏</div>'}
  <div class="steps">${wr.length ? `<button class="btn primary" data-act="qretry">只練習答錯的</button>` : ''}<button class="btn" data-act="qagain">再來一組</button><button class="btn" data-act="back">完成</button></div></div>`;
}
function finishQuiz() {
  Q.done = true;
  const c = Q.cfg, pct = Math.round(Q.right / Q.total * 100);
  if (c.lessonId) {
    const old = S.done[c.lessonId];
    if (pct >= 70) { S.done[c.lessonId] = { score: Math.max(pct, old ? old.score : 0), ts: Date.now(), fresh: !old }; }
  }
  save();
}

/* --- 複習 / 單字本 --- */
VIEWS.review = () => {
  const due = dueIds().length, mis = mistakeIds().length, lrn = ALL_IDS.filter(isLearned);
  const kn = lrn.filter(i => ITEMS[i].type === 'kana').length, wn = lrn.length - kn;
  return `<h1>複習與測驗</h1><div class="sub">間隔複習：答對會拉長下次出現的時間，答錯會很快再出現</div>
  <button class="btn primary big" data-act="review" ${due ? '' : 'disabled'}>🔁 今日複習　<b>${due}</b> 個到期</button>
  <button class="btn" data-act="mistakes" ${mis ? '' : 'disabled'}>📕 錯題本　<b>${mis}</b> 個</button>
  <h3>自選測驗（從學過的項目出題）</h3>
  <div class="row2"><button class="btn" data-act="free" data-k="kana" ${kn >= 4 ? '' : 'disabled'}>假名測驗<br><small>${kn} 個已學</small></button><button class="btn" data-act="free" data-k="word" ${wn >= 4 ? '' : 'disabled'}>單字／句子<br><small>${wn} 個已學</small></button></div>
  <button class="btn" data-act="free" data-k="listen" ${lrn.length >= 4 ? '' : 'disabled'}>🎧 聽力測驗</button>
  <button class="btn" data-act="words">📖 單字本（查看全部）</button>
  ${lrn.length < 4 ? '<div class="card">先完成幾課，這裡就會有題目可以考你。</div>' : ''}`;
};
let WF = { f: 'learned', q: '' };
VIEWS.words = () => {
  const q = WF.q.trim().toLowerCase();
  let ids = ALL_IDS.filter(i => ITEMS[i].type !== 'kana');
  if (WF.f === 'learned') ids = ids.filter(isLearned); else if (WF.f === 'mistake') ids = mistakeIds().filter(i => ITEMS[i].type !== 'kana');
  if (q) ids = ids.filter(i => { const t = ITEMS[i]; return (t.jp + t.kana + t.rom + t.zh).toLowerCase().includes(q); });
  return `${topbar('單字本')}
  <div class="chips">${[['learned', '已學'], ['all', '全部'], ['mistake', '錯題']].map(([k, n]) => `<button class="chip ${WF.f === k ? 'on' : ''}" data-act="wf" data-k="${k}">${n}</button>`).join('')}</div>
  <input id="wsearch" class="inp" placeholder="搜尋（日文／中文／羅馬拼音）" value="${esc(WF.q)}" data-bind="wq">
  <div class="sub">${ids.length} 筆</div>
  <div class="list">${ids.map(id => { const t = ITEMS[id], r = S.srs[id]; return `<button class="row" data-act="say" data-id="${esc(id)}"><span class="l"><b class="jp">${esc(t.jp)}</b>${t.kana !== t.jp ? `<small>${esc(t.kana)}</small>` : ''}<small>${esc(t.rom)}</small></span><span class="r"><span>${esc(t.zh)}</span>${r ? dots(r.box) : ''}</span></button>`; }).join('')}</div>`;
};

/* --- 更多 --- */
VIEWS.more = () => {
  const c = counts(), cal = [];
  for (let i = 27; i >= 0; i--) { const k = dkey(Date.now() - i * DAY), l = S.log[k], n = l ? l.r + l.w : 0; cal.push(`<i class="h${n === 0 ? 0 : n < 10 ? 1 : n < 25 ? 2 : 3}" title="${k}：${n}"></i>`); }
  const tot = Object.values(S.log).reduce((a, l) => ({ r: a.r + l.r, c: a.c + l.c, w: a.w + l.w }), { r: 0, c: 0, w: 0 });
  const opt = (k, vals, labels) => vals.map((v, i) => `<button class="chip ${S.set[k] === v ? 'on' : ''}" data-act="set" data-k="${k}" data-v="${v}">${labels ? labels[i] : v}</button>`).join('');
  return `<h1>更多</h1>
  <div class="card"><h3>學習統計</h3><div class="cal">${cal.join('')}</div><div class="sub">最近 28 天（顏色越深練習越多）</div>
  <div class="sub">累計練習 ${tot.r} 題・答對率 ${tot.r ? Math.round(tot.c / tot.r * 100) : 0}%・書寫 ${tot.w} 次・連續 ${streak()} 天<br>假名 ${c.kana[0]}/${c.kana[1]}・單字 ${c.word[0]}/${c.word[1]}・句子 ${c.phrase[0]}/${c.phrase[1]}</div></div>
  <div class="card"><h3>設定</h3>
   <div class="setrow"><span>每日目標題數</span><span>${opt('goal', [10, 20, 30, 50])}</span></div>
   <div class="setrow"><span>自動播放發音</span><span>${opt('speak', [true, false], ['開', '關'])}</span></div>
   <div class="setrow"><span>發音速度</span><span>${opt('rate', [0.6, 0.8, 1], ['慢', '中', '正常'])}</span></div>
   <div class="setrow"><span>解鎖全部課程</span><span>${opt('unlock', [false, true], ['否', '是'])}</span></div></div>
  <div class="card"><h3>桌面 Widget</h3><div class="sub">網頁版 App 無法直接放桌面小工具，需搭配免費的 Scriptable App。安裝步驟見專案內的「安裝說明.md」。</div>
   <a class="btn" href="${syncURL()}">📲 把學習進度同步到 Widget</a>
   <div class="sub">已學單字 ${NONKANA.filter(isLearned).length} 個會傳給 Widget，Widget 只會隨機顯示你學過的字，並顯示累計數量。</div></div>
  <div class="card"><h3>備份與還原</h3><div class="sub">進度只存在這支手機。換手機或擔心遺失時，請先備份。</div>
   <div class="steps"><button class="btn" data-act="export">匯出備份</button><button class="btn" data-act="import">匯入備份</button></div>
   <textarea id="bk" class="inp" rows="4" placeholder="匯出的備份文字會顯示在這裡；要還原時，把備份文字貼進來再按「確認還原」" style="display:none"></textarea>
   <div id="bkbtn" class="steps"></div></div>
  <div class="card"><button class="btn danger" data-act="reset">清除所有學習紀錄</button></div>
  <div class="sub foot">筆順資料：KanjiVG © Ulrich Apel，CC BY-SA 3.0（kanjivg.tagaini.net）</div>`;
};
function syncURL() {
  const idx = NONKANA.map((id, n) => isLearned(id) ? n : -1).filter(n => n >= 0);
  return `scriptable:///run?scriptName=${encodeURIComponent(WIDGET_SCRIPT)}&learned=${idx.join(',')}`;
}
const WIDGET_SCRIPT = '日文單字Widget';

/* ====== 臨摹 ====== */
let TS = { set: 'hira', text: 'あ', queue: null, qi: 0, mode: 'trace' };
function traceTexts(set) {
  if (set === 'word') return ALL_IDS.filter(i => ITEMS[i].type === 'word' && isLearned(i)).map(i => ITEMS[i].kana.replace(/\s/g, '')).filter(k => [...k].length <= 7);
  const sc = set === 'hira' ? 'hira' : 'kata';
  return ALL_IDS.filter(i => ITEMS[i].type === 'kana' && ITEMS[i].script === sc && [...i].length === 1).concat(ALL_IDS.filter(i => ITEMS[i].type === 'kana' && ITEMS[i].script === sc && [...i].length === 2));
}
VIEWS.trace = () => {
  const q = TS.queue;
  const list = q ? [] : traceTexts(TS.set);
  if (!q && TS.set === 'word' && !list.includes(TS.text)) TS.text = list[0] || '';
  return `${q ? topbar('臨摹練習', `${TS.qi + 1}/${q.length}`) : '<h1>臨摹寫字</h1>'}
  ${q ? '' : `<div class="chips">${[['hira', '平假名'], ['kata', '片假名'], ['word', '已學單字']].map(([k, n]) => `<button class="chip ${TS.set === k ? 'on' : ''}" data-act="tset" data-k="${k}">${n}</button>`).join('')}</div>`}
  ${TS.text ? `<div class="tracewrap"><div class="tlabel">${esc(TS.text)}　<small>${esc(romaji(TS.text))}</small> <button class="ghostbtn" data-act="tsay">🔊</button></div><div id="tbox" class="tbox0"></div>
  <div class="chips tm">${[['trace', '描紅'], ['anim', '筆順動畫'], ['hide', '默寫'], ['show', '看答案']].map(([k, n]) => `<button class="chip ${TS.mode === k ? 'on' : ''}" data-act="tmode" data-k="${k}">${n}</button>`).join('')}</div>
  <div class="steps three"><button class="btn" data-act="tundo">↶ 復原</button><button class="btn" data-act="tclear">🗑 清除</button><button class="btn primary" data-act="tgood">${q ? '下一個 ›' : '✓ 寫好了'}</button></div></div>` : '<div class="card">還沒有已學的單字。先完成一些單字課吧！</div>'}
  ${q ? '' : `<h3>選一個字練習</h3><div class="grid">${list.map(t => `<button class="gc ${t === TS.text ? 'on' : ''} ${S.written[t] ? 'wr' : ''}" data-act="tpick" data-t="${esc(t)}">${esc(t)}${S.written[t] ? `<sup>${S.written[t]}</sup>` : ''}</button>`).join('')}</div>`}`;
};
let TC = null;
AFTER.trace = () => { const h = $('#tbox'); if (h) TC = mountTrace(h, TS.text, TS.mode); };

function ghostSVG(text, mode, scaleDot) {
  const chars = [...text.replace(/\s/g, '')], n = chars.length;
  let k = 0, g = '';
  chars.forEach((ch, ci) => {
    const ox = ci * 109;
    g += `<g transform="translate(${ox},0)"><path class="gl" d="M54.5 0V109M0 54.5H109" /><rect class="gb" x=".5" y=".5" width="108" height="108"/>`;
    if (mode !== 'hide') {
      const ps = STROKES[ch];
      if (ps) ps.forEach((d, si) => {
        const delay = (k++ * 0.9).toFixed(2);
        g += mode === 'anim' ? `<path class="sa" pathLength="1" d="${d}" style="animation-delay:${delay}s"/>` : `<path class="${mode === 'show' ? 'ss' : 'st'}" d="${d}"/>`;
      });
      else g += `<text x="54.5" y="84" text-anchor="middle" font-size="86" class="${mode === 'show' ? 'tt2' : 'tt'}">${esc(ch)}</text>`;
      if (ps && (mode === 'trace' || mode === 'anim')) ps.forEach((d, si) => {
        const m = d.match(/M\s*(-?[\d.]+)[,\s]+(-?[\d.]+)/); if (!m) return;
        const delay = mode === 'anim' ? (((k - ps.length + si) * 0.9)).toFixed(2) : 0;
        g += `<g class="nb ${mode === 'anim' ? 'nba' : ''}" style="animation-delay:${delay}s"><circle cx="${+m[1] - 0}" cy="${+m[2] - 6}" r="6.5"/><text x="${+m[1]}" y="${+m[2] - 3.6}" text-anchor="middle">${si + 1}</text></g>`;
      });
    }
    g += '</g>';
  });
  return `<svg class="ghost" viewBox="0 0 ${109 * n} 109" xmlns="http://www.w3.org/2000/svg">${g}</svg>`;
}
function mountTrace(host, text, mode) {
  const n = [...text.replace(/\s/g, '')].length || 1;
  const avail = Math.min(host.parentElement.clientWidth || 340, 420) - 4;
  const cell = Math.min(avail / n, 300), W = Math.round(cell * n), H = Math.round(cell);
  host.innerHTML = `<div class="tbox" style="width:${W}px;height:${H}px"><div class="gh"></div><canvas></canvas></div>`;
  const gh = $('.gh', host), cv = $('canvas', host), ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; ctx.scale(dpr, dpr);
  let strokes = [], curS = null, m = mode;
  const setGhost = () => { gh.innerHTML = ghostSVG(text, m); };
  const redraw = () => {
    ctx.clearRect(0, 0, W, H); ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#1f2a44'; // 書寫板永遠是淺色底，深色模式也用深色筆
    const base = Math.max(5, cell / n * 0.001 + cell * 0.05);
    strokes.forEach(s => {
      ctx.lineWidth = base;
      if (s.length === 1) { ctx.beginPath(); ctx.arc(s[0].x, s[0].y, base / 2, 0, 7); ctx.fillStyle = ctx.strokeStyle; ctx.fill(); return; }
      ctx.beginPath(); ctx.moveTo(s[0].x, s[0].y);
      for (let i = 1; i < s.length - 1; i++) { const mx = (s[i].x + s[i + 1].x) / 2, my = (s[i].y + s[i + 1].y) / 2; ctx.quadraticCurveTo(s[i].x, s[i].y, mx, my); }
      const l = s[s.length - 1]; ctx.lineTo(l.x, l.y); ctx.stroke();
    });
  };
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); curS = [pt(e)]; strokes.push(curS); redraw(); });
  cv.addEventListener('pointermove', e => { if (!curS) return; e.preventDefault(); (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(ev => curS.push(pt(ev))); redraw(); });
  const up = () => { curS = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  setGhost();
  return { undo() { strokes.pop(); redraw(); }, clear() { strokes = []; redraw(); }, mode(x) { m = x; setGhost(); }, count: () => strokes.length };
}

/* ====== 動作 ====== */
const A = {
  tab: d => tab(d.v), back: () => { if (cur.v === 'quiz') Q = null; if (cur.v === 'study') ST = null; if (cur.v === 'trace' && TS.queue) TS.queue = null; back(); },
  locked: () => toast('先完成上一課的小測驗才能解鎖'),
  lesson: d => go('lesson', { i: +d.i }),
  say: d => say(d.id),
  study: d => { ST = null; go('study', { i: +d.i }); },
  snext: () => { ST.k++; render(); window.scrollTo(0, 0); },
  sprev: () => { ST.k--; render(); },
  replay: () => drawAnim(),
  sdone: d => { const l = LESSONS[+d.i]; ST = null; stack.pop(); cur = { v: 'lesson', p: { i: +d.i } }; if (l.kind === 'phrase') { A.lessonquiz({ i: d.i }); return; } render(); toast('接著練習臨摹，或直接做測驗'); },
  lessonquiz: d => { const l = LESSONS[+d.i]; startQuiz({ title: l.title, ids: l.items, count: Math.min(12, Math.max(8, l.items.length)), lessonId: l.id, i: +d.i }); },
  lessontrace: d => { const l = LESSONS[+d.i]; const q = l.items.map(id => ITEMS[id].kana.replace(/\s/g, '')).filter(k => [...k].length <= 7); if (!q.length) { toast('這一課沒有適合臨摹的項目'); return; } TS = { ...TS, set: l.kind === 'kana' ? (ITEMS[l.items[0]].script) : 'word', queue: q, qi: 0, text: q[0], mode: 'trace' }; go('trace'); },
  pick: d => { if (Q.picked !== null) return; const ok = d.id === Q.q.id; Q.picked = d.id; Q.total++; if (ok) Q.right++; else { Q.wrong.push(Q.q.id); if (!Q.retry.has(Q.q.id) && Q.cfg.retry !== false) { Q.retry.add(Q.q.id); Q.queue.push(Q.q.id); } } answer(Q.q.id, ok); render(); if (S.set.speak && ok && Q.q.type !== 'listen') say(Q.q.id); },
  qnext: () => { Q.k++; if (Q.k >= Q.queue.length) finishQuiz(); else { Q.q = makeQ(Q.queue[Q.k]); Q.picked = null; } render(); window.scrollTo(0, 0); },
  qretry: () => { const ids = [...new Set(Q.wrong)], c = { ...Q.cfg, ids, all: ids, count: ids.length, title: '錯題重練', lessonId: null, retry: false }; Q = null; cur = stack.pop(); startQuiz(c); },
  qagain: () => { const c = { ...Q.cfg }; Q = null; cur = stack.pop(); startQuiz(c); },
  review: () => { const ids = dueIds(); startQuiz({ title: '今日複習', ids, count: 20 }); },
  mistakes: () => startQuiz({ title: '錯題本', ids: mistakeIds(), count: 15 }),
  free: d => { const lr = ALL_IDS.filter(isLearned); const ids = d.k === 'kana' ? lr.filter(i => ITEMS[i].type === 'kana') : lr.filter(i => ITEMS[i].type !== 'kana' || d.k === 'listen'); startQuiz({ title: d.k === 'listen' ? '聽力測驗' : '自選測驗', ids, count: 15, only: d.k === 'listen' ? 'listen' : null, pool: ids }); },
  words: () => go('words'),
  wf: d => { WF.f = d.k; render(); },
  set: d => { const v = d.v === 'true' ? true : d.v === 'false' ? false : +d.v; S.set[d.k] = v; save(); render(); },
  tset: d => { TS.set = d.k; TS.text = traceTexts(d.k)[0] || ''; render(); },
  tpick: d => { TS.text = d.t; render(); window.scrollTo(0, 0); },
  tmode: d => { TS.mode = d.k; document.querySelectorAll('.tm .chip').forEach(b => b.classList.toggle('on', b.dataset.k === d.k)); TC && TC.mode(d.k); },
  tundo: () => TC && TC.undo(), tclear: () => TC && TC.clear(),
  tsay: () => speak(TS.text),
  tgood: () => {
    if (TC && !TC.count()) { toast('先寫寫看再按喔'); return; }
    S.written[TS.text] = (S.written[TS.text] || 0) + 1; logToday().w++; save();
    if (TS.queue) { if (TS.qi + 1 < TS.queue.length) { TS.qi++; TS.text = TS.queue[TS.qi]; TS.mode = 'trace'; render(); } else { toast('🎉 這一課臨摹完成'); TS.queue = null; back(); } }
    else { toast('已記錄 ✓'); TC && TC.clear(); render(); }
  },
  export: () => { const t = JSON.stringify(S); const b = $('#bk'); b.style.display = ''; b.value = t; b.select(); $('#bkbtn').innerHTML = '<button class="btn" data-act="copy">複製備份文字</button>' + (navigator.share ? '<button class="btn" data-act="share">分享／存到檔案</button>' : ''); },
  copy: () => { const b = $('#bk'); b.select(); (navigator.clipboard ? navigator.clipboard.writeText(b.value) : Promise.reject()).then(() => toast('已複製，請貼到備忘錄或傳給自己保存'), () => { document.execCommand('copy'); toast('已複製'); }); },
  share: () => navigator.share({ title: '日文學習備份', text: $('#bk').value }).catch(() => { }),
  import: () => { const b = $('#bk'); b.style.display = ''; b.value = ''; b.focus(); $('#bkbtn').innerHTML = '<button class="btn primary" data-act="doimport">確認還原</button>'; },
  doimport: () => { try { const o = JSON.parse($('#bk').value); if (!o.srs || !o.set) throw 0; if (!confirm('這會覆蓋目前的學習紀錄，確定嗎？')) return; S = { ...defaults(), ...o, set: { ...defaults().set, ...o.set } }; save(); toast('還原完成'); render(); } catch (e) { toast('備份格式不正確'); } },
  reset: () => { if (confirm('確定清除所有學習紀錄？這個動作無法復原。') && confirm('再確認一次：真的要全部清除？')) { S = defaults(); save(); toast('已清除'); tab('home'); } }
};
document.addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (!t || t.disabled) return; const f = A[t.dataset.act]; if (f) { e.preventDefault(); f(t.dataset, t); } });
document.addEventListener('input', e => { if (e.target.dataset.bind === 'wq') { WF.q = e.target.value; const pos = e.target.selectionStart; render(); const i = $('#wsearch'); i.focus(); i.setSelectionRange(pos, pos); } });

/* ====== 啟動 ====== */
render();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
