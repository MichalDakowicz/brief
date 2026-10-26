import test from 'node:test';
import assert from 'node:assert/strict';
import { createDraftFiles } from '../src/features/capture/draftFiles.ts';
import { readDraftFileRecord, type DraftFileRecord } from '../src/features/capture/draftFileChanges.ts';

const file = (name: string) => new File([name], name, { type: 'text/plain' });
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
function database(initial: unknown = []) {
  let stored = initial,
    lock = Promise.resolve(),
    count = 0;
  return {
    read: async () => stored,
    files: () => readDraftFileRecord<File>(stored).entries.map((entry) => entry.value),
    count: () => count,
    update: (apply: (value: unknown) => DraftFileRecord<File>) => {
      const operation = lock.then(() => {
        const next = apply(stored);
        stored = next;
        count++;
        return next;
      });
      lock = operation.then(
        () => {},
        () => {},
      );
      return operation;
    },
  };
}
const names = (files: File[]) => files.map((item) => item.name);

test('early additions merge with restored files, including file bytes', async () => {
  const saved = file('saved'),
    added = file('added'),
    read = deferred<unknown>(),
    db = database([saved]);
  const draft = createDraftFiles([], { ...db, read: () => read.promise });
  const restoring = draft.restore();
  draft.set((files) => [...files, added]);
  assert.equal(draft.snapshot().ready, false);
  assert.equal(db.count(), 0);
  read.resolve([saved]);
  await restoring;
  await draft.settled();
  assert.deepEqual(names(db.files()), ['saved', 'added']);
  assert.equal(await draft.snapshot().files[0].text(), 'saved');
});

test('removing incoming files during restore preserves unseen saved attachments', async () => {
  const incoming = file('incoming'),
    saved = file('saved'),
    read = deferred<unknown>(),
    db = database([saved]);
  const draft = createDraftFiles([incoming], { ...db, read: () => read.promise });
  const restoring = draft.restore();
  draft.set([]);
  read.resolve([saved]);
  await restoring;
  await draft.settled();
  assert.deepEqual(names(db.files()), ['saved']);
});

test('repeat restoration does not duplicate incoming files or rewrite untouched drafts', async () => {
  const db = database([file('saved')]),
    incoming = file('incoming');
  const draft = createDraftFiles([incoming], db);
  await Promise.all([draft.restore(), draft.restore()]);
  await draft.settled();
  await draft.restore();
  assert.deepEqual(names(db.files()), ['saved', 'incoming']);
  assert.equal(db.count(), 1);
  const untouched = createDraftFiles([], db);
  await untouched.restore();
  await untouched.settled();
  assert.equal(db.count(), 1);
});

test('slow writes stay ordered through removal', async () => {
  const gate = deferred<void>(),
    db = database(),
    added = file('added');
  let first = true;
  const draft = createDraftFiles([], {
    ...db,
    update: async (apply) => {
      if (first) {
        first = false;
        await gate.promise;
      }
      return db.update(apply);
    },
  });
  await draft.restore();
  draft.set([added]);
  const removed = draft.remove([added]);
  gate.resolve();
  await removed;
  await draft.settled();
  assert.deepEqual(db.files(), []);
});

test('failed read keeps local edits and supports retry without overwriting storage', async () => {
  const db = database([file('saved')]),
    added = file('added');
  let reads = 0;
  const draft = createDraftFiles([], {
    ...db,
    read: async () => {
      if (++reads === 1) throw new Error('read failed');
      return db.read();
    },
  });
  draft.set([added]);
  await draft.restore();
  assert.equal(draft.snapshot().ready, false);
  await draft.restore();
  await draft.settled();
  assert.deepEqual(names(db.files()), ['saved', 'added']);
});

test('failed write retains local files and explicit retry clears error after durability', async () => {
  const db = database();
  let attempts = 0;
  const draft = createDraftFiles([], {
    ...db,
    update: async (apply) => {
      if (++attempts === 1) throw new Error('quota');
      return db.update(apply);
    },
  });
  await draft.restore();
  draft.set([file('added')]);
  await assert.rejects(draft.settled(), /quota/);
  assert.deepEqual(names(draft.snapshot().files), ['added']);
  await draft.restore();
  await draft.settled();
  assert.equal(draft.snapshot().error, null);
  assert.deepEqual(names(db.files()), ['added']);
});

