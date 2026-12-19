import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *

reset()
floor = mat("herringbone", rough=.4, tex=tex_wood("#4b2d1a", "#8c5c37", 41, planks=6), scale=.8, bump=2)
wall = mat("library_green", rough=.92, tex=tex_plaster("#3d5548", 5), scale=2)
wood = mat("mahogany", rough=.38, tex=tex_wood("#45210f", "#7e4526", 43), scale=.9)
back = mat("shelf_back", rough=.6, tex=tex_wood("#2f170b", "#54301b", 44), scale=.9)
brass = mat("brass", "#c79a4b", .28, 1)
leather = mat("green_leather", "#27463a", .45)

shell(floor, wall, wall, wood)
# raf duvarı: 4 kolon, boş
n = mark()
X0, CW, H = -1.8, .9, 2.35
Z = (.12, .56, 1.0, 1.44, 1.88)
box((3.6, .02, H), (0, 1.985, H / 2), back, bevel=0)
for i in range(5):
    box((.04, .34, H), (X0 + i * CW, 1.82, H / 2), wood)
for z in Z:
    box((3.6, .32, .03), (0, 1.825, z - .015), wood)
box((3.72, .4, .07), (0, 1.8, H + .035), wood, bevel=.015); box((3.66, .37, .04), (0, 1.81, H - .03), wood, bevel=.01)
box((3.6, .33, .1), (0, 1.82, .045), wood)
for i in range(4):
    box((.16, .006, .04), (X0 + (i + .5) * CW, 1.618, H - .03), brass)
merge("bookshelf_wall", n)

# çalışma masası: üst yüzey 0.76 m
n = mark()
box((1.6, .8, .04), (0, .1, .74), wood, bevel=.01, seg=3)
box((1.2, .5, .003), (0, .06, .7605), leather, bevel=0)
box((1.44, .64, .08), (0, .1, .68), wood)
for x in (-.7, .7):
    for y in (-.21, .41):
        lathe([(0, 0), (.025, 0), (.03, .05), (.022, .1), (.034, .35), (.026, .5), (.04, .56), (.04, .72), (0, .72)], (x, y, 0), wood, 16)
for x in (-.35, .35):
    sphere(.014, (x, -.235, .68), brass, seg=10, rings=6)
merge("study_table", n)

n = mark()
cy = -.62
box((.46, .44, .05), (0, cy, .45), leather, bevel=.022, seg=3)
box((.46, .44, .03), (0, cy, .415), wood)
for sx in (-1, 1):
    box((.04, .04, .41), (sx * .2, cy + .19, .205), wood); box((.04, .04, .98), (sx * .2, cy - .21, .49), wood)
for z in (.58, .94):
    box((.38, .025, .07), (0, cy - .21, z), wood)
for x in (-.12, -.04, .04, .12):
    box((.025, .015, .32), (x, cy - .21, .76), wood)
merge("chair_default", n)

slot("rug", (0, -.2, 0), ["rug"])
slot("shelf-left", (-1.35, 1.8, 1.44), ["books"])
slot("shelf-center", (-.45, 1.8, 1.44), ["books"])
slot("shelf-right", (.45, 1.8, 1.0), ["books"])
slot("table-left", (-.6, .26, .76), ["reading-lamp"])
slot("table-center", (0, -.02, .762), ["open-book"])
slot("table-right", (.58, .22, .76), ["desk-decor"])
slot("wall-side", (-2.0, .1, 1.7), ["wall-decor"], yaw=PI / 2)
slot("floor-left", (-1.4, .75, 0), ["armchair"], yaw=.7)
slot("floor-right", (1.4, 1.25, 0), ["furniture"])
marker("seat", (0, cy, .48)); marker("camera1p", (0, cy + .04, 1.2))
export_area("library")
