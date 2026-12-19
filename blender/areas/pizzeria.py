import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *

reset()
floor = mat("floor_tiles", rough=.35, tex=tex_grid("#b9583a", "#ead9bd", "#8b7a66", 2), scale=.8, bump=1.5)
plaster = mat("warm_plaster", rough=.93, tex=tex_plaster("#ecd9b4", 3, .1), scale=2)
brick = mat("brick", rough=.9, tex=tex_brick("#8f412d", "#b9623f", "#cdbba2"), scale=.8, bump=3)
green = mat("green_wood", "#2f5a41", .5)
walnut = mat("walnut", rough=.42, tex=tex_wood("#4a2b18", "#8a5a36", 31), scale=.8)
iron = mat("cast_iron", "#1d1d1f", .55, .85)
view = mat("window_view", tex=tex_sky("#27306b", "#f08a4b", "#3a3350", 9), emit=1.0, rough=1)

W = (.1, 1.75, 1.0, 2.1)
shell(floor, plaster, plaster, hole=W)
window(*W, green, view, bars=2)
# tuğla lambri + ahşap bordür
box((4, .05, .85), (0, 1.975, .425), brick, bevel=0); box((.05, 4, .85), (-1.975, 0, .425), brick, bevel=0)
box((4, .075, .04), (0, 1.965, .87), green); box((.075, 4, .04), (-1.965, 0, .87), green)
for y in (-1.4, 0, 1.4):                                  # tavan kirişleri
    box((4, .12, .14), (0, y, 2.73), walnut)

# müşteri masası: üst yüzey 0.75 m
n = mark()
box((1.3, .9, .035), (0, 0, .7325), walnut, bevel=.008)
for x in (-.36, .36):
    cyl(.032, .68, (x, 0, .035), iron); cyl(.09, .03, (x, 0, .685), iron)
    box((.06, .6, .03), (x, 0, .02), iron, bevel=.01); box((.3, .06, .03), (x, 0, .02), iron, bevel=.01)
merge("table", n)


def chair(cy, d):
    """d: arkalığın yönü (-1 öne bakan oyuncu, +1 karşı sandalye)."""
    box((.42, .42, .035), (0, cy, .45), walnut, bevel=.014, seg=3)
    for sx in (-1, 1):
        box((.035, .035, .44), (sx * .18, cy - d * .18, .22), green)
        box((.035, .035, .92), (sx * .18, cy + d * .19, .46), green)
        box((.022, .34, .022), (sx * .18, cy, .2), green)
    for z in (.62, .74, .86):
        box((.35, .02, .07), (0, cy + d * .19, z), walnut, bevel=.008)


n = mark(); chair(-.78, -1); merge("chair_player", n)
n = mark(); chair(.78, 1); merge("chair_guest", n)

# kimlikler content/areas/pizzeria.json ile aynı; wall-side ve floor-right ek
slot("table-cloth", (0, 0, .75), ["table-linen"])
slot("table-center", (0, .17, .755), ["food"])
slot("table-left", (-.46, .14, .755), ["condiment", "menu"])
slot("table-right", (.43, .14, .755), ["food", "menu"])
slot("seat-front", (0, -.78, 0), ["seat"], yaw=PI, replaces="chair_player")
slot("seat-side", (0, .82, 0), ["seat"], replaces="chair_guest")
slot("wall-back", (-.6, 2.0, 1.8), ["wall-decor"])
slot("ceiling", (0, 0, 2.66), ["lighting"])
slot("floor-left", (-1.44, 1.52, 0), ["gadget", "furniture"])
slot("table-edge-left", (-.14, -.29, .755), ["tableware", "condiment"])
slot("table-edge-right", (.2, -.29, .755), ["drink", "tableware"])
slot("window-sill", (.9, 1.85, .985), ["window-decor"])
slot("wall-side", (-2.0, -.1, 1.65), ["wall-decor"], yaw=PI / 2)
slot("floor-right", (1.45, 1.4, 0), ["plant", "furniture"])
marker("seat", (0, -.78, .47)); marker("camera1p", (0, -.75, 1.2))
export_area("pizzeria")
