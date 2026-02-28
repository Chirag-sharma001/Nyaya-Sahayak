import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

const LegalResearchPage = (): JSX.Element => {
  return (
    <Stack spacing={2}>
      <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
        Legal Research
      </Typography>
      <Card>
        <CardContent>
          <Typography color="text.secondary" variant="body2">
            Search precedents, statutes, and references with advanced filters and citation-ready
            output.
          </Typography>
        </CardContent>
      </Card>
    </Stack>
  );
};

export default LegalResearchPage;