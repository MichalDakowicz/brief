import { $, $$, state, fragment, places, placeIds, icon } from './menus-model.js';
import { open } from './menus-component.js';
import { close } from './menus-position.js';
export function scene(value, initial = false) {
  close(false);
  state.selected.clear();
  const stage = $('#menus-stage');
  stage.replaceChildren();
  const url = new URL(location.href);
  url.search = '';
  if (value.startsWith('place:')) {
    const name = value.slice(6),
      index = places.indexOf(name);
    state.place = name;
    url.searchParams.set('place', name);
    stage.append(fragment(`place-${index}`));
    if (index === 3) {
      $('.menu-anchor', stage).remove();
      const message = $('.chm .me', stage);
      message.classList.add('message-target');
      mark(message, 14);
    }
    if (index === 0) {
      const target = $('.tab.on', stage);
      mark(target, 7);
    }
    if (index === 4) {
      $$('.br', stage).forEach((node) => {
        mark(node, $('.ask', node) ? 2 : 0);
        if (node.classList.contains('sel')) state.selected.add(node);
      });
      state.selectionAnchor = $('.br.sel', stage);
    }
    $$('.menu-anchor', stage).forEach((node) => mark(node, node.dataset.menu));
    if (index === 6) {
      const field = $('.fld .t1', stage) || $('.wf', stage) || $('.fld', stage);
      field.replaceChildren();
      const editor = document.createElement('textarea');
      editor.className = 'menu-edit';
      editor.setAttribute('aria-label', 'Dump thought');
      editor.value = "the board's lane heads shuold stay put when it scrolls";
      field.append(editor);
      editor.focus();
    } else {
      const target = index === 4 ? $('.br.sel', stage) : $('[data-menu]', stage);
      if (target) {
        target.focus();
        if (initial) open(placeIds[index], target);
      }
    }
  } else {
    state.place = null;
    const id = Number(value);
    url.searchParams.set('thing', String(id));
    const temp = document.createElement('div');
    temp.append(fragment(`item-${id}-0`));
    const target = document.createElement('div');
    target.className = 'catalog-target';
    target.append($('.ph2', temp).cloneNode(true));
    mark(target, id);
    stage.append(target);
    target.focus();
    open(id, target);
  }
  history.replaceState(null, '', url);
  $('#menus-scene').value = value;
}
function mark(target, id) {
  target.dataset.menu = id;
  target.tabIndex = 0;
  target.setAttribute('role', 'group');
  const temp = document.createElement('div');
  temp.append(fragment(Number(id) === 1 && state.place === 'keyboard' ? 'inbox' : `item-${id}-0`));
  target.setAttribute(
    'aria-label',
    target.matches('.br') ? $('.tx', target).textContent.trim() : $('.ph2', temp).textContent.trim(),
  );
  target.setAttribute('aria-haspopup', 'menu');
  const more = document.createElement('button');
  more.className = 'menus-more';
  more.setAttribute(
    'aria-label',
    `More actions: ${target.matches('.br') ? $('.tx .t', target).textContent : $('.ph2 b', temp).textContent}`,
  );
  more.append(icon('more'));
  target.append(more);
}
export function setupScenes() {
  const select = $('#menus-scene');
  for (const item of state.catalog) {
    const option = document.createElement('option');
    option.value = item.id;
    option.textContent = `W1201 · ${item.name}`;
    select.append(option);
  }
  places.forEach((name, i) => {
    const option = document.createElement('option');
    option.value = `place:${name}`;
    option.textContent = `W1202 · ${['a tab', 'a pinned project', 'your line', 'your message', 'three picked', 'Shift+F10', 'native field menu'][i]}`;
    select.append(option);
  });
  select.onchange = () => scene(select.value, true);
  const params = new URLSearchParams(location.search),
    place = params.get('place'),
    id = Number(params.get('thing') || 0);
  scene(
    place && places.includes(place)
      ? `place:${place}`
      : String(id >= 0 && id < state.catalog.length ? id : 0),
    true,
  );
}
