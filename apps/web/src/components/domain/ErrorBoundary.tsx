import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/components/ui";

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Unhandled UI boundary error:", error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#08090D] px-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F16D76]">
            Unexpected Error
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#F5F3EE]">
            Something went wrong
          </h1>
          <p className="mt-2 max-w-md text-sm text-[#A1A7B4]">
            The interface encountered an unexpected rendering error. Reload to restore your session.
          </p>
          <Button className="mt-6" onClick={() => window.location.reload()}>
            Reload Application
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
