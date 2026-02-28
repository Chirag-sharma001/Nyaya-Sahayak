import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

const DraftGenerationPage = (): JSX.Element => {
  return (
    <Stack spacing={2}>
      <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
        Draft Generation
      </Typography>
      <Card>
        <CardContent>
          <Typography color="text.secondary" variant="body2">
            Generate legal drafts with reusable templates, contextual data retrieval, and controlled
            review flows.
          </Typography>
        </CardContent>
      </Card>
    </Stack>
  );
};

export default DraftGenerationPage;