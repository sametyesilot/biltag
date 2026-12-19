import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *

reset()
floor = mat("rubber", rough=.85, tex=np.clip(tex_grid("#3a3f46", "#343940", "#24272c", 4) + (np.random.default_rng(3).random((1024, 1024, 1)) > .985) * .22, 0, 1), scale=2); wall = mat("wall", rough=.92, tex=tex_plaster("#e4e6e6"), scale=2); accent = mat("accent", rough=.92, tex=tex_plaster("#2c3f5c", 8), scale=2)
lime = mat("lime", "#c6e03a", .5); steel = mat("steel", "#2a2e34", .45, .6); oak = mat("oak", rough=.5, tex=tex_wood("#a87848", "#dcb483", 21), scale=.9); pad = mat("pad", "#c8452f", .55)
shell(floor, accent, wall)
box((4, .014, .1), (0, 1.993, 2.45), lime, bevel=0); box((.014, 4, .1), (-1.993, 0, 2.45), lime, bevel=0)
for y in (0, .95):
    box((4, .1, .14), (0, y, 2.73), steel)
box((.12, .12, .02), (-.55, .95, 2.65), steel)
n = mark()                                                  # duvar rafları ve dolap bankı
box((.95, .26, .04), (1.35, 1.86, 1.48), oak); box((.26, .95, .04), (-1.86, -.95, 1.08), oak)
for x in (1.0, 1.7):
    box((.03, .2, .1), (x, 1.89, 1.41), steel)
for y in (-1.3, -.6):
    box((.2, .03, .1), (-1.89, y, 1.01), steel)
box((.42, .8, .04), (-1.77, .0, .43), oak, bevel=.008)
for y in (-.38, 0, .38):
    box((.4, .03, .41), (-1.77, y, .205), steel)
box((.02, .78, .4), (-1.97, 0, .2), steel, bevel=0)
merge("shelves", n)
n = mark(); sx, sy = 0, -.95                                # oturma kutusu
box((.5, .42, .4), (sx, sy, .2), oak, bevel=.01); box((.5, .42, .06), (sx, sy, .43), pad, bevel=.02, seg=3)
merge("plyo_box", n)
slot("treadmill-spot", (-1.35, 1.17, 0), ["cardio"])
slot("rack-floor", (1.2, 1.6, 0), ["weights"])
slot("floor-mat", (0, -.15, 0), ["mat"])
slot("bench-spot", (1.28, .2, 0), ["bench"], yaw=-PI / 2)
slot("wall-mirror", (.0, 2.0, 1.35), ["wall-decor"])
slot("wall-side", (-1.985, .1, 1.75), ["wall-decor"], yaw=PI / 2)
slot("shelf-right", (1.35, 1.85, 1.5), ["accessory"])
slot("floor-left", (-1.45, -1.48, 0), ["weights", "accessory"], yaw=PI / 2)
slot("ceiling-hook", (-.55, .95, 2.64), ["hanging"])
slot("locker-wall", (-1.77, 0, .45), ["storage", "accessory"], yaw=PI / 2)
slot("recovery-corner", (1.45, -1.2, 0), ["recovery"], yaw=-PI / 2)
slot("window-ledge", (-1.85, -.95, 1.1), ["accessory"], yaw=PI / 2)
marker("seat", (sx, sy, .48)); marker("camera1p", (sx, sy + .02, 1.2))
export_area("gym")
