import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *

reset()
floor = mat("floor", rough=.4, tex=tex_grid("#e9e4d8", "#9fb3ad", "#c9c3b5", 4), scale=1.2, bump=1.5)
wall = mat("wall", rough=.92, tex=tex_plaster("#f0e6cf"), scale=2)
tile = mat("metro_tile", rough=.2, tex=tex_brick("#f4f2ec", "#e7e6df", "#c6c2b6", 8, 4), scale=.6, bump=2)
cab = mat("cabinet", "#4f7a72", .5); top = mat("counter_top", rough=.3, tex=tex_plaster("#d9d4c8", 9, .12), scale=.8)
oak = mat("oak", rough=.5, tex=tex_wood("#a87848", "#dcb483", 21), scale=.9); brass = mat("brass", "#c79a4b", .28, 1); dark = mat("black_glass", "#101114", .12); steel = mat("steel", "#c5c8cd", .3, 1)
view = mat("window_view", tex=tex_sky("#7cc0ee", "#fff0d0", "#7fa08a", 15), emit=1.1, rough=1); white = mat("white_paint", "#f1eee6", .5)
W = (-1.85, -1.05, 1.15, 2.1)
shell(floor, wall, wall, white, hole=W); window(*W, white, view)
box((4, .12, .14), (0, 0, 2.73), oak)
box((2.2, .012, .62), (.03, 1.994, 1.21), tile, bevel=0); box((.98, .012, .2), (-1.5, 1.994, 1.0), tile, bevel=0)
n = mark()                                                  # tezgâh: üst yüzey 0.90 m
box((3.05, .56, .1), (-.475, 1.74, .05), mat("plinth", "#2c3432", .7), bevel=0); box((3.05, .58, .76), (-.475, 1.71, .48), cab, bevel=0); box((3.1, .64, .04), (-.465, 1.68, .88), top, bevel=.006)
for i in range(5):
    x = -1.695 + i * .61
    box((.575, .02, .5), (x, 1.415, .38), cab, bevel=.004); box((.45, .006, .38), (x, 1.404, .38), cab, bevel=.003, seg=1); box((.575, .02, .18), (x, 1.415, .745), cab, bevel=.004)
    tube([(x - .06, 1.385, .745), (x + .06, 1.385, .745)], .006, brass); tube([(x + .22, 1.385, .5), (x + .22, 1.385, .6)], .006, brass)
box((.58, .48, .008), (-.75, 1.68, .9), dark, bevel=.002)
for dx, dy, r in ((-.14, -.11, .085), (.14, -.11, .07), (-.14, .12, .07), (.14, .12, .085)):
    cyl(r, .001, (-.75 + dx, 1.68 + dy, .9041), mat("ring", "#5b2a22", .4), seg=28, bevel=0)
merge("counter", n)
n = mark()                                                  # duvar rafları
for x, w in ((-.55, .7), (.5, .8)):
    box((w, .2, .03), (x, 1.9, 1.585), oak)
    for s in (-1, 1):
        box((.02, .16, .1), (x + s * (w / 2 - .08), 1.91, 1.52), brass, bevel=.004)
for i in range(5):
    tube([(-.8 + i * .125, 1.82, 1.57), (-.8 + i * .125, 1.82, 1.53), (-.8 + i * .125, 1.8, 1.525)], .004, brass, seg=6)
merge("wall_shelves", n)
n = mark()                                                  # ada: üst yüzey 0.95 m
box((1.3, .7, .045), (-.35, .15, .9275), oak, bevel=.008); box((1.1, .5, .06), (-.35, .15, .28), oak)
for x in (-.93, .23):
    for y in (-.13, .43):
        box((.07, .07, .905), (x, y, .4525), white)
merge("island", n)
n = mark()                                                  # küçük yemek masası: 0.75 m
cyl(.36, .03, (1.35, .0, .72), oak, seg=40, bevel=.008); cyl(.035, .7, (1.35, 0, .02), white); cyl(.2, .025, (1.35, 0, 0), white, seg=32, bevel=.008)
merge("dining_table", n)
n = mark(); sx, sy = -.35, -.55                             # tabure
cyl(.17, .035, (sx, sy, .63), oak, seg=32, bevel=.01)
for a in range(4):
    c, s = math.cos(a * PI / 2 + PI / 4), math.sin(a * PI / 2 + PI / 4); tube([(sx + c * .2, sy + s * .2, 0), (sx + c * .11, sy + s * .11, .635)], .014, white)
tube(arc((sx, sy, .25), .17, 0, 345, 24, "xy"), .008, brass, seg=6, closed=True)
merge("stool", n)
slot("stove-top", (-.75, 1.68, .905), ["cookware"])
slot("counter-center", (.05, 1.68, .9), ["appliance"])
slot("counter-right", (.75, 1.68, .9), ["utensil", "prep"])
slot("counter-left", (-1.5, 1.62, .9), ["gadget", "produce", "appliance"])
slot("island-top", (-.35, .15, .95), ["prep", "produce", "gadget"])
slot("wall-shelf", (.5, 1.89, 1.6), ["storage", "book"])
slot("wall-hooks", (-.55, 1.89, 1.6), ["utensil"])
slot("floor-right", (1.55, 1.62, 0), ["furniture"])
slot("dining-table", (1.35, 0, .75), ["tableware"])
slot("window-sill", (-1.45, 1.85, 1.135), ["herb"])
slot("ceiling", (-.35, 0, 2.66), ["lighting"])
marker("seat", (sx, sy, .67)); marker("camera1p", (sx, sy, 1.42))
export_area("kitchen")
