import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Une erreur inattendue est survenue.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Application error caught by ErrorBoundary:', error, errorInfo);
  }

  private handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      let friendlyMessage =
        "Une difficulté technique s'est produite lors du chargement des témoignages.";

      if (this.state.message.includes('Quota exceeded')) {
        friendlyMessage =
          'Le quota quotidien de lectures gratuites est temporairement atteint. Il sera réinitialisé demain.';
      } else if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyMessage =
          "Vous n'avez pas les autorisations requises pour effectuer cette action.";
      }

      return (
        <div className="min-h-screen bg-[#FBF9F5] dark:bg-[#141210] text-[#1C1917] dark:text-stone-100 flex items-center justify-center px-6">
          <div className="max-w-lg w-full border border-[#E5DFD3] dark:border-stone-800 bg-white dark:bg-[#1E1B18] p-8 space-y-5">
            <p className="text-xs font-medium tracking-wide text-stone-500 dark:text-stone-400">
              Récits de Grâce
            </p>
            <h1 className="font-serif text-3xl font-semibold text-stone-900 dark:text-stone-100">
              Un moment de pause nécessaire
            </h1>
            <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="px-5 py-2.5 text-sm font-medium bg-[#1C1917] dark:bg-amber-600 text-[#FBF9F5] dark:text-stone-950 hover:bg-[#78350F] dark:hover:bg-amber-500 transition-colors cursor-pointer"
            >
              Recharger la page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
