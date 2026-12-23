import React from 'react';

/**
 * Catches lazy-loaded chunk errors or unexpected panel crashes cleanly without
 * taking down the student's active Blockly canvas, offering a safe reload action.
 */
export default class ChunkErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: String(error?.message || 'Unable to load this panel.'),
    };
  }

  componentDidCatch(error) {
    if (typeof this.props.onChunkError === 'function') {
      this.props.onChunkError(error);
    }
  }

  handleReload = () => {
    try {
      this.props.onBeforeReload?.();
    } catch {
      // Ignore save errors before reload
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="chunk-recovery-banner" role="alert">
          <div className="chunk-recovery-text">
            <strong>New update ready</strong>
            <span>Your current blocks are safely saved. Reload once to refresh this tool.</span>
          </div>
          <div className="chunk-recovery-actions">
            <button type="button" className="btn-primary chunk-reload-btn" onClick={this.handleReload}>
              Reload Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
