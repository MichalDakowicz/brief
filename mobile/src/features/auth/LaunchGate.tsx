import { useShares } from '../capture/IncomingShares';
import { useEntry } from '../navigation/EntryProvider';
import { LaunchScreen } from './LaunchScreen';

export function LaunchGate({ done, ready, signedIn, short, returning = false }: { done: () => void; ready: boolean; signedIn: boolean; short: boolean; returning?: boolean }) {
  const entry = useEntry(); const shares = useShares();
  return <LaunchScreen done={done} ready={ready} returning={returning} entryReady={entry.ready && shares.ready} signedIn={signedIn} short={short} bypass={entry.bypass || shares.incoming} />;
}
