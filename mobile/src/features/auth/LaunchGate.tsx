import { useShares } from '../capture/IncomingShares';
import { useEntry } from '../navigation/EntryProvider';
import { LaunchScreen } from './LaunchScreen';

export function LaunchGate({ done, ready, signedIn, short }: { done: () => void; ready: boolean; signedIn: boolean; short: boolean }) {
  const entry = useEntry(); const shares = useShares();
  return <LaunchScreen done={done} ready={ready} entryReady={entry.ready && shares.ready} signedIn={signedIn} short={short} bypass={entry.bypass || shares.incoming} />;
}
