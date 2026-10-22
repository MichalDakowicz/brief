import { useEffect, useRef, useState } from 'react';
import { useUI } from '../../ui/UI';
type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};
export function useDictation(text: string, onText: (value: string) => void) {
  const ui = useUI(),
    [listening, setListening] = useState(false),
    active = useRef<Recognition | null>(null),
    original = useRef(''),
    cancelled = useRef(false),
    Constructor = (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition;
  useEffect(
    () => () => {
      const recognition = active.current;
      if (recognition) {
        recognition.onend = null;
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.abort();
      }
    },
    [],
  );
  const toggle = () => {
    if (active.current) {
      active.current.stop();
      return;
    }
    if (!Constructor) {
      ui.toast('dictation is not available in this browser');
      return;
    }
    const recognition = new Constructor();
    original.current = text;
    cancelled.current = false;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = navigator.language || 'en';
    recognition.onresult = (event) => {
      if (cancelled.current) return;
      const words = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? '')
        .join(' ')
        .replace(/\bdollar\s+/gi, '$')
        .replace(/\bat sign\s+/gi, '@');
      onText(original.current + (original.current && !/\s$/.test(original.current) ? ' ' : '') + words);
    };
    recognition.onerror = (event) => {
      if (event.error !== 'aborted')
        ui.toast(event.error === 'not-allowed' ? 'allow the microphone in your browser' : event.error, undefined, true);
    };
    recognition.onend = () => {
      active.current = null;
      setListening(false);
    };
    try {
      recognition.start();
      active.current = recognition;
      setListening(true);
    } catch (error) {
      ui.report(error);
    }
  };
  const cancel = () => {
    cancelled.current = true;
    active.current?.abort();
    onText(original.current);
    setListening(false);
    active.current = null;
  };
  return { supported: !!Constructor, listening, toggle, cancel };
}
