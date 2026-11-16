"""Build the page-margin garden frames that the blog serves.

For every year (one seed = one garden) and every ink (dark = moon-white for the
black theme, light = Delft blue for the paper theme) this draws florilegium's
own growth animation, rasterizes each frame and writes WebP into the theme's
source folder.

Prerequisites, see README.md beside this file:
  pip install lupa pillow
  npm install @resvg/resvg-js        (in the folder that holds render.js)
  florilegium released package unzipped into pkg/florilegium
"""

import os
import subprocess
import sys

from PIL import Image

# One seed per year: the same year grows the same species across its posts.
YEARS = [2024, 2025, 2026]
INKS = {
    "dark": ["--ink", "9DB4D6", "--intensity", "0.9"],
    "light": [],
}
FRAMES = 24
WIDTH = 540
QUALITY = 88

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
THEME_IMG = os.path.join(ROOT, "themes", "hexo-theme-coder 2", "source", "img", "garden")
WORK = os.path.join(ROOT, "build", "garden")

# A 90x300 mm strip: the garden grows in the left margin, the text column is a
# sliver only so the layout has something to fill around.
FRAME_ARGS = [
    "--paper", "90x300",
    "--left", "68mm", "--right", "0mm",
    "--top", "20mm", "--bottom", "20mm",
    "--textend", "40mm", "--nohead",
    "--density", "0.6",
]


def run(cmd):
    result = subprocess.run(cmd, capture_output=True, text=True)

    if result.returncode != 0:
        print("FAILED:", " ".join(cmd))
        print(result.stdout[-2000:])
        print(result.stderr[-2000:])
        sys.exit(result.returncode)


def main():
    total = 0

    for year in YEARS:
        for ink, extra in INKS.items():
            work = os.path.join(WORK, "%s-%d" % (ink, year))
            svg_dir = os.path.join(work, "svg")
            os.makedirs(svg_dir, exist_ok=True)
            dest = os.path.join(THEME_IMG, ink, str(year))
            os.makedirs(dest, exist_ok=True)

            run([sys.executable, os.path.join(HERE, "gen_frames.py"), str(FRAMES), svg_dir,
                 "--seed", str(year)] + FRAME_ARGS + extra)

            for k in range(1, FRAMES + 1):
                source = os.path.join(svg_dir, "frame-%02d.svg" % k)
                png = os.path.join(work, "frame-%02d.png" % k)
                run(["node", os.path.join(HERE, "render.js"), source, png, str(WIDTH), "none"])
                frame = Image.open(png).convert("RGBA")
                out = os.path.join(dest, "%02d.webp" % k)
                frame.save(out, "WEBP", quality=QUALITY, method=4)
                total += os.path.getsize(out)

            print("%s/%d done" % (ink, year), flush=True)

    print("total", round(total / 1024 / 1024, 2), "MB")


if __name__ == "__main__":
    main()
