import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
import * as icons from 'simple-icons';
import subsetFont from 'subset-font';
const cfg = JSON.parse(fs.readFileSync('profile/config.json'));
const sample = !fs.existsSync('profile/data/github.json');
const data = sample ? mock() : JSON.parse(fs.readFileSync('profile/data/github.json'));
const font = fs.readFileSync('node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2');
const THEMES = {
  light: { bg:'#F3F7FC', br:'#CFDDEE', fg:'#0B1726', sub:'#566B85', q:['#E1EAF5','#B9D4F1','#6FA8E3','#0A66C2','#063F7A'] },
  dark:  { bg:'#0A0F17', br:'#1A2838', fg:'#F3F7FC', sub:'#8EA3BC', q:['#111C2B','#0B345E','#0A579F','#1F83E8','#62B0FF'] },
};
function mock() {
  const days = [...Array(371)].map((_, i) => { const d = new Date(Date.now() - (370 - i) * 864e5); return [d.toISOString().slice(0, 10), (i * 7919 % 13) > 6 ? i * 31 % 9 : 0]; });
  return { commits: 240, prs: 18, issues: 7, stars: 5, repos: 12, total: days.reduce((a, d) => a + d[1], 0), days,
    langs: [['TypeScript',55,'#3178c6'],['Python',20,'#3572A5'],['Dart',15,'#00B4AB'],['C++',10,'#f34b7d']].map(([name,size,color]) => ({ name, size, color })) };
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
// pop-in animation; the resting state is the finished card
const pop = d => `class="p" style="animation-delay:${d.toFixed(2)}s"`;
const rect = (x, y, w, fill, d, h = w, r = Math.min(4, w / 4)) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${d === undefined ? '' : ' ' + pop(d)}/>`;
const text = (x, y, s, fill, size = 20, d, anchor = 'start') => `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" text-anchor="${anchor}"${d === undefined ? '' : ' ' + pop(d)}>${esc(s)}</text>`;
function icon(label, x, y, s, fill, d) {
  const slug = label.toLowerCase().replace(/\.js$/, 'dotjs').replace(/ css$/, 'css').replace(/\+/g, 'plus').replace(/[^a-z0-9]/g, '');
  const found = icons['si' + slug[0].toUpperCase() + slug.slice(1)];
  return found ? `<path transform="translate(${x} ${y}) scale(${s / 24})" d="${found.path}" fill="${fill}" ${pop(d)}/>`
    : text(x + s / 2, y + s * .75, label.slice(0, 2), fill, s * .7, d, 'middle');
}
async function save(file, w, h, t, body, usesData) {
  if (usesData && sample) body += text(w - 20, h - 14, 'Sample data', t.sub, 14, undefined, 'end');
  const chars = [...new Set(body.replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot);/g, '&<>"'))].join('');
  const f = (await subsetFont(font, chars || ' ', { targetFormat: 'woff2' })).toString('base64');
  fs.writeFileSync(`profile/cards/${file}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><style>@font-face{font-family:J;src:url(data:font/woff2;base64,${f}) format("woff2")}text{font-family:J,monospace}.p{animation:p 12s infinite both}@keyframes p{0%{opacity:0}4%,88%{opacity:1}93%,100%{opacity:0}}@media(prefers-reduced-motion:reduce){.p{animation:none}}</style><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="${t.bg}" stroke="${t.br}" stroke-width="2"/>${body}</svg>`);
}
const FONT = Object.fromEntries('ehhvhhh uhhuhhu ehggghe uhhhhhu vgguggv vgguggg ehgnhhf hhhvhhh e44444e 72222ic hikokih ggggggv hrllhhh hhpljhh ehhhhhe uhhuggg ehhhlid uhhukih fgge11u v444444 hhhhhhe hhhhha4 hhhllla hha4ahh hha4444 v1248gv'.split(' ').map((r, i) => [String.fromCharCode(65 + i), [...r].map(c => parseInt(c, 32))]));
async function face(t, dark) {
  const file = ['jpg','jpeg','png'].map(e => `profile/avatar.${e}`).find(f => fs.existsSync(f));
  if (!file) return text(180, 215, 'add avatar.jpg', t.sub, 22, undefined, 'middle');
  const px = await sharp(file).rotate().resize(40, 40, { fit: 'cover', position: 'top' }).flatten({ background: '#fff' }).grayscale().raw().toBuffer();
  const shades = [...t.q.slice(1), dark ? '#A9D3FF' : '#031F3D', dark ? '#D6EAFF' : '#4A8FD6', dark ? '#FFFFFF' : '#021428'];
  const order = dark ? [1,2,3,4,5,6,7] : [2,6,3,4,5,1,7]; // light to dark
  const ramp = dark ? shades : [shades[0], shades[1], shades[5], shades[2], shades[3], shades[4], shades[6]];
  const ch = px.length / 1600; let out = '';
  for (let i = 0; i < 1600; i++) {
    const v = px[i * ch]; if (v > 232) continue; // plain background
    const level = Math.min(6, Math.floor((dark ? v : 232 - v) / 233 * 7));
    out += rect(30 + (i % 40) * 9, 30 + Math.floor(i / 40) * 9, 8, ramp[level], (i % 40 + Math.floor(i / 40)) * .02, 8, 2);
  }
  return out;
}
function header(t) {
  const name = cfg.name.toUpperCase().slice(0, 8), cols = name.length * 6 + 1, s = Math.min(17, Math.floor(830 / cols));
  let out = '';
  for (let c = 0; c < cols; c++) for (let r = 0; r < 9; r++) {
    const glyph = FONT[name[Math.floor((c - 1) / 6)]], gc = (c - 1) % 6, x = 420 + c * s, y = 80 + r * s;
    out += rect(x, y, s - 3, t.q[(c * 7 + r * 13 + c * r) % 5 % 2], undefined);
    if (c && gc < 5 && r > 0 && r < 8 && glyph && glyph[r - 1] & (16 >> gc)) out += rect(x, y, s - 3, t.q[4], .8 + c * .05);
  }
  return out + text(420, 300, cfg.role, t.fg, 26, 2.2) + text(420, 340, cfg.location, t.sub, 20, 2.5);
}
function about(t) {
  return cfg.about.map(([msg, when], i) => { const y = 45 + i * 50, d = .3 + i * .6, hash = crypto.createHash('sha1').update(msg).digest('hex').slice(0, 7);
    return (i ? rect(43, y - 50, 4, t.q[2], d, 50) : '') + rect(36, y - 9, 18, t.q[3], d) + text(75, y + 6, hash, t.q[3], 20, d) +
      text(180, y + 6, (i ? '' : '(HEAD -> main) ') + msg, t.fg, 20, d + .1) + text(1245, y + 6, when, t.sub, 18, d + .2, 'end'); }).join('');
}
const stack = t => cfg.stack.slice(0, 16).map((n, i) => { const x = 24 + (i % 8) * 156, y = 24 + Math.floor(i / 8) * 130, d = .2 + i * .15;
  return rect(x, y, 140, t.q[0], d, 114, 10) + icon(n, x + 48, y + 18, 44, t.q[4], d) + text(x + 70, y + 94, n, t.fg, 15, d, 'middle'); }).join('');
