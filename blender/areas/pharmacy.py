import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *

reset()
floor = mat("floor", rough=.25, tex=tex_grid("#f2f4f2", "#dfe9e6", "#c5d0cc", 4), scale=1.6, bump=1); wall = mat("wall", rough=.92, tex=tex_plaster("#eef4f0"), scale=2); mint = mat("mint", rough=.92, tex=tex_plaster("#8fc4b2", 8), scale=2)
white = mat("white", "#f6f8f7", .35); green = mat("pharma_green", "#2f9a6a", .45); oak = mat("oak", rough=.5, tex=tex_wood("#b98a58", "#e6c79a", 51), scale=.9); steel = mat("steel", "#aab2b6", .3, .9)
shell(floor, mint, wall, white); box((4, .12, .14), (0, 0, 2.73), white)
n = mark()                                                  # banko: üst yüzey 0.90 m
box((1.9, .5, .85), (.1, .65, .425), white, bevel=.01); box((2.0, .6, .05), (.1, .62, .875), oak, bevel=.01); box((1.9, .012, .1), (.1, .394, .75), green, bevel=0); box((1.9, .03, .07), (.1, .39, .035), steel)
for i in range(16):
    box((.05, .02, .5), (-.75 + i * .1133, .392, .4), oak, bevel=.005)
merge("counter", n)
n = mark()                                                  # duvar rafı (1.00) ve vitrin kaidesi (0.45)
box((.3, .8, .03), (-1.85, -.55, .985), oak)
for y in (-.85, -.25):
    box((.22, .02, .1), (-1.88, y, .92), steel)
box((.6, .7, .42), (-1.65, -1.5, .21), white, bevel=.01); box((.64, .74, .03), (-1.65, -1.5, .435), oak); box((.012, .66, .08), (-1.345, -1.5, .3), green, bevel=0)
merge("displays", n)
n = mark(); cy = -.35
box((.44, .42, .05), (0, cy, .45), green, bevel=.02, seg=3); box((.42, .04, .3), (0, cy - .21, .76), green, bevel=.016, seg=3)
for sx in (-1, 1):
    tube([(sx * .19, cy + .19, 0), (sx * .18, cy + .16, .43)], .013, steel); tube([(sx * .19, cy - .22, 0), (sx * .18, cy - .18, .43), (sx * .18, cy - .235, .88)], .013, steel)
merge("chair_default", n)
slot("counter-left", (-.45, .62, .9), ["supplies", "medicine", "vitamins"])
slot("counter-right", (.65, .62, .9), ["equipment", "supplies"])
slot("shelf-wall", (-.2, 1.78, 0), ["shelf"])
slot("wall-sign", (1.3, 2.0, 1.75), ["wall-decor"])
slot("wall-side", (-2.0, -.55, 1.85), ["wall-decor"], yaw=PI / 2)
slot("bed-spot", (-1.6, .95, 0), ["bed"], yaw=PI / 2)
slot("seat-spot", (1.55, -.75, 0), ["seat"], yaw=-PI / 2)
slot("floor-center", (0, cy, 0), ["seat"], yaw=PI, replaces="chair_default")
slot("ceiling-light", (0, 0, 2.66), ["lighting"])
slot("window-display", (-1.85, -.55, 1.0), ["vitamins", "supplies"], yaw=PI / 2)
slot("display-floor", (-1.65, -1.5, .45), ["display"], yaw=PI / 2)
marker("seat", (0, cy, .48)); marker("camera1p", (0, cy + .03, 1.25))
export_area("pharmacy")
