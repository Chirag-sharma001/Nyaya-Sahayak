import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import type { DocumentData } from '@app/routes/AppRouter';

import { DocumentUpload } from '@shared/components/ui/DocumentUpload';

import { DocumentList } from '../components/DocumentList';

interface DocumentManagementPageProps {
  documents: DocumentData[];
  setDocuments: React.Dispatch<React.SetStateAction<DocumentData[]>>;
}

const DocumentManagementPage = ({ documents, setDocuments }: DocumentManagementPageProps): JSX.Element => {
  return (
    <Stack spacing={4}>
      <Stack spacing={1}>
        <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
          Document Management
        </Typography>
        <Typography color="text.secondary">
          Upload, index, version, and securely organize legal documents.
        </Typography>
      </Stack>

      <Card>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h6" gutterBottom>
            Upload New Documents
          </Typography>
          <DocumentUpload onFilesChange={(files) => { console.log('Files staged for upload:', files); }} />
        </CardContent>
      </Card>

      <DocumentList documents={documents} setDocuments={setDocuments} />

      <Card>
        <CardContent>
          <Typography variant="h6">Foundation Ready</Typography>
          <Typography color="text.secondary" variant="body2">
            This module scaffold is wired for typed API integration, React Query caching, and
            MSW-driven contract-first development.
          </Typography>
        </CardContent>
      </Card>
    </Stack>
  );
};

export default DocumentManagementPage;