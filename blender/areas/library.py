import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *
from shared import books, move

reset()
floor = mat("herringbone", rough=.4, tex=tex_wood("#4b2d1a", "#8c5c37", 41, planks=6), scale=.8, bump=2)
wall = mat("library_green", rough=.92, tex=tex_plaster("#3d5548", 5), scale=2)
wood = mat("mahogany", rough=.38, tex=tex_wood("#45210f", "#7e4526", 43), scale=.9)
back = mat("shelf_back", rough=.6, tex=tex_wood("#2f170b", "#54301b", 44), scale=.9)
brass = mat("brass", "#c79a4b", .28, 1)
leather = mat("green_leather", "#27463a", .45)

W = (.98, 1.82, 1.0, 2.15)
shell(floor, wall, wall, wood, hole=W)
window(*W, wood, mat("window_view", tex=tex_sky("#7fb2d6", "#f4e3c4", "#7d8f86", 12), emit=1., rough=1))
box((4, .12, .14), (0, 0, 2.73), wood)                  # avize kirişi
# raf duvarı: solda 2 kolon, boş (sağ yarı duvar slotuna kalır)
n = mark()
X0, CW, H = -1.8, .9, 2.35
Z = (.12, .56, 1.0, 1.44, 1.88)
box((1.8, .02, H), (-.9, 1.985, H / 2), back, bevel=0)
for i in range(3):
    box((.04, .34, H), (X0 + i * CW, 1.82, H / 2), wood)
for z in Z:
    box((1.8, .32, .03), (-.9, 1.825, z - .015), wood)
box((1.92, .4, .07), (-.9, 1.8, H + .035), wood, bevel=.015); box((1.86, .37, .04), (-.9, 1.81, H - .03), wood, bevel=.01)
box((1.8, .33, .1), (-.9, 1.82, .045), wood)
for i in range(2):
    box((.16, .006, .04), (X0 + (i + .5) * CW, 1.618, H - .03), brass)
merge("bookshelf_wall", n)
n = mark(); pal = ("#5a1f1c", "#1f3a2c", "#27364f", "#6b4a22", "#3a2430", "#7a6a4a", "#22302f")       # yaşanmış raf: slot rafı (-1.35, 1.44) ve sol komşusu boş kalır
for j, (x, z, w) in enumerate(((-1.35, .56, .80), (-1.35, 1.0, .62), (-1.35, 1.88, .74), (-.45, .12, .78), (-.45, .56, .58), (-.45, 1.0, .80), (-.45, 1.44, .70), (-.45, 1.88, .5), (-1.35, .12, .55))):
    k = mark(); books(w, pal[j % 3:] + pal[:j % 3], .23, .34, .21, gold=j % 2 == 0); move(k, (x + (.82 - w) / 2 * (-1) ** j, 1.80, z))
merge("shelf_books", n)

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

# kimlikler content/areas/library.json ile aynı; shelf ek
slot("table-center", (0, .26, .762), ["gadget"])
slot("table-front", (0, -.08, .762), ["stationery"])
slot("table-left", (-.62, .26, .76), ["lighting", "plant"])
slot("table-right", (.6, .2, .76), ["books", "decor"])
slot("chair", (0, cy, 0), ["seat"], yaw=PI, replaces="chair_default")
slot("wall-back", (.44, 2.0, 1.7), ["wall-decor"])
slot("wall-side", (-2.0, -1.05, 1.7), ["wall-decor"], yaw=PI / 2)
slot("floor-left", (-1.75, .35, 0), ["furniture"], yaw=PI / 2)
slot("floor-right", (1.46, 1.36, 0), ["furniture", "seat"], yaw=-.35)
slot("shelf", (-1.35, 1.8, 1.44), ["shelf-books"])
slot("floor-center", (0, -.2, 0), ["rug"])
slot("ceiling", (0, 0, 2.66), ["ceiling-light"])
slot("window-sill", (1.4, 1.85, .985), ["window-decor", "plant"])
marker("seat", (0, cy, .48)); marker("camera1p", (0, cy + .04, 1.2))
export_area("library")
