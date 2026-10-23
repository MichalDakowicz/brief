import { useEffect, useEffectEvent, useRef, useState, type SetStateAction } from 'react';
import { getRecord, putRecord } from '../../data/persistence';
import { useUI } from '../../ui/UI';
export function useDraftFiles(key: string, initial: File[] = []) {
  const [files, render] = useState<File[]>(initial),
    current = useRef(initial),
    version = useRef(0),
    ui = useUI(),
    report = useEffectEvent(ui.report),
    [first] = useState(initial);
  useEffect(() => {
    let active = true;
    if (first.length) {
      void putRecord(key, first).catch(report);
    } else {
      const start = version.current;
      void getRecord<File[]>(key)
        .then((saved) => {
          if (active && version.current === start && saved) {
            current.current = saved;
            render(saved);
          }
        })
        .catch(report);
    }
    return () => {
      active = false;
    };
  }, [key, first]);
  const setFiles = (action: SetStateAction<File[]>) => {
    const next = typeof action === 'function' ? action(current.current) : action;
    version.current++;
    current.current = next;
    render(next);
    void putRecord(key, next).catch(ui.report);
  };
  return [files, setFiles] as const;
}
