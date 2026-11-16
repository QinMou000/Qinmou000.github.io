// 页边花园的模板数据：用哪一年的花园、多少帧、两套配色分别放在哪里。
// 帧图是构建时预生成的 WebP（themes/hexo-theme-coder 2/source/img/garden），
// 这里只算路径，不读取文件内容，也不在生成阶段做任何渲染。
//
// 一个年份就是 florilegium 的一个种子：同一年写的文章共享同一批物种，
// 跨年整批换掉，像翻过一册年鉴。

var fs = require('fs');
var path = require('path');

var DEFAULT_FRAMES = 24;
var DEFAULT_YEARS = [2024, 2025, 2026];
var INKS = ['dark', 'light'];

function yearOf(page) {
  var date = page && page.date;

  if (date && typeof date.year === 'function') {
    return date.year();
  }

  if (date) {
    return new Date(date).getFullYear();
  }

  return new Date().getFullYear();
}

// 没有对应年份的资源时，取不超过它的最近一年；全都更晚则取最早的一年。
function nearestYear(year, years) {
  var pick = years[0];

  years.forEach(function (candidate) {
    if (candidate <= year) {
      pick = candidate;
    }
  });

  return pick;
}

// 两套配色都齐了才算这一年的花园可用，避免模板里出现半套资源。
function availableYears(baseDir, years) {
  return years.filter(function (year) {
    return INKS.every(function (ink) {
      return fs.existsSync(path.join(baseDir, ink, String(year)));
    });
  });
}

hexo.extend.helper.register('gardenFor', function (page) {
  var config = (hexo.theme.config && hexo.theme.config.garden) || {};

  if (config.enable === false) {
    return null;
  }

  var requested = Array.isArray(config.years) && config.years.length
    ? config.years
    : DEFAULT_YEARS;
  var years = requested
    .map(Number)
    .filter(function (year) { return year > 0; })
    .sort(function (a, b) { return a - b; });

  if (!years.length) {
    return null;
  }

  var baseDir = path.join(hexo.theme_dir, 'source', 'img', 'garden');
  var usable = availableYears(baseDir, years);

  if (!usable.length) {
    return null;
  }

  var year = nearestYear(yearOf(page), usable);
  var frames = Number(config.frames) > 0 ? Number(config.frames) : DEFAULT_FRAMES;

  return {
    year: year,
    frames: frames,
    dark: '/img/garden/dark/' + year + '/',
    light: '/img/garden/light/' + year + '/'
  };
});
