import { Component, type ReactNode } from 'react';

interface Props {
  renderError: (error: Error) => ReactNode;
  children: ReactNode;
}

/**
 * 子の描画で投げられたエラー（use() で待った Promise の失敗も）を受け止めて、renderError で出す。
 * React には関数で書ける形が無いので、ここだけクラスで書く。
 */
export class ErrorBoundary extends Component<Props, { error?: Error }> {
  override state: { error?: Error } = {};

  static getDerivedStateFromError(error: unknown): { error: Error } {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  override render(): ReactNode {
    return this.state.error ? this.props.renderError(this.state.error) : this.props.children;
  }
}
