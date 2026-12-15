const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), 'utf8');

const MODULES = ['core', 'city', 'actors', 'game', 'weapons', 'world', 'heat', 'story', 'hud', 'post', 'ui'];
const TEXTURES = {
  asphalt: ['a', 'n', 'r'],
  snow: ['a', 'n'],
  slab: ['a', 'n', 'r'],
  brick: ['a', 'n', 'r'],
  plaster: ['a', 'n', 'r'],
};

function textures() {
  const sets = Object.entries(TEXTURES).map(([name, channels]) => {
    const images = channels.map(channel => {
      const data = fs.readFileSync(path.join(root, 'assets', 'textures', name, channel + '.jpg'));
      return channel + ":'data:image/jpeg;base64," + data.toString('base64') + "'";
    });
    return name + ':{' + images.join(',') + '}';
  });
  return 'const PHOTOS={' + sets.join(',') + '};\n';
}

function bundle() {
  const body = textures() + MODULES.map(name => read('src', name + '.js')).join('\n');
  return [
    'let launched = false;',
    'const launch = () => {',
    '  if (launched) return;',
    '  launched = true;',
    '  (() => {',
    body,
    '  })();',
    '};',
    'requestAnimationFrame(() => setTimeout(launch, 60));',
    'setTimeout(launch, 600);',
    '',
  ].join('\n');
}

function build() {
  const html = read('src', 'index.html')
    .replace('{{styles}}', () => read('src', 'styles.css'))
    .replace('{{bundle}}', () => bundle());
  fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(root, 'dist', 'index.html'), html);
  console.log('dist/index.html ' + Math.round(html.length / 1024) + ' KB');
}

build();
