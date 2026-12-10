const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const src = path.join(root, 'src');
const dist = path.join(root, 'dist');
const files = ['widget.html', 'widget-script.js', 'custom-script.js'];
const check = process.argv.includes('--check');
for (const file of files) {
  const input = fs.readFileSync(path.join(src, file));
  assert.ok(input.length > 0, `${file} is empty`);
  if (file.endsWith('.js')) {
    const text = input.toString('utf8');
    assert.ok(text.includes('(async (doo: IDoo)'), `${file}: Tabidoo TypeScript wrapper missing`);
    assert.ok(text.includes('}) // do not change this line'), `${file}: Tabidoo closing wrapper missing`);
  }
  if (!check) {
    fs.mkdirSync(dist, { recursive: true });
    fs.writeFileSync(path.join(dist, file), input);
    assert.deepEqual(fs.readFileSync(path.join(dist, file)), input);
  }
  console.log(`${check ? 'Checked' : 'Built'} ${file}`);
}
console.log(check ? 'Source checks passed.' : 'Output matches original sources byte for byte.');
