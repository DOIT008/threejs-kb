// GLSL 插图排版内核：精确文本度量、自动换行、组件高度自适应、箭头标签避让。
// 设计原则：
//   1. 先测量再排版 —— 任何组件的高度都由内容算出，绝不写死。
//   2. 文本宽度按字符类别估算（PingFang SC / Microsoft YaHei 实测近似），留 4% 余量。
//   3. 箭头标签永远放在线段之外的独立行，绝不压线、压节点。
//   4. 画布高度由内容底部推出，底部留白固定，不出现大块空白。

export const INK = {
  ink: '#0f172a', sub: '#64748b', line: '#e2e8f0', line2: '#cbd5e1', mute: '#94a3b8',
  blue: '#2563eb', indigo: '#4f46e5', teal: '#0d9488', cyan: '#0891b2',
  green: '#059669', amber: '#f59e0b', violet: '#7c3aed', rose: '#e11d48',
  bg: '#f8fafc', white: '#ffffff', code: '#111827',
};

export const GRAD = {
  blue: 'url(#gBlue)', teal: 'url(#gTeal)', amber: 'url(#gAmber)', violet: 'url(#gViolet)', rose: 'url(#gRose)', white: '#ffffff',
};

export const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- 文本度量 ----------
function charW(ch) {
  const c = ch.codePointAt(0);
  if (c >= 0x2e80) return 1.0;                       // CJK 与全角标点
  if (c === 32) return 0.30;
  if ('ilj.,;:\'!|[](){}/\\'.includes(ch)) return 0.31;
  if ('mwMW@%'.includes(ch)) return 0.84;
  if (ch >= 'A' && ch <= 'Z') return 0.67;
  if (ch >= '0' && ch <= '9') return 0.56;
  if (ch >= 'a' && ch <= 'z') return 0.55;
  if ('=+-*<>~^&'.includes(ch)) return 0.60;
  return 0.56;
}

/** 估算文本像素宽度（已含 4% 安全余量） */
export function tw(str, size = 14, weight = 400) {
  let w = 0;
  for (const ch of String(str)) w += charW(ch);
  return w * size * (weight >= 700 ? 1.04 : 1) * 1.04;
}

