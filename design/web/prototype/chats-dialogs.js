import {
  rows,
  state,
  find,
  change,
  emit,
  html,
  icon,
  announce,
  boundary,
  fullMotion,
} from './chats-state.js';
export function initChatsDialogs() {
  const dialog = document.querySelector('#chats-dialog'),
    menu = document.querySelector('#chats-menu');
  let returnTo,
    action,
    popupIndex = 0,
    drafts = {};
  function close() {
    dialog.close();
    returnTo?.isConnected && returnTo.focus();
  }
  function open(title, body, confirm, onConfirm, input = '') {
    dialog.setAttribute('aria-label', title);
    dialog.onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        e.preventDefault();
        dialog.querySelector('[data-confirm]')?.click();
      }
    };
    returnTo = document.activeElement;
    action = onConfirm;
    dialog.className = '';
    dialog.innerHTML = `<h2>${title}</h2><div class="dialog-copy">${body}</div>${input}<footer><button data-keep>keep it <kbd>esc</kbd></button><button data-confirm class="primary">${confirm}<kbd>enter</kbd></button></footer>`;
    dialog.showModal();
    dialog.querySelector('[data-keep]').onclick = close;
    dialog.querySelector('[data-confirm]').onclick = () => {
      if (action() !== false) close();
    };
    dialog.querySelector('input')?.focus();
    if (!dialog.querySelector('input')) dialog.querySelector('[data-keep]').focus();
    if (fullMotion())
      dialog.animate(
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 160, easing: 'ease-out' },
      );
  }
  dialog.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  dialog.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Enter' && !dialog.classList.contains('answer-popup')) {
      e.preventDefault();
      dialog.querySelector('[data-confirm]')?.click();
    }
  };
  document.addEventListener('chats:stop-all', () => {
    const runs = rows.filter((row) => row.group === 'on it' && !row.archived);
    open(
      `stop ${runs.length} runs?`,
      'claude and codex stop where they are; each chat keeps what it did so far. michu-pc confirms each stop.',
      'stop all',
      () => {
        runs.forEach((row) => {
          row.group = 'lately';
          row.meta = state.offline
            ? 'stop pending · waiting for michu-pc'
            : `${row.project} · ${row.agent} · stopped`;
        });
        change();
        announce(state.offline ? 'stops pending for michu-pc' : 'runs stopped · prototype');
      },
    );
    dialog.querySelector('[data-keep]').innerHTML = 'keep running <kbd>esc</kbd>';
    dialog.querySelector('[data-confirm]').className = 'danger';
  });
  document.addEventListener('chats:delete', ({ detail }) => {
    const row = find(detail.id);
    if (!row) return;
    open('delete this chat?', `“${html(row.title)}” leaves the list.`, 'delete chat', () => {
      row.archived = true;
      change();
      announce('chat removed · prototype');
    });
    dialog.querySelector('[data-confirm]').className = 'danger';
  });
  document.addEventListener('chats:folder-dialog', ({ detail }) => {
    open(
      detail.creating ? 'a new folder on michu-pc' : 'trust ~/Downloads/scratch?',
      'claude can only work in folders michu-pc trusts. michu-pc asks you to confirm on its screen; nothing runs until you do.',
      detail.creating ? 'ask michu-pc' : 'ask michu-pc',
      () => {
        const path = dialog.querySelector('input').value.trim();
        if (!path) {
          dialog.querySelector('input').focus();
          return false;
        }
        detail.onPick(path);
        announce('waiting for michu-pc · confirm on its screen');
      },
      '<input id="new-folder-path" aria-label="Folder path on michu-pc" value="~/Downloads/scratch">',
    );
    dialog.querySelector('[data-keep]').innerHTML = 'pick another <kbd>esc</kbd>';
  });
  function menuOpen(anchor, items) {
    menu.hidden = false;
    const rect = anchor.getBoundingClientRect();
    menu.style.left = Math.min(innerWidth - 270, rect.left) + 'px';
    menu.style.top = Math.min(innerHeight - 400, Math.max(52, rect.bottom)) + 'px';
    menu.innerHTML = items
      .map(
        ([label, fn, glyph], i) =>
          `<button role="menuitem" data-item="${i}">${icon(glyph || 'chats', 15)}${html(label)}</button>`,
      )
      .join('');
    menu.querySelectorAll('button').forEach(
      (button, i) =>
        (button.onclick = () => {
          menu.hidden = true;
          items[i][1]();
        }),
    );
    menu.querySelector('button').focus();
    menu.onkeydown = (e) => {
      const buttons = [...menu.querySelectorAll('button')];
      const i = buttons.indexOf(document.activeElement);
      if (e.key === 'Escape') {
        menu.hidden = true;
        anchor.focus();
      }
      if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
        e.preventDefault();
        buttons[(i + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length].focus();
      }
    };
  }
  document.addEventListener('chats:scope', ({ detail: { kind, anchor } }) => {
    const values =
      kind === 'project'
        ? ['all projects', 'brief', 'solar', 'mathcoach', 'home server']
        : ['all agents', 'claude', 'codex', 'antigravity'];
    menuOpen(
      anchor,
      values.map((value) => [value, () => change({ [kind]: value }), kind === 'project' ? 'proj' : 'bot']),
    );
  });
  document.addEventListener('chats:menu', ({ detail: { id, anchor } }) => {
    const row = find(id);
    if (!row) return;
    menuOpen(anchor, [
      ['open', () => emit('open', { id }), 'chats'],
      ['open beside', () => emit('open', { id, beside: true }), 'v-board'],
      [
        'rename',
        () =>
          open(
            'rename chat',
            '',
            'save',
            () => {
              const value = dialog.querySelector('input').value.trim();
              if (!value) return false;
              row.title = value;
              change();
            },
            `<input aria-label="Chat title" value="${html(row.title)}">`,
          ),
        'pencil',
      ],
      ['worktree · share-kind · 4 files', () => boundary('worktree details · prototype'), 'branch'],
      ['review the merge into main', () => boundary('review worktree merge · W003'), 'branch'],
      ['keep the worktree', () => announce('worktree kept · prototype'), 'check'],
      [
        'remove the worktree',
        () =>
          open('remove the worktree?', 'The chat stays; the worktree goes.', 'remove', () =>
            announce('worktree removed · prototype'),
          ),
        'bin',
      ],
      [
        'archive',
        () => {
          row.archived = true;
          change();
        },
        'archive',
      ],
      ['delete chat', () => emit('delete', { id }), 'bin'],
    ]);
  });
  document.addEventListener('pointerdown', (e) => {
    if (!menu.contains(e.target) && !e.target.closest('[data-menu],#chats-project-scope,#chats-agent-scope'))
      menu.hidden = true;
  });
  function answerPopup(id) {
    const waiting = rows.filter((row) => row.group === 'needs you' && !row.archived);
    if (!waiting.length) return;
    popupIndex = Math.max(
      0,
      waiting.findIndex((row) => row.id === id),
    );
    const render = () => {
      const row = waiting[popupIndex],
        draft = drafts[row.id] || (drafts[row.id] = { picks: [], note: '' });
      dialog.setAttribute('aria-label', 'Answer ' + row.title);
      const question =
        row.kind === 'approval'
          ? 'claude wants to run a command · in ~/dev/brief'
          : 'keep the 80-character title, or cut it to 30 so it fits the phone listing?';
      dialog.innerHTML = `<header class="popup-head">needs you · ${popupIndex + 1} of ${waiting.length} · tab the next · esc closes</header><h2>${html(row.title)}</h2><p>${question}</p>${row.kind === 'approval' ? '<code>rm -rf .next &amp;&amp; npm run build</code>' : ['keep 80. the web listing shows it whole.', 'cut to 30. it fits the phone listing without “…”'].map((text, i) => `<button class="popup-choice" data-pick="${i + 1}" aria-pressed="${draft.picks.includes(i + 1)}"><kbd>${i + 1}</kbd>${text}</button>`).join('')}<input aria-label="Answer note" placeholder="or write your own, as a note" value="${html(draft.note)}"><footer><button data-later>later <kbd>esc</kbd></button>${row.kind === 'approval' ? '<button data-deny>deny</button><button data-here>allow it here</button>' : '<button data-wave>wave off</button>'}<button data-send class="primary">${row.kind === 'approval' ? 'allow once' : 'send'}<kbd>ctrl enter</kbd></button></footer>`;
      dialog.querySelectorAll('[data-pick]').forEach(
        (button) =>
          (button.onclick = () => {
            const n = +button.dataset.pick;
            draft.picks = draft.picks.includes(n) ? draft.picks.filter((v) => v !== n) : [...draft.picks, n];
            button.setAttribute('aria-pressed', draft.picks.includes(n));
          }),
      );
      dialog.querySelector('input').oninput = (e) => (draft.note = e.target.value);
      const settle = (label) => {
        row.group = 'on it';
        row.meta = `${row.project} · ${row.agent} · ${label}`;
        change();
        close();
        announce(label + ' · ' + row.title);
      };
      dialog.querySelector('[data-later]').onclick = close;
      dialog.querySelector('[data-send]').onclick = () => {
        if (row.kind === 'approval' || draft.picks.length || draft.note.trim())
          settle(row.kind === 'approval' ? 'allowed once' : 'answered');
      };
      dialog.querySelector('[data-deny]')?.addEventListener('click', () => settle('denied'));
      dialog.querySelector('[data-here]')?.addEventListener('click', () => settle('allowed in this chat'));
      dialog
        .querySelector('[data-wave]')
        ?.addEventListener('click', () =>
          open('wave this question off?', 'claude carries on without an answer.', 'wave it off', () =>
            settle('waved off'),
          ),
        );
      dialog.querySelector('[data-pick],input').focus();
    };
    returnTo = document.activeElement;
    dialog.className = 'answer-popup';
    dialog.showModal();
    render();
    dialog.onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === 'Tab' && !e.target.matches('input')) {
        e.preventDefault();
        popupIndex = (popupIndex + 1) % waiting.length;
        render();
      }
      if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        dialog.querySelector('[data-send]').click();
      }
      if (/^[12]$/.test(e.key) && !e.target.matches('input'))
        dialog.querySelector(`[data-pick="${e.key}"]`)?.click();
    };
  }
  document.addEventListener('chats:answer', ({ detail }) => {
    if (detail.popup) answerPopup(detail.id);
    else emit('open', { id: detail.id, answer: true });
  });
  return { open, close };
}
