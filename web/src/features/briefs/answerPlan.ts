import type { Change, Snapshot } from '@brief/core';
export type AnswerDraft = { picks: string[]; note: string };
export function answerPlan(
  data: Snapshot,
  questionId: string,
  draft: AnswerDraft,
  dismissed: boolean,
  now: string,
): Change[] {
  const question = data.questions.find((q) => q.id === questionId);
  if (!question || question.answered_at || question.dismissed_at)
    throw new Error('question already settled · reopen answers');
  if (!data.briefs.some((b) => b.id === question.brief_id && !b.archived)) throw new Error('brief not here');
  if (!dismissed && draft.picks.some((pick) => !question.options.includes(pick)))
    throw new Error('choices changed · review this question');
  const picks = question.options.filter((option) => draft.picks.includes(option));
  if (!dismissed && !picks.length && !draft.note.trim()) throw new Error('pick an answer or write a note');
  return [
    {
      table: 'questions',
      verb: 'update',
      row: dismissed
        ? { id: questionId, dismissed_at: now }
        : {
            id: questionId,
            answer_picks: picks,
            answer_note: draft.note.trim() || null,
            answered_at: now,
            answered_via: 'app',
          },
    },
  ];
}
