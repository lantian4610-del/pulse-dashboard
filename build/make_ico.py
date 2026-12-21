"""用 Python 标准库把 icon.png 转成规范的 .ico（BMP DIB），不依赖 Pillow。
Windows ICO 可直接嵌入 256x256 的 PNG，这里用最稳妥的 PNG 压缩 ICO 格式。
"""
import struct, zlib, os

PNG = os.path.join(os.path.dirname(__file__), 'icon.png')
ICO = os.path.join(os.path.dirname(__file__), 'icon_standard.ico')

with open(PNG, 'rb') as f:
    png = f.read()

# ICO 文件头: reserved=0, type=1(icon), count=1
header = struct.pack('<HHH', 0, 1, 1)
# 目录项: width(0=256), height(0=256), colorcount, reserved, planes, bitcount, size, offset
entry = struct.pack('<BBBBHHII', 0, 0, 0, 0, 1, 32, len(png), 6 + 16)

with open(ICO, 'wb') as f:
    f.write(header + entry + png)

print('ICO_OK', ICO, os.path.getsize(ICO))
