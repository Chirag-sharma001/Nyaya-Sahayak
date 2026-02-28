import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { AuthLayout } from '@app/layouts/AuthLayout';
import { MainLayout } from '@app/layouts/MainLayout';
import { NotFoundPage } from '@app/routes/NotFoundPage';
import { ProtectedRoute } from '@app/routes/ProtectedRoute';
import { ROUTE_PATHS } from '@app/routes/routePaths';
import { Role } from '@features/auth/types/auth.types';
import { FullPageLoader } from '@shared/components/ui/FullPageLoader';

const LoginPage = lazy(async () => import('@features/auth/pages/LoginPage'));
const RegisterPage = lazy(async () => import('@features/auth/pages/RegisterPage'));
const ForgotPasswordPage = lazy(async () => import('@features/auth/pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(async () => import('@features/auth/pages/ResetPasswordPage'));
const ProfilePage = lazy(async () => import('@features/auth/pages/ProfilePage'));
const UnauthorizedPage = lazy(async () => import('@features/auth/pages/UnauthorizedPage'));
const DocumentManagementPage = lazy(
  async () => import('@features/document-management/pages/DocumentManagementPage')
);
const ContradictionAnalysisPage = lazy(
  async () => import('@features/contradiction-analysis/pages/ContradictionAnalysisPage')
);
const LegalResearchPage = lazy(async () => import('@features/legal-research/pages/LegalResearchPage'));
const DraftGenerationPage = lazy(
  async () => import('@features/draft-generation/pages/DraftGenerationPage')
);
const TranslationPage = lazy(async () => import('@features/translation/pages/TranslationPage'));

export const AppRouter = (): JSX.Element => {
  return (
    <BrowserRouter>
      <Suspense fallback={<FullPageLoader label="Loading route..." />}>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route path={ROUTE_PATHS.login} element={<LoginPage />} />
            <Route path={ROUTE_PATHS.register} element={<RegisterPage />} />
            <Route path={ROUTE_PATHS.forgotPassword} element={<ForgotPasswordPage />} />
            <Route path={ROUTE_PATHS.resetPassword} element={<ResetPasswordPage />} />
          </Route>

          <Route path={ROUTE_PATHS.unauthorized} element={<UnauthorizedPage />} />

          <Route
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path={ROUTE_PATHS.root} element={<Navigate replace to={ROUTE_PATHS.documents} />} />
            <Route path={ROUTE_PATHS.profile} element={<ProfilePage />} />
            <Route path={ROUTE_PATHS.documents} element={<DocumentManagementPage />} />
            <Route
              path={ROUTE_PATHS.contradictionAnalysis}
              element={<ContradictionAnalysisPage />}
            />
            <Route
              path={ROUTE_PATHS.legalResearch}
              element={
                <ProtectedRoute allowedRoles={[Role.Judge, Role.Admin]}>
                  <LegalResearchPage />
                </ProtectedRoute>
              }
            />
            <Route path={ROUTE_PATHS.draftGeneration} element={<DraftGenerationPage />} />
            <Route path={ROUTE_PATHS.translation} element={<TranslationPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};
