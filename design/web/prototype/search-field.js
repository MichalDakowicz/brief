export function createQueryField() {
  const field = document.createElement('div');
  field.id = 'search-query';
  field.contentEditable = 'plaintext-only';
  field.dataset.placeholder = 'search every brief, and every line under it';
  Object.defineProperty(field, 'value', {
    get: () => field.textContent.replace(/[\r\n]+/g, ' '),
    set(value) {
      if (field.textContent !== value) {
        field.textContent = value;
        delete field.dataset.painted;
      }
    },
  });
  function paint() {
    const value = field.value;
    if (field.dataset.painted === value) return;
    const match = value.match(/(?:^|\s)((?:in|kind|is|changed|made|before|after|from):[\w.-]*)$/i);
    const selection = window.getSelection();
    let offset = value.length;
    const focused = document.activeElement === field;
    if (focused && selection.rangeCount && field.contains(selection.anchorNode)) {
      const range = selection.getRangeAt(0).cloneRange();
      range.selectNodeContents(field);
      range.setEnd(selection.anchorNode, selection.anchorOffset);
      offset = range.toString().length;
    }
    field.replaceChildren();
    if (match) {
      field.append(document.createTextNode(value.slice(0, value.length - match[1].length)));
      const token = document.createElement('span');
      token.className = 'op10w';
      token.textContent = match[1];
      field.append(token);
    } else field.textContent = value;
    field.dataset.painted = value;
    if (focused) {
      const walker = document.createTreeWalker(field, NodeFilter.SHOW_TEXT);
      let leaf = walker.nextNode();
      while (leaf && offset > leaf.length) {
        offset -= leaf.length;
        leaf = walker.nextNode();
      }
      const range = document.createRange();
      if (leaf) range.setStart(leaf, Math.min(offset, leaf.length));
      else {
        range.selectNodeContents(field);
        range.collapse(false);
      }
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }
  document.addEventListener('search:render', paint);
  return field;
}
