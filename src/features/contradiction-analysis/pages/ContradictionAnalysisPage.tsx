import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

const ContradictionAnalysisPage = (): JSX.Element => {
  return (
    <Stack spacing={2}>
      <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
        Contradiction Analysis
      </Typography>
      <Card>
        <CardContent>
          <Typography color="text.secondary" variant="body2">
            Compare statements, detect legal inconsistencies, and track contradiction confidence
            with explainable traceability.
          </Typography>
        </CardContent>
      </Card>
    </Stack>
  );
};

export default ContradictionAnalysisPage;