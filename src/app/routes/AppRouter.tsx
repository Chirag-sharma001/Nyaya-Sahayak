import { lazy, Suspense, useState, useMemo } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { AuthLayout } from '@app/layouts/AuthLayout';
import { MainLayout } from '@app/layouts/MainLayout';
import { NotFoundPage } from '@app/routes/NotFoundPage';
import { ProtectedRoute } from '@app/routes/ProtectedRoute';
import { ROUTE_PATHS } from '@app/routes/routePaths';

import { Role } from '@features/auth/types/auth.types';

import { FullPageLoader } from '@shared/components/ui/FullPageLoader';
import { FeatureErrorBoundary } from '@shared/components/error';

const LoginPage = lazy(async () => import('@features/auth/pages/LoginPage'));
const RegisterPage = lazy(async () => import('@features/auth/pages/RegisterPage'));
const ForgotPasswordPage = lazy(async () => import('@features/auth/pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(async () => import('@features/auth/pages/ResetPasswordPage'));
const ProfilePage = lazy(async () => import('@features/auth/pages/ProfilePage'));
const UnauthorizedPage = lazy(async () => import('@features/auth/pages/UnauthorizedPage'));
const DocumentManagementPage = lazy(
  async () => import('@features/document-management/pages/DocumentManagementPage')
);
const DocumentDetailPage = lazy(
  async () => import('@features/document-management/pages/DocumentDetailPage')
);
const ContradictionAnalysisPage = lazy(
  async () => import('@features/contradiction-analysis/pages/ContradictionAnalysisPage')
);
const ContradictionAnalysisReportPage = lazy(
  async () => import('@features/contradiction-analysis/pages/ContradictionAnalysisReportPage')
);
const LegalResearchPage = lazy(async () => import('@features/legal-research/pages/LegalResearchPage'));
const LegalCaseDetailsPage = lazy(async () => import('@features/legal-research/pages/LegalCaseDetailsPage'));
const DraftGenerationPage = lazy(
  async () => import('@features/draft-generation/pages/DraftGenerationPage')
);
const TranslationPage = lazy(async () => import('@features/translation/pages/TranslationPage'));
const HelpCenterPage = lazy(async () => import('@features/help/pages/HelpCenterPage'));

// Define types and initial mock data for the UI-level Document Simulation
export interface SharedUser {
  userId: string;
  name: string;
  role: 'viewer' | 'editor';
}

export interface DocumentData {
  documentId: string;
  fileName: string;
  fileType: 'pdf' | 'jpeg' | 'png' | string;
  documentType?: 'FIR' | 'witness_statement' | 'police_report' | 'contract' | 'other';
  uploadedAt: string;
  status: 'uploaded' | 'processing' | 'indexed' | 'failed' | 'pendingDeletion';
  pageCount: number;
  wordCount?: number;
  ownerId: string;
  errorMessage?: string;
  processingStartedAt?: string;
  processingCompletedAt?: string;
  extractedTextPreview?: string;
  confidenceScore?: number;
  sharedWith: SharedUser[];
}

const initialMockDocuments: DocumentData[] = [
  { documentId: '1', fileName: 'Contract_A_Final.pdf', fileType: 'application/pdf', documentType: 'contract', uploadedAt: '2023-10-01T10:00:00Z', status: 'indexed', pageCount: 15, ownerId: 'user1', wordCount: 4500, processingStartedAt: '2023-10-01T10:01:00Z', processingCompletedAt: '2023-10-01T10:05:00Z', confidenceScore: 98.5, extractedTextPreview: "This Confidentiality Agreement (the \"Agreement\") is entered into by and between the parties...", sharedWith: [{ userId: 'u1', name: 'Alice Smith', role: 'editor' }] },
  { documentId: '2', fileName: 'Brief_Jones_v_Smith.docx', fileType: 'application/msword', documentType: 'other', uploadedAt: '2023-10-02T11:30:00Z', status: 'processing', pageCount: 42, ownerId: 'user1', processingStartedAt: '2023-10-02T11:35:00Z', sharedWith: [] },
  { documentId: '3', fileName: 'Evidence_Photos.zip', fileType: 'application/zip', documentType: 'other', uploadedAt: '2023-10-03T09:15:00Z', status: 'failed', pageCount: 0, ownerId: 'user1', processingStartedAt: '2023-10-03T09:16:00Z', processingCompletedAt: '2023-10-03T09:18:00Z', errorMessage: 'Text extraction failed for pages: [1, 2, 3]. The file format might be unsupported or corrupted.', sharedWith: [] },
  { documentId: '4', fileName: 'Deposition_Transcript.pdf', fileType: 'application/pdf', documentType: 'witness_statement', uploadedAt: '2023-10-04T14:45:00Z', status: 'uploaded', pageCount: 120, ownerId: 'user2', sharedWith: [] },
  { documentId: '5', fileName: 'Exhibit_B_Financials.xlsx', fileType: 'application/vnd.ms-excel', documentType: 'other', uploadedAt: '2023-10-05T16:20:00Z', status: 'indexed', pageCount: 5, ownerId: 'user1', extractedTextPreview: 'Q3 Financial metrics indicating a sharp decline in revenue vs projected outcomes.', sharedWith: [] },
  { documentId: '6', fileName: 'Initial_Filing_Draft.pdf', fileType: 'application/pdf', documentType: 'FIR', uploadedAt: '2023-10-06T08:00:00Z', status: 'indexed', pageCount: 8, ownerId: 'user1', extractedTextPreview: 'First Information Report regarding the incident at the intersection of 4th and Main.', sharedWith: [] },
  { documentId: '7', fileName: 'Court_Order_Signed.pdf', fileType: 'application/pdf', documentType: 'police_report', uploadedAt: '2023-10-07T13:10:00Z', status: 'processing', pageCount: 2, ownerId: 'user2', sharedWith: [] },
  { documentId: '8', fileName: 'Old_Lease_Agreement.pdf', fileType: 'application/pdf', documentType: 'contract', uploadedAt: '2022-05-12T08:00:00Z', status: 'pendingDeletion', pageCount: 22, ownerId: 'user1', sharedWith: [] },
];

export const AppRouter = (): JSX.Element => {
  const [documents, setDocuments] = useState<DocumentData[]>(initialMockDocuments);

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

            <Route
              path={ROUTE_PATHS.documents}
              element={
                <FeatureErrorBoundary featureName="Document Management">
                  <DocumentManagementPage documents={documents} setDocuments={setDocuments} />
                </FeatureErrorBoundary>
              }
            />
            <Route
              path={ROUTE_PATHS.documentDetail}
              element={
                <FeatureErrorBoundary featureName="Document Details">
                  <DocumentDetailPage documents={documents} setDocuments={setDocuments} />
                </FeatureErrorBoundary>
              }
            />

            <Route
              path={ROUTE_PATHS.contradictionAnalysis}
              element={
                <FeatureErrorBoundary featureName="Contradiction Analysis">
                  <ContradictionAnalysisPage documents={documents} />
                </FeatureErrorBoundary>
              }
            />
            <Route
              path={ROUTE_PATHS.contradictionAnalysisReport}
              element={
                <FeatureErrorBoundary featureName="Analysis Report">
                  <ContradictionAnalysisReportPage />
                </FeatureErrorBoundary>
              }
            />
            <Route
              path={ROUTE_PATHS.legalResearch}
              element={
                <ProtectedRoute allowedRoles={[Role.Judge, Role.Admin]}>
                  <FeatureErrorBoundary featureName="Legal Research">
                    <LegalResearchPage />
                  </FeatureErrorBoundary>
                </ProtectedRoute>
              }
            />
            <Route
              path={ROUTE_PATHS.legalResearchCase}
              element={
                <ProtectedRoute allowedRoles={[Role.Judge, Role.Admin]}>
                  <FeatureErrorBoundary featureName="Case Details">
                    <LegalCaseDetailsPage />
                  </FeatureErrorBoundary>
                </ProtectedRoute>
              }
            />
            <Route
              path={ROUTE_PATHS.draftGeneration}
              element={
                <FeatureErrorBoundary featureName="Draft Generation">
                  <DraftGenerationPage />
                </FeatureErrorBoundary>
              }
            />
            <Route
              path={ROUTE_PATHS.translation}
              element={
                <FeatureErrorBoundary featureName="Translation">
                  <TranslationPage />
                </FeatureErrorBoundary>
              }
            />
            <Route
              path={ROUTE_PATHS.help}
              element={
                <FeatureErrorBoundary featureName="Help Center">
                  <HelpCenterPage />
                </FeatureErrorBoundary>
              }
            />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};