/** 按最大宽度折行；CJK 逐字可断，英文按词断 */
export function wrap(str, size, maxW, weight = 400, maxLines = 99) {
  const text = String(str);
  if (tw(text, size, weight) <= maxW) return [text];
  const tokens = text.match(/[\u2e80-\uffff]|[A-Za-z0-9_.\-+*/=<>()[\]{}'"&|^%!?:;]+|\s+|\S/g) || [text];
  const lines = [];
  let cur = '';
  for (const tk of tokens) {
    const next = cur + tk;
    if (cur && tw(next.trimEnd(), size, weight) > maxW) {
      lines.push(cur.trimEnd());
      cur = tk.trimStart();
      if (lines.length === maxLines - 1) {
        // 最后一行硬截断并加省略号
        let rest = cur + tokens.slice(tokens.indexOf(tk) + 1).join('');
        while (rest.length > 1 && tw(`${rest}…`, size, weight) > maxW) rest = rest.slice(0, -1);
        lines.push(`${rest.trimEnd()}…`);
        return lines;
      }
    } else {
      cur = next;
    }
  }
  if (cur.trim()) lines.push(cur.trimEnd());
  return lines.length ? lines : [text];
}

/** 自动缩小字号直到能放进 maxW（不低于 min） */
export function fitSize(str, maxW, size, min = 10, weight = 400) {
  let s = size;
  while (s > min && tw(str, s, weight) > maxW) s -= 0.5;
  return s;
}

// ---------- 基础图元 ----------
export function text(x, y, str, { size = 14, weight = 400, fill = INK.ink, anchor = 'start', cls = '' } = {}) {
  const c = cls ? ` class="${cls}"` : '';
  return `<text${c} x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(str)}</text>`;
}

export function lines(x, y, arr, opts = {}, lh = 1.5) {
  const size = opts.size || 14;
  return arr.map((l, i) => text(x, y + i * size * lh, l, opts)).join('');
}

/** 圆角标签（宽度按实测文本算），返回 {w,h,svg} */
export function chip(x, y, str, { color = INK.blue, size = 12.5, padX = 14, h = 28, fill = INK.white, weight = 700, dashed = false } = {}) {
  const w = Math.max(40, Math.ceil(tw(str, size, weight) + padX * 2));
  const svg = `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}" stroke="${color}" stroke-width="1.4"${dashed ? ' stroke-dasharray="4 3"' : ''}/>${text(x + w / 2, y + h / 2 + size * 0.36, str, { size, weight, fill: color, anchor: 'middle' })}</g>`;
  return { w, h, svg };
}

/** 箭头；label 放在线段外侧独立行，绝不压线 */
export function edge(x1, y1, x2, y2, { color = INK.sub, label = '', labelSide = 'auto', marker = 'arrow', dash = '', weight = 1.8, labelSize = 12, labelColor = null } = {}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const horiz = Math.abs(dx) >= Math.abs(dy);
  const dashAttr = dash ? ` stroke-dasharray="${dash}"` : '';
  let out = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${weight}" fill="none" marker-end="url(#${marker})"${dashAttr}/>`;
  if (label) {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    let side = labelSide;
    if (side === 'auto') side = horiz ? (dy > 0 ? 'right' : 'top') : (dx > 0 ? 'right' : 'left');
    const lc = labelColor || color;
    const off = labelSize * 0.9 + 5;
    if (side === 'top') out += text(mx, my - off, label, { size: labelSize, fill: lc, anchor: 'middle' });
    else if (side === 'bottom') out += text(mx, my + off + labelSize * 0.7, label, { size: labelSize, fill: lc, anchor: 'middle' });
    else if (side === 'left') out += text(mx - off, my + labelSize * 0.36, label, { size: labelSize, fill: lc, anchor: 'end' });
    else out += text(mx + off, my + labelSize * 0.36, label, { size: labelSize, fill: lc, anchor: 'start' });
  }
  return out;
}

/** 卡片：内容自适应高度。先 spec 再 render，便于同行对齐 */
export function panelSpec({ w, title, sub = '', tag = '', accent = INK.indigo, fill = GRAD.white, titleSize = 17, subSize = 12.5, pad = 18, tagColor = null }) {
  const inner = w - pad * 2 - 6;
  const tLines = title ? wrap(title, titleSize, inner, 750) : [];
  const sLines = sub ? wrap(sub, subSize, inner, 400) : [];
  const tagH = tag ? 24 : 0;
  const titleH = tLines.length * titleSize * 1.42;
  const subH = sLines.length * subSize * 1.55;
  const h = Math.ceil(pad + tagH + (tagH ? 8 : 0) + titleH + (sLines.length ? 6 : 0) + subH + pad);
  const render = (x, y) => {
    let s = `<g filter="url(#soft)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${fill}" stroke="${INK.line}"/><rect x="${x}" y="${y}" width="6" height="${h}" rx="3" fill="${accent}"/>`;
    let cy = y + pad;
    if (tag) {
      const c = chip(x + pad, cy - 2, tag, { color: tagColor || accent, size: 11, h: 22, padX: 10, fill: '#ffffff' });
      s += `<rect x="${x + pad}" y="${cy - 2}" width="${c.w}" height="22" rx="11" fill="${accent}" opacity="0.12"/>`;
      s += text(x + pad + c.w / 2, cy + 12.5, tag, { size: 11, weight: 700, fill: tagColor || accent, anchor: 'middle' });
      cy += tagH + 8;
    }
    s += lines(x + pad, cy + titleSize * 0.92, tLines, { size: titleSize, weight: 750, fill: INK.ink });
    cy += titleH;
    if (sLines.length) {
      cy += 6;
      s += lines(x + pad, cy + subSize * 0.92, sLines, { size: subSize, fill: INK.sub });
    }
    return `${s}</g>`;
  };
  return { h, w, render };
}

/** 代码卡片：高度随行数自适应，标题栏独立 */
export function codeSpec({ w = 420, lines: codeLines, title = '', accent = INK.indigo, size = 12.5, lh = 21, pad = 18, headH = 34 }) {
  const longest = codeLines.reduce((m, l) => Math.max(m, tw(l, size)), 0);
  const realW = Math.max(w, Math.ceil(longest + pad * 2 + 8));
  const h = Math.ceil(headH + pad * 0.6 + codeLines.length * lh + pad);
  const render = (x, y) => {
    let s = `<g filter="url(#soft)"><rect x="${x}" y="${y}" width="${realW}" height="${h}" rx="14" fill="${INK.code}" stroke="${accent}" stroke-width="1.2"/>`;
    s += `<circle cx="${x + 20}" cy="${y + 17}" r="5" fill="#fb7185"/><circle cx="${x + 38}" cy="${y + 17}" r="5" fill="#fbbf24"/><circle cx="${x + 56}" cy="${y + 17}" r="5" fill="#34d399"/>`;
    if (title) s += text(x + 76, y + 21.5, title, { size: 12, fill: '#94a3b8', weight: 600 });
    codeLines.forEach((l, i) => {
      if (l.trim()) s += text(x + pad, y + headH + 14 + i * lh, l, { size, fill: '#e2e8f0', cls: 'mono' });
    });
    return `${s}</g>`;
  };
  return { h, w: realW, render };
}

/** 提示条：单行或多行自动换行，高度自适应 */
export function noteSpec({ w, title = '', body = '', tone = 'white', accent = null, pad = 20, titleSize = 15.5, bodySize = 13 }) {
  const inner = w - pad * 2;
  const tLines = title ? wrap(title, titleSize, inner, 750) : [];
  const bLines = body ? wrap(body, bodySize, inner, 400) : [];
  const h = Math.ceil(pad * 0.8 + tLines.length * titleSize * 1.45 + (bLines.length ? (tLines.length ? 6 : 0) : 0) + bLines.length * bodySize * 1.6 + pad * 0.8);
  const tones = { white: ['#ffffff', INK.line2], amber: [GRAD.amber, INK.amber], blue: [GRAD.blue, '#93c5fd'], teal: [GRAD.teal, '#5eead4'], violet: [GRAD.violet, '#c4b5fd'], rose: [GRAD.rose, '#fda4af'], dark: [INK.code, '#334155'] };
  const [fill, stroke] = tones[tone] || tones.white;
  const render = (x, y) => {
    let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${fill}" stroke="${accent || stroke}"${accent ? ' stroke-width="1.6"' : ''}/>`;
    let cy = y + pad * 0.8;
    if (tLines.length) {
      s += lines(x + pad, cy + titleSize * 0.95, tLines, { size: titleSize, weight: 750, fill: tone === 'dark' ? '#f8fafc' : INK.ink });
      cy += tLines.length * titleSize * 1.45 + 6;
    }
    if (bLines.length) s += lines(x + pad, cy + bodySize * 0.95, bLines, { size: bodySize, fill: tone === 'dark' ? '#cbd5e1' : INK.sub });
    return s;
  };
  return { h, w, render };
}

/** 标题栏（figure 顶部） */
export function header(title, sub, W) {
  const subLines = wrap(sub, 14, W - 96, 400, 2);
  const h = 34 + subLines.length * 22;
  return {
    h,
    svg: `${text(42, 54, title, { size: 25, weight: 800 })}<text x="42" y="54" opacity="0">${esc(title)}</text>${lines(42, 82, subLines, { size: 14, fill: INK.sub })}`,
  };
}

/** 画布外壳：高度由内容底部决定 */
export function shell({ W = 1000, title, sub, body, bottom, foot = 'GLSL 从零到进阶 · 图解' }) {
  const hd = header(title, sub, W);
  const H = Math.ceil(hd.h + bottom + 28);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="figTitle figDesc" font-family="PingFang SC,Microsoft YaHei,Segoe UI,sans-serif">
<title id="figTitle">${esc(title)}</title>
<desc id="figDesc">${esc(sub)}</desc>
<defs>
  <linearGradient id="gBlue" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#eff6ff"/><stop offset="1" stop-color="#dbeafe"/></linearGradient>
  <linearGradient id="gTeal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f0fdfa"/><stop offset="1" stop-color="#ccfbf1"/></linearGradient>
  <linearGradient id="gAmber" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fffbeb"/><stop offset="1" stop-color="#fef3c7"/></linearGradient>
  <linearGradient id="gViolet" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f5f3ff"/><stop offset="1" stop-color="#ede9fe"/></linearGradient>
  <linearGradient id="gRose" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff1f2"/><stop offset="1" stop-color="#ffe4e6"/></linearGradient>
  <linearGradient id="gVarying" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#2563eb"/><stop offset="0.5" stop-color="#7c3aed"/><stop offset="1" stop-color="#e11d48"/></linearGradient>
  <radialGradient id="gSphere" cx="0.38" cy="0.34" r="0.75"><stop offset="0" stop-color="#ffffff"/><stop offset="0.45" stop-color="#93c5fd"/><stop offset="1" stop-color="#1e3a8a"/></radialGradient>
  <radialGradient id="gSphereFlat" cx="0.5" cy="0.5" r="0.7"><stop offset="0" stop-color="#94a3b8"/><stop offset="1" stop-color="#64748b"/></radialGradient>
  <radialGradient id="gSphereDiff" cx="0.32" cy="0.32" r="0.9"><stop offset="0" stop-color="#dbeafe"/><stop offset="0.5" stop-color="#60a5fa"/><stop offset="1" stop-color="#1e3a8a"/></radialGradient>
  <radialGradient id="gSphereSpec" cx="0.5" cy="0.5" r="0.7"><stop offset="0" stop-color="#475569"/><stop offset="1" stop-color="#1e293b"/></radialGradient>
  <radialGradient id="gSphereFres" cx="0.5" cy="0.5" r="0.7"><stop offset="0" stop-color="#1e293b"/><stop offset="0.72" stop-color="#1e293b"/><stop offset="1" stop-color="#a5f3fc"/></radialGradient>
  <marker id="arrow" viewBox="0 0 10 10" refX="8.4" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M2 1.2L8.4 5L2 8.8" fill="none" stroke="#64748b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>
  <marker id="arrowBlue" viewBox="0 0 10 10" refX="8.4" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M2 1.2L8.4 5L2 8.8" fill="none" stroke="#2563eb" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>
  <marker id="arrowTeal" viewBox="0 0 10 10" refX="8.4" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M2 1.2L8.4 5L2 8.8" fill="none" stroke="#0d9488" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>
  <marker id="arrowViolet" viewBox="0 0 10 10" refX="8.4" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M2 1.2L8.4 5L2 8.8" fill="none" stroke="#7c3aed" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>
  <marker id="arrowRose" viewBox="0 0 10 10" refX="8.4" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M2 1.2L8.4 5L2 8.8" fill="none" stroke="#e11d48" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>
  <marker id="arrowAmber" viewBox="0 0 10 10" refX="8.4" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M2 1.2L8.4 5L2 8.8" fill="none" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="5" stdDeviation="6" flood-color="#0f172a" flood-opacity="0.07"/></filter>
</defs>
<style>.mono{font-family:"JetBrains Mono",Consolas,"Courier New",monospace}</style>
<rect x="0" y="0" width="${W}" height="${H}" rx="22" fill="${INK.bg}" stroke="${INK.line}"/>
${hd.svg}
${body}
<text x="42" y="${H - 16}" font-size="11" fill="${INK.mute}" letter-spacing="0.08em">${esc(foot)}</text>
</svg>`;
}

// ---------- 数学辅助 ----------
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;

/** 1D value noise（可复现） */
export function hash1(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function vnoise(x) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash1(i), hash1(i + 1), u);
}
/** FBM：多个 octave 叠加 */
export function fbm(x, oct = 4) {
  let v = 0;
  let a = 0.5;
  let f = 1;
  for (let i = 0; i < oct; i++) { v += a * vnoise(x * f + i * 17.3); f *= 2; a *= 0.5; }
  return v;
}

/** 折线图：给定函数，画到 [x,x+w]×[y,y+h] 区域，y 向上 */
export function plot(fn, x, y, w, h, { color = INK.blue, width = 2.4, step = 2, dash = '' } = {}) {
  const pts = [];
  for (let i = 0; i <= w; i += step) {
    const v = fn(i / w);
    pts.push(`${(x + i).toFixed(1)},${(y + h - v * h).toFixed(1)}`);
  }
  return `<polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
}
