import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *

reset()
floor = mat("floor", rough=.5, tex=tex_grid("#d8d2c2", "#cdc6b3", "#b5ae9c", 4), scale=1.6, bump=1)
wall = mat("wall", rough=.92, tex=tex_plaster("#f1ead8"), scale=2); low = mat("dado", rough=.7, tex=tex_plaster("#7fa3b5", 8), scale=2)
white = mat("white_paint", "#f1eee6", .5); oak = mat("oak", rough=.5, tex=tex_wood("#a87848", "#dcb483", 21), scale=.9); steel = mat("steel", "#8f959c", .4, .8); blue = mat("chair_blue", "#3f6f9f", .5)
view = mat("window_view", tex=tex_sky("#6fb6ea", "#e8f4fa", "#8fae8a", 23), emit=1.1, rough=1)
W = (1.0, 1.8, 1.0, 2.15)
shell(floor, wall, wall, hole=W); window(*W, white, view); box((4, .12, .14), (0, 0, 2.73), white)
box((4, .014, .85), (0, 1.993, .425), low, bevel=0); box((.014, 4, .85), (-1.993, 0, .425), low, bevel=0); box((4, .03, .05), (0, 1.985, .87), oak); box((.03, 4, .05), (-1.985, 0, .87), oak)
n = mark()                                                  # alçak kitaplık: üst yüzey 0.80 m
for x in (-1.93, -1.5, -1.07):
    box((.03, .34, .78), (x, 1.78, .39), oak)
for z in (.05, .4):
    box((.86, .33, .025), (-1.5, 1.78, z), oak)
box((.92, .36, .03), (-1.5, 1.78, .785), oak); box((.86, .01, .76), (-1.5, 1.945, .39), oak, bevel=0)
merge("low_shelf", n)
n = mark()                                                  # sade sıra: üst yüzey 0.75 m
box((.95, .5, .03), (0, 0, .735), oak, bevel=.008)
for x in (-.42, .42):
    for y in (-.2, .2):
        box((.03, .03, .72), (x, y, .36), steel)
    box((.03, .4, .03), (x, 0, .1), steel)
box((.8, .4, .02), (0, .02, .6), steel)
merge("desk_default", n)
n = mark(); cy = -.55
box((.4, .38, .02), (0, cy, .45), blue, bevel=.009, seg=3); box((.38, .02, .2), (0, cy - .19, .76), blue, bevel=.009, seg=3)
for sx in (-1, 1):
    tube([(sx * .18, cy + .18, 0), (sx * .17, cy + .16, .44)], .011, steel); tube([(sx * .18, cy - .2, 0), (sx * .17, cy - .16, .44), (sx * .16, cy - .205, .84)], .011, steel)
merge("chair_default", n)
slot("student-desk", (0, 0, 0), ["desk"], replaces="desk_default")
slot("desk-top", (-.22, .06, .755), ["stationery", "teaching"])
slot("chair", (0, cy, 0), ["seat"], yaw=PI, replaces="chair_default")
slot("board-wall", (-.05, 2.0, 1.62), ["board"])
slot("wall-back-left", (-1.52, 2.0, 1.75), ["wall-decor"])
slot("wall-side", (-2.0, -.25, 1.65), ["wall-decor"], yaw=PI / 2)
slot("wall-right", (-2.0, -1.3, 1.65), ["wall-decor"], yaw=PI / 2)
slot("ceiling-mount", (0, 0, 2.66), ["gadget"])
slot("floor-right", (1.6, .7, 0), ["furniture", "bag"], yaw=-PI / 2)
slot("floor-left", (-1.65, .55, 0), ["bag", "furniture"], yaw=PI / 2)
slot("window-sill", (1.4, 1.79, .985), ["plant"])
slot("bookshelf-corner", (-1.5, 1.77, .8), ["book", "sports"])
marker("seat", (0, cy, .47)); marker("camera1p", (0, cy + .02, 1.18))
export_area("school")