function stats(t) {
  const items = [['Commits*', data.commits], ['PRs', data.prs], ['Issues', data.issues], ['Stars', data.stars], ['Repos', data.repos]];
  const max = Math.log(1 + Math.max(...items.map(i => i[1]), 1));
  return text(24, 40, 'GitHub stats', t.fg, 22) + items.map(([label, v], i) => { const x = 45 + i * 115, n = v ? Math.max(1, Math.round(Math.log(1 + v) / max * 10)) : 0; let o = '';
    for (let k = 0; k < n; k++) o += rect(x, 270 - k * 18, 80, t.q[1 + Math.min(3, Math.floor(k / 3))], .3 + i * .2 + k * .08, 15);
    return o + text(x + 40, 278 - n * 18, v, t.fg, 22, 1.5 + i * .2, 'middle') + text(x + 40, 310, label, t.sub, 16, undefined, 'middle'); }).join('') + text(24, 345, '*past year, public data', t.sub, 13);
}
function languages(t) {
  const sum = data.langs.reduce((a, l) => a + l.size, 0) || 1;
  const top = data.langs.slice(0, 6).map(l => ({ ...l, pct: l.size / sum * 100 }));
  const other = 100 - top.reduce((a, l) => a + l.pct, 0);
  if (other > .5) top.push({ name: 'Other', color: t.sub, pct: other });
  let acc = 0, cells = [];
  for (const l of top) { acc += l.pct; while (cells.length < Math.min(100, Math.round(acc))) cells.push(l.color || t.sub); }
  return text(24, 40, 'Languages', t.fg, 22) + [...Array(100)].map((_, i) => rect(24 + (i % 10) * 28, 62 + Math.floor(i / 10) * 28, 23, cells[i] || t.q[0], .2 + i * .025)).join('') +
    top.map((l, i) => rect(330, 70 + i * 36, 16, l.color || t.sub, .5 + i * .2) + text(356, 84 + i * 36, `${l.name} ${Math.round(l.pct)}%`, t.fg, 17, .5 + i * .2)).join('');
}
function streak(t) {
  const d = data.days; let best = [0, -1], run = 0;
  d.forEach(([, n], i) => { run = n ? run + 1 : 0; if (run > best[1] - best[0] + 1) best = [i - run + 1, i]; });
  let cur = 0, i = d.length - 1; if (d[i] && !d[i][1]) i--; while (i >= 0 && d[i][1]) { cur++; i--; }
  const max = Math.max(1, ...d.map(x => x[1])), off = new Date(d[0][0]).getUTCDay(), len = best[1] - best[0] + 1;
  let out = text(24, 40, 'Contribution streak', t.fg, 22);
  d.forEach(([, n], k) => { const w = Math.floor((k + off) / 7), x = 24 + w * 16, y = 62 + ((k + off) % 7) * 16;
    out += rect(x, y, 13, t.q[n ? Math.ceil(n / max * 4) : 0], w * .03);
    if (k >= best[0] && k <= best[1]) out += `<rect x="${x}" y="${y}" width="13" height="13" rx="3" fill="none" stroke="${t.fg}" stroke-width="2" ${pop(2 + (k - best[0]) * Math.min(.2, 4 / len))}/>`; });
  [['Total, past year', data.total], ['Current streak', `${cur} day${cur === 1 ? "" : "s"}`], ['Longest streak', `${len} day${len === 1 ? "" : "s"}`]].forEach(([l, v], k) => out += text(910, 56 + k * 52, l, t.sub, 14) + text(910, 80 + k * 52, v, t.fg, 24, 1 + k * .3));
  if (len) out += text(24, 200, `Longest: ${d[best[0]][0]} to ${d[best[1]][0]}`, t.sub, 15);
  return out;
}
const achievements = t => text(24, 40, 'Achievements', t.fg, 22) + cfg.achievements.map(([rank, what, when], i) => { const x = 24 + (i % 2) * 624, y = 64 + Math.floor(i / 2) * 76, d = .3 + i * .4;
  return rect(x, y, 64, t.q[3], d, 60, 10) + text(x + 32, y + 37, rank, '#FFFFFF', 20, d, 'middle') + text(x + 80, y + 27, what, t.fg, 19, d) + text(x + 80, y + 50, when, t.sub, 15, d); }).join('');
