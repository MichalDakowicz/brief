import { state, find, icon, escapeHtml, mutate, confirmDrop } from './shelf-state.js';
import { projectArt } from './shelf-grid.js';
import { initColour } from './shelf-colour.js';
import { initUpload } from './shelf-upload.js';
const colours = [
  '#A3E635',
  '#8B5CF6',
  '#3B82F6',
  '#10B981',
  '#22D3EE',
  '#F59E0B',
  '#F43F5E',
  '#F97316',
  '#64748B',
];
const icons = [
  'p-sun',
  'p-term',
  'p-radar',
  'p-pulse',
  'p-globe',
  'p-house',
  'p-note',
  'p-cube',
  'p-spark',
  'p-layers',
  'p-server',
  'p-sigma',
  'p-cap',
  'p-lidar',
  'p-sonar',
];
export function initDialog() {
  const dialog = document.querySelector('#project-dialog'),
    name = document.querySelector('#project-name'),
    save = document.querySelector('#save-project');
  let draft,
    original,
    trigger,
    customColours = [],
    customIcons = [];
  try {
    const saved = JSON.parse(localStorage.getItem('brief.web.shelf.look'));
    if (saved) {
      customColours = saved.colours || [];
      customIcons = saved.icons || [];
    }
  } catch {
    /* Local appearance fixtures. */
  }
  function saveLook() {
    try {
      localStorage.setItem(
        'brief.web.shelf.look',
        JSON.stringify({ colours: customColours, icons: customIcons }),
      );
    } catch {
      /* A large upload can remain in this review session. */
    }
  }
  const colour = initColour((value) => {
    draft.color = value;
    if (!customColours.includes(value) && !colours.includes(value))
      customColours = [...customColours.slice(-3), value];
    saveLook();
    paint();
  });
  const upload = initUpload((values) => {
    Object.assign(draft, values);
    if (values.svg && !customIcons.some((item) => item.svg === values.svg))
      customIcons.push(values);
    paint();
  });
  function paint() {
    document.querySelector('#project-preview').innerHTML = projectArt(draft, 24);
    document.querySelector('#project-preview').style.background = draft.color;
    document.querySelector('#drop-from-edit').textContent = draft.folder
      ? 'drop folder'
      : 'drop project';
    document.querySelector('#project-dialog-title').textContent = original
      ? draft.name
      : 'new project';
    document.querySelector('#project-dialog-meta').textContent = original
      ? `${draft.shelf} · ${draft.folder ? 'folder' : draft.briefs + ' briefs'}${draft.uploadName ? ' · ' + draft.uploadName + ' added' : ''}`
      : `on ${draft.shelf} · after the pinned ones`;
    document.querySelector('#project-pin').setAttribute('aria-checked', String(!!draft.pinned));
    document.querySelector('#project-colours').innerHTML =
      [...colours, ...customColours]
        .map(
          (value) =>
            `<button type="button" data-colour="${value}" aria-label="Colour ${value}" aria-pressed="${draft.color === value}" style="background:${value}"></button>`,
        )
        .join('') +
      '<button type="button" id="custom-colour" aria-label="A colour of your own">+</button>';
    document.querySelector('#project-icons').innerHTML =
      icons
        .map(
          (value) =>
            `<button type="button" data-icon="${value}" aria-label="Icon ${value.slice(2)}" aria-pressed="${!draft.svg && !draft.picture && draft.icon === value}">${icon(value, 18)}</button>`,
        )
        .join('') +
      customIcons
        .map(
          (value, index) =>
            `<button type="button" class="mine" data-custom-icon="${index}" aria-label="Your SVG: ${escapeHtml(value.uploadName)}" aria-pressed="${draft.svg === value.svg}"><span class="custom-icon" style="--custom:url('${value.svg}')"></span></button>`,
        )
        .join('') +
      `<button type="button" id="upload-project-icon" aria-label="Upload SVG or picture">${icon('upload', 16)}</button>`;
    save.disabled = !name.value.trim();
    save.textContent = original ? 'save' : 'make it';
    document.querySelector('#icon-copy').textContent = draft.uploadName
      ? draft.uploadName + ' is drawn in one colour, like these; the dot marks yours'
      : 'an svg is drawn in one colour, like these · a png or jpg becomes a picture, cropped';
  }
  function close() {
    colour.close();
    dialog.close();
    if (trigger?.isConnected) trigger.focus();
    else
      (
        document.querySelector('[data-tile="' + CSS.escape(draft.id) + '"]') ||
        document.querySelector('[data-tile]')
      )?.focus();
  }
  dialog.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.colour) {
      draft.color = button.dataset.colour;
      paint();
    }
    if (button.id === 'custom-colour') colour.open(button);
    if (button.dataset.icon) {
      Object.assign(draft, {
        icon: button.dataset.icon,
        svg: null,
        picture: null,
        uploadName: null,
      });
      paint();
    }
    if (button.dataset.customIcon) {
      Object.assign(draft, customIcons[Number(button.dataset.customIcon)]);
      paint();
    }
    if (button.id === 'upload-project-icon') upload();
    if (button.id === 'project-pin') {
      draft.pinned = !draft.pinned;
      paint();
    }
    if (button.id === 'cancel-project') close();
    if (button.id === 'drop-from-edit') {
      const id = original.id;
      close();
      confirmDrop(id, trigger);
    }
  });
  name.addEventListener('input', () => {
    draft.name = name.value;
    save.disabled = !name.value.trim();
  });
  document.querySelector('#project-form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (save.disabled) return;
    draft.name = name.value.trim();
    draft.shelf = document.querySelector('#project-shelf').value;
    draft.repo = document.querySelector('#project-repo').value.trim();
    draft.path = document.querySelector('#project-path').value.trim();
    if (original && draft.shelf !== original.shelf) draft.parent = null;
    const value = structuredClone(draft);
    mutate(
      (original ? 'saved ' : 'made ') + value.name,
      () => {
        if (original)
          state.items = state.items.map((item) => (item.id === original.id ? value : item));
        else {
          const index = state.items.findIndex(
            (item) => !item.folder && !item.pinned && !item.parent && item.shelf === value.shelf,
          );
          state.items.splice(index < 0 ? state.items.length : index, 0, value);
        }
      },
      [value.id],
    );
    close();
  });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  return (id) => {
    trigger = document.activeElement;
    original = id ? find(id) : null;
    draft = original
      ? structuredClone(original)
      : {
          id: 'project-' + Date.now(),
          name: '',
          color: '#22D3EE',
          icon: 'p-spark',
          shelf: state.shelf === 'every shelf' ? 'apps' : state.shelf,
          parent: state.folder,
          briefs: 0,
          pinned: false,
        };
    if (draft.svg && !customIcons.some((item) => item.svg === draft.svg))
      customIcons.push({ svg: draft.svg, uploadName: draft.uploadName, picture: null });
    name.value = draft.name;
    document.querySelector('#project-shelf').value = draft.shelf;
    document.querySelector('#project-repo').value = draft.repo || '';
    document.querySelector('#project-path').value = draft.path || '';
    document.querySelector('#drop-from-edit').hidden = !original;
    document.querySelector('#new-project-hint').hidden = !!original;
    document.querySelector('#project-look').hidden = !!draft.folder;
    colour.close();
    paint();
    dialog.showModal();
    name.focus();
    name.select();
  };
}
