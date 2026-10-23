export function readEditorText(node: HTMLElement): string {
  const lines: string[] = [];
  let current = '';
  const flush = () => {
    lines.push(current);
    current = '';
  };
  for (const child of node.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) current += child.textContent ?? '';
    else if (child instanceof HTMLElement && child.tagName === 'BR') flush();
    else if (child instanceof HTMLElement) {
      if (current) flush();
      lines.push(child.innerText.replace(/\u00a0/g, ' ').replace(/\n$/, ''));
    }
  }
  if (current || !lines.length) lines.push(current);
  return lines.join('\n').replace(/\u00a0/g, ' ');
}
