import { useRef, useState, type ReactNode } from 'react';
import { StoreContext, useStore } from './Store';

// Loaded only by the isolated development capture fixture.
export function CaptureFixture({ children }: { children: ReactNode }) {
  const store = useStore();
  const fail = useRef(false);
  const [armed, setArmed] = useState(false);
  return (
    <StoreContext.Provider
      value={{
        ...store,
        saveWithFiles: async (...args) => {
          if (fail.current) {
            fail.current = false;
            setArmed(false);
            throw new Error('fixture: local save failed');
          }
          return store.saveWithFiles(...args);
        },
      }}
    >
      {children}
      <button
        style={{ position: 'fixed', bottom: 8, right: 8, zIndex: 100 }}
        disabled={armed}
        onClick={() => {
          fail.current = true;
          setArmed(true);
        }}
      >
        fail next capture save
      </button>
    </StoreContext.Provider>
  );
}
