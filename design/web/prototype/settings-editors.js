import { $, $$, text, state, announce, toast } from './settings-app.js';
import { button, remember, editValue } from './settings-controls.js';

function inputFor(node, label, { multiline = false, value = text(node), immediate = false } = {}) {
  const input = document.createElement(multiline ? 'textarea' : 'input');
  input.className = 'settings-input';
  input.value = editValue(label) ?? value;
  input.dataset.edit = label;
  input.setAttribute('aria-label', label);
  if (!multiline) input.type = label.includes('password') ? 'password' : 'text';
  node.replaceChildren(input);
  let previous = input.value;
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      input.value = previous;
      input.blur();
      announce('kept previous value');
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      previous = input.value;
      if (!label.includes('password')) remember(state.page);
      input.blur();
      announce(`${label} saved locally`);
    }
  });
  if (immediate && !label.includes('password')) input.addEventListener('input', () => remember(state.page));
  return input;
}
function branchEditor(node) {
  const input = node;
  input.contentEditable = 'true';
  input.setAttribute('role', 'textbox');
  input.setAttribute('aria-label', "a chat's branch");
  input.dataset.edit = "a chat's branch";
  const saved = editValue("a chat's branch");
  if (saved !== undefined) input.textContent = saved;
  let previous = text(input);
  const preview = node.parentElement.querySelector('.gv9');
  let menu;
  const pieces = { kind: 'glitch', slug: 'fix-the-redirect-loop', agent: 'claude', id: '142', date: '1020' };
  function update() {
    const value = text(input);
    const resolved = value.replace(/\{(kind|slug|agent|id|date)\}/g, (_, piece) => pieces[piece]);
    if (preview) {
      preview.textContent = `fix the redirect loop → ${resolved}`;
      preview.classList.toggle('clash', !/\{(?:kind|id|agent|date)\}/.test(value));
      if (preview.classList.contains('clash'))
        preview.textContent += ' · two chats on one brief would get the same branch; add {id} or {agent}';
    }
    menu?.remove();
    menu = null;
    if (value.endsWith('{')) {
      menu = document.createElement('div');
      menu.className = 'piece-menu';
      menu.setAttribute('role', 'listbox');
      Object.entries(pieces).forEach(([key, sample]) => {
        const item = document.createElement('button');
        item.textContent = `{${key}} · ${sample}`;
        item.onclick = () => {
          input.textContent = text(input).slice(0, -1) + `{${key}}`;
          update();
          input.focus();
        };
        menu.append(item);
      });
      node.after(menu);
    }
  }
  input.addEventListener('input', update);
  if (saved !== undefined) update();
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      menu?.remove();
      menu = null;
      input.textContent = previous;
      input.blur();
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      previous = text(input);
      remember(state.page);
      input.blur();
    }
    if (event.key === 'ArrowDown' && menu) {
      event.preventDefault();
      $('button', menu).focus();
    }
  });
  input.addEventListener('blur', () => {
    const value = text(input);
    input.replaceChildren();
    value
      .split(/(\{(?:kind|slug|agent|id|date)\})/)
      .filter(Boolean)
      .forEach((piece) => {
        if (piece.startsWith('{')) {
          const token = document.createElement('span');
          token.className = 'tk9';
          token.textContent = piece;
          input.append(token);
        } else input.append(document.createTextNode(piece));
      });
  });
}
function orderKinds(group) {
  let dragged;
  function renumber() {
    [...group.children].forEach((node, i) => {
      const number = $('span', node);
      if (number) number.textContent = i + 1;
      node.setAttribute('aria-label', `${i + 1} ${text(node).replace(/^\d+/, '').trim()}`);
    });
    localStorage.setItem(
      'brief-prototype-kind-order',
      JSON.stringify([...group.children].map((node) => node.dataset.kind)),
    );
  }
  [...group.children].forEach((node) => {
    node.dataset.kind = text(node).replace(/^\d+/, '').trim();
    node.draggable = true;
    button(node, () => {
      group.prepend(node);
      renumber();
      announce('kind moved first');
    });
    node.addEventListener('dragstart', () => {
      dragged = node;
      node.classList.add('dragging');
    });
    node.addEventListener('dragend', () => {
      node.classList.remove('dragging');
      dragged = null;
    });
    node.addEventListener('dragover', (event) => {
      event.preventDefault();
      if (dragged && dragged !== node) {
        const before = event.clientX < node.getBoundingClientRect().left + node.offsetWidth / 2;
        group.insertBefore(dragged, before ? node : node.nextSibling);
      }
    });
    node.addEventListener('drop', (event) => {
      event.preventDefault();
      renumber();
    });
    node.addEventListener('keydown', (event) => {
      if (!event.altKey || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      const sibling = event.key === 'ArrowUp' ? node.previousElementSibling : node.nextElementSibling;
      if (sibling) group.insertBefore(node, event.key === 'ArrowUp' ? sibling : sibling.nextSibling);
      renumber();
      node.focus();
    });
  });
  try {
    JSON.parse(localStorage.getItem('brief-prototype-kind-order') || '[]').forEach((kind) => {
      const node = [...group.children].find((item) => item.dataset.kind === kind);
      if (node) group.append(node);
    });
  } catch {
    /* Old fixture state can be discarded. */
  }
  renumber();
}
export function wireEditors() {
  $$('#settings-content .gp9').forEach(branchEditor);
  $$('#settings-content .fl9w').forEach((node) => {
    const isRule = state.page === 'rules';
    const password = state.variant === 'password';
    inputFor(node, password ? 'prototype password' : isRule ? 'new rule' : 'token name', {
      value: isRule ? text(node) : '',
      immediate: !password,
    });
    if (!isRule && !password) $('input', node).placeholder = 'what it’s for — laptop, work pc';
  });
  $$('#settings-content .tb9').forEach((node, i) => {
    const input = inputFor(node, `quiet hours ${i ? 'end' : 'start'}`);
    input.inputMode = 'numeric';
    input.pattern = '(?:[01][0-9]|2[0-3]):[0-5][0-9]';
    input.addEventListener('change', () => {
      if (input.reportValidity()) remember(state.page);
    });
  });
  const keySearch = $('#settings-content .sq');
  if (keySearch && state.page === 'keyboard') {
    const input = inputFor(keySearch, 'find a key', { value: '' });
    input.placeholder = 'find a key';
    input.addEventListener('input', () => {
      $$('.kr9').forEach((row) => {
        row.hidden = !text(row).toLowerCase().includes(input.value.toLowerCase());
      });
    });
  }
  if (state.page === 'display') {
    const group = $$('.g9').find((node) => text($('.gh9', node)) === 'kind order');
    if (group) {
      // Replace the generic chip handlers: order controls have distinct semantics.
      const old = $('.chips', group),
        fresh = old.cloneNode(true);
      old.replaceWith(fresh);
      orderKinds(fresh);
    }
  }
  const prompt = $('#settings-content .pr9, #settings-content .prompt9');
  if (prompt) inputFor(prompt, 'recipe prompt', { multiline: true });
  if (state.page === 'recipe' && !prompt) {
    const label = $$('.lc9').find((node) => text($(':scope > b', node)) === 'prompt');
    const body = label?.querySelector('.pe9, .pf9, .pp9');
    if (body) inputFor(body, 'recipe prompt', { multiline: true });
  }
  $$('#settings-content .rgt')
    .filter((node) => /^\d\d:\d\d$/.test(text(node)))
    .forEach((node) => {
      inputFor(node, 'digest time');
    });
  $$('#settings-content .qs9 .o > span').forEach((node) => {
    button(node, () => {
      node.classList.toggle('pk');
      announce('preview choice changed');
    });
  });
  $$('#settings-content .qf9').forEach((node) => inputFor(node, 'preview answer', { value: '' }));
}
