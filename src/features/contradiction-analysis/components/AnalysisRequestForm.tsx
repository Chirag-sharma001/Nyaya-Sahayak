import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box,
    Card,
    CardContent,
    Typography,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    TextField,
    Button,
    Stack,
    Alert,
    CircularProgress,
    Divider,
} from '@mui/material';
import { ROUTE_PATHS } from '../../../app/routes/routePaths';
import { DocumentData } from '../../../app/routes/AppRouter';
import { ContradictionReport } from '../types/analysis.types';

interface AnalysisRequestFormProps {
    selectedDocs: DocumentData[];
}

// Temporary internal mock generator
const generateMockReport = (docs: DocumentData[]): ContradictionReport => {
    const docIds = docs.map((d) => d.documentId);
    const count = Math.floor(Math.random() * (7 - 3 + 1)) + 3; // 3 to 7

    const severities: Array<'critical' | 'moderate' | 'minor'> = ['critical', 'moderate', 'minor'];

    const contradictions = Array.from({ length: count }).map((_, i) => {
        return {
            contradictionId: `c-${i + 1}-${Date.now()}`,
            severity: severities[Math.floor(Math.random() * severities.length)] as 'critical' | 'moderate' | 'minor',
            description: `Inconsistent statement detected regarding timeline of events. The sequence described varies between the selected documents.`,
            confidence: Math.floor(Math.random() * (98 - 70 + 1)) + 70, // 70 to 98
            evidence: [
                {
                    documentId: docIds[0] || 'doc0',
                    pageNumber: 2,
                    text: "The vehicle was seen leaving the premises at 10:45 PM.",
                    lineNumbers: [14, 15]
                },
                {
                    documentId: docIds[1] || docIds[0] || 'doc1',
                    pageNumber: 5,
                    text: "Security logs confirm the main gates were locked at 10:00 PM and no exits occurred after.",
                    lineNumbers: [42]
                }
            ]
        };
    });

    return {
        reportId: `rep-${Date.now()}`,
        documentIds: docIds,
        contradictions,
        generatedAt: new Date().toISOString(),
    };
};

export const AnalysisRequestForm: React.FC<AnalysisRequestFormProps> = ({ selectedDocs }) => {
    const navigate = useNavigate();
    const [analysisType, setAnalysisType] = useState<string>('');
    const [notes, setNotes] = useState<string>('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [hasTriedSubmit, setHasTriedSubmit] = useState(false);
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, []);

    const docCount = selectedDocs.length;
    const isValidCount = docCount >= 2;
    const isValidType = analysisType.trim() !== '';
    const canSubmit = isValidCount && isValidType;

    // Calculate dynamic mock values
    let estimatedTime = 0;
    if (docCount === 2) estimatedTime = 15;
    else if (docCount >= 3 && docCount <= 4) estimatedTime = 30;
    else if (docCount >= 5) estimatedTime = 60;

    const estimatedCost = docCount * 10;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setHasTriedSubmit(true);

        if (!canSubmit) return;

        setIsSubmitting(true);

        // Simulate server processing (2-3 seconds)
        const delay = Math.floor(Math.random() * (3000 - 2000 + 1)) + 2000;

        timeoutRef.current = setTimeout(() => {
            const mockReport = generateMockReport(selectedDocs);
            setIsSubmitting(false);

            // Navigate to the placeholder report view, passing state
            navigate(ROUTE_PATHS.contradictionAnalysisReport, {
                state: { report: mockReport }
            });
        }, delay);
    };

    return (
        <Card sx={{ mt: 4 }}>
            <CardContent sx={{ p: { xs: 2, sm: 4 } }}>
                <Typography variant="h6" gutterBottom>
                    Configure Analysis
                </Typography>

                <form onSubmit={handleSubmit}>
                    <Stack spacing={4} sx={{ mt: 3 }}>

                        <FormControl fullWidth required error={hasTriedSubmit && !isValidType}>
                            <InputLabel>Analysis Type</InputLabel>
                            <Select
                                value={analysisType}
                                label="Analysis Type"
                                onChange={(e) => setAnalysisType(e.target.value)}
                                disabled={!isValidCount || isSubmitting}
                            >
                                <MenuItem value="witness_vs_police">Witness vs Police Statement</MenuItem>
                                <MenuItem value="multi_witness">Multi-Witness Cross Comparison</MenuItem>
                                <MenuItem value="timeline_inconsistency">Timeline Inconsistency Detection</MenuItem>
                                <MenuItem value="custom_cross_review">Custom Cross-Document Review</MenuItem>
                            </Select>
                        </FormControl>

                        <TextField
                            label="Optional Notes"
                            multiline
                            rows={4}
                            placeholder="Add additional context or analysis instructions..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            disabled={!isValidCount || isSubmitting}
                            fullWidth
                        />

                        {!isValidCount ? (
                            <Alert severity="warning">
                                Please select at least 2 indexed documents from the table above to configure an analysis.
                            </Alert>
                        ) : (
                            <Box sx={{ bgcolor: 'background.default', p: 2, borderRadius: 1, border: 1, borderColor: 'divider' }}>
                                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
                                    <Box>
                                        <Typography variant="subtitle2" color="text.secondary">
                                            Estimated Processing Time
                                        </Typography>
                                        <Typography variant="body1" fontWeight={500}>
                                            ~{estimatedTime} seconds
                                        </Typography>
                                    </Box>
                                    <Divider orientation="vertical" flexItem />
                                    <Box textAlign="right">
                                        <Typography variant="subtitle2" color="text.secondary">
                                            Estimated Token Cost
                                        </Typography>
                                        <Typography variant="body1" fontWeight={500} color="primary">
                                            ₹{estimatedCost}
                                        </Typography>
                                    </Box>
                                </Stack>
                            </Box>
                        )}

                        {hasTriedSubmit && isValidCount && !isValidType && (
                            <Alert severity="error">
                                Please select an Analysis Type before proceeding.
                            </Alert>
                        )}

                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                            <Button
                                type="submit"
                                variant="contained"
                                size="large"
                                disabled={!isValidCount || isSubmitting}
                                startIcon={isSubmitting ? <CircularProgress size={20} color="inherit" /> : undefined}
                                sx={{
                                    minWidth: 200,
                                    transition: 'all 0.2s ease-in-out',
                                    ...(isSubmitting && {
                                        bgcolor: 'primary.light',
                                    })
                                }}
                            >
                                {isSubmitting ? 'Processing Content...' : 'Start Analysis'}
                            </Button>
                        </Box>

                    </Stack>
                </form>
            </CardContent>
        </Card>
    );
};
