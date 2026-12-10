const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const src = path.join(root, 'src');
const dist = path.join(root, 'dist');
const check = process.argv.includes('--check');
const read = (file) => fs.readFileSync(path.join(src, file));
const widgetParts = [
  'widget/tabidoo-prefix.txt',
  'viewer/navigated-viewer.js',
  'widget/studio-before-formatting.js',
  'widget/formatting.js',
  'widget/navigation.js',
  'widget/studio-after-navigation.js',
  'widget/tabidoo-suffix.txt'
];
const outputs = {
  'widget.html': read('widget.html'),
  'widget-script.js': Buffer.concat(widgetParts.map(read)),
  'custom-script.js': read('custom-script.js')
};
assert.ok(read('widget/studio-after-navigation.js').includes(Buffer.from('const switchMode = async (view)')), 'Mode switch missing');
assert.ok(read('widget/studio-after-navigation.js').includes(Buffer.from('await importDiagram(EMPTY_DIAGRAM')), 'Editor initialization missing');
const originalWidget = Buffer.concat(widgetParts.filter((part) => part !== 'viewer/navigated-viewer.js').map(read));
assert.ok(originalWidget.includes(read('widget/navigation.js')), 'Navigation module missing');
assert.deepEqual(outputs['widget-script.js'], Buffer.concat([read('widget/tabidoo-prefix.txt'), read('viewer/navigated-viewer.js'), ...widgetParts.slice(2).map(read)]), 'Viewer build composition failed');
for (const [name, content] of Object.entries(outputs)) {
  assert.ok(content.length > 0, `${name} is empty`);
  if (name.endsWith('.js')) {
    const text = content.toString('utf8');
    assert.ok(text.includes('(async (doo: IDoo)'), `${name}: Tabidoo wrapper missing`);
    assert.ok(text.includes('}) // do not change this line'), `${name}: Tabidoo closing wrapper missing`);
  }
  if (!check) {
    fs.mkdirSync(dist, { recursive: true });
    fs.writeFileSync(path.join(dist, name), content);
    assert.deepEqual(fs.readFileSync(path.join(dist, name)), content);
  }
  console.log(`${check ? 'Checked' : 'Built'} ${name}`);
}
console.log('Mode switch bundled; verify in Tabidoo DEV before deployment.');
