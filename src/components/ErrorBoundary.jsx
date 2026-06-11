import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ error, errorInfo });
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black text-white p-8 flex flex-col items-center justify-center">
          <h1 className="text-3xl font-black text-white mb-2 tracking-tighter">
            Algo salió <span className="text-red-500">mal</span> 😢
          </h1>
          <p className="text-gray-400 text-sm mb-6">Ha ocurrido un error inesperado en la aplicación.</p>
          <div className="bg-white/[0.03] border border-white/10 p-6 rounded-2xl max-w-2xl w-full overflow-auto backdrop-blur-xl">
            <p className="font-mono text-red-400 font-bold mb-3">{this.state.error && this.state.error.toString()}</p>
            <pre className="font-mono text-xs text-gray-500 whitespace-pre-wrap">
              {this.state.errorInfo && this.state.errorInfo.componentStack}
            </pre>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="mt-8 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition shadow-lg shadow-blue-500/20 cursor-pointer"
          >
            Recargar Página
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
