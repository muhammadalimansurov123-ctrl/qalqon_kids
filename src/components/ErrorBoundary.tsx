import React from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Kutilmagan ilova xatosi yuz berdi.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F9FD] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#D5E2F0] rounded-xl p-8 text-center">
            <div className="w-12 h-12 mx-auto mb-4 rounded-lg bg-[#FEECEC] text-[#DC4C4C] flex items-center justify-center">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-[#123B70] mb-2">Tizim xatoligi aniqlandi</h1>
            <p className="text-sm text-[#4A607A] mb-6">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#123B70] text-white text-sm font-medium rounded-lg hover:bg-[#0D2C54] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Sahifani yangilaş
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