const project = ([name, , desc, lang, tags], t) => text(24, 48, name, t.fg, 28, .2) + text(24, 90, desc, t.sub, 17, .5) + rect(24, 126, 14, t.q[3], .8, 14, 7) + text(46, 139, lang, t.fg, 16, .8) +
  tags.map((g, i) => rect(200 + i * 160, 118, 146, t.q[0], 1 + i * .2, 30, 6) + text(273 + i * 160, 138, g, t.fg, 15, 1 + i * .2, 'middle')).join('');
const footer = t => text(24, 45, '$ git push origin main', t.fg, 22, .2) + [...Array(56)].map((_, i) => rect(24 + i * 22, 66, 18, t.q[1 + Math.floor(i / 14)], 1 + i * .07)).join('') + text(24, 122, 'Everything up-to-date', t.sub, 20, 5.2);

fs.rmSync('profile/cards', { recursive: true, force: true }); fs.mkdirSync('profile/cards');
const links = Object.entries(cfg.links).filter(([, u]) => u);
for (const [mode, t] of Object.entries(THEMES)) {
  const s = (n, w, h, body, usesData) => save(`${n}-${mode}`, w, h, t, body, usesData);
  await s('header', 1280, 420, await face(t, mode === 'dark') + header(t));
  await s('about', 1280, 240, about(t));
  await s('stack', 1280, 292, stack(t));
  await s('stats', 630, 360, stats(t), true);
  await s('languages', 630, 360, languages(t), true);
  await s('streak', 1280, 220, streak(t), true);
  await s('achievements', 1280, 220, achievements(t));
  await s('projects', 1280, 70, text(24, 44, 'Projects', t.fg, 26, .2));
  for (const [i, p] of cfg.projects.entries()) await s(`project${i}`, 630, 170, project(p, t));
  for (const [i, [label]] of links.entries()) await s(`link${i}`, 300, 80, icon(label, 50, 26, 28, t.q[3], .2) + (label === 'LinkedIn' ? '' : '') + text(100, 48, label, t.fg, 22, .3));
  await s('footer', 1280, 145, footer(t));
}
const img = (n, alt, w) => `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${n}-dark.svg"><img src="profile/cards/${n}-light.svg" alt="${esc(alt)}" width="${w}"></picture>`;
const a = (url, inner) => `<a href="${esc(url)}">${inner}</a>`;
const md = [
  img('header', `${cfg.name}: ${cfg.role}, ${cfg.location}`, '100%'),
  img('about', 'About: ' + cfg.about.map(x => x[0]).join('; '), '100%'),
  img('stack', 'Stack: ' + cfg.stack.join(', '), '100%'),
  img('stats', 'GitHub stats', '49%') + ' ' + img('languages', 'Most used languages', '49%'),
  img('streak', 'Contribution streak', '100%'),
  img('achievements', 'Achievements: ' + cfg.achievements.map(x => x.slice(0, 2).join(' ')).join('; '), '100%'),
  img('projects', 'Projects', '100%'),
  cfg.projects.map((p, i) => a(p[1], img(`project${i}`, `${p[0]}: ${p[2]}`, '49%'))).join(' '),
  links.map(([l, u], i) => a(u, img(`link${i}`, l, '23%'))).join(' '),
  img('footer', 'Everything up-to-date', '100%'),
].map(x => `<p align="center">${x}</p>`).join('\n') + '\n';
fs.writeFileSync('README.md', md);
fs.writeFileSync('profile/preview.html', ['light','dark'].map(m => `<div style="background:${m === 'dark' ? '#0d1117' : '#fff'};padding:20px"><div style="max-width:846px;margin:auto">${md.replace(/<source[^>]+>/g, '').replace(/-light\.svg/g, `-${m}.svg`).replace(/profile\/cards/g, 'cards')}</div></div>`).join(''));
console.log('Rendered cards, README.md and profile/preview.html');
