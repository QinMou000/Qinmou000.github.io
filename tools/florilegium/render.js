// Rasterize one SVG at a given width. A transparent background is kept unless a
// colour is passed, which is what the garden frames want.
const fs = require('fs');
const { Resvg } = require('@resvg/resvg-js');

const [, , input, output, widthArg, bgArg] = process.argv;
const width = Number(widthArg || 1200);
const svg = fs.readFileSync(input, 'utf8');
const options = { fitTo: { mode: 'width', value: width } };

if (bgArg !== 'none') {
  options.background = bgArg === undefined ? '#ffffff' : bgArg;
}

const png = new Resvg(svg, options).render().asPng();
fs.writeFileSync(output, png);
