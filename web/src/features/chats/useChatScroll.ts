import { useLayoutEffect, useRef, useState } from 'react';
export function useChatScroll(signature: string) {
  const stream = useRef<HTMLDivElement>(null),
    following = useRef(true),
    [follow, setFollow] = useState(true);
  const jump = () => {
    following.current = true;
    setFollow(true);
    if (stream.current) stream.current.scrollTop = stream.current.scrollHeight;
  };
  useLayoutEffect(() => {
    if (following.current && stream.current) stream.current.scrollTop = stream.current.scrollHeight;
  }, [signature]);
  useLayoutEffect(() => {
    if (!stream.current) return;
    const observer = new ResizeObserver(() => {
      if (following.current && stream.current) stream.current.scrollTop = stream.current.scrollHeight;
    });
    observer.observe(stream.current);
    if (stream.current.firstElementChild) observer.observe(stream.current.firstElementChild);
    return () => observer.disconnect();
  }, []);
  return {
    stream,
    follow,
    jump,
    onScroll: () => {
      if (!stream.current) return;
      const node = stream.current,
        next = node.scrollHeight - node.scrollTop - node.clientHeight < 40;
      following.current = next;
      setFollow(next);
    },
  };
}
