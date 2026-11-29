import React from 'react';

/**
 * Universal React ErrorBoundary
 * Catches any render-time or runtime exception in child components,
 * preventing unhandled React 18 tree unmounts (White Screen of Death).
 */
class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        this.setState({ errorInfo });
        console.error('[ErrorBoundary caught error]:', error, errorInfo);
        if (this.props.onError) {
            this.props.onError(error, errorInfo);
        }
    }

    handleReset = () => {
        this.setState({ hasError: false, error: null, errorInfo: null });
        if (this.props.onReset) {
            this.props.onReset();
        }
    };

    render() {
        if (this.state.hasError) {
            if (typeof this.props.fallback === 'function') {
                return this.props.fallback(this.state.error, this.handleReset);
            }
            if (this.props.fallback) {
                return this.props.fallback;
            }

            // Default modern styled fallback
            return (
                <div className="container py-5 my-4">
                    <div className="card shadow border-0 border-top border-4 border-danger mx-auto" style={{ maxWidth: '640px' }}>
                        <div className="card-body p-4 text-center">
                            <div className="display-4 text-danger mb-3">⚠️</div>
                            <h4 className="fw-bold mb-2">{this.props.title || 'Application Display Recovered'}</h4>
                            <p className="text-muted small mb-4">
                                {this.props.message || 'An unexpected rendering error was caught safely. Your data and session remain secure.'}
                            </p>
                            
                            <div className="d-flex justify-content-center gap-2 mb-3">
                                <button 
                                    type="button" 
                                    className="btn btn-primary px-4 shadow-sm"
                                    onClick={this.handleReset}
                                >
                                    🔄 Retry View
                                </button>
                                <button 
                                    type="button" 
                                    className="btn btn-outline-secondary px-4"
                                    onClick={() => window.location.reload()}
                                >
                                    Reload Page
                                </button>
                            </div>

                            {this.state.error && (
                                <details className="text-start bg-light p-3 rounded small text-danger border">
                                    <summary className="fw-semibold text-secondary cursor-pointer">Technical Diagnostic Log</summary>
                                    <pre className="mb-0 mt-2 text-wrap" style={{ fontSize: '0.75rem', maxHeight: '160px', overflowY: 'auto' }}>
                                        {this.state.error?.toString()}
                                    </pre>
                                </details>
                            )}
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
