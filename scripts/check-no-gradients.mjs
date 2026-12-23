// Design rule from the original spec: flat colour only. Fails the build when a
// CSS, SVG or canvas gradient appears in the source or the compiled CSS.
// (Plain text such as "gradient boosting" is fine.)
import fs from 'node:fs';
import path from 'node:path';

const FORBIDDEN =
  /(linear|radial|conic)-gradient\(|bg-(linear|radial|conic|gradient)-|<(linear|radial)Gradient|create(Linear|Radial|Conic)Gradient/;

function* walk(target) {
  if (!fs.existsSync(target)) return;
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (/\.(tsx?|jsx?|mjs|css|svg)$/i.test(entry.name)) yield full;
  }
}

const compiledCss = [...walk('.next/static')].filter((f) => f.endsWith('.css'));
const violations = [];
for (const file of [...walk('src'), ...walk('app'), ...compiledCss]) {
  fs.readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, i) => {
      const hit = line.match(FORBIDDEN);
      if (hit) violations.push(`${file}:${i + 1} -> ${hit[0]}`);
    });
}

if (violations.length > 0) {
  console.error('Gradients found:\n  ' + violations.join('\n  '));
  process.exit(1);
}
console.log('✓ No gradients in source or compiled CSS.');
