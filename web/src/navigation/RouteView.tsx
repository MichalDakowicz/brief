import { Suspense } from 'react';
import { Mark } from '../ui/Icon';
import { RouteContent } from './RouteContent';
export function RouteView({ path }: { path: string }) {
  return (
    <Suspense
      fallback={
        <main className="loading">
          <Mark size={36} />
        </main>
      }
    >
      <RouteContent path={path} />
    </Suspense>
  );
}
