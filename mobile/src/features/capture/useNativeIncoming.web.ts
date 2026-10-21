import type { UseIncomingShareResult } from 'expo-sharing';
const unavailable: UseIncomingShareResult = { sharedPayloads: [], resolvedSharedPayloads: [], isResolving: false, error: null, clearSharedPayloads: () => {}, refreshSharePayloads: () => {} };
export function useNativeIncoming() { return unavailable; }
