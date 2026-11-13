const tags = new Set(['svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'defs', 'use', 'symbol', 'clipPath', 'mask', 'linearGradient', 'radialGradient', 'stop', 'title', 'desc']);
const attributes = new Set(['viewBox', 'd', 'points', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'transform', 'fill', 'fill-rule', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-opacity', 'opacity', 'vector-effect', 'clip-rule', 'clip-path', 'mask', 'id', 'href', 'offset', 'stop-color', 'stop-opacity', 'gradientUnits', 'gradientTransform', 'spreadMethod', 'fx', 'fy', 'fr']);
const paint = new Set(['fill', 'stroke', 'stop-color']);
const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
function declarations(style: string) {
  return style.split(';').flatMap(item => { const index = item.indexOf(':'); const name = item.slice(0, index).trim(); return index > 0 && attributes.has(name) ? [[name, item.slice(index + 1).trim()] as const] : []; });
}

/** Keep vector geometry only. Imported icons never load external content. */
export function normalizeProjectSVG(source: string, monochrome = true) {
  if (source.length > 200000 || /<!DOCTYPE|<!ENTITY|<!\[CDATA/i.test(source)) throw new Error('choose a smaller SVG made from paths and shapes');
  const classes = new Map<string, readonly (readonly [string, string])[]>();
  for (const style of source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) for (const rule of style[1]!.matchAll(/\.([\w-]+)\s*\{([^}]+)\}/g)) classes.set(rule[1]!, declarations(rule[2]!));
  const xml = source.replace(/<\?[\s\S]*?\?>|<!--[\s\S]*?-->/g, '').replace(/<(script|style|metadata|foreignObject|image|text)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '').replace(/<(script|style|metadata|foreignObject|image|text)\b[^>]*\/\s*>/gi, '');
  const tokens = xml.match(/<(?:[^'">]|"[^"]*"|'[^']*')+>/g) ?? [];
  const stack: string[] = []; const output: string[] = []; let geometry = 0; let root = false;
  for (const token of tokens) {
    const match = /^<(\/)?([\w:-]+)/.exec(token); if (!match) throw new Error('this SVG could not be read');
    const [, closing, tag] = match;
    if (!tag || !tags.has(tag)) throw new Error('use an SVG made from paths and shapes');
    if (closing) { if (stack.pop() !== tag) throw new Error('this SVG could not be read'); output.push(`</${tag}>`); continue; }
    if (!root) { if (tag !== 'svg') throw new Error('choose an SVG file'); root = true; }
    else if (!stack.length) throw new Error('choose one SVG icon');
    const values = new Map<string, string>();
    const styled = new Map<string, string>();
    const assign = (name: string, input: string) => {
      if (!attributes.has(name)) return;
      if (name === 'href' && !/^#[\w.-]+$/.test(input)) return;
      if (['clip-path', 'mask'].includes(name) && !/^url\(#[\w.-]+\)$/.test(input)) return;
      if (paint.has(name)) {
        if (monochrome) values.set(name, input.toLowerCase() === 'none' ? 'none' : 'currentColor');
        else if (/^(?:[a-z]{1,32}|#[\da-f]{3,8}|(?:rgb|rgba|hsl|hsla)\([\d\s.,%+-]+\)|url\(#[\w.-]+\))$/i.test(input.trim())) values.set(name, input.trim());
      } else values.set(name, input);
    };
    for (const attr of token.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      const name = attr[1] === 'xlink:href' ? 'href' : attr[1]!; const value = attr[2] ?? attr[3] ?? '';
      if (name === 'style') { for (const pair of declarations(value)) styled.set(...pair); }
      else if (name === 'class') { for (const item of value.split(/\s+/)) for (const pair of classes.get(item) ?? []) styled.set(...pair); }
      else assign(name, value);
    }
    for (const [name, value] of styled) assign(name, value);
    if (['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon'].includes(tag) || tag === 'use' && values.has('href')) geometry++;
    if (tag === 'svg') {
      values.set('xmlns', 'http://www.w3.org/2000/svg');
      if (!values.has('viewBox')) { const w = parseFloat(values.get('width') ?? '24'); const h = parseFloat(values.get('height') ?? '24'); values.set('viewBox', `0 0 ${Number.isFinite(w) && w > 0 ? w : 24} ${Number.isFinite(h) && h > 0 ? h : 24}`); }
      values.delete('width'); values.delete('height'); if (!values.has('fill')) values.set('fill', monochrome ? 'currentColor' : 'black');
    }
    output.push(`<${tag}${[...values].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([name, value]) => ` ${name}="${escape(value)}"`).join('')}${/\/\s*>$/.test(token) ? '/' : ''}>`);
    if (!/\/\s*>$/.test(token)) stack.push(tag);
  }
  if (!root || stack.length || !geometry) throw new Error('this SVG has no usable paths or shapes');
  return `svg:${output.join('')}`;
}
