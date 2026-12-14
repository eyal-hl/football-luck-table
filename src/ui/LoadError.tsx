import { Component } from 'react';
import type { ReactNode } from 'react';
import { Panel } from './Panel.tsx';

export class LoadError extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Panel tone="red" title="The matches didn't load">
        <p>Check your connection, then reload the page.</p>
      </Panel>
    );
  }
}
