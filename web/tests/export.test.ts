import test from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync, strFromU8 } from 'fflate';
import { emptySnapshot, type Brief } from '../../packages/core/src/model.ts';
import { exportDocument, exportFileName } from '../../packages/core/src/exportDocument.ts';
import { exportArchive } from '../../packages/core/src/exportArchive.ts';

function fixture() {
  const data = emptySnapshot();
  data.projects = [{ id: 'p', name: 'demo / project', overview: 'overview', repo_path: 'src', repo_url: null } as never];
  const brief = (id: string, extra = {}): Brief => ({ id, text: id, project_id: 'p', kind: 'idea', state: 'open', importance: 'normal', archived: false, agent: null, position: 0, created_at: '2026-11-12', updated_at: '2026-11-12', ...extra });
  data.briefs = [brief('b'), brief('done', { state: 'done' }), brief('archived', { archived: true }), brief('foreign', { project_id: 'other' })];
  data.brief_lines = [2, 1].map(position => ({ id: 'line-' + position, brief_id: 'b', text: 'note ' + position, position, agent: null, source: 'user', created_at: '2026-11-12' }));
  data.questions = [{ id: 'q', brief_id: 'b', question: 'which?', options: ['one', 'two'], answer_picks: ['one'], answer_note: 'keep this note', answered_at: 'now', answered_via: 'app', dismissed_at: null, agent: 'agent', created_at: '2026-11-12' }];
  data.brief_docs = [{ id: 'doc', brief_id: 'b', ref: 'docs/README.md', label: 'readme' }];
  data.attachments = ['a', 'c', 'foreign'].map(id => ({ id, brief_id: id === 'foreign' ? 'foreign' : 'b', chat_id: null, name: '../same?.png', storage_path: 'private/' + id, mime_type: 'image/png', size_bytes: 3 }));
  Object.assign(data.briefs[0]!, { user_id: 'owner', unexpected: 'do-not-export-this' });
  return data;
}

test('project export scopes children, includes settled records, and does not copy account or storage secrets', () => {
  const data = fixture(), before = JSON.stringify(data);
  const result = exportDocument(data, { type: 'project', id: 'p' }, 'json', 'now');
  assert.deepEqual(new Set(result.document.briefs.map(b => b.id)), new Set(['b', 'done', 'archived']));
  const brief = result.document.briefs.find(b => b.id === 'b')!;
  assert.deepEqual(brief.lines.map(line => line.text), ['note 1', 'note 2']);
  assert.deepEqual(brief.questions[0]?.answer_picks, ['one']);
  assert.equal(brief.questions[0]?.answer_note, 'keep this note');
  assert.equal(brief.docs[0]?.ref, 'docs/README.md');
  assert.ok(!result.content.includes('private/'));
  assert.ok(!result.content.includes('do-not-export-this'));
  assert.equal(JSON.stringify(data), before);
});

test('ZIP contains exact attachment bytes and safe distinct names matching the exported manifest', async () => {
  const data = fixture(), seen: string[] = [];
  const result = await exportArchive(data, { type: 'briefs', ids: ['b', 'b'] }, 'md', async file => { seen.push(file.id); return new Uint8Array([1, 2, file.id === 'a' ? 3 : 4]); }, 'now');
  const files = unzipSync(result.bytes);
  const manifest = JSON.parse(strFromU8(files['manifest.json']!));
  const paths: string[] = manifest.briefs[0].attachments.map((file: { path: string }) => file.path);
  assert.equal(paths.length, 2);
  assert.equal(new Set(paths).size, 2);
  assert.ok(paths.every(path => !path.split('/').some(part => part === '..' || part === '.')));
  assert.deepEqual(Array.from(files[paths[0]!]!), [1, 2, 3]);
  assert.deepEqual(Array.from(files[paths[1]!]!), [1, 2, 4]);
  assert.deepEqual(seen, ['a', 'c']);
  assert.ok(Object.keys(files).some(name => name.endsWith('.md')));
});

test('each requested format is present and an empty project can still be exported', async () => {
  const data = fixture(); data.briefs = [];
  for (const format of ['json', 'txt', 'md'] as const) {
    const result = await exportArchive(data, { type: 'project', id: 'p' }, format, async () => { throw new Error('unexpected attachment'); });
    assert.ok(Object.keys(unzipSync(result.bytes)).some(name => name.endsWith('.' + format)));
  }
});

test('missing records and unavailable attachments fail instead of returning a partial archive', async () => {
  assert.throws(() => exportDocument(fixture(), { type: 'briefs', ids: ['gone'] }, 'txt'), /gone/);
  assert.throws(() => exportDocument(fixture(), { type: 'project', id: 'gone' }, 'json'), /gone/);
  assert.throws(() => exportDocument(fixture(), { type: 'briefs', ids: [] }, 'json'), /gone/);
  await assert.rejects(exportArchive(fixture(), { type: 'briefs', ids: ['b'] }, 'json', async () => { throw new Error('offline'); }), /could not export attachment/);
});

test('Markdown attachment links encode fragment characters and long Unicode names remain valid', () => {
  const data = fixture(); data.attachments[0]!.name = 'picture #[one](1).png';
  const result = exportDocument(data, { type: 'briefs', ids: ['b'] }, 'md');
  assert.ok(result.content.includes('attachments/1-picture%20%23%5Bone%5D%281%29.png'));
  assert.equal([...exportFileName('a'.repeat(79) + '🦊tail')].length, 80);
  assert.doesNotThrow(() => encodeURIComponent(exportFileName('a'.repeat(79) + '🦊tail')));
});
