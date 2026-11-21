import { safeExternal } from './rules.ts';

export function textLinks(text: string): { text: string; href?: string }[] {
  const parts: { text: string; href?: string }[] = [];
  const pattern = /\[([^\]\n]+)\]\((https?:\/\/(?:[^\s()<>\\]|\([^\s()<>\\]*\))+)\)|\bhttps?:\/\/[^\s<>"'`\\]+/gi;
  let end = 0;

  for (const match of text.matchAll(pattern)) {
    const [raw, label, destination] = match;
    const address = destination ?? trimLinkPunctuation(raw);
    const href = safeExternal(address);
    if (!href) continue;

    if (match.index > end) parts.push({ text: text.slice(end, match.index) });
    parts.push({ text: label ?? address, href });
    end = match.index + (destination ? raw.length : address.length);
  }

  if (end < text.length) parts.push({ text: text.slice(end) });
  return parts;
}

function trimLinkPunctuation(address: string) {
  // Keep balanced parentheses in paths and square brackets around IPv6 hosts.
  let parentheses = (address.match(/\)/g)?.length ?? 0) - (address.match(/\(/g)?.length ?? 0);
  let brackets = (address.match(/\]/g)?.length ?? 0) - (address.match(/\[/g)?.length ?? 0);
  let end = address.length;
  while (end > 0) {
    const last = address.charAt(end - 1);
    if (last === ')' && parentheses > 0) parentheses--;
    else if (last === ']' && brackets > 0) brackets--;
    else if (!/[.,!?;:]/.test(last)) break;
    end--;
  }
  return address.slice(0, end);
}
