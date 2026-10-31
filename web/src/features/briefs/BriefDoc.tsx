import { safeExternal, type Doc } from '@brief/core';
import { useStore } from '../../data/Store';
import { useNavigation } from '../../navigation/Navigation';
import { useUI } from '../../ui/UI';
import { PrototypeIcon } from '../../ui/PrototypeIcon';

export function BriefDoc({ doc }: { doc: Doc }) {
  const store = useStore(),
    nav = useNavigation(),
    ui = useUI(),
    url = safeExternal(doc.ref),
    title = doc.label ?? doc.ref;
  const open = (beside = false) => {
    if (url) {
      if (beside) nav.open('/preview?url=' + encodeURIComponent(url), title, { beside: true });
      else window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      const pc =
        store.data.pcs.find((pc) => pc.id === store.data.user_settings[0]?.selected_pc_id) ?? store.data.pcs[0];
      if (!pc) {
        ui.toast('pair with your pc to open a repo path');
        return;
      }
      nav.open('/desk?path=' + encodeURIComponent(doc.ref), 'desk', { beside });
    }
  };
  const copy = async () => {
    await navigator.clipboard.writeText(doc.ref);
    ui.toast('doc copied');
  };
  const detach = async () => {
    const undo = await store.defer([{ table: 'brief_docs', verb: 'delete', row: { id: doc.id } }]);
    ui.toast('doc detached', undo);
  };
  const menu = (point?: { x: number; y: number }) =>
    ui.menu(
      title,
      [
        { label: 'open', icon: 'arrow', action: () => open() },
        { label: 'open beside', icon: 'split', action: () => open(true) },
        { label: 'copy', icon: 'copy', action: copy },
        { label: 'detach', icon: 'close', action: detach },
      ],
      point,
    );
  return (
    <div
      className="brief-doc"
      role="group"
      tabIndex={0}
      aria-label={title}
      onContextMenu={(event) => {
        event.preventDefault();
        menu({ x: event.clientX, y: event.clientY });
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter') {
          event.preventDefault();
          open(event.ctrlKey || event.metaKey);
        }
        if (event.key === 'F10' && event.shiftKey) {
          event.preventDefault();
          menu();
        }
      }}
    >
      <button className="brief-doc-main" onClick={() => open()}>
        <span className="doc-favicon">
          <PrototypeIcon source="brief" name={url ? 'link' : 'branch'} size={20} />
        </span>
        <span>
          <b>{title}</b>
          <small>{url ? new URL(url).host : doc.ref}</small>
        </span>
      </button>
      <div className="doc-tools">
        <button aria-label={'open ' + title} onClick={() => open()}>
          <PrototypeIcon source="brief" name="ext" size={14} />
        </button>
        <button aria-label={'open beside ' + title} onClick={() => open(true)}>
          <PrototypeIcon source="brief" name="v-board" size={14} />
        </button>
        <button aria-label={'copy ' + title} onClick={() => void copy().catch(ui.report)}>
          <PrototypeIcon source="brief" name="copyi" size={14} />
        </button>
        <button aria-label={'detach ' + title} onClick={() => void detach().catch(ui.report)}>
          <PrototypeIcon source="brief" name="x" size={14} />
        </button>
      </div>
    </div>
  );
}
