export function initProviders({ show, signIn, announce }) {
  let popup, poll, provider, result;
  const controls = document.querySelector('#provider-complete');
  function cancel() {
    clearInterval(poll);
    if (popup && !popup.closed) popup.close();
    popup = null;
    controls.hidden = true;
    document.querySelector('#provider-hint').hidden = true;
    document
      .querySelectorAll('[data-provider]')
      .forEach(
        (button) => (button.querySelector('.provider-label').textContent = button.dataset.provider),
      );
  }
  function complete(outcome) {
    const chosen = provider || new URLSearchParams(location.search).get('provider') || 'google';
    cancel();
    show('options');
    if (outcome === 'failure') {
      document.querySelector('#toast-copy').textContent = `${chosen} sign-in failed`;
      document.querySelector('#toast').hidden = false;
      announce(`${chosen} sign-in failed`);
    } else {
      try {
        localStorage.setItem('brief.w101.last-used', chosen);
      } catch {
        /* Local review only. */
      }
      signIn();
    }
  }
  function launch(chosen) {
    if (popup && !popup.closed && provider === chosen) {
      popup.focus();
      return;
    }
    cancel();
    provider = chosen;
    result = document.querySelector('#outcome').value;
    document.querySelector('#toast').hidden = true;
    const url = new URL('W101-provider.html', location.href);
    url.searchParams.set('provider', chosen);
    if (result === 'blocked') {
      document.querySelector(`[data-provider="${chosen}"] .provider-label`).textContent =
        `going to ${chosen} in this tab`;
      document.querySelector('#provider-hint').hidden = false;
      document.querySelector('#provider-hint').textContent =
        'the window was blocked, so this tab goes instead';
      url.searchParams.set('redirect', 'true');
      location.assign(url.href);
      return;
    }
    const left = Math.round(screenX + innerWidth / 2 + 220),
      top = Math.round(screenY + 70);
    popup = window.open(
      url.href,
      'brief-provider',
      `popup,width=460,height=620,left=${left},top=${top}`,
    );
    if (!popup) {
      url.searchParams.set('redirect', 'true');
      location.assign(url.href);
      return;
    }
    document.querySelector(`[data-provider="${chosen}"] .provider-label`).textContent =
      `finish in the ${chosen} window`;
    const hint = document.querySelector('#provider-hint');
    hint.hidden = false;
    hint.textContent = `lost it? click ${chosen} to bring it back · esc closes it`;
    controls.hidden = false;
    announce(`finish in the ${chosen} window`);
    poll = setInterval(() => {
      if (popup?.closed) {
        cancel();
        show('options');
        announce('window closed');
      }
    }, 250);
  }
  document
    .querySelectorAll('[data-provider]')
    .forEach((button) => button.addEventListener('click', () => launch(button.dataset.provider)));
  controls.addEventListener('click', () => complete(result));
  document.querySelector('#retry').addEventListener('click', () => launch(provider || 'github'));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && popup) {
      cancel();
      show('options');
    }
  });
  window.addEventListener('message', (event) => {
    if (
      event.origin === location.origin &&
      event.source === popup &&
      ['success', 'failure'].includes(event.data?.prototypeAuth)
    )
      complete(event.data.prototypeAuth);
  });
  try {
    const last = localStorage.getItem('brief.w101.last-used') || 'github';
    document
      .querySelectorAll('[data-provider], #email, #phone')
      .forEach(
        (button) => (button.querySelector('.last-used').hidden = (button.dataset.provider || button.id) !== last),
      );
  } catch {
    /* Default github marker. */
  }
  return { cancel, complete };
}
