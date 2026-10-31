import test from 'node:test';
import assert from 'node:assert/strict';
import {
  emptySnapshot,
  type Project,
  type Brief,
  type Chat,
  type Snapshot,
  type Change,
  type Mutation,
} from '../../packages/core/src/model.ts';
import { overlay } from '../../packages/core/src/rules.ts';
import { projectSavePlan, folderSavePlan, type ProjectDraft } from '../src/features/projects/projectEditorPlan.ts';
import {
  createFolderPlan,
  dropShelfPlan,
  dropFingerprint,
  releaseFolderPlan,
  projectPatchPlan,
} from '../src/features/projects/shelfMutationPlan.ts';
import { EditorDraftSession, type DraftEnvelope } from '../src/features/projects/editorDraftSession.ts';
import { DialogDismiss } from '../src/ui/dialogDismiss.ts';
function apply(data: Snapshot, changes: Change[]) {
  return overlay(data, changes.map((c) => ({ ...c, key: c.key ?? 'id' })) as Mutation[]);
}
function fixture() {
  const data = emptySnapshot();
  data.shelves = [
    { id: 's', name: 'apps', position: 0 },
    { id: 't', name: 'other', position: 1 },
  ];
  data.folders = [{ id: 'f', name: 'folder', shelf_id: 's', position: 0, pinned: false }];
  data.projects = [
    {
      id: 'p',
      name: 'project',
      color: '#22D3EE',
      icon: 'p-spark',
      shelf_id: 's',
      folder_id: 'f',
      position: 0,
      pinned: false,
      repo_path: null,
      repo_url: null,
      view: 'state',
      folded_sections: [],
      art_kind: null,
      art_path: null,
      art_original_path: null,
      art_name: null,
      art_crop: null,
    } as Project,
  ];
  return data;
}
function draft(base: Project | null = fixture().projects[0]): ProjectDraft {
  return {
    id: base?.id ?? 'new',
    base,
    baseArt: null,
    baseColours: [],
    name: base?.name ?? 'new project',
    color: base?.color ?? '#22D3EE',
    icon: base?.icon ?? 'spark',
    pinned: base?.pinned ?? false,
    path: base?.repo_path ?? '',
    url: base?.repo_url ?? '',
    shelf: base?.shelf_id ?? 's',
    folderId: base?.folder_id ?? null,
    art: null,
    customColours: [],
  };
}
test('editor patches touched fields and preserves newer untouched fields', () => {
  const data = fixture(),
    form = draft(structuredClone(data.projects[0]));
  form.name = 'renamed';
  data.projects[0].repo_url = 'https://example.com/new';
  data.projects[0].pinned = true;
  const result = apply(data, projectSavePlan(data, 'u', form).changes).projects[0];
  assert.equal(result.name, 'renamed');
  assert.equal(result.pinned, true);
  assert.equal(result.repo_url, 'https://example.com/new');
});
test('same-field peer edit rejects; removed project never resurrects', () => {
  const data = fixture(),
    form = draft(structuredClone(data.projects[0]));
  form.name = 'mine';
  data.projects[0].name = 'theirs';
  assert.throws(() => projectSavePlan(data, 'u', form), /another view/);
  data.projects = [];
  assert.throws(() => projectSavePlan(data, 'u', form), /removed/);
});
test('editor retains concurrent folder release when editing name only', () => {
  const data = fixture(),
    form = draft(structuredClone(data.projects[0]));
  form.name = 'mine';
  data.projects[0].folder_id = null;
  data.folders = [];
  assert.equal(apply(data, projectSavePlan(data, 'u', form).changes).projects[0].folder_id, null);
});
test('creation retries stable identity without duplicate project', () => {
  const data = fixture(),
    form = draft(null),
    plan = projectSavePlan(data, 'u', form);
  const after = apply(data, plan.changes),
    retry = projectSavePlan(after, 'u', form);
  assert.equal(after.projects.filter((p) => p.id === form.id).length, 1);
  assert.deepEqual(retry.changes, []);
});
test('creation undo refuses to orphan content added since creation', () => {
  const data = fixture(),
    form = draft(null),
    plan = projectSavePlan(data, 'u', form),
    after = apply(data, plan.changes);
  after.briefs.push({ id: 'b', project_id: form.id } as Brief);
  assert.throws(() => plan.undo(after), /new content/);
});
test('project shelf change clears folder and undo restores original parent', () => {
  const data = fixture(),
    form = draft();
  form.shelf = 't';
  const plan = projectSavePlan(data, 'u', form),
    after = apply(data, plan.changes);
  assert.equal(after.projects[0].folder_id, null);
  assert.equal(after.projects[0].shelf_id, 't');
  const restored = apply(after, plan.undo(after));
  assert.equal(restored.projects[0].folder_id, 'f');
  assert.equal(restored.projects[0].shelf_id, 's');
});
test('missing destination and changed parent reject before writes', () => {
  const data = fixture(),
    form = draft(null);
  form.folderId = 'removed';
  assert.throws(() => projectSavePlan(data, 'u', form), /folder/);
  form.folderId = null;
  form.shelf = 'removed';
  assert.throws(() => projectSavePlan(data, 'u', form), /shelf/);
});
test('folder shelf move carries children and undo restores entire group', () => {
  const data = fixture(),
    folder = data.folders[0],
    plan = folderSavePlan(data, { id: folder.id, base: folder, name: 'renamed', pinned: true, shelf: 't' }),
    after = apply(data, plan.changes);
  assert.equal(after.projects[0].shelf_id, 't');
  assert.equal(after.folders[0].shelf_id, 't');
  const restored = apply(after, plan.undo(after));
  assert.deepEqual(restored.folders, data.folders);
  assert.deepEqual(restored.projects, data.projects);
});
test('folder move undo rejects newly added children', () => {
  const data = fixture(),
    folder = data.folders[0],
    plan = folderSavePlan(data, { id: folder.id, base: folder, name: folder.name, pinned: false, shelf: 't' }),
    after = apply(data, plan.changes);
  after.projects.push({ ...after.projects[0], id: 'new-child' });
  assert.throws(() => plan.undo(after), /contents changed/);
});
test('folder release appends root order and undo keeps unrelated rename', () => {
  const data = fixture();
  data.projects.push({ ...data.projects[0], id: 'root', folder_id: null, position: 20 });
  const plan = releaseFolderPlan(data, 'f'),
    after = apply(data, plan.changes);
  assert.equal(after.projects[0].position, 21);
  after.projects[0].name = 'newer name';
  const restored = apply(after, plan.undo(after));
  assert.equal(restored.projects[0].folder_id, 'f');
  assert.equal(restored.projects[0].name, 'newer name');
});
test('release undo rejects later project movement', () => {
  const data = fixture(),
    plan = releaseFolderPlan(data, 'f'),
    after = apply(data, plan.changes);
  after.projects[0].shelf_id = 't';
  assert.throws(() => plan.undo(after), /changed since/);
});
test('drop project detaches and restores briefs/chats without losing edits', () => {
  const data = fixture();
  data.briefs = [{ id: 'b', project_id: 'p', text: 'before' } as Brief];
  data.chats = [{ id: 'c', project_id: 'p' } as Chat];
  const plan = dropShelfPlan(data, 'projects', 'p'),
    after = apply(data, plan.changes);
  assert.equal(after.briefs[0].project_id, null);
  assert.equal(after.chats[0].project_id, null);
  after.briefs[0].text = 'after';
  const restored = apply(after, plan.undo(after));
  assert.equal(restored.briefs[0].project_id, 'p');
  assert.equal(restored.briefs[0].text, 'after');
  assert.equal(restored.chats[0].project_id, 'p');
});
test('drop folder undo restores parent before children', () => {
  const data = fixture(),
    plan = dropShelfPlan(data, 'folders', 'f'),
    after = apply(data, plan.changes);
  assert.equal(after.projects[0].folder_id, null);
  const restored = apply(after, plan.undo(after));
  assert.deepEqual(restored.folders, data.folders);
  assert.deepEqual(restored.projects, data.projects);
});
test('drop refuses changed confirmation contents and later reassignment', () => {
  const data = fixture(),
    expected = dropFingerprint(data, 'projects', 'p');
  data.briefs.push({ id: 'b', project_id: 'p' } as Brief);
  assert.throws(() => dropShelfPlan(data, 'projects', 'p', expected), /confirming/);
  const plan = dropShelfPlan(data, 'projects', 'p'),
    after = apply(data, plan.changes);
  after.briefs[0].project_id = 'another';
  assert.throws(() => plan.undo(after), /changed since/);
});
test('stale menu toggle rejects without overwriting later choice', () => {
  const data = fixture(),
    expected = structuredClone(data.projects[0]);
  data.projects[0].pinned = true;
  assert.throws(() => projectPatchPlan(data, 'p', { pinned: true }, expected), /changed/);
});
test('artwork save writes project columns and undo restores the previous art', () => {
  const data = fixture(),
    form = draft(),
    art = { kind: 'svg', name: 'mark.svg', source: 'data:image/svg+xml;base64,QQ==', original: 'data:image/svg+xml;base64,QQ==' };
  form.art = art as never;
  const uploaded = { art_kind: 'svg', art_path: 'u/project-art/p/n', art_original_path: null, art_name: 'mark.svg', art_crop: null } as const;
  const plan = projectSavePlan(data, 'u', form, uploaded),
    after = apply(data, plan.changes);
  assert.equal(after.projects[0].art_path, 'u/project-art/p/n');
  const restored = apply(after, plan.undo(after)).projects[0];
  assert.equal(restored.art_path, null);
  assert.equal(restored.art_kind, null);
});
function storage() {
  let value: DraftEnvelope<string> | null = null,
    n = 0;
  return {
    read: async () => structuredClone(value),
    update: async (change: (old: DraftEnvelope<string> | null) => DraftEnvelope<string> | null) => {
      value = change(value);
    },
    id: () => String(++n),
  };
}
const valid = (v: unknown): v is string => typeof v === 'string';
test('draft saves serialize; reload recovers latest; cancel removes draft', async () => {
  const disk = storage(),
    first = new EditorDraftSession(disk, disk.id);
  await first.load('', valid);
  await Promise.all([first.save('one'), first.save('two')]);
  const second = new EditorDraftSession(disk, disk.id);
  assert.equal(await second.load('', valid), 'two');
  await second.clear();
  assert.equal(await disk.read(), null);
});
test('older editor cannot overwrite or clear peer recovery draft', async () => {
  const disk = storage(),
    first = new EditorDraftSession(disk, disk.id),
    second = new EditorDraftSession(disk, disk.id);
  await first.load('', valid);
  await first.save('first');
  await second.load('', valid);
  await second.save('second');
  await assert.rejects(first.save('stale'), /another editor/);
  await assert.rejects(first.flush(), /another editor/);
  await first.clear();
  assert.equal((await disk.read())?.value, 'second');
});
test('draft persistence failure blocks flush until retry succeeds', async () => {
  const disk = storage();
  let failed = true;
  const session = new EditorDraftSession(
    {
      ...disk,
      update: async (change) => {
        if (failed) throw new Error('quota');
        await disk.update(change);
      },
    },
    disk.id,
  );
  await session.load('', valid);
  await assert.rejects(session.save('kept'), /quota/);
  await assert.rejects(session.flush(), /quota/);
  failed = false;
  await session.save('kept');
  await session.flush();
  assert.equal((await disk.read())?.value, 'kept');
});
test('nested dismissal clears only corresponding editor draft', async () => {
  const dismiss = new DialogDismiss(),
    seen: string[] = [];
  const unbind = dismiss.bind('outer', () => {
    seen.push('outer');
  });
  await dismiss.fire('crop');
  assert.deepEqual(seen, []);
  await dismiss.fire('outer');
  assert.deepEqual(seen, ['outer']);
  unbind();
  await dismiss.fire('outer');
  assert.deepEqual(seen, ['outer']);
});

test('folder creation uses current order and stable retry identity', () => {
  const data = fixture();
  data.folders[0].position = 12;
  const plan = createFolderPlan(data, 'new-folder', 's', ' made '),
    after = apply(data, plan.changes);
  assert.equal(after.folders[1].position, 13);
  assert.deepEqual(createFolderPlan(after, 'new-folder', 's', 'made').changes, []);
  assert.throws(() => createFolderPlan(data, 'other', 'removed', 'name'), /shelf removed/);
});
test('folder creation undo refuses later children', () => {
  const data = fixture(),
    plan = createFolderPlan(data, 'new-folder', 's', 'made'),
    after = apply(data, plan.changes);
  after.projects[0].folder_id = 'new-folder';
  assert.throws(() => plan.undo(after), /new projects/);
});
