import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *

reset()
pave = mat("paving", rough=.85, tex=tex_grid("#b9b4a8", "#aaa598", "#8b877c", 4), scale=1.6, bump=2); road = mat("asphalt", rough=.95, tex=tex_plaster("#3c3f45", 5, .25), scale=1.2)
brick = mat("brick", rough=.9, tex=tex_brick("#7d4636", "#a5654c", "#c4b5a2"), scale=.9, bump=3); kerb = mat("kerb", "#d5d1c6", .8); line = mat("road_line", "#f0ead2", .8)
steel = mat("steel", "#5a636d", .4, .8); wood = mat("slats", rough=.6, tex=tex_wood("#8a5a32", "#c08e5a", 71), scale=.6); glass = mat("shelter_glass", "#cfe6ea", .05, alpha=.18); green = mat("trim", "#2f6f66", .45)
city = mat("city", tex=tex_sky("#6fb4ea", "#ffe9c8", "#93a3b4", 31, 1024), emit=.95, rough=1)
box((4, 2.72, .1), (0, -.64, -.05), pave, bevel=0); box((4, 1.28, .1), (0, 1.36, -.13), road, bevel=0); box((4, .1, .12), (0, .72, -.055), kerb, bevel=.01)
for i in range(4):
    box((.5, .07, .002), (-1.5 + i, 1.9, -.079), line, bevel=0)
box((4, .1, 2.98), (0, 2.05, 1.31), mat("backdrop", "#93a3b4", 1), bevel=0); panel(4, 2.88, (0, 1.995, 1.36), city)
box((.1, 4.1, 2.98), (-2.05, .05, 1.31), brick, bevel=0); box((.03, 4, .06), (-1.985, 0, .03), kerb)
n = mark()                                                  # durak: direkler, tente, arka cam
for x in (-1.1, 1.1):
    box((.06, .06, 2.3), (x, -.75, 1.15), steel); box((.06, 1.15, .05), (x, -.3, 2.28), steel)
box((2.34, 1.3, .04), (0, -.27, 2.33), mat("roof_glass", "#8fc0b8", .1, alpha=.35), bevel=.005); box((2.36, .04, .12), (0, .38, 2.33), green); box((2.36, .04, .12), (0, -.92, 2.33), green)
box((2.14, .012, 1.45), (0, -.75, 1.12), glass, bevel=0); box((2.14, .03, .03), (0, -.75, .38), steel); box((2.14, .03, .03), (0, -.75, 1.86), steel)
merge("shelter_default", n)
n = mark()                                                  # köprü direk: afiş/fener asma noktası
for x in (-1.93, 1.93):
    cyl(.035, 2.72, (x, .55, 0), steel, seg=16); cyl(.07, .05, (x, .55, 0), steel, seg=16)
tube([(-1.93, .55, 2.68), (1.93, .55, 2.68)], .025, steel)
merge("gantry", n)
n = mark()
for y in (-.1, -.2, -.3, -.4):
    box((1.2, .08, .025), (0, y - .08, .44), wood, bevel=.006)
for x in (-.48, .48):
    box((.05, .36, .04), (x, -.33, .41), steel); box((.05, .05, .4), (x, -.33, .2), steel); box((.07, .3, .02), (x, -.33, .01), steel)
merge("bench_default", n)
slot("sign-pole", (-1.0, .48, 0), ["signage"])
slot("shelter-back", (0, -.27, 0), ["structure"], replaces="shelter_default")
slot("bench-spot", (0, -.33, 0), ["seating"], yaw=PI, replaces="bench_default")
slot("machine-spot", (-1.72, -.24, 0), ["machine"], yaw=PI / 2)
slot("wall-board", (-2.0, -1.0, 1.6), ["wall-decor"], yaw=PI / 2)
slot("lamp-post", (-1.60, .58, 0), ["lighting", "utility"], yaw=PI / 2)
slot("curb-left", (-1.0, 1.3, -.08), ["vehicle"])
slot("curb-right", (1.0, 1.3, -.08), ["vehicle"])
slot("planter-spot", (-1.6, -1.45, 0), ["greenery"], yaw=PI / 2)
slot("kiosk-spot", (1.55, -.15, 0), ["kiosk"], yaw=-PI / 2)
slot("overhead", (0, .55, 2.655), ["banner"])
marker("seat", (0, -.33, .46)); marker("camera1p", (0, -.3, 1.2))
export_area("transit")
