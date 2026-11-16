# 页边花园的帧图

文章页左侧留白里的植物不是图片素材，而是 [florilegium](https://github.com/kevinraymond/florilegium)
按种子现场算出来的曲线，由 Lua 直接写成 SVG。仓库里把它预渲染成 24 帧 WebP：
构建（`npm run build`）只拷贝文件，不需要 Lua，也不会在 CI 里现算。

- 一个年份 = 一个种子 = 一座花园：同一年写的文章共享一批物种，跨年整批换掉。
- 两套配色：`dark` 是黑底用的月白，`light` 是纸面用的德尔夫特蓝。
- 落在 `themes/hexo-theme-coder 2/source/img/garden/{dark,light}/<年>/01..24.webp`，
  页面打开时一张都不请求，点左下角按钮才开始下载。

## 重新出图

```sh
# 1. florilegium 的发布包解到这里（含 florilegium-svg.lua 和它的同目录模块）
curl -L -o /tmp/florilegium.zip \
  https://github.com/kevinraymond/florilegium/releases/latest/download/florilegium.zip
unzip -o /tmp/florilegium.zip -d tools/florilegium/pkg     # -> tools/florilegium/pkg/florilegium/*.lua

# 2. 依赖：Lua 解释器用 lupa 代跑，栅格化用 resvg
pip install lupa pillow
npm install @resvg/resvg-js          # 在 tools/florilegium/ 里执行

# 3. 出图（覆盖 source/img/garden 下对应的年份目录）
python tools/florilegium/build_garden.py
```

单帧调试：

```sh
python tools/florilegium/gen_frames.py 1 /tmp/one --seed 2026 \
  --paper 90x300 --left 68mm --right 0mm --top 20mm --bottom 20mm \
  --textend 40mm --nohead --density 0.6 --ink 9DB4D6 --intensity 0.9
```

## 几个固定下来的参数

| 参数 | 值 | 为什么 |
|---|---|---|
| `--paper` | `90x300` | 和页边留白的比例一致（竖条） |
| `--left` / `--right` | `68mm` / `0mm` | 花园只长在左边那一条，右边是给文字留的假栏位 |
| `--top` / `--bottom` | `20mm` | 顶部留白，保证画面顶端不会顶到导航分隔线 |
| `--density` | `0.6` | 默认的 1 太满，网页上会糊成一片 |
| `--ink` | 深色 `9DB4D6` / 浅色默认 `2456C4` | 黑底要月白，白底要德尔夫特蓝 |

## 已知的坑

- `--theme shells` 和哥特窗花格属于尚未发布的 2.1.0，2.0.1 的发布包里没有。
- 帧图是逐帧的完整画面，第 24 帧约 130 KB，整套 24 帧约 1.8 MB；这是
  点击后才加载的代价，换掉它就得在浏览器里跑 Lua（一次几秒），不值得。
- `florilegium.lua` 需要 LuaTeX 的 `tex`/`node` 全局变量，只在
  `florilegium-svg.lua` 绘制期间存在，所以 `gen_frames.py` 先画一张预热页拿到模块句柄。
- 同样的参数同样的种子，输出是逐字节可复现的；改参数就得全部重出。
