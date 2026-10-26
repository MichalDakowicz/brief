import { useEffect, useState } from 'react';
import { PrototypeIcon } from '../../ui/PrototypeIcon';
function CaptureFile({ file, remove, crop }: { file: File; remove: () => void; crop: () => void }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!file.type.startsWith('image/')) return;
    const next = URL.createObjectURL(file);
    let active = true;
    queueMicrotask(() => {
      if (active) setUrl(next);
    });
    return () => {
      active = false;
      URL.revokeObjectURL(next);
    };
  }, [file]);
  return file.type.startsWith('image/') ? (
    <figure className="capture-picture">
      <button onClick={crop} aria-label={'crop ' + file.name}>
        {url && <img src={url} alt={file.name} />}
      </button>
      <button className="remove-picture" aria-label={'remove ' + file.name} onClick={remove}>
        <PrototypeIcon source="capture" name="x" size={12} />
      </button>
    </figure>
  ) : (
    <span className="chip">
      {file.name}
      <button onClick={remove} aria-label={'remove ' + file.name}>
        ×
      </button>
    </span>
  );
}
export function CaptureFiles({
  files,
  remove,
  crop,
}: {
  files: File[];
  remove: (index: number) => void;
  crop: (file: File) => void;
}) {
  return (
    <div className="capture-files">
      {files.map((file, index) => (
        <CaptureFile file={file} key={index} remove={() => remove(index)} crop={() => crop(file)} />
      ))}
    </div>
  );
}
