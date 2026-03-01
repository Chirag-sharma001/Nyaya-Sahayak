import { delay, http, HttpResponse } from 'msw';

import { Role, type AuthTokens, type LoginRequest, type RegisterRequest, type User } from '@features/auth/types/auth.types';

const LATENCY_MS = 400;

const TOKEN_EXPIRY_SECONDS = 60 * 15;

const createExpiry = (): string => new Date(Date.now() + TOKEN_EXPIRY_SECONDS * 1000).toISOString();

let activeAccessToken = 'mock-access-token';
let activeRefreshToken = 'mock-refresh-token';

const mockUser: User = {
  id: 'user-1',
  email: 'admin@nyaya-sahayak.ai',
  firstName: 'Nyaya',
  lastName: 'Admin',
  role: Role.Admin,
  organization: 'Nyaya-Sahayak'
};

const createTokens = (): AuthTokens => ({
  accessToken: activeAccessToken,
  refreshToken: activeRefreshToken,
  tokenType: 'Bearer',
  expiresAt: createExpiry()
});

const isValidCredentials = (payload: LoginRequest): boolean => {
  return payload.email === mockUser.email && payload.password === 'Password@123';
};

export const handlers = [
  http.post('*/auth/login', async ({ request }) => {
    await delay(LATENCY_MS);

    const payload = (await request.json()) as LoginRequest;

    if (!isValidCredentials(payload)) {
      return HttpResponse.json(
        {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password.'
        },
        { status: 401 }
      );
    }

    return HttpResponse.json({
      data: {
        user: mockUser,
        tokens: createTokens()
      },
      message: 'Login successful.'
    });
  }),

  http.post('*/auth/register', async ({ request }) => {
    await delay(LATENCY_MS);

    const payload = (await request.json()) as RegisterRequest;

    const nextUser: User = {
      id: 'user-2',
      email: payload.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
      role: payload.role,
      organization: payload.organization ?? ''
    };

    return HttpResponse.json({
      data: {
        user: nextUser,
        tokens: createTokens()
      },
      message: 'Registration successful.'
    });
  }),

  http.post('*/auth/refresh-token', async ({ request }) => {
    await delay(LATENCY_MS / 2);

    const payload = (await request.json()) as { refreshToken: string };

    if (payload.refreshToken !== activeRefreshToken) {
      return HttpResponse.json(
        {
          code: 'INVALID_REFRESH_TOKEN',
          message: 'Refresh token is invalid.'
        },
        { status: 401 }
      );
    }

    activeAccessToken = `mock-access-token-${Date.now()}`;
    activeRefreshToken = `mock-refresh-token-${Date.now()}`;

    return HttpResponse.json({
      data: {
        tokens: createTokens()
      },
      message: 'Token refreshed.'
    });
  }),

  http.get('*/auth/me', async ({ request }) => {
    await delay(LATENCY_MS / 2);
    const authHeader = request.headers.get('Authorization');

    if (authHeader !== `Bearer ${activeAccessToken}`) {
      return HttpResponse.json(
        {
          code: 'UNAUTHORIZED',
          message: 'Authentication required.'
        },
        { status: 401 }
      );
    }

    return HttpResponse.json({
      data: {
        user: mockUser
      }
    });
  }),

  http.post('*/auth/logout', async () => {
    await delay(200);
    return new HttpResponse(null, { status: 204 });
  }),

  http.post('*/auth/forgot-password', async () => {
    await delay(LATENCY_MS);
    return HttpResponse.json({
      message: 'Password reset instructions sent.'
    });
  }),

  http.post('*/auth/reset-password', async () => {
    await delay(LATENCY_MS);
    return HttpResponse.json({
      message: 'Password reset successfully.'
    });
  }),

  http.put('*/auth/profile', async ({ request }) => {
    await delay(LATENCY_MS);
    const body = await request.json() as Record<string, string>;

    return HttpResponse.json({
      message: 'Profile updated successfully.',
      user: {
        ...mockUser,
        ...body
      }
    });
  }),

  http.post('*/auth/change-password', async () => {
    await delay(LATENCY_MS);
    return HttpResponse.json({
      message: 'Password changed successfully.'
    });
  })
];