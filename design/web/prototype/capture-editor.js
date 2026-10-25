import { escapeHtml } from './prototype-html.js';
export function normalizeEditor(editor) {
  const selection = getSelection();
  const range =
    selection?.rangeCount && editor.contains(selection.anchorNode) ? selection.getRangeAt(0) : null;
  const offset = (container, point) => {
    const prefix = document.createRange();
    prefix.selectNodeContents(editor);
    prefix.setEnd(container, point);
    return prefix.toString().replace(/\n/g, '').length;
  };
  const start = range ? offset(range.startContainer, range.startOffset) : 0;
  const end = range ? offset(range.endContainer, range.endOffset) : 0;
  const htmlLines = [''];
  const newline = () => htmlLines.push('');
  function walk(node, marks = []) {
    if (node.nodeType === Node.TEXT_NODE) {
      node.textContent.split('\n').forEach((text, index) => {
        if (index) newline();
        if (text)
          htmlLines[htmlLines.length - 1] +=
            marks.map((tag) => `<${tag}>`).join('') +
            escapeHtml(text) +
            [...marks]
              .reverse()
              .map((tag) => `</${tag}>`)
              .join('');
      });
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const tag = node.tagName.toLowerCase();
    if (tag === 'br') {
      if (node.parentElement.childNodes.length > 1) newline();
      return;
    }
    const block = ['div', 'p'].includes(tag);
    if (block && htmlLines.at(-1)) newline();
    const nextMarks = ['b', 'strong', 'i', 'em'].includes(tag) ? [...marks, tag] : marks;
    [...node.childNodes].forEach((child) => walk(child, nextMarks));
    if (block && node.nextSibling) newline();
  }
  [...editor.childNodes].forEach((node) => walk(node));
  const html =
    htmlLines.length === 1 && !htmlLines[0]
      ? ''
      : htmlLines.map((line) => `<div data-line>${line || '<br>'}</div>`).join('');
  if (editor.innerHTML === html) return;
  editor.innerHTML = html;
  if (!range) return;
  const point = (position) => {
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    let node,
      remaining = position;
    while ((node = walker.nextNode())) {
      if (remaining <= node.length) return [node, remaining];
      remaining -= node.length;
    }
    return [editor.lastElementChild || editor, 0];
  };
  const next = document.createRange();
  if (range.collapsed && htmlLines.at(-1) === '')
    next.setStart(editor.lastElementChild || editor, 0);
  else {
    next.setStart(...point(start));
    next.setEnd(...point(end));
  }
  selection.removeAllRanges();
  selection.addRange(next);
}

export function insertEditorLine(editor) {
  normalizeEditor(editor);
  const selection = getSelection();
  const range = selection.getRangeAt(0);
  range.deleteContents();
  let block =
    range.startContainer.nodeType === Node.ELEMENT_NODE
      ? range.startContainer
      : range.startContainer.parentElement;
  block = block.closest('[data-line]');
  const next = document.createElement('div');
  next.dataset.line = '';
  if (block) {
    const tail = range.cloneRange();
    tail.setEnd(block, block.childNodes.length);
    next.append(tail.extractContents());
    block.after(next);
    if (!block.textContent) block.innerHTML = '<br>';
  } else editor.append(next);
  if (!next.textContent) next.innerHTML = '<br>';
  range.setStart(next, 0);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
}
