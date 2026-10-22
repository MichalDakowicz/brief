import type { Brief } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { Picture } from './Picture';
import { downloadAttachment } from './downloadAttachment';
export function Media({ brief }: { brief: Brief }) {
  const store = useStore(),
    ui = useUI(),
    files = store.data.attachments.filter((a) => a.brief_id === brief.id);
  return (
    <div className="media">
      {files.map((file) =>
        file.mime_type.startsWith('image/') ? (
          <Picture file={file} key={file.id} />
        ) : (
          <Button
            key={file.id}
            icon="attach"
            onClick={() => void downloadAttachment(file, store.userId, store.preview).catch(ui.report)}
          >
            {file.name}
            <Icon name="download" size={14} />
          </Button>
        ),
      )}
    </div>
  );
}
