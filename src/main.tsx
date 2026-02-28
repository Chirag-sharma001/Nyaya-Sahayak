import React from 'react';
import ReactDOM from 'react-dom/client';

import { App } from '@app/App';
import { configureAmplify } from '@app/config/amplify';
import { env } from '@app/config/env';
import { AppProviders } from '@app/providers/AppProviders';

import '@styles/global.css';

const enableMocking = async (): Promise<void> => {
  if (!import.meta.env.DEV || !env.ENABLE_MSW) {
    return;
  }

  try {
    const { worker } = await import('@mocks/browser');
    await worker.start({
      onUnhandledRequest: 'bypass'
    });
  } catch (error) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.warn('MSW failed to initialize. Run `npm run msw:init` if needed.', error);
    }
  }
};

const bootstrap = async (): Promise<void> => {
  configureAmplify();
  await enableMocking();

  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error('Root element #root was not found.');
  }

  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <AppProviders>
        <App />
      </AppProviders>
    </React.StrictMode>
  );
};

void bootstrap();
