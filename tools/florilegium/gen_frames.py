"""Render frames of florilegium's growth animation as SVG.

florilegium's Lua modules expect the few LuaTeX globals that
florilegium-svg.lua publishes while it draws, so the first page() call both
loads the module and hands us a handle to it; from then on a frame can be set
before each draw.

Run through build_garden.py, which also rasterizes the frames.
"""

import os
import sys
import traceback

import lupa

HERE = os.path.dirname(os.path.abspath(__file__))
PKG = os.environ.get("FLORILEGIUM_PKG", os.path.join(HERE, "pkg", "florilegium"))


def main():
    frames = int(sys.argv[1])
    outdir = sys.argv[2]
    extra = sys.argv[3:]

    pkg = os.path.abspath(PKG).replace("\\", "/")
    script = pkg + "/florilegium-svg.lua"

    lua = lupa.LuaRuntime()
    lua.execute('package.path = "%s/?.lua;" .. package.path' % pkg)
    svg = lua.execute(open(script, encoding="utf-8").read())

    os.makedirs(outdir, exist_ok=True)

    def render(path):
        argv = extra + ["-o", path]
        table = {0: "driver.lua"}
        for index, value in enumerate(argv, 1):
            table[index] = value
        lua.globals().arg = lua.table_from(table)
        return svg.main(lua.globals().arg)

    try:
        warm = os.path.join(outdir, "_warm.svg").replace("\\", "/")
        render(warm)
        os.remove(warm)
        florilegium = lua.execute("return package.loaded['florilegium']")

        for k in range(1, frames + 1):
            florilegium.frame(k, frames)
            result = render(os.path.join(outdir, "frame-%02d.svg" % k).replace("\\", "/"))
            if result != 0:
                return result
    except Exception:
        traceback.print_exc()
        return 3

    return 0


if __name__ == "__main__":
    sys.exit(main())
