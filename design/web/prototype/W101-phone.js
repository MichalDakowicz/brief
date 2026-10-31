export function initPhone({ show, signIn, announce }) {
  let phase = 'ready',
    expires,
    timer;
  const panel = document.querySelector('#phone-panel');
  function stop() {
    clearInterval(timer);
  }
  function update() {
    panel.classList.toggle('scanned', phase === 'scanned');
    document.querySelector('.phone-spinner').hidden = phase !== 'scanned';
    document.querySelector('#code-area').hidden = phase === 'expired';
    document.querySelector('#expiry').hidden = phase !== 'ready';
    document.querySelector('#new-code').hidden = phase !== 'expired';
    const copy = document.querySelector('#phone-copy');
    if (phase === 'ready')
      copy.innerHTML =
        'on your phone, signed in: <b>you → devices and pairing → scan a code</b>. check the two letters match.';
    if (phase === 'scanned')
      copy.textContent =
        "michu's phone has the code. approve it there; nothing happens here until you do.";
    if (phase === 'expired')
      copy.textContent = 'this code ran out. codes last two minutes and work once.';
    show('phone-panel');
  }
  function expire() {
    phase = 'expired';
    stop();
    update();
    announce('this code ran out');
  }
  function start() {
    stop();
    phase = 'ready';
    expires = Date.now() + 120000;
    const tick = () => {
      const left = Math.max(0, Math.ceil((expires - Date.now()) / 1000));
      document.querySelector('#remaining').textContent =
        `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      if (!left) expire();
    };
    update();
    tick();
    timer = setInterval(tick, 1000);
  }
  document.querySelector('#phone').addEventListener('click', start);
  document.querySelector('#new-code').addEventListener('click', start);
  document.querySelector('#phone-scanned').addEventListener('click', () => {
    if (phase !== 'ready') return;
    phase = 'scanned';
    update();
    announce('phone has the code');
  });
  document.querySelector('#phone-expire').addEventListener('click', expire);
  document.querySelector('#phone-approve').addEventListener('click', () => {
    if (phase !== 'scanned') return;
    stop();
    phase = 'used';
    try { localStorage.setItem('brief.w101.last-used', 'phone'); } catch { /* Review only. */ }
    signIn();
  });
  return { stop, state: () => phase };
}
