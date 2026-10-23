import { Component, type ErrorInfo, type ReactNode } from 'react';
import { writeLocal, readLocal, download } from './lib/storage';
type State = { error: Error | null };
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    writeLocal('brief-web:crash', {
      message: error.name,
      stack: error.stack?.replace(/https?:\/\/[^\s)]+/g, '[app]'),
      component: info.componentStack,
      at: new Date().toISOString(),
    });
  }
  render() {
    if (this.state.error)
      return (
        <main className="crash-page">
          <h1>brief hit a snag</h1>
          <p>your briefs and drafts are kept.</p>
          <details>
            <summary>what happened</summary>
            <pre>{this.state.error.message}</pre>
          </details>
          <button className="button live" onClick={() => location.reload()}>
            try again
          </button>
          <button
            className="button"
            onClick={() => download('brief-crash.json', JSON.stringify(readLocal('brief-web:crash', {}), null, 2))}
          >
            save the report
          </button>
        </main>
      );
    return this.props.children;
  }
}
