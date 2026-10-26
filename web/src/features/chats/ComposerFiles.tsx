import { useEffect, useRef } from 'react';
import { Icon } from '../../ui/Icon';
function DraftFile({ file, remove }: { file: File; remove: () => void }) {
  const picture = file.type.startsWith('image/'),
    image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!file.type.startsWith('image/')) return;
    const object = URL.createObjectURL(file);
    if (image.current) image.current.src = object;
    return () => URL.revokeObjectURL(object);
  }, [file]);
  return (
    <div className={'composer-attachment' + (picture ? ' picture-attachment' : '')}>
      {picture ? (
        <img ref={image} alt={file.name} />
      ) : (
        <>
          <Icon name="attach" size={15} />
          <span>{file.name}</span>
          <small>{Math.max(1, Math.ceil(file.size / 1024))} KB</small>
        </>
      )}
      <button aria-label={'remove attachment ' + file.name} onClick={remove}>
        <Icon name="close" size={12} />
      </button>
    </div>
  );
}
export function ComposerFiles({ files, remove }: { files: File[]; remove: (file: File) => void }) {
  return files.length ? (
    <div className="composer-files">
      {files.map((file, index) => (
        <DraftFile key={index} file={file} remove={() => remove(file)} />
      ))}
    </div>
  ) : null;
}
