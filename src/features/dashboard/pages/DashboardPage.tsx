import BalanceIcon from '@mui/icons-material/Balance';
import DescriptionIcon from '@mui/icons-material/Description';
import EditNoteIcon from '@mui/icons-material/EditNote';
import SearchIcon from '@mui/icons-material/Search';
import TranslateIcon from '@mui/icons-material/Translate';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import { alpha, useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import React from 'react';
import { useNavigate } from 'react-router-dom';

import { ROUTE_PATHS } from '@app/routes/routePaths';

interface StatData {
    title: string;
    value: string;
    icon: React.ReactNode;
    color: string;
    trend: string;
}

interface ActivityItem {
    id: string;
    title: string;
    type: string;
    date: string;
    icon: React.ReactNode;
    color: string;
}

export default function DashboardPage(): React.JSX.Element {
    const navigate = useNavigate();
    const theme = useTheme();

    const stats: StatData[] = [
        {
            title: 'Documents Uploaded',
            value: '124',
            icon: <DescriptionIcon />,
            color: theme.palette.primary.main,
            trend: '+12 this week',
        },
        {
            title: 'Research Queries',
            value: '12',
            icon: <SearchIcon />,
            color: theme.palette.info.main,
            trend: '+3 today',
        },
        {
            title: 'Drafts Generated',
            value: '45',
            icon: <EditNoteIcon />,
            color: theme.palette.success.main,
            trend: '+8 this month',
        },
        {
            title: 'Contradictions Found',
            value: '8',
            icon: <BalanceIcon />,
            color: theme.palette.error.main,
            trend: 'Needs review',
        },
    ];

    const recentActivities: ActivityItem[] = [
        {
            id: '1',
            title: 'Contract_A_Final.pdf',
            type: 'Document',
            date: '2 hours ago',
            icon: <DescriptionIcon fontSize="small" />,
            color: theme.palette.primary.main,
        },
        {
            id: '2',
            title: 'Property Dispute precedents',
            type: 'Research',
            date: '5 hours ago',
            icon: <SearchIcon fontSize="small" />,
            color: theme.palette.info.main,
        },
        {
            id: '3',
            title: 'NDA Draft for Client B',
            type: 'Draft',
            date: '1 day ago',
            icon: <EditNoteIcon fontSize="small" />,
            color: theme.palette.success.main,
        },
    ];

    return (
        <Box
            sx={{
                maxWidth: '100%',
                minHeight: '100%',
                position: 'relative',
                px: { xs: 3, md: 5 },
                py: { xs: 4, md: 6 },
                /* keyframes used by stat cards */
                '@keyframes fadeSlideUp': {
                    '0%': { opacity: 0, transform: 'translateY(16px)' },
                    '100%': { opacity: 1, transform: 'translateY(0)' },
                },
            }}
        >
            {/* ── Faint legal watermark ───────────────────── */}
            <BalanceIcon
                sx={{
                    position: 'absolute',
                    top: '8%',
                    right: '4%',
                    opacity: 0.035,
                    fontSize: '480px',
                    pointerEvents: 'none',
                    color: 'text.primary',
                    zIndex: 0,
                    transform: 'rotate(-5deg)',
                }}
            />

            <Box sx={{ position: 'relative', zIndex: 1, maxWidth: 1280, mx: 'auto' }}>

                {/* ── Hero ────────────────────────────────── */}
                <Box sx={{ mb: 5 }}>
                    <Typography
                        variant="h3"
                        component="h1"
                        sx={{
                            fontWeight: 800,
                            letterSpacing: '-0.03em',
                            mb: 1,
                            background: theme.palette.mode === 'dark'
                                ? 'linear-gradient(135deg, #fff 30%, #C9A227 100%)'
                                : 'linear-gradient(135deg, #1a1a2e 30%, #C9A227 100%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                        }}
                    >
                        Nyaya-Sahayak
                    </Typography>
                    <Typography
                        variant="body1"
                        color="text.secondary"
                        sx={{ fontWeight: 400, maxWidth: 520 }}
                    >
                        AI-powered legal intelligence — manage documents, detect contradictions,
                        research precedents, generate drafts, and translate legal content.
                    </Typography>
                </Box>

                {/* ── Stat cards ──────────────────────────── */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' },
                        gap: 3,
                        mb: 5,
                    }}
                >
                    {stats.map((stat, index) => (
                        <Card
                            key={stat.title}
                            elevation={0}
                            sx={{
                                borderRadius: '20px',
                                border: `1px solid ${alpha(stat.color, 0.18)}`,
                                background: theme.palette.mode === 'dark'
                                    ? `linear-gradient(135deg, ${alpha(stat.color, 0.10)} 0%, ${theme.palette.background.paper} 100%)`
                                    : `linear-gradient(135deg, ${alpha(stat.color, 0.07)} 0%, ${theme.palette.background.paper} 100%)`,
                                animation: 'fadeSlideUp 0.5s ease backwards',
                                animationDelay: `${index * 90}ms`,
                                transition: 'transform 0.22s ease, box-shadow 0.22s ease',
                                cursor: 'default',
                                '&:hover': {
                                    transform: 'translateY(-6px) scale(1.01)',
                                    boxShadow: `0 16px 32px -8px ${alpha(stat.color, 0.25)}`,
                                },
                            }}
                        >
                            <CardContent sx={{ p: 3 }}>
                                {/* Icon highlight circle */}
                                <Box
                                    sx={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        width: 48,
                                        height: 48,
                                        borderRadius: '14px',
                                        bgcolor: alpha(stat.color, 0.15),
                                        color: stat.color,
                                        mb: 2,
                                    }}
                                >
                                    {stat.icon}
                                </Box>

                                <Typography
                                    variant="h3"
                                    sx={{
                                        fontWeight: 800,
                                        letterSpacing: '-0.03em',
                                        color: stat.color,
                                        lineHeight: 1,
                                        mb: 1,
                                    }}
                                >
                                    {stat.value}
                                </Typography>

                                <Typography
                                    variant="subtitle2"
                                    color="text.primary"
                                    sx={{ fontWeight: 600, mb: 0.5 }}
                                >
                                    {stat.title}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                    {stat.trend}
                                </Typography>
                            </CardContent>
                        </Card>
                    ))}
                </Box>

                {/* ── Content row ─────────────────────────── */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' },
                        gap: 4,
                        alignItems: 'start',
                    }}
                >
                    {/* Recent Activity */}
                    <Box>
                        <Typography
                            variant="h6"
                            component="h2"
                            sx={{ fontWeight: 700, mb: 2, letterSpacing: '-0.01em' }}
                        >
                            Recent Activity
                        </Typography>
                        <Card
                            elevation={0}
                            sx={{
                                borderRadius: '20px',
                                border: `1px solid ${theme.palette.divider}`,
                                overflow: 'hidden',
                                transition: 'box-shadow 0.22s ease',
                                '&:hover': { boxShadow: '0 8px 24px -6px rgba(0,0,0,0.10)' },
                            }}
                        >
                            <Stack divider={<Divider flexItem />}>
                                {recentActivities.map((activity) => (
                                    <Box
                                        key={activity.id}
                                        sx={{
                                            p: 2.5,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            transition: 'background 0.18s ease',
                                            '&:hover': { bgcolor: 'action.hover' },
                                        }}
                                    >
                                        <Stack direction="row" spacing={2} alignItems="center">
                                            {/* Coloured icon pill */}
                                            <Box
                                                sx={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    width: 36,
                                                    height: 36,
                                                    borderRadius: '10px',
                                                    bgcolor: alpha(activity.color, 0.12),
                                                    color: activity.color,
                                                    flexShrink: 0,
                                                }}
                                            >
                                                {activity.icon}
                                            </Box>
                                            <Box>
                                                <Typography
                                                    variant="body2"
                                                    sx={{ fontWeight: 600, color: 'text.primary' }}
                                                >
                                                    {activity.title}
                                                </Typography>
                                                <Chip
                                                    label={activity.type}
                                                    size="small"
                                                    sx={{
                                                        height: 18,
                                                        fontSize: '0.65rem',
                                                        fontWeight: 600,
                                                        mt: 0.25,
                                                        bgcolor: alpha(activity.color, 0.1),
                                                        color: activity.color,
                                                        border: 'none',
                                                    }}
                                                    variant="outlined"
                                                />
                                            </Box>
                                        </Stack>
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            sx={{ whiteSpace: 'nowrap', ml: 2 }}
                                        >
                                            {activity.date}
                                        </Typography>
                                    </Box>
                                ))}
                            </Stack>
                        </Card>
                    </Box>

                    {/* Quick Actions */}
                    <Box>
                        <Typography
                            variant="h6"
                            component="h2"
                            sx={{ fontWeight: 700, mb: 2, letterSpacing: '-0.01em' }}
                        >
                            Quick Actions
                        </Typography>
                        <Card
                            elevation={0}
                            sx={{
                                borderRadius: '20px',
                                border: `1px solid ${theme.palette.divider}`,
                                overflow: 'hidden',
                                transition: 'box-shadow 0.22s ease',
                                '&:hover': { boxShadow: '0 8px 24px -6px rgba(0,0,0,0.10)' },
                            }}
                        >
                            <CardContent sx={{ p: 3 }}>
                                <Stack spacing={1.5}>
                                    {/* Primary action — highlighted */}
                                    <Button
                                        variant="contained"
                                        startIcon={<DescriptionIcon />}
                                        onClick={() => { navigate(ROUTE_PATHS.documents); }}
                                        fullWidth
                                        sx={{
                                            justifyContent: 'flex-start',
                                            py: 1.5,
                                            px: 2,
                                            borderRadius: '12px',
                                            bgcolor: '#C9A227',
                                            color: '#fff',
                                            fontWeight: 600,
                                            fontSize: '0.875rem',
                                            boxShadow: '0 4px 12px -2px rgba(201,162,39,0.4)',
                                            transition: 'all 0.2s ease',
                                            '&:hover': {
                                                bgcolor: '#b59223',
                                                transform: 'translateY(-3px)',
                                                boxShadow: '0 8px 20px -4px rgba(201,162,39,0.5)',
                                            },
                                        }}
                                    >
                                        Upload Document
                                    </Button>

                                    {/* Secondary actions */}
                                    {[
                                        { label: 'Start Legal Research', icon: <SearchIcon />, path: ROUTE_PATHS.legalResearch },
                                        { label: 'Generate Draft', icon: <EditNoteIcon />, path: ROUTE_PATHS.draftGeneration },
                                        { label: 'Translate Document', icon: <TranslateIcon />, path: ROUTE_PATHS.translation },
                                    ].map((action) => (
                                        <Button
                                            key={action.label}
                                            variant="outlined"
                                            startIcon={action.icon}
                                            onClick={() => { navigate(action.path); }}
                                            fullWidth
                                            sx={{
                                                justifyContent: 'flex-start',
                                                py: 1.25,
                                                px: 2,
                                                borderRadius: '12px',
                                                color: 'text.primary',
                                                borderColor: theme.palette.divider,
                                                fontWeight: 500,
                                                fontSize: '0.875rem',
                                                transition: 'all 0.2s ease',
                                                '&:hover': {
                                                    borderColor: '#C9A227',
                                                    color: '#C9A227',
                                                    bgcolor: alpha('#C9A227', 0.05),
                                                    transform: 'translateY(-2px)',
                                                },
                                            }}
                                        >
                                            {action.label}
                                        </Button>
                                    ))}
                                </Stack>
                            </CardContent>
                        </Card>
                    </Box>
                </Box>
            </Box>
        </Box>
    );
}
