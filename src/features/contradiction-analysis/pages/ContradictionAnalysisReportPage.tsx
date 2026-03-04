import CircularProgress from '@mui/material/CircularProgress';
import DownloadIcon from '@mui/icons-material/Download';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Box from '@mui/material/Box';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Link from '@mui/material/Link';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link as RouterLink } from 'react-router-dom';

import { ROUTE_PATHS } from '../../../app/routes/routePaths';
import { ContradictionReportViewer } from '../components/ContradictionReportViewer';

import type { ContradictionReport } from '../types/analysis.types';

export const ContradictionAnalysisReportPage = (): React.JSX.Element => {
    const location = useLocation();
    const navigate = useNavigate();
    const locationState = location.state as { report?: ContradictionReport } | null;
    const report = locationState?.report;

    useEffect(() => {
        if (!report) {
            navigate(ROUTE_PATHS.contradictionAnalysis, { replace: true });
        }
    }, [report, navigate]);

    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const [isExporting, setIsExporting] = useState(false);
    const open = Boolean(anchorEl);

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
        setAnchorEl(event.currentTarget);
    };
    const handleClose = () => { setAnchorEl(null); };

    const exportAsJSON = () => {
        handleClose();
        if (!report) return;
        const timestamp = new Date().toISOString();
        const exportData = { ...report, generatedAt: timestamp, generatedBy: 'System User' };
        const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(exportData, null, 2));
        const a = document.createElement('a');
        a.setAttribute('href', dataStr);
        a.setAttribute('download', `contradiction_report_${report.reportId}_${timestamp}.json`);
        document.body.appendChild(a);
        a.click();
        a.remove();
    };

    const exportAsPDF = async () => {
        handleClose();
        if (!report) return;
        setIsExporting(true);
        try {
            const input = document.getElementById('report-export-target');
            if (!input) return;
            const headerDiv = document.createElement('div');
            headerDiv.innerHTML = `<div style="padding:20px;font-family:sans-serif;background:white"><h2>Contradiction Analysis Report</h2><p><strong>Report ID:</strong> ${report.reportId}</p><p><strong>Generated at:</strong> ${new Date().toLocaleString()}</p><hr/></div>`;
            input.insertBefore(headerDiv, input.firstChild);
            const canvas = await html2canvas(input, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
            input.removeChild(headerDiv);
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            const imgWidth = pageWidth;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;
            let heightLeft = imgHeight;
            let position = 0;
            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;
            while (heightLeft > 0) {
                position = heightLeft - imgHeight;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;
            }
            pdf.save(`contradiction_report_${report.reportId}.pdf`);
        } catch (err) {
            console.error('Failed to generate PDF', err);
        } finally {
            setIsExporting(false);
        }
    };

    const exportAsDOCX = () => {
        handleClose();
        if (!report) return;
        const input = document.getElementById('report-export-target');
        if (!input) return;
        const header = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Export</title></head><body>`;
        const footer = `</body></html>`;
        const meta = `<div style="margin-bottom:20px;font-family:sans-serif"><h2>Contradiction Analysis Report</h2><p><strong>Report ID:</strong> ${report.reportId}</p><p><strong>Generated at:</strong> ${new Date().toLocaleString()}</p><hr/></div>`;
        const blob = new Blob(['\ufeff', header + meta + input.innerHTML + footer], { type: 'application/msword' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('A') as HTMLAnchorElement;
        link.href = url;
        link.download = `contradiction_report_${report.reportId}.doc`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <Box sx={{ maxWidth: 1400, mx: 'auto' }}>
            {/* ── Header ─────────────────────────────────────── */}
            <Box sx={{ mb: 3 }}>
                {/* Breadcrumb */}
                <Breadcrumbs aria-label="breadcrumb" sx={{ mb: 2 }}>
                    <Link component={RouterLink} underline="hover" color="inherit" to="/dashboard">
                        Dashboard
                    </Link>
                    <Link component={RouterLink} underline="hover" color="inherit" to={ROUTE_PATHS.contradictionAnalysis}>
                        Contradiction Analysis
                    </Link>
                    <Typography color="text.primary">Report</Typography>
                </Breadcrumbs>

                {/* Title row */}
                <Stack direction="row" alignItems="flex-start" justifyContent="space-between" flexWrap="wrap" gap={2}>
                    <Box>
                        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 0.5 }}>
                            <Button
                                size="small"
                                startIcon={<ArrowBackIcon />}
                                onClick={() => { navigate(ROUTE_PATHS.contradictionAnalysis); }}
                                sx={{ color: 'text.secondary', fontWeight: 500 }}
                            >
                                Back
                            </Button>
                        </Stack>
                        <Typography
                            component="h1"
                            variant="h4"
                            sx={{
                                fontWeight: 800,
                                letterSpacing: '-0.03em',
                                mb: 0.5,
                            }}
                        >
                            Analysis Report
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Report ID:&nbsp;
                            <Box component="span" sx={{ fontFamily: 'monospace', fontWeight: 600, color: '#C9A227' }}>
                                {report?.reportId ?? '—'}
                            </Box>
                        </Typography>
                    </Box>

                    {report && (
                        <Box>
                            <Button
                                variant="contained"
                                disableElevation
                                onClick={handleClick}
                                startIcon={isExporting ? <CircularProgress size={16} color="inherit" /> : <DownloadIcon />}
                                endIcon={<KeyboardArrowDownIcon />}
                                disabled={isExporting}
                                sx={{
                                    bgcolor: '#C9A227',
                                    color: '#fff',
                                    fontWeight: 600,
                                    borderRadius: '10px',
                                    px: 2.5,
                                    '&:hover': { bgcolor: '#b59223' },
                                }}
                            >
                                {isExporting ? 'Exporting…' : 'Export Report'}
                            </Button>
                            <Menu
                                anchorEl={anchorEl}
                                open={open}
                                onClose={handleClose}
                                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                            >
                                <MenuItem onClick={() => { void exportAsPDF(); }}>Export as PDF</MenuItem>
                                <MenuItem onClick={exportAsDOCX}>Export as DOCX (Word)</MenuItem>
                                <MenuItem onClick={exportAsJSON}>Export as JSON</MenuItem>
                            </Menu>
                        </Box>
                    )}
                </Stack>
            </Box>

            <Divider sx={{ mb: 3 }} />

            {/* ── Report body ────────────────────────────────── */}
            <div id="report-export-target">
                {report ? (
                    <ContradictionReportViewer report={report} />
                ) : (
                    <Typography color="text.secondary">
                        No report data available. Please generate a report first.
                    </Typography>
                )}
            </div>
        </Box>
    );
};

export default ContradictionAnalysisReportPage;
