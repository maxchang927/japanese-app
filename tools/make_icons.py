from PIL import Image, ImageDraw, ImageFont
import os
root = os.path.join(os.path.dirname(__file__), '..')
def make(size):
    im = Image.new('RGB', (size, size), (228, 87, 46))   # iOS 會自己裁圓角，所以畫滿版
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype('C:/Windows/Fonts/YuGothB.ttc', int(size * 0.66))
    d.text((size / 2, size * 0.52), '\u3042', font=f, fill=(255, 255, 255), anchor='mm')
    return im
for s, n in [(180, 'icon-180.png'), (192, 'icon-192.png'), (512, 'icon-512.png')]:
    make(s).save(os.path.join(root, n))
print('ok')
