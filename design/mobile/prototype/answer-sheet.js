// Shared by project and inbox prototypes. No messages leave this local preview.
class BriefAnswerSheet {
  constructor(options) {
    this.host = options;
    this.brief = null;
    this.question = null;
    this.confirming = false;
    options.sheet.addEventListener('click', event => this.click(event));
    options.sheet.addEventListener('input', event => this.input(event));
    options.sheet.addEventListener('focusin', event => {
      if (event.target.id === 'shared-answer-note') options.keyboard(true);
    });
  }

  static options(raw = []) {
    const seen = new Set();
    return raw.map(option => {
      const parts = Array.isArray(option) ? option : [option.label || option, option.detail || ''];
      return { label: String(parts[0]).trim(), detail: String(parts[1] || '').trim() };
    }).filter(option => {
      const key = `${option.label} ${option.detail}`.trim().toLowerCase();
      if (!option.label || seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 8);
  }

  prepare(brief) {
    if (!brief.questions) {
      brief.questions = [{ id: 'question', text: brief.question, options: brief.choices || [] }];
    }
    brief.questions.forEach((question, index) => {
      question.id ||= `question-${index}`;
      question.options = BriefAnswerSheet.options(question.options);
      question.status ||= 'pending';
      question.draft ||= { picks: [], note: '' };
    });
    return brief.questions;
  }

  pending(brief) {
    return this.prepare(brief).filter(question => question.status === 'pending');
  }

  open(brief) {
    this.brief = brief;
    this.question = this.pending(brief)[0];
    this.confirming = false;
    if (!this.question) return;
    this.render();
  }

  label() {
    const draft = this.question.draft;
    const picks = [...draft.picks].sort((a, b) => a - b).map(index => index + 1).join(' + ');
    const note = !!draft.note.trim();
    const next = this.pending(this.brief).length > 1;
    const label = picks ? `send ${picks}${note ? ' · note' : ''}` : note ? 'send note' : 'pick or write';
    return label + (next && (picks || note) ? ' · next' : '');
  }

  render(slide = false) {
    const { escape: esc, sheet } = this.host;
    const brief = this.brief, question = this.question, draft = question.draft;
    const index = brief.questions.indexOf(question), count = brief.questions.length;
    const pager = count > 1 ? `<span class="answer-pager" aria-label="question ${index + 1} of ${count}">${index + 1} of ${count}</span>` : '';
    const choices = question.options.map((option, optionIndex) => `
      <button class="answer-choice" role="checkbox" aria-checked="${draft.picks.includes(optionIndex)}" data-answer-choice="${optionIndex}">
        <span class="number">${optionIndex + 1}</span>
        <span><b>${esc(option.label)}</b>${option.detail ? ' ' + esc(option.detail) : ''}</span>
      </button>`).join('');
    this.host.open(brief.title, `
      ${pager}
      <div class="subtitle">${esc(question.agent || brief.agent)} asks · ${esc(question.age || brief.age)} · ${esc(brief.project || 'brief')} · ${question.options.length ? 'pick any' : 'free text'}</div>
      <p class="answer-question">${esc(question.text)}</p>
      <div class="answer-options" role="group" aria-label="${esc(question.text)}">${choices}</div>
      <div class="answer-note">
        <label for="shared-answer-note">note</label>
        <textarea id="shared-answer-note" placeholder="a note for ${esc(question.agent || brief.agent)}, if you want">${esc(draft.note)}</textarea>
      </div>
      <div class="answer-actions">
        <button class="wave" data-answer-action="wave">wave off</button>
        <button class="go" id="shared-answer-send" data-answer-action="send">${this.label()}</button>
      </div>`, { answer: true });
    this.update();
    if (slide && this.host.motion()) {
      sheet.querySelector('.answer-options').animate([
        { opacity: 0, transform: 'translateX(35px)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 220, easing: 'ease-out' });
    }
  }

  update() {
    const button = this.host.sheet.querySelector('#shared-answer-send');
    button.textContent = this.label();
    button.disabled = !this.question.draft.picks.length && !this.question.draft.note.trim();
  }

  click(event) {
    const button = event.target.closest('button');
    if (!button || !this.question) return;
    if (button.dataset.answerChoice !== undefined) {
      const index = Number(button.dataset.answerChoice), picks = this.question.draft.picks;
      const existing = picks.indexOf(index);
      if (existing >= 0) picks.splice(existing, 1); else picks.push(index);
      button.setAttribute('aria-checked', String(picks.includes(index)));
      this.host.save();
      this.update();
      return;
    }
    if (button.dataset.answerAction === 'send') this.settle(false);
    if (button.dataset.answerAction === 'wave') this.confirmWave();
    if (button.dataset.answerAction === 'keep') {
      this.confirming = false;
      this.render();
    }
    if (button.dataset.answerAction === 'confirm-wave') this.settle(true);
  }

  input(event) {
    if (event.target.id !== 'shared-answer-note' || !this.question) return;
    this.question.draft.note = event.target.value;
    event.target.style.height = 'auto';
    event.target.style.height = Math.min(110, event.target.scrollHeight) + 'px';
    this.host.save();
    this.update();
  }

  confirmWave() {
    this.confirming = true;
    this.host.keyboard(false);
    this.host.open('wave this question off?', `
      <p class="confirm-copy">${this.host.escape(this.question.text)}</p>
      <p class="hint">the agent carries on without an answer, and it stops holding the brief up.</p>
      <div class="confirm-actions">
        <button class="go keep" data-answer-action="keep" id="keep-waiting">keep waiting</button>
        <button class="go danger" data-answer-action="confirm-wave">wave it off</button>
      </div>`, { focus: 'keep-waiting' });
  }

  static serialize(labels, note) {
    const picks = labels.length < 2 ? labels[0] || '' : labels.slice(0, -1).join(', ') + ' and ' + labels.at(-1);
    return picks && note ? `${picks} — ${note}` : picks || note;
  }

  settle(dismissed) {
    const question = this.question;
    // A second delivery must not replace a dismissal or send the same answer twice.
    if (!question || question.status !== 'pending') return;
    const draft = question.draft;
    if (!dismissed && !draft.picks.length && !draft.note.trim()) return;
    const labels = [...draft.picks].sort((a, b) => a - b).map(index => {
      const option = question.options[index];
      return `${option.label} ${option.detail}`.trim();
    });
    question.status = dismissed ? 'dismissed' : 'answered';
    question.answer = dismissed ? null : BriefAnswerSheet.serialize(labels, draft.note.trim());
    question.record = { labels, note: draft.note.trim(), dismissed, savedAt: Date.now(), queued: !this.host.online() };
    // Persist before advancing. The pending count, not the current page, owns blocked state.
    this.host.save();
    const remaining = this.pending(this.brief);
    this.host.settled(this.brief, question, remaining.length);
    if (remaining.length) {
      this.question = remaining[0];
      this.confirming = false;
      this.render(true);
    } else {
      this.question = null;
      this.host.close();
    }
  }
}

window.BriefAnswerSheet = BriefAnswerSheet;
