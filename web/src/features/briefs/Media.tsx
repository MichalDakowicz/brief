import type { Brief } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { BriefGallery } from './BriefGallery';
import { downloadAttachment } from './downloadAttachment';
export function Media({ brief }: { brief: Brief }) {
  const store = useStore(),
    ui = useUI(),
    files = store.data.attachments.filter((a) => a.brief_id === brief.id),
    rawOrder = store.data.user_settings[0]?.preferences.webBriefPictureOrder,
    order =
      rawOrder && typeof rawOrder === 'object' && Array.isArray((rawOrder as Record<string, unknown>)[brief.id])
        ? (rawOrder as Record<string, string[]>)[brief.id]
        : [],
    pictures = files
      .filter(
        (file) =>
          file.mime_type.startsWith('image/') &&
          !store.data.brief_lines.some((line) => line.id === file.id && line.brief_id === brief.id),
      )
      .sort(
        (a, b) =>
          (order.includes(a.id) ? order.indexOf(a.id) : order.length) -
          (order.includes(b.id) ? order.indexOf(b.id) : order.length),
      );
  return (
    <div className="media">
      {pictures.length > 0 && <BriefGallery files={pictures} />}
      {files
        .filter((file) => !file.mime_type.startsWith('image/'))
        .map((file) => (
          <Button
            key={file.id}
            icon="attach"
            onClick={() => void downloadAttachment(file, store.userId, store.preview).catch(ui.report)}
          >
            {file.name}
            <Icon name="download" size={14} />
          </Button>
        ))}
    </div>
  );
}
