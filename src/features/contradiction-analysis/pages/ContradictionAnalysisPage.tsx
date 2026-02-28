import { useState } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { DocumentData } from '@app/routes/AppRouter';
import { DocumentSelector } from '../components/DocumentSelector';
import { AnalysisRequestForm } from '../components/AnalysisRequestForm';

interface ContradictionAnalysisPageProps {
  documents: DocumentData[];
}

const ContradictionAnalysisPage = ({ documents }: ContradictionAnalysisPageProps): JSX.Element => {
  const [selectedDocs, setSelectedDocs] = useState<DocumentData[]>([]);

  return (
    <Stack spacing={4}>
      <Stack spacing={1}>
        <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
          Contradiction Analysis
        </Typography>
        <Typography color="text.secondary">
          Compare statements, detect legal inconsistencies, and track contradiction confidence
          with explainable traceability.
        </Typography>
      </Stack>

      <DocumentSelector
        documents={documents}
        selectedDocs={selectedDocs}
        onSelectionChange={setSelectedDocs}
      />

      <AnalysisRequestForm selectedDocs={selectedDocs} />

    </Stack>
  );
};

export default ContradictionAnalysisPage;