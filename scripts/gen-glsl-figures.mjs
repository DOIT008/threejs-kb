// 生成 GLSL 教程矢量插图（00–16，共 17 张）。
// 排版内核见 glsl-svg-kit.mjs，图定义见 glsl-figures-a.mjs / glsl-figures-b.mjs。
import fs from 'node:fs';
import path from 'node:path';
import { shell } from './glsl-svg-kit.mjs';
import { figuresA } from './glsl-figures-a.mjs';
import { figuresB } from './glsl-figures-b.mjs';
import { figuresC } from './glsl-figures-c.mjs';
import { figuresD } from './glsl-figures-d.mjs';
import { figuresE } from './glsl-figures-e.mjs';
import { figuresF } from './glsl-figures-f.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'docs/public/glsl/figures');

const figures = [...figuresA, ...figuresB, ...figuresC, ...figuresD, ...figuresE, ...figuresF];

export function generateFigures() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of figures) {
    const { body, bottom } = f.build();
    const svg = shell({ W: 1000, title: f.title, sub: f.sub, body, bottom });
    fs.writeFileSync(path.join(OUT, f.name), svg, 'utf8');
  }
  return figures.map((f) => f.name);
}

if (process.argv[1] && process.argv[1].endsWith('gen-glsl-figures.mjs')) {
  const names = generateFigures();
  console.log(`[glsl-figures] 已生成 ${names.length} 张插图 → docs/public/glsl/figures`);
}
