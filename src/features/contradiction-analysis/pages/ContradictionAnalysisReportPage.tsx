import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useLocation } from 'react-router-dom';
import { ContradictionReport } from '../types/analysis.types';

export const ContradictionAnalysisReportPage = (): JSX.Element => {
    const location = useLocation();
    const report = location.state?.report as ContradictionReport | undefined;

    return (
        <Stack spacing={4}>
            <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
                Analysis Report
            </Typography>
            <Typography>
                Report ID: {report?.reportId || 'Pending'}
            </Typography>
            <Typography>
                Contradictions Found: {report?.contradictions.length || 0}
            </Typography>
            {/* Placeholder for Task 5.3 */}
        </Stack>
    );
};

export default ContradictionAnalysisReportPage;
