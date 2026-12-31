import { Component } from "react";
import { RefreshCw } from "lucide-react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || "Unexpected error" };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="ping-bg flex min-h-screen flex-col items-center justify-center p-6 text-center text-white">
          <div className="max-w-md rounded-2xl border border-white/10 bg-white/[0.06] p-8 shadow-2xl backdrop-blur-xl">
            <h1 className="text-2xl font-bold">Something went wrong</h1>
            <p className="mt-2 text-sm text-slate-300">{this.state.errorMessage}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-400 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
            >
              <RefreshCw size={16} /> Reload Connectify
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
