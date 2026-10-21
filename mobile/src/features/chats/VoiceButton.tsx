import { useRef, useState } from 'react';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { IconButton } from '../../ui/IconButton';
import { useUI } from '../../ui/UIProvider';
import { colors } from '../../design/tokens';

export function VoiceButton({ text, onText }: { text: string; onText: (text: string) => void }) {
  const [listening, setListening] = useState(false); const prefix = useRef(''); const ui = useUI();
  useSpeechRecognitionEvent('result', event => { const transcript = event.results[0]?.transcript; if (transcript) onText(`${prefix.current}${prefix.current ? ' ' : ''}${transcript}`); });
  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => setListening(false));
  useSpeechRecognitionEvent('error', event => { setListening(false); if (event.error !== 'aborted') ui.toast({ text: event.message, tone: 'error' }); });
  const toggle = async () => {
    if (listening) { ExpoSpeechRecognitionModule.stop(); return; }
    if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) { ui.toast({ text: 'speech recognition is not available on this device', tone: 'error' }); return; }
    const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync(); if (!permission.granted) return;
    prefix.current = text; ExpoSpeechRecognitionModule.start({ lang: 'en-US', interimResults: true, continuous: false });
  };
  return <IconButton name={listening ? 'removal' : 'mic'} label={listening ? 'stop listening' : 'dictate · words only, never sends'} color={listening ? colors.live : colors.secondary} onPress={() => { void toggle().catch(err => ui.toast({ text: String(err), tone: 'error' })); }} />;
}
