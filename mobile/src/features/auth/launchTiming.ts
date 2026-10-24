export function launchDuration({ bypass, reduced, short, signedIn, resolvedAt }: { bypass: boolean; reduced: boolean; short: boolean; signedIn: boolean; resolvedAt: number | null }) {
  return bypass ? 0 : reduced ? 200 : short && signedIn ? 800 : signedIn ? 6500 : Math.max(6500, resolvedAt ?? 6500) + 680;
}
