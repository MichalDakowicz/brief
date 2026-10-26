import type { Attachment, Snapshot, Change, Table, Row } from '@brief/core';
import type { FileWrite } from './saveWithFiles';
export type StoreValue = {
  data: Snapshot;
  userId: string;
  ready: boolean;
  pending: number;
  error: string | null;
  syncing: boolean;
  preview: boolean;
  transact: (changes: Change[]) => Promise<void>;
  mutate: (table: Table, verb: Change['verb'], row: Row, key?: string) => Promise<void>;
  defer: (changes: Change[]) => Promise<() => void>;
  refresh: () => Promise<void>;
  retry: () => Promise<void>;
  upload: (file: File, parent: { brief_id?: string; chat_id?: string }) => Promise<void>;
  saveWithFiles: (changes: Change[], files: FileWrite[]) => Promise<Attachment[]>;
};
