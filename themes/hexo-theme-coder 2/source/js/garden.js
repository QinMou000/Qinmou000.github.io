// 页边花园：点击左下角按钮，florilegium 预生成的一串生长帧在左侧留白里逐帧长出来。
//
// 帧图按需加载：页面打开时一张都不请求，点击之后才开始取（整套约 1.8 MB）。
// 动画在点击瞬间就开始，尚未到达的帧会保留上一帧，所以不会停下来等网络。
// 按钮是一次性的：点过之后退场，花园留在页面上。
(function () {
    'use strict';

    var root = document.getElementById('post-garden');
    var button = document.getElementById('garden-button');

    if (!root || !button) return;

    // 整座花园长完的时间；帧数写在模板上，长一点更从容。
    var DURATION = 4000;
    // 新一帧淡入的时间，必须和样式里的 transition 一致。
    // 取帧间隔的 2/3（4s / 24 帧 ≈ 167ms），剩下的时间是完全清晰的停留，
    // 这样帧率不变、只是整体变慢，观感和原来一致。
    var FADE = 110;
    var total = Number(root.getAttribute('data-frames')) || 24;
    var sources = {
        dark: root.getAttribute('data-dark'),
        light: root.getAttribute('data-light')
    };

    var frames = [];
    var visible = [];
    var playing = false;

    var reduceMotion = window.matchMedia
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 花园从导航分隔线下方开始：上边界取这条线的实际位置，不写死数值。
    function place() {
        var divider = document.querySelector('.nav-divider');

        if (!divider) return;

        var box = divider.getBoundingClientRect();
        var top = Math.max(0, box.bottom + window.pageYOffset);
        root.style.top = Math.round(top) + 'px';
    }

    place();
    window.addEventListener('resize', place);

    // 主题切换类挂在 body#bodyx 上，和样式里的 .bg_while 保持一致。
    function currentBase() {
        var body = document.getElementById('bodyx');
        var light = body && body.classList.contains('bg_while');
        return light ? sources.light : sources.dark;
    }

    function pad(k) {
        return k < 10 ? '0' + k : String(k);
    }

    // 帧图属于哪套配色；两次播放之间切换过主题时整组重建。
    function ensureFrames() {
        var base = currentBase();

        if (frames.length && frames[0].getAttribute('data-base') === base) return;

        frames.forEach(function (frame) { frame.remove(); });
        frames = [];
        visible = [];

        for (var k = 1; k <= total; k++) {
            var img = document.createElement('img');
            img.alt = '';
            img.decoding = 'async';
            img.setAttribute('data-base', base);
            img.src = base + pad(k) + '.webp';
            root.appendChild(img);
            frames.push(img);
        }
    }

    // 新帧叠在旧帧上淡入，旧帧保持不透明直到淡入结束。
    // 两层同时半透明会把重叠的部分（已经长出来的那些）复合得淡一次，
    // 每换一帧就闪一下；保持旧帧不透明，重叠区域的颜色就不会变。
    function show(k) {
        var now = window.performance.now();
        prune(now);

        var frame = frames[k - 1];

        if (!frame || !frame.complete) return;
        if (visible.length && visible[visible.length - 1].img === frame) return;

        frame.classList.add('is-on');
        visible.push({ img: frame, at: now });
    }

    // 只撤掉已经淡入完成的旧帧，并且永远留一层在下面，画面不会闪空。
    // 判断的是最上面那帧是否已经淡完：只有它不透明了，下面的旧帧才可以撤。
    function prune(now) {
        while (visible.length > 1 && now - visible[visible.length - 1].at >= FADE) {
            visible.shift().img.classList.remove('is-on');
        }
    }

    // 播完之后补上最后几帧：网络慢时最后一帧可能还在路上。
    function settle() {
        if (frames[total - 1] && frames[total - 1].complete) {
            show(total);
            // 动画停了就没有 rAF 帮忙收尾，压着的旧帧在这里撤掉。
            window.setTimeout(function () { prune(window.performance.now()); }, FADE + 60);
            return;
        }

        window.setTimeout(settle, 200);
    }

    function play() {
        if (playing) return;
        playing = true;

        var started = window.performance.now();

        function step(now) {
            var progress = Math.min(1, (now - started) / DURATION);
            show(Math.max(1, Math.ceil(progress * total)));

            if (progress < 1) {
                window.requestAnimationFrame(step);
                return;
            }

            playing = false;
            settle();
        }

        window.requestAnimationFrame(step);
    }

    // 按钮点过一次就退场，花园接管这块留白。
    function dismiss() {
        button.disabled = true;
        button.classList.add('is-gone');
        window.setTimeout(function () { button.hidden = true; }, 320);
    }

    // 悬停或聚焦就开始下载帧图：桌面端要点按钮必先经过 hover，
    // 点击时帧基本已经到位，慢网下也不至于边播边等。
    // 不碰按钮的读者一个字节都不会多下。
    var prefetching = false;
    function prefetch() {
        if (prefetching) return;

        prefetching = true;
        ensureFrames();
    }

    button.addEventListener('pointerenter', prefetch);
    button.addEventListener('focus', prefetch);
    button.addEventListener('touchstart', prefetch, { passive: true });

    button.addEventListener('click', function () {
        if (playing || button.disabled) return;

        ensureFrames();
        dismiss();

        // 减少动态效果时直接给出完成的那一页，不播过程。
        if (reduceMotion) {
            settle();
        } else {
            play();
        }
    });
})();
