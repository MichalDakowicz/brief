import { chat, icon, html, update, boundary, announce, fullMotion } from './chat-state.js';
export function initChatDialogs() {
  const editDialog = document.querySelector('#chat-edit-dialog'),
    restoreDialog = document.querySelector('#chat-restore-dialog');
  const waveDialog = document.querySelector('#chat-wave-dialog');
  let returnTo,
    selection = 'code',
    waveAction,
    openedRevision;
  function open(dialog) {
    openedRevision = chat.revision;
    returnTo = document.activeElement;
    dialog.showModal();
    dialog.querySelector('button').focus();
    if (fullMotion())
      dialog.animate(
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 160, easing: 'ease-out' },
      );
  }
  function close(dialog) {
    dialog.close();
    if (returnTo?.isConnected) returnTo.focus();
  }
  function select(value) {
    selection = value;
    editDialog
      .querySelectorAll('[role="radio"]')
      .forEach((button) => button.setAttribute('aria-checked', button.dataset.editChoice === value));
  }
  editDialog
    .querySelectorAll('[data-edit-choice]')
    .forEach((button) => (button.onclick = () => select(button.dataset.editChoice)));
  function editConfirm() {
    if (openedRevision !== chat.revision) {
      close(editDialog);
      announce('chat changed · review edit from here again');
      return;
    }
    const text = chat.message;
    close(editDialog);
    boundary('edit from here', { files: selection === 'code', revisionChecked: true });
    update({ showReply: false, records: [], extraMessages: [], run: 'stopped', mode: 'run' });
    const field = document.querySelector('#chat-reply');
    field.value = text;
    field.dispatchEvent(new Event('input'));
    field.focus();
  }
  editDialog.querySelector('[data-confirm-edit]').onclick = editConfirm;
  editDialog.onkeydown = (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      select(selection === 'code' ? 'chat' : 'code');
      editDialog.querySelector(`[data-edit-choice="${selection}"]`).focus();
    }
    if (['1', '2'].includes(event.key)) {
      event.preventDefault();
      select(event.key === '1' ? 'code' : 'chat');
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      editConfirm();
    }
  };
  function restoreConfirm() {
    if (openedRevision !== chat.revision) {
      close(restoreDialog);
      announce('chat changed · review checkpoint again');
      return;
    }
    close(restoreDialog);
    boundary('restore checkpoint', { turn: 2, filesOnly: true });
    const checkpoint = document.querySelector('.checkpoint');
    checkpoint?.classList.add('restored');
    setTimeout(() => checkpoint?.classList.remove('restored'), 1200);
    announce('files restored to turn 2 · chat kept');
  }
  restoreDialog.querySelector('[data-confirm-restore]').onclick = restoreConfirm;
  restoreDialog.onkeydown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      restoreConfirm();
    }
  };
  waveDialog.querySelector('[data-confirm-chat-wave]').onclick = () => {
    close(waveDialog);
    waveAction();
  };
  waveDialog.onkeydown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      close(waveDialog);
      waveAction();
    }
  };
  for (const dialog of [editDialog, restoreDialog, waveDialog]) {
    dialog.querySelector('[data-keep-dialog]').onclick = () => close(dialog);
    dialog.oncancel = (event) => {
      event.preventDefault();
      close(dialog);
    };
    dialog.addEventListener('keydown', (event) => event.stopPropagation());
  }
  return {
    edit: () => {
      editDialog.querySelector('p').textContent =
        `“${chat.message}” goes back into the field; what came after it leaves the chat.`;
      select('code');
      open(editDialog);
    },
    restore: () => open(restoreDialog),
    wave: (action) => {
      waveAction = action;
      open(waveDialog);
    },
  };
}
