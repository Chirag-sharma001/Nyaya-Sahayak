import type { PropsWithChildren } from 'react';

import { QueryProvider } from '@app/providers/QueryProvider';
import { AppThemeProvider } from '@app/providers/ThemeProvider';
import { ToastProvider } from '@app/providers/ToastProvider';
import { AuthProvider } from '@features/auth/context/AuthContext';

export const AppProviders = ({ children }: PropsWithChildren): JSX.Element => {
  return (
    <QueryProvider>
      <AppThemeProvider>
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </AppThemeProvider>
    </QueryProvider>
  );
};
