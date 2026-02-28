import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

const TranslationPage = (): JSX.Element => {
  return (
    <Stack spacing={2}>
      <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
        Translation
      </Typography>
      <Card>
        <CardContent>
          <Typography color="text.secondary" variant="body2">
            Perform multilingual legal translation with terminology controls and bilingual export
            support.
          </Typography>
        </CardContent>
      </Card>
    </Stack>
  );
};

export default TranslationPage;