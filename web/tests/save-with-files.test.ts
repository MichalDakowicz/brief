import test from 'node:test';
import assert from 'node:assert/strict';
import { saveWithFiles } from '../src/data/saveWithFiles.ts';
import type { Change } from '../../packages/core/src/model.ts';
import type { PictureCrop } from '../src/data/pictureCrop.ts';
const parent: Change = {
  table: 'chat_messages',
  verb: 'upsert',
  row: { id: 'message', chat_id: 'chat', text: 'hello' },
};

test('send accepts parent and every attachment together after blobs are durable', async () => {
  const events: string[] = [],
    batches: Change[][] = [];
  let id = 0;
  await saveWithFiles(
    'owner',
    [parent],
    [
      { file: new File(['first'], '{first}.png', { type: 'image/png' }), parent: { chat_id: 'chat' } },
      { file: new File(['second'], 'second.txt'), parent: { chat_id: 'chat' } },
    ],
    {
      id: () => 'file-' + ++id,
      saveBlob: async (id) => {
        events.push(id);
      },
      transact: async (changes) => {
        events.push('accept');
        batches.push(changes);
      },
    },
  );
  assert.deepEqual(events, ['file-1', 'file-2', 'accept']);
  assert.equal(batches.length, 1);
  assert.equal(batches[0].length, 3);
  assert.equal(batches[0][0], parent);
  assert.equal(batches[0][1].row.storage_path, 'owner/file-1/_first_.png');
  assert.equal(batches[0][2].row.mime_type, 'application/octet-stream');
});

test('local blob failure never accepts parent or partial attachment metadata', async () => {
  let accepted = false,
    saved = 0;
  await assert.rejects(
    saveWithFiles(
      'owner',
      [parent],
      [
        { file: new File(['first'], 'one.txt'), parent: { chat_id: 'chat' } },
        { file: new File(['second'], 'two.txt'), parent: { chat_id: 'chat' } },
      ],
      {
        id: () => String(saved),
        saveBlob: async () => {
          if (++saved === 2) throw new Error('quota');
        },
        transact: async () => {
          accepted = true;
        },
      },
    ),
    /quota/,
  );
  assert.equal(accepted, false);
});

test('invalid attachment parent rejects before saving any file', async () => {
  let saved = false;
  await assert.rejects(
    saveWithFiles(
      'owner',
      [parent],
      [{ file: new File(['x'], 'one.txt'), parent: { brief_id: 'brief', chat_id: 'chat' } }],
      {
        id: () => 'file',
        saveBlob: async () => {
          saved = true;
        },
        transact: async () => {},
      },
    ),
    /exactly one parent/,
  );
  assert.equal(saved, false);
});

test('crop preserves original before accepting replacement and returns attachment for undo', async () => {
  const events: string[] = [],
    batches: Change[][] = [];
  const remove: Change = { table: 'attachments', verb: 'delete', row: { id: 'old' } };
  const attachments = await saveWithFiles(
    'owner',
    [remove],
    [
      {
        file: new File(['crop'], 'crop.png', { type: 'image/png' }),
        original: new File(['original'], 'original.png'),
        parent: { brief_id: 'brief' },
      },
    ],
    {
      id: () => 'replacement',
      saveBlob: async (id) => {
        events.push(id);
      },
      transact: async (changes) => {
        events.push('accept');
        batches.push(changes);
      },
    },
  );
  assert.deepEqual(events, ['replacement', 'replacement:original', 'accept']);
  assert.equal(batches[0][0], remove);
  assert.equal(attachments[0].id, 'replacement');
  assert.equal(attachments[0].brief_id, 'brief');
  assert.equal(attachments[0].chat_id, null);
});

test('failed original preservation keeps previous picture metadata intact', async () => {
  let accepted = false;
  await assert.rejects(
    saveWithFiles(
      'owner',
      [{ table: 'attachments', verb: 'delete', row: { id: 'old' } }],
      [
        {
          file: new File(['crop'], 'crop.png'),
          original: new File(['original'], 'original.png'),
          parent: { brief_id: 'brief' },
        },
      ],
      {
        id: () => 'replacement',
        saveBlob: async (id) => {
          if (id.endsWith(':original')) throw new Error('quota');
        },
        transact: async () => {
          accepted = true;
        },
      },
    ),
    /quota/,
  );
  assert.equal(accepted, false);
});

const crop: PictureCrop = { box: { x: 0.1, y: 0.2, width: 0.7, height: 0.5 }, rotation: 90, ratio: 'free' };

test('crop bytes, original and coordinates are durable before replacement is accepted', async () => {
  const events: string[] = [];
  await saveWithFiles(
    'owner',
    [],
    [
      {
        file: new File(['crop'], 'crop.png'),
        original: new File(['original'], 'original.png'),
        crop,
        parent: { brief_id: 'brief' },
      },
    ],
    {
      id: () => 'replacement',
      saveBlob: async (id) => {
        events.push(id);
      },
      saveCrop: async (id, saved) => {
        assert.equal(id, 'replacement');
        assert.deepEqual(saved, crop);
        events.push('crop');
      },
      transact: async () => {
        events.push('accept');
      },
    },
  );
  assert.deepEqual(events, ['replacement', 'replacement:original', 'crop', 'accept']);
});

test('crop coordinate write failure keeps existing attachment metadata intact', async () => {
  let accepted = false;
  await assert.rejects(
    saveWithFiles(
      'owner',
      [{ table: 'attachments', verb: 'delete', row: { id: 'old' } }],
      [
        {
          file: new File(['crop'], 'crop.png'),
          original: new File(['original'], 'original.png'),
          crop,
          parent: { brief_id: 'brief' },
        },
      ],
      {
        id: () => 'replacement',
        saveBlob: async () => {},
        saveCrop: async () => {
          throw new Error('quota');
        },
        transact: async () => {
          accepted = true;
        },
      },
    ),
    /quota/,
  );
  assert.equal(accepted, false);
});

test('crop without original is rejected before any file or metadata is written', async () => {
  let writes = 0;
  await assert.rejects(
    saveWithFiles('owner', [], [{ file: new File(['crop'], 'crop.png'), crop, parent: { brief_id: 'brief' } }], {
      id: () => 'replacement',
      saveBlob: async () => {
        writes++;
      },
      saveCrop: async () => {
        writes++;
      },
      transact: async () => {
        writes++;
      },
    }),
    /crop needs valid coordinates, original and durable storage/,
  );
  assert.equal(writes, 0);
});
