import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *

reset()
floor = mat("floor", rough=.45, tex=tex_wood("#6b4a30", "#a77b50", 81, planks=8), scale=1.1, bump=2)
wall = mat("wall", rough=.92, tex=tex_plaster("#e9d5bd"), scale=2); accent = mat("accent", rough=.92, tex=tex_plaster("#a5553c", 8), scale=2)
walnut = mat("walnut", rough=.42, tex=tex_wood("#4a2b18", "#8a5a36", 31), scale=.8); slat = mat("slat", rough=.5, tex=tex_wood("#8a5a32", "#c08e5a", 71), scale=.6)
black = mat("black_frame", "#1d1d1f", .5, .5); marble = mat("marble", rough=.2, tex=tex_plaster("#ece8e0", 13, .14), scale=.9)
view = mat("window_view", tex=tex_sky("#8ab8dc", "#ffd9a8", "#a08a7c", 18), emit=1.05, rough=1)
W = (-1.75, -.45, 1.0, 2.15)
shell(floor, accent, wall, walnut, hole=W); window(*W, black, view, bars=2); box((4, .12, .14), (0, 0, 2.73), walnut)
n = mark()                                                  # tezgâh: üst yüzey 1.00 m
box((1.85, .5, .95), (1.0, 1.6, .475), walnut, bevel=0); box((1.95, .6, .05), (1.0, 1.58, .975), marble, bevel=.008)
for i in range(22):
    box((.05, .025, .86), (.12 + i * .0838, 1.34, .47), slat, bevel=.006)
box((1.85, .03, .08), (1.0, 1.33, .04), black)
merge("bar_counter", n)
n = mark()                                                  # masa: üst yüzey 0.75 m
box((1.25, .75, .03), (0, 0, .735), marble, bevel=.01, seg=3)
for x in (-.38, .38):
    cyl(.028, .7, (x, 0, .02), black); box((.05, .5, .025), (x, 0, .0125), black, bevel=.008); box((.05, .4, .02), (x, 0, .71), black)
merge("table", n)
def chair(cy, d):
    cyl(.2, .03, (0, cy, .44), slat, seg=32, bevel=.01)
    for sx in (-1, 1):
        tube([(sx * .19, cy - d * .17, 0), (sx * .13, cy - d * .12, .44)], .012, black); tube([(sx * .19, cy + d * .19, 0), (sx * .16, cy + d * .15, .44), (sx * .17, cy + d * .22, .84)], .012, black)
    box((.36, .022, .13), (0, cy + d * .217, .79), slat, rot=(-d * .15, 0, 0), bevel=.01)
n = mark(); chair(-.72, -1); merge("chair_player", n)
n = mark(); chair(.72, 1); merge("chair_guest", n)
slot("table-center", (0, -.12, .75), ["tableware"])
slot("table-left", (-.4, .05, .75), ["food", "tableware"])
slot("table-right", (.42, .08, .75), ["menu", "plant"])
slot("counter-back", (.5, 1.58, 1.0), ["appliance"])
slot("counter-side", (1.4, 1.58, 1.0), ["counter-item", "appliance"])
slot("seat-front", (0, -.72, 0), ["seat"], yaw=PI, replaces="chair_player")
slot("wall-back", (1.0, 2.0, 1.95), ["wall-decor"])
slot("ceiling", (0, 0, 2.66), ["lighting"])
slot("floor-left", (-1.55, 1.1, 0), ["gadget", "plant"], yaw=PI / 2)
slot("floor-right", (1.45, .1, 0), ["seat", "plant"], yaw=-PI / 2)
slot("window-sill", (-1.1, 1.85, .985), ["window-decor", "plant"])
slot("floor-center", (0, 0, 0), ["rug"])
marker("seat", (0, -.72, .47)); marker("camera1p", (0, -.7, 1.2))
export_area("cafe")
