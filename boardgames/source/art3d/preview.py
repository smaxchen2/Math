# Sheets to look at: the eight generals, the five members, and the pages as a phone shows them (390 px wide).
import sys, os
from PIL import Image, ImageDraw
P = os.environ.get('PIC', '/home/user/r3d/pic'); O = sys.argv[1]; os.makedirs(O, exist_ok=True)
SG = 'zhaoyun guanyu zhangfei zhugeliang caocao zhouyu sunshangxiang lvbu'.split(); ST = 'tang xing fei mo guo'.split()
def sheet(K, cols, w, name, bg):
    h = round(w * 1.15); g = 10; r = -(-len(K) // cols); W = Image.new('RGB', (cols * (w + g) + g, r * (h + g) + g), bg)
    for i, k in enumerate(K):
        y, x = divmod(i, cols); n = min(cols, len(K) - y * cols); off = (cols - n) * (w + g) // 2; W.paste(Image.open(f'{P}/{k}.webp').convert('RGB').resize((w, h), Image.LANCZOS), (g + off + x * (w + g), g + y * (h + g)))
    W.save(f'{O}/{name}.jpg', quality=88); print(name, W.size)
sheet(SG, 4, 480, 'generals', '#140d0c'); sheet(ST, 3, 560, 'members', '#1a1240')
