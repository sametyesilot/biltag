import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *

reset()
floor = mat("floor", rough=.3, tex=tex_grid("#eeece4", "#e2dfd4", "#c4c0b4", 4), scale=1.6, bump=1); wall = mat("wall", rough=.92, tex=tex_plaster("#f3efe2"), scale=2); green = mat("market_green", "#3f8f5a", .5)
white = mat("shelf_white", "#f1f1ec", .45); oak = mat("oak", rough=.5, tex=tex_wood("#a87848", "#dcb483", 21), scale=.9); steel = mat("steel", "#9aa0a6", .4, .8); dark = mat("belt", "#26282c", .7)
shell(floor, wall, wall); box((4, .12, .14), (0, 0, 2.73), white); box((4, .014, .22), (0, 1.993, 2.5), green, bevel=0); box((.014, 4, .22), (-1.993, 0, 2.5), green, bevel=0)
n = mark()                                                  # üç raf: ürün yüzeyi 1.00 m
for x in (-1.3, -.15, 1.0):
    box((1.1, .03, 1.5), (x, 1.96, .75), white, bevel=0); box((1.1, .5, .1), (x, 1.72, .05), white)
    for z, d in ((.4, .5), (.7, .46), (.985, .44)):
        box((1.08, d, .03), (x, 1.96 - d / 2, z), white); box((1.08, .012, .045), (x, 1.955 - d, z), green, bevel=.003)
    for s in (-1, 1):
        box((.025, .46, 1.5), (x + s * .55, 1.73, .75), white)
    box((1.12, .06, .1), (x, 1.93, 1.5), green)
merge("shelves", n)
n = mark()                                                  # kasa bankosu: 0.90 m
box((1.5, .55, .84), (-.25, .15, .42), white, bevel=.01); box((1.6, .65, .05), (-.25, .13, .875), oak, bevel=.01); box((1.5, .012, .25), (-.25, -.13, .55), green, bevel=0); box((.55, .36, .006), (.2, .13, .901), dark, bevel=0)
merge("checkout", n)
n = mark(); sx, sy = -.25, -.55
cyl(.17, .05, (sx, sy, .6), green, seg=32, bevel=.02); cyl(.025, .58, (sx, sy, .02), steel); cyl(.2, .025, (sx, sy, 0), steel, seg=32, bevel=.01); tube(arc((sx, sy, .25), .15, 0, 345, 24, "xy"), .01, steel, seg=6, closed=True)
merge("stool", n)
n = mark()                                                  # fırın masası (0.80), alçak tezgâh (0.55), duvar rafı (1.35)
box((.6, 1.0, .04), (-1.66, .45, .78), oak, bevel=.008)
for y in (.02, .88):
    for x in (-1.9, -1.42):
        box((.05, .05, .76), (x, y, .38), oak)
box((.62, .9, .04), (-1.64, -1.15, .53), oak, bevel=.008); box((.5, .8, .5), (-1.66, -1.15, .26), green, bevel=.01)
box((.3, .9, .03), (-1.85, -1.15, 1.335), oak)
for y in (-1.5, -.8):
    box((.22, .02, .12), (-1.88, y, 1.27), steel)
merge("tables", n)
slot("shelf-left", (-1.3, 1.73, 1.0), ["grocery", "bakery"])
slot("shelf-center", (-.15, 1.73, 1.0), ["grocery", "produce"])
slot("shelf-right", (1.0, 1.73, 1.0), ["produce", "grocery"])
slot("fridge-corner", (1.62, .75, 0), ["appliance"], yaw=-PI / 2)
slot("counter-left", (-.65, .13, .9), ["checkout"])
slot("counter-right", (.2, .13, .905), ["checkout", "basket"])
slot("floor-center", (.75, -.85, 0), ["cart"])
slot("floor-left", (-1.64, -1.15, .55), ["produce"], yaw=PI / 2)
slot("wall-sign", (-.15, 2.0, 2.05), ["signage"])
slot("ceiling-hanger", (0, 0, 2.66), ["hanging-signage"])
slot("bakery-table", (-1.66, .45, .8), ["bakery", "grocery"], yaw=PI / 2)
slot("freezer-corner", (1.62, -.35, 0), ["frozen"], yaw=-PI / 2)
slot("window-ledge", (-1.84, -1.15, 1.35), ["bakery", "grocery"], yaw=PI / 2)
marker("seat", (sx, sy, .65)); marker("camera1p", (sx, sy, 1.4))
export_area("market")
