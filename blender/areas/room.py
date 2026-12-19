import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *

reset()
floor = mat("floor", rough=.45, tex=tex_wood("#7a4e2c", "#b98552", 11, planks=8), scale=1.1, bump=2)
wall = mat("wall", rough=.92, tex=tex_plaster("#cfd6d2"), scale=2)
accent = mat("accent", rough=.92, tex=tex_plaster("#6f8f8a", 8), scale=2)
white = mat("white_paint", "#eeece6", .5)
oak = mat("oak", rough=.5, tex=tex_wood("#a87848", "#dcb483", 21), scale=.9)
steel = mat("black_steel", "#22242a", .45, .8)
view = mat("window_view", tex=tex_sky("#5fa8e6", "#ffe3c0", "#8c97a8"), emit=1.1, rough=1)
fabric = mat("chair_fabric", rough=.95, tex=tex_fabric("#5b6472"), scale=.12)

W = (.75, 1.75, 1.0, 2.2)
shell(floor, accent, wall, white, hole=W)
window(*W, white, view)

box((4, .12, .14), (0, 0, 2.73), white)                  # lamba kirişi
# boş çalışma masası: üst yüzey 0.74 m
n = mark()
box((1.6, .7, .035), (-.35, 1.6, .7225), oak, bevel=.006)
for x in (-1.09, .39):
    for y in (1.31, 1.89):
        box((.045, .045, .705), (x, y, .3525), steel)
    box((.04, .58, .04), (x, 1.6, .685), steel); box((.04, .58, .03), (x, 1.6, .12), steel)
box((1.44, .03, .06), (-.35, 1.89, .6), steel)
merge("desk", n)

# sade başlangıç sandalyesi
n = mark()
cx, cy = -.35, .95
box((.44, .42, .05), (cx, cy, .45), fabric, bevel=.02, seg=3)
box((.42, .035, .3), (cx, cy - .22, .78), fabric, rot=(.12, 0, 0), bevel=.015, seg=3)
for sx in (-1, 1):
    tube([(cx + sx * .19, cy + .19, 0), (cx + sx * .18, cy + .17, .43)], .013, steel)
    tube([(cx + sx * .19, cy - .22, 0), (cx + sx * .18, cy - .18, .43), (cx + sx * .18, cy - .245, .9)], .013, steel)
merge("chair_default", n)

# kimlikler content/areas/room.json ile aynı; floor-right ek
slot("desk-center", (-.35, 1.76, .74), ["screen"])
slot("desk-front", (-.35, 1.42, .74), ["input"])
slot("desk-left", (-.96, 1.7, .74), ["lighting", "plant"])
slot("desk-right", (.28, 1.68, .74), ["gadget", "plant"])
slot("chair", (-.35, .95, 0), ["seat"], yaw=PI, replaces="chair_default")
slot("wall-back", (-.35, 2.0, 1.9), ["wall-decor", "wall-light"])
slot("wall-side", (-2.0, .55, 1.65), ["wall-decor", "wall-light"], yaw=PI / 2)
slot("wall-left", (-2.0, -.9, 1.65), ["wall-decor"], yaw=PI / 2)
slot("floor-left", (-1.6, 1.78, 0), ["furniture", "plant", "big-plant"])
slot("floor-right", (1.4, 1.35, 0), ["furniture", "big-plant"])
slot("window-sill", (1.25, 1.85, .985), ["decor", "plant"])
slot("floor-center", (-.35, .2, 0), ["rug"])
slot("ceiling", (0, 0, 2.66), ["ceiling-light"])
marker("seat", (-.35, .95, .48)); marker("camera1p", (-.35, .98, 1.18))
export_area("room")
