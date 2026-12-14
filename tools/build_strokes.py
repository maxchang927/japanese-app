# 下載 KanjiVG 假名筆順，輸出 strokes.js（CC BY-SA 3.0, kanjivg.tagaini.net）
import re, json, urllib.request
chars = [chr(c) for c in range(0x3041, 0x3094)] + [chr(c) for c in range(0x30A1, 0x30F7)] + ['ー']
out = {}
for ch in chars:
    url = f"https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/{ord(ch):05x}.svg"
    try:
        s = urllib.request.urlopen(url, timeout=30).read().decode('utf8')
    except Exception as e:
        print('skip', ch, e); continue
    ds = re.findall(r'<path id="kvg:[0-9a-f]+-s\d+"[^>]* d="([^"]+)"', s)
    if ds: out[ch] = ds
print(len(out), 'chars')
open('strokes.js','w',encoding='utf8').write('/* 筆順資料：KanjiVG (c) Ulrich Apel, CC BY-SA 3.0, http://kanjivg.tagaini.net */\nconst STROKES='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
