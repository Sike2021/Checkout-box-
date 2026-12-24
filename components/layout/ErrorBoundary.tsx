import React, { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Trash2 } from 'lucide-react';

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
    errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
    override state: State = {
        hasError: false,
        error: null,
        errorInfo: null
    };

    static getDerivedStateFromError(error: Error): Partial<State> {
        return { hasError: true, error };
    }

    override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error("Uncaught error caught by ErrorBoundary:", error, errorInfo);
        this.setState({ errorInfo });
    }

    handleReload = () => {
        window.location.reload();
    };

    handleReset = () => {
        try {
            localStorage.removeItem('cricketManagerSave');
            if (window.indexedDB) {
                window.indexedDB.deleteDatabase('CricketManagerDB');
            }
        } catch (e) {
            console.error("Error clearing save:", e);
        }
        window.location.reload();
    };

    override render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-[#0d051f] text-slate-100 flex items-center justify-center p-4" role="alert">
                    <div className="max-w-md w-full broadcast-glass broadcast-chamfer-br rounded-2xl p-6 shadow-2xl space-y-4 text-center">
                        <div className="w-16 h-16 bg-amber-500/15 border border-amber-400/35 rounded-2xl flex items-center justify-center mx-auto text-amber-300" aria-hidden="true">
                            <AlertTriangle size={32} />
                        </div>
                        <div>
                            <h2 className="font-broadcast text-2xl font-extrabold text-white uppercase tracking-wide">Something Went Wrong</h2>
                            <p className="text-xs text-purple-200/80 mt-1">
                                An unexpected error occurred while rendering this screen.
                            </p>
                        </div>

                        {this.state.error && (
                            <div className="bg-black/50 p-3 rounded-lg border border-white/15 text-left text-xs font-mono-tab text-rose-300 max-h-28 overflow-y-auto">
                                {this.state.error.toString()}
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-3 pt-2">
                            <button
                                type="button"
                                onClick={this.handleReload}
                                className="min-h-[44px] py-2.5 px-4 bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white font-broadcast text-sm font-extrabold rounded-lg uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                            >
                                <RefreshCw size={14} aria-hidden="true" />
                                <span>Reload App</span>
                            </button>
                            <button
                                type="button"
                                onClick={this.handleReset}
                                className="min-h-[44px] py-2.5 px-4 bg-white/10 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/35 font-broadcast text-sm font-extrabold rounded-lg uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                            >
                                <Trash2 size={14} aria-hidden="true" />
                                <span>Reset Save</span>
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
