import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F3F5F7] p-6">
          <div className="max-w-lg w-full rounded-md border border-[#D8DFE7] bg-white p-6 shadow-lg text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[4px] bg-[#FDF2F2] text-[#9E2A2B] border border-[#F5D0D0]">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold text-[#0C2340]">
              प्रदर्शनमा प्राविधिक समस्या आयो
            </h1>
            <p className="text-sm text-[#4A5568]">
              A display error occurred. Reload the screen to restore the Digital Citizen Charter.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-[4px] bg-[#0C2340] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#091A30] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>पुनः लोड गर्नुहोस् / Reload</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
