// Adapted from prototype/capture-editor.js. Production keeps markdown text,
// so browser-generated font/span markup is discarded rather than persisted.
export function normalizeCaptureEditor(editor: HTMLElement) {
  const selection = getSelection(),
    range = selection?.rangeCount && editor.contains(selection.anchorNode) ? selection.getRangeAt(0) : null;
  const offset = (container: Node, point: number) => {
    const prefix = document.createRange();
    prefix.selectNodeContents(editor);
    prefix.setEnd(container, point);
    return prefix.toString().replace(/\n/g, '').length;
  };
  const start = range ? offset(range.startContainer, range.startOffset) : 0,
    end = range ? offset(range.endContainer, range.endOffset) : 0,
    lines = [''];
  const newline = () => lines.push('');
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      (node.textContent ?? '').split('\n').forEach((text, index) => {
        if (index) newline();
        lines[lines.length - 1] += text;
      });
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    if (node.tagName === 'BR') {
      if (node.parentElement!.childNodes.length > 1) newline();
      return;
    }
    const block = ['DIV', 'P'].includes(node.tagName);
    if (block && lines.at(-1)) newline();
    node.childNodes.forEach(walk);
    if (block && node.nextSibling) newline();
  };
  editor.childNodes.forEach(walk);
  const next = document.createElement('div');
  lines.forEach((text, index) => {
    const line = document.createElement('div');
    line.dataset.line = '';
    if (index) line.dataset.note = '';
    if (text) line.textContent = text;
    else line.append(document.createElement('br'));
    next.append(line);
  });
  if (editor.innerHTML === next.innerHTML) return;
  editor.replaceChildren(...next.childNodes);
  if (!range || !selection) return;
  const point = (position: number): [Node, number] => {
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    let node: Node | null,
      remaining = position;
    while ((node = walker.nextNode())) {
      const length = node.textContent?.length ?? 0;
      if (remaining <= length) return [node, remaining];
      remaining -= length;
    }
    return [editor.lastElementChild ?? editor, 0];
  };
  const restored = document.createRange();
  if (range.collapsed && lines.at(-1) === '') restored.setStart(editor.lastElementChild ?? editor, 0);
  else {
    restored.setStart(...point(start));
    restored.setEnd(...point(end));
  }
  selection.removeAllRanges();
  selection.addRange(restored);
}

export function insertCaptureLine(editor: HTMLElement) {
  normalizeCaptureEditor(editor);
  const selection = getSelection();
  if (!selection?.rangeCount) return;
  const range = selection.getRangeAt(0);
  range.deleteContents();
  const element =
      range.startContainer instanceof HTMLElement ? range.startContainer : range.startContainer.parentElement,
    block = element?.closest<HTMLElement>('[data-line]'),
    next = document.createElement('div');
  next.dataset.line = '';
  next.dataset.note = '';
  if (block) {
    const tail = range.cloneRange();
    tail.setEnd(block, block.childNodes.length);
    next.append(tail.extractContents());
    block.after(next);
    if (!block.textContent) block.replaceChildren(document.createElement('br'));
  } else editor.append(next);
  if (!next.textContent) next.replaceChildren(document.createElement('br'));
  range.setStart(next, 0);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
}
