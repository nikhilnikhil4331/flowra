#!/usr/bin/env node
/**
 * Cheap structural check for the hand-written CSS: balanced braces and no
 * stray declarations sitting at top level (the classic result of deleting a
 * selector line but keeping its body).
 */
import { readFileSync } from 'node:fs';

const files = ['css/tokens.css', 'css/ui.css', 'css/editorial.css'];
let fails = 0;

for (const file of files) {
  const src = readFileSync(file, 'utf8');
  const lines = src.split('\n');
  let depth = 0;
  lines.forEach((raw, i) => {
    const line = raw.replace(/\/\*[\s\S]*?\*\//g, '');
    const opens = (line.match(/\{/g) || []).length;
    const closes = (line.match(/\}/g) || []).length;
    const trimmed = line.trim();
    const stray = depth === 0 && opens === 0 && closes === 0 &&
      /^[a-z-]+\s*:/i.test(trimmed) && !trimmed.startsWith('@');
    if (stray) {
      console.log(` ✗ ${file}:${i + 1} declaration outside any rule → ${trimmed.slice(0, 50)}`);
      fails++;
    }
    depth += opens - closes;
    if (depth < 0) {
      console.log(` ✗ ${file}:${i + 1} closing brace without an opening one`);
      fails++;
      depth = 0;
    }
  });
  if (depth !== 0) {
    console.log(` ✗ ${file} ends with ${depth} unclosed block(s)`);
    fails++;
  }
  console.log(`${depth === 0 ? ' ok' : ' ✗ '} ${file}`);
}

if (fails) {
  console.log(`\n${fails} CSS problem(s)`);
  process.exit(1);
}
console.log('\nCSS structure is clean');
