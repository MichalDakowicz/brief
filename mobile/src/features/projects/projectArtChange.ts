import * as Crypto from 'expo-crypto';
import type { Change } from '../data/DataProvider';
import type { DraftPhoto } from '../../lib/draftPicture';
import type { Project } from '../../lib/model';

export const noArt = { art_kind: null, art_path: null, art_original_path: null, art_name: null, art_crop: null };

const utf8Base64 = (text: string) => btoa(unescape(encodeURIComponent(text)));
type Fields = Record<string, unknown>;

// The editor draft keeps an uploaded svg as `svg:<xml>` and a picture as a data URI;
// saving turns either into a file in the private bucket plus the shared art_* columns.
export function projectArtChange(input: { userId: string; id: string; icon: string; picture: DraftPhoto | null; keepArt: boolean; project?: Project; monochrome?: boolean }) {
  const { userId, id, icon, picture, keepArt, project, monochrome = true } = input;
  if (keepArt && project?.art_path) return { fields: { icon: project.icon, art_monochrome: monochrome } as Fields, upload: undefined, extra: [] as Change[] };
  const base = `${userId}/project-art/${id}/${Crypto.randomUUID()}`;
  if (icon.startsWith('svg:')) {
    const fields: Fields = { icon: 'term', art_kind: 'svg', art_monochrome: monochrome, art_path: base, art_original_path: null, art_name: 'icon.svg', art_crop: null };
    return { fields, upload: { base64: utf8Base64(icon.slice(4)), path: base, mime: 'image/svg+xml' }, extra: [] as Change[] };
  }
  if (icon.startsWith('data:image/')) {
    const [head = '', base64 = ''] = icon.split(',');
    const original = picture?.original;
    const fields: Fields = { icon: 'term', art_kind: 'picture', art_path: base, art_original_path: null, art_name: picture?.name ?? 'picture.jpg', art_crop: null };
    const extra: Change[] = original
      ? [{ table: 'projects', verb: 'update', key: 'id', row: { id, art_original_path: `${base}-original` }, upload: { base64: original.base64, path: `${base}-original`, mime: original.mime } }]
      : [];
    return { fields, upload: { base64, path: base, mime: head.slice(5, head.indexOf(';')) }, extra };
  }
  return { fields: { icon, ...noArt } as Fields, upload: undefined, extra: [] as Change[] };
}
