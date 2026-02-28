import { Amplify } from 'aws-amplify';

import { env } from '@app/config/env';

const isCognitoConfigured =
  env.AWS_REGION.length > 0 &&
  env.AWS_USER_POOL_ID.length > 0 &&
  env.AWS_USER_POOL_CLIENT_ID.length > 0;

let isAmplifyConfigured = false;

export const configureAmplify = (): void => {
  if (isAmplifyConfigured || !isCognitoConfigured) {
    return;
  }

  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: env.AWS_USER_POOL_ID,
        userPoolClientId: env.AWS_USER_POOL_CLIENT_ID,
        identityPoolId: env.AWS_IDENTITY_POOL_ID || undefined,
        signUpVerificationMethod: 'code'
      },
      region: env.AWS_REGION
    }
  });

  isAmplifyConfigured = true;
};

export const isAmplifyAuthEnabled = (): boolean => isCognitoConfigured;
