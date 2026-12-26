import {Component, type ErrorInfo, type ReactNode} from "react";

interface ErrorBoundaryProps {
    children: ReactNode;
    /** In place of the error's page. `null` leaves the place empty, for a part a page can do without. */
    fallback?: ReactNode;
}

interface ErrorBoundaryState {
    hasError: boolean;
    error?: Error;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    constructor(props: ErrorBoundaryProps) {
        super(props);
        this.state = {hasError: false};
    }

    static getDerivedStateFromError(error: Error): ErrorBoundaryState {
        return {hasError: true, error};
    }

    override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error("Uncaught error:", error, errorInfo);

        // Error reporting service?
        if (import.meta.env.MODE === "production") {
            return;
        }
    }

    // A reload, not another try at drawing: a page whose code didn't load stays failed until then.
    private handleRetry = () => window.location.reload();

    override render() {
        if (this.state.hasError) {
            if (this.props.fallback !== undefined) {
                return this.props.fallback;
            }

            return (
                <div style={{
                    height: "100vh",
                    width: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    alignItems: "center",
                    padding: "2rem",
                    textAlign: "center"
                }}>
                    <div style={{
                        backgroundColor: "var(--error-bg, #ff6b6b)",
                        color: "var(--error-text, white)",
                        padding: "2rem",
                        borderRadius: "var(--r-5)",
                        maxWidth: "600px"
                    }}>
                        <h1 style={{margin: "0 0 1rem 0"}}>Oops! Something went wrong</h1>
                        <p style={{margin: "0 0 1rem 0"}}>
                            The application encountered an unexpected error. This has been logged and will be investigated.
                        </p>
                        <p style={{margin: "0 0 1rem 0"}}>
                            If this appeared right after an update was deployed, a stale file may have been served
                            mid-rollout. Retrying in about 15 minutes usually clears it.
                        </p>
                        {import.meta.env.MODE === "development" && this.state.error && (
                            <details style={{marginTop: "1rem", textAlign: "left"}}>
                                <summary style={{cursor: "pointer", marginBottom: "0.5rem"}}>
                                    Error Details (Development Only)
                                </summary>
                                <pre style={{
                                    backgroundColor: "rgba(0,0,0,0.2)",
                                    padding: "1rem",
                                    borderRadius: "var(--r-3)",
                                    overflow: "auto",
                                    fontSize: "var(--fs-smm)"
                                }}>
                                    {this.state.error.stack}
                                </pre>
                            </details>
                        )}
                        <button
                            onClick={this.handleRetry}
                            style={{
                                marginTop: "1rem",
                                padding: "0.5rem 1rem",
                                backgroundColor: "var(--primary-color, #007bff)",
                                color: "white",
                                border: "none",
                                borderRadius: "var(--r-3)",
                                cursor: "pointer"
                            }}
                        >
                            Try Again
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;