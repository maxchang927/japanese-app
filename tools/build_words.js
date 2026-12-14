// 產生 words.json（給 Scriptable widget 用）。順序必須與 app.js 的 NONKANA 一致。
// 執行：node tools/build_words.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8') + fs.readFileSync(path.join(root, 'phrases.js'), 'utf8') +
  ';this.W=WORD_LESSONS;this.P=PHRASE_LESSONS;', ctx);
const wl = id => ctx.W.find(x => x.id === id), pl = id => ctx.P.find(x => x.id === id);
const order = ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'v10', 'v11', 'p1', 'p2', 'p3', 'v12', 'v13', 'v14', 'p4', 'p5'];
const seen = new Set(), out = [];
order.forEach(id => (wl(id) || pl(id)).words.forEach(([jp, kana, zh]) => {
  if (seen.has(jp)) return; seen.add(jp);
  out.push([jp, (kana || jp).replace(/ /g, ''), zh]);
}));
fs.writeFileSync(path.join(root, 'words.json'), JSON.stringify(out));
console.log('words.json:', out.length, '筆');
