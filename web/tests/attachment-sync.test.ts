import test from 'node:test';
import assert from 'node:assert/strict';
import type { Mutation } from '../../packages/core/src/model.ts';
import { attachmentPath, syncAttachments } from '../src/data/attachments.ts';
import { createSyncRetry } from '../src/data/syncRetry.ts';

const broken = {
  id: 'mutation',
  batch: 'batch:0',
  table: 'attachments',
  verb: 'upsert',
  key: 'id',
  row: {
    id: 'attachment',
    user_id: 'owner',
    brief_id: 'brief',
    storage_path: 'owner/attachment/{ED165018-81D9-47E4-BBAF-2C22BD43724E}.png',
    name: '{ED165018-81D9-47E4-BBAF-2C22BD43724E}.png',
    mime_type: 'image/png',
  },
} as Mutation;

test('new attachment keys support clipboard braces, Unicode and path-like filenames', () => {
  for (const name of ['{ED165018}.png', 'zażółć 🦖.png', '../a/b%20.png', '', '...', 'x'.repeat(400)]) {
    const path = attachmentPath('owner', 'attachment', name);
    assert.match(path, /^owner\/attachment\/[A-Za-z0-9._-]+$/);
    assert.ok(path.length < 220);
  }
});

test('queued invalid key is durably repaired before upload and RPC sees matching path', async () => {
  const calls: string[] = [];
  const blob = new Blob(['png'], { type: 'image/png' });
  const result = await syncAttachments([broken], {
    readBlob: async () => blob,
    savePath: async (id, oldPath, path) => {
      assert.equal(id, broken.id);
      assert.equal(oldPath, broken.row.storage_path);
      calls.push('save:' + path);
    },
    upload: async (path, body, mime) => {
      assert.equal(body, blob);
      assert.equal(mime, 'image/png');
      calls.push('upload:' + path);
    },
  });
  const path = String(result[0].row.storage_path);
  assert.deepEqual(calls, ['save:' + path, 'upload:' + path]);
  assert.equal(result[0].row.name, broken.row.name);
  assert.notEqual(path, broken.row.storage_path);
});

test('valid queued paths and remote-only copied attachment references stay unchanged', async () => {
  const valid = { ...broken, row: { ...broken.row, storage_path: 'owner/attachment/valid (1).png' } };
  const ports = {
    readBlob: async () => new Blob(['png']),
    savePath: async () => assert.fail('must not rewrite existing valid object'),
    upload: async (path: string) => assert.equal(path, valid.row.storage_path),
  };
  assert.equal((await syncAttachments([valid], ports))[0], valid);
  assert.equal(
    (
      await syncAttachments([broken], {
        ...ports,
        readBlob: async () => undefined,
        upload: async () => assert.fail('remote copy must not upload'),
      })
    )[0],
    broken,
  );
});

test('upload failure preserves repaired queued mutation for retry', async () => {
  let saved = '';
  await assert.rejects(
    syncAttachments([broken], {
      readBlob: async () => new Blob(['png']),
      savePath: async (_id, _old, path) => {
        saved = path;
      },
      upload: async () => {
        throw new Error('network');
      },
    }),
    /network/,
  );
  assert.ok(saved);
  assert.ok(!saved.includes('{'));
});

test('copied references in the same batch follow the repaired object', async () => {
  const copy = { ...broken, id: 'copy-mutation', row: { ...broken.row, id: 'copy-attachment' } };
  const result = await syncAttachments([broken, copy], {
    readBlob: async (id) => (id === broken.row.id ? new Blob(['png']) : undefined),
    savePath: async () => {},
    upload: async () => {},
  });
  assert.equal(result[1].row.storage_path, result[0].row.storage_path);
  assert.notEqual(result[1].row.storage_path, broken.row.storage_path);
});

test('retry backs off to one minute; success or explicit retry resets delay', () => {
  const retry = createSyncRetry();
  assert.ok(retry.ready(0));
  retry.fail(0);
  assert.equal(retry.ready(1000), false);
  assert.equal(retry.ready(2000), true);
  for (let i = 0; i < 20; i++) retry.fail(10000);
  assert.equal(retry.ready(69999), false);
  assert.equal(retry.ready(70000), true);
  retry.reset();
  assert.ok(retry.ready(0));
});
