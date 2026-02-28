import { AppRouter } from '@app/routes/AppRouter';

import { GlobalErrorBoundary } from '@shared/components/feedback/GlobalErrorBoundary';

export const App = (): JSX.Element => {
  return (
    <GlobalErrorBoundary>
      <AppRouter />
    </GlobalErrorBoundary>
  );
};