import { $, $$, text, state, fragment, button, kind, pendingCount } from './quick-model.js';

const urls = [];
export function renderBackground() {
  $('#quick-background').replaceChildren(fragment(state.context === 'inbox' ? 'inbox' : 'project'));
  $('#quick-rail').replaceChildren(fragment(state.wide ? 'rail-wide' : 'rail'));
  document.body.classList.toggle('quick-wide', state.wide);
  $$('.pins > span:not(.shl)').forEach((node) => {
    node.dataset.project = [...node.childNodes]
      .filter((child) => child.nodeType === Node.TEXT_NODE)
      .map((child) => child.textContent)
      .join('')
      .trim();
    node.setAttribute('aria-label', `into ${node.dataset.project}`);
    button(node, node.getAttribute('aria-label'));
  });
  $$('.pins').forEach((node) =>
    node.classList.toggle('tg11', document.body.classList.contains('quick-dragging')),
  );
  $$('.rl .rs, .rl .ac, .rl .mk1, .rl .hd1, .rl .you, .rl .dk, .rl .av1, .wc .wst .x').forEach((node) => {
    const icon = $('use', node)?.getAttribute('href');
    node.dataset.nav = icon?.replace('#i-', '') || 'settings';
    button(node, node.getAttribute('aria-label') || text(node) || node.dataset.nav);
  });
  const prompt = $('.wc .pf');
  if (prompt) {
    prompt.dataset.nav = 'quick';
    button(prompt, 'Drop a brief here');
  }
}
function addPreview(node, file) {
  if (!file?.blob) return;
  const url = URL.createObjectURL(file.blob);
  urls.push(url);
  const image = document.createElement('img');
  image.src = url;
  image.alt = file.name;
  image.draggable = false;
  node.prepend(image);
}
export function renderDialog(focus = false) {
  urls.splice(0).forEach((url) => URL.revokeObjectURL(url));
  const variant =
    state.files.length > 1 || (state.files[0] && !state.files[0].type.startsWith('image/'))
      ? 'files'
      : state.files.length
        ? 'picture'
        : state.links.length
          ? 'link'
          : state.offline
            ? 'offline'
            : 'dialog';
  $('#quick').replaceChildren(fragment(variant));
  const surface = $('.qd11w'),
    field = $('.fld', surface);
  const editor = document.createElement('textarea');
  editor.id = 'quick-editor';
  editor.value = state.text;
  editor.placeholder =
    state.files.length > 1
      ? 'what are they?'
      : state.files.length
        ? 'what is it?'
        : state.links.length
          ? 'say why, or leave it'
          : 'what just hit you?';
  editor.setAttribute('aria-label', 'Quick dump thought');
  editor.rows = 2;
  field.replaceChildren(editor);
  $$('.fi .chips', surface).forEach((group, index) => {
    group.dataset.group = index ? 'kind' : 'project';
    group.setAttribute('role', index ? 'radiogroup' : 'group');
    group.setAttribute('aria-label', index ? 'Kind it' : 'File it');
    [...group.children].forEach((node) => {
      $('.gs', node)?.remove();
      node.dataset.value = text(node);
      button(node);
      node.setAttribute('role', index ? 'radio' : 'checkbox');
    });
  });
  if (state.links.length) {
    $$('.lk11w', surface).forEach((node) => node.remove());
    state.links.forEach((link, index) => {
      const card = $('.lk11w', fragment('link'));
      $('b', card).textContent = link.title;
      $('.u', card).textContent = link.domain;
      $('.x', card).dataset.removeLink = index;
      button($('.x', card), 'Take link out');
      $('.hr', surface).before(card);
    });
  }
  if (state.files.length === 1 && variant === 'picture') {
    const file = state.files[0],
      preview = $('.pc11w .p', surface);
    addPreview(preview, file);
    $('i', preview).dataset.removeFile = '0';
    button($('i', preview), `Remove ${file.name}`);
    const meta = $('.pc11w > span:last-child', surface);
    const crop = $('span', meta);
    crop.dataset.crop = '0';
    button(crop, 'Crop picture');
    [...meta.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .forEach((node) => (node.textContent = `${file.label || file.name} `));
  }
  if (variant === 'files') {
    const root = $('.fs11w', surface),
      images = $('.f', root).cloneNode(true),
      doc = $$('.f', root).at(-1).cloneNode(true);
    root.replaceChildren();
    state.files.forEach((file, index) => {
      const item = (file.type.startsWith('image/') ? images : doc).cloneNode(true);
      [...item.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .forEach((node) => (node.textContent = file.name));
      $('em', item).textContent = file.sizeLabel || `${Math.max(1, Math.round(file.size / 1024))} kB`;
      if ($('.th', item)) addPreview($('.th', item), file);
      const remove = document.createElement('span');
      remove.dataset.removeFile = index;
      const glyph = item.lastElementChild;
      glyph.replaceWith(remove);
      remove.append(glyph);
      button(remove, `Remove ${file.name}`);
      root.append(item);
    });
    $$('.sg9 > span', surface).forEach((node, index) => {
      node.dataset.mode = index ? 'each' : 'one';
      button(node);
      node.setAttribute('role', 'radio');
    });
    $('.sg9', surface).setAttribute('role', 'radiogroup');
    $('.sg9', surface).setAttribute('aria-label', 'File grouping');
  }
  button($('.hd .r', surface), 'Close quick dump');
  button($('.hr .pic', surface), 'Add picture');
  button($('.hr .drop', surface), 'Drop brief');
  button($('.fi .sh', surface), 'Change shelf');
  update();
  if (focus) editor.focus();
}
export function update() {
  const surface = $('.qd11w');
  if (!surface) return;
  const field = $('#quick-editor');
  field.style.height = '0px';
  field.style.height = `${Math.max(64, field.scrollHeight)}px`;
  const close = $('.hd .r', surface),
    key = $('.kc2', close).cloneNode(true);
  close.replaceChildren(document.createTextNode(`you stay on ${state.context}`), key);
  $$('.hd > span:not(.r)', surface).forEach((node) => node.remove());
  const count = pendingCount();
  const suffix =
    state.offline && count
      ? `${count} waiting`
      : state.files.length > 1
        ? `${state.files.length} files`
        : state.files.length
          ? 'pasted a picture'
          : state.links.length
            ? 'pasted a link'
            : '';
  if (suffix) {
    const label = document.createElement('span');
    label.textContent = `· ${suffix}`;
    if (state.offline && count) label.style.color = '#FBBF24';
    close.before(label);
  }
  $$('.chips[data-group]', surface).forEach((group) => {
    const isKind = group.dataset.group === 'kind';
    let first = true;
    [...group.children].forEach((node) => {
      const on = isKind
        ? node.dataset.value === kind()
        : state.projects.includes(node.dataset.value) ||
          (node.dataset.value === 'to brief' && !state.projects.length);
      node.classList.toggle('on', on);
      node.setAttribute('aria-checked', on);
      node.tabIndex = on && first ? 0 : -1;
      if (on) first = false;
      $('.gs', node)?.remove();
      $('svg', node)?.setAttribute('stroke', on ? '#F1F2F3' : '#9B9FA6');
      if (isKind && on && !state.kind && (state.text || state.files.length || state.links.length)) {
        const guessed = document.createElement('span');
        guessed.className = 'gs';
        guessed.textContent = 'guessed';
        node.append(guessed);
      }
    });
    if (first) group.firstElementChild.tabIndex = 0;
  });
  $$('.sg9 > span', surface).forEach((node) => {
    node.classList.toggle('on', node.dataset.mode === state.mode);
    node.setAttribute('aria-checked', node.dataset.mode === state.mode);
    node.tabIndex = node.dataset.mode === state.mode ? 0 : -1;
  });
  const drop = $('.hr .drop', surface),
    icon = $('svg', drop).cloneNode(true);
  const label = state.offline
    ? 'drop · lands later'
    : state.files.length > 1
      ? state.mode === 'each'
        ? `drop ${state.files.length} briefs`
        : `drop 1 brief, ${state.files.length} files`
      : state.projects.length
        ? `drop into ${state.projects.join(', ')}`
        : 'drop';
  drop.replaceChildren(icon, document.createTextNode(label));
  drop.setAttribute('aria-label', label);
  drop.setAttribute('aria-disabled', !state.text.trim() && !state.files.length && !state.links.length);
  if (state.offline) {
    const template = $('.hr .hint', fragment('offline'));
    $('.hr .hint', surface).replaceWith(template);
  }
}