test('concurrent additions from stale peer snapshots both survive and refresh', async () => {
  const db = database(),
    left = createDraftFiles([], db),
    right = createDraftFiles([], db);
  await Promise.all([left.restore(), right.restore()]);
  left.set([file('left')]);
  right.set([file('right')]);
  await Promise.all([left.settled(), right.settled()]);
  await Promise.all([left.refresh(), right.refresh()]);
  assert.deepEqual(names(left.snapshot().files), ['left', 'right']);
  assert.deepEqual(names(right.snapshot().files), ['left', 'right']);
});

test('targeted clear preserves unseen peer additions and undo preserves later files', async () => {
  const db = database([file('sent')]),
    left = createDraftFiles([], db),
    right = createDraftFiles([], db);
  await Promise.all([left.restore(), right.restore()]);
  const submitted = [...left.snapshot().files];
  right.set((files) => [...files, file('later')]);
  await right.settled();
  await left.remove(submitted);
  assert.deepEqual(names(db.files()), ['later']);
  left.set((files) => [...files, ...submitted]);
  await left.settled();
  assert.deepEqual(names(db.files()), ['later', 'sent']);
});

test('crop started before peer removal cannot resurrect removed attachment', async () => {
  const db = database([file('original')]),
    left = createDraftFiles([], db),
    right = createDraftFiles([], db);
  await Promise.all([left.restore(), right.restore()]);
  const cropSource = left.snapshot().files[0];
  await right.remove(right.snapshot().files);
  await assert.rejects(left.replace(cropSource, file('crop')), /changed in another view/);
  assert.deepEqual(db.files(), []);
  await left.restore();
  assert.deepEqual(db.files(), []);
});

test('stale crop reports conflict without dropping independent pending addition', async () => {
  const db = database([file('original')]),
    left = createDraftFiles([], db),
    right = createDraftFiles([], db);
  await Promise.all([left.restore(), right.restore()]);
  const cropSource = left.snapshot().files[0];
  await right.replace(right.snapshot().files[0], file('peer crop'));
  const stale = left.replace(cropSource, file('stale crop'));
  left.set((files) => [...files, file('independent')]);
  await assert.rejects(stale, /changed in another view/);
  await left.settled();
  assert.deepEqual(names(db.files()), ['peer crop', 'independent']);
});

test('stale removal does not discard newer crop at same identity', async () => {
  const db = database([file('original')]),
    left = createDraftFiles([], db),
    right = createDraftFiles([], db);
  await Promise.all([left.restore(), right.restore()]);
  const old = left.snapshot().files;
  await right.replace(right.snapshot().files[0], file('new crop'));
  await assert.rejects(left.remove(old), /changed in another view/);
  assert.deepEqual(names(db.files()), ['new crop']);
});

test('late peer read cannot overwrite a newly committed local write', async () => {
  const db = database(),
    gate = deferred<unknown>();
  let reads = 0;
  const draft = createDraftFiles([], { ...db, read: () => (++reads === 2 ? gate.promise : db.read()) });
  await draft.restore();
  const refreshing = draft.refresh();
  await Promise.resolve();
  draft.set([file('new')]);
  await draft.settled();
  gate.resolve([]);
  await refreshing;
  assert.deepEqual(names(draft.snapshot().files), ['new']);
});

test('corrupt draft envelope is rejected without overwriting stored attachments', async () => {
  const db = database({
    version: 1,
    entries: [
      { id: 'same', revision: '1' },
      { id: 'same', revision: '2' },
    ],
  });
  const draft = createDraftFiles([], db);
  await draft.restore();
  assert.equal(draft.snapshot().ready, false);
  assert.match(String(draft.snapshot().error), /could not be restored/);
  assert.equal(db.count(), 0);
});

test('submission validation rejects same-name files after peer crop or removal', async () => {
  const db = database([file('same-name')]),
    left = createDraftFiles([], db),
    right = createDraftFiles([], db);
  await Promise.all([left.restore(), right.restore()]);
  const submitted = left.snapshot().files;
  assert.equal(await left.matches(submitted), true);
  await right.replace(right.snapshot().files[0], file('same-name'));
  assert.equal(await left.matches(submitted), false);
  await right.remove(right.snapshot().files);
  assert.equal(await left.matches(submitted), false);
});

test('submission validation detects unseen peer additions before accepting partial capture', async () => {
  const db = database(),
    left = createDraftFiles([], db),
    right = createDraftFiles([], db);
  await Promise.all([left.restore(), right.restore()]);
  assert.equal(await left.matches([]), true);
  right.set([file('new')]);
  await right.settled();
  assert.equal(await left.matches([]), false);
});
