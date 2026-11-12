import { strToU8, zipSync } from 'fflate';
import { exportDocument, type ExportData, type ExportFormat, type ExportScope } from './exportDocument.ts';
import type { Attachment } from './model.ts';

export async function exportArchive(data: ExportData, scope: ExportScope, format: ExportFormat, readFile: (file: Attachment) => Promise<Uint8Array>, at?: string) {
  const plan = exportDocument(data, scope, format, at);
  const files: Record<string, Uint8Array> = Object.create(null);
  files[`${plan.name}.${format}`] = strToU8(plan.content);
  if (format !== 'json') files['manifest.json'] = strToU8(JSON.stringify(plan.document, null, 2) + '\n');
  for (const item of plan.files) {
    try { files[item.path] = await readFile(item.file); }
    catch { throw new Error(`could not export attachment “${item.file.name}” · try again when the file is available`); }
  }
  return { name: plan.name + '.zip', bytes: zipSync(files, { level: 0 }) };
}
