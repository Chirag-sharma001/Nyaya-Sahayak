import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Collapse from '@mui/material/Collapse';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import { alpha, useTheme } from '@mui/material/styles';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import type { ContradictionReport, Contradiction, Evidence } from '../types/analysis.types';

/* ─── Shared severity config ───────────────────────────── */
const SEV = {
  critical: { color: 'error' as const, hex: '#ef4444', label: 'Critical', Icon: ErrorOutlineIcon },
  moderate: { color: 'warning' as const, hex: '#f97316', label: 'Moderate', Icon: WarningAmberIcon },
  minor: { color: 'success' as const, hex: '#22c55e', label: 'Minor', Icon: InfoOutlinedIcon },
};

/* ─── Evidence card ──────────────────────────────────────── */
const EvidenceBlock: React.FC<{ ev: Evidence; severity: keyof typeof SEV; index: number }> = ({ ev, severity, index }) => {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);
  const navigate = useNavigate();
  const { color, hex } = SEV[severity];

  const fullContext = `(Expanded Context) … preceding information from the document which provides additional framing. ${ev.text} Subsequent statements that follow the quoted text to give a complete picture of the discussion …`;

  return (
    <Card
      variant="outlined"
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '14px',
        borderColor: alpha(hex, 0.3),
        bgcolor: alpha(hex, theme.palette.mode === 'dark' ? 0.06 : 0.04),
        transition: 'box-shadow 0.2s ease, transform 0.2s ease',
        '&:hover': {
          boxShadow: `0 6px 20px -4px ${alpha(hex, 0.2)}`,
          transform: 'translateY(-2px)',
        },
      }}
    >
      <CardContent sx={{ p: 2.5, flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Header row */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
          <Stack spacing={0.75}>
            <Tooltip title={`Source document: ${ev.documentId}`} placement="top-start">
              <Chip
                icon={<ReceiptLongIcon />}
                label={`Doc ${String(index + 1)}`}
                size="small"
                color={color}
                variant="filled"
                sx={{ width: 'fit-content', fontWeight: 700 }}
              />
            </Tooltip>
            <Button
              size="small"
              variant="text"
              color={color}
              endIcon={<OpenInNewIcon fontSize="small" />}
              onClick={() => { navigate(`/documents/${ev.documentId}`, { state: { pageNumber: ev.pageNumber } }); }}
              sx={{ px: 0, minWidth: 'auto', justifyContent: 'flex-start', fontWeight: 600 }}
            >
              Go to Source
            </Button>
          </Stack>

          <Tooltip title={`Page ${String(ev.pageNumber)}, lines ${ev.lineNumbers.join(', ')}`} placement="top-end">
            <Typography
              variant="caption"
              sx={{
                fontWeight: 600,
                color: 'text.secondary',
                bgcolor: 'background.paper',
                px: 1,
                py: 0.5,
                borderRadius: '8px',
                border: '1px solid',
                borderColor: 'divider',
                whiteSpace: 'nowrap',
              }}
            >
              Pg {ev.pageNumber} · Ln {ev.lineNumbers.join(', ')}
            </Typography>
          </Tooltip>
        </Box>

        {/* Quote */}
        <Typography
          variant="body2"
          sx={{
            flexGrow: 1,
            fontStyle: 'italic',
            fontWeight: 500,
            color: 'text.primary',
            lineHeight: 1.6,
            mb: 1.5,
          }}
        >
          &ldquo;{ev.text}&rdquo;
        </Typography>

        <Divider sx={{ mb: 1 }} />

        {/* Expanded context */}
        <Collapse in={expanded} timeout="auto" unmountOnExit>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{
              display: 'block',
              mt: 0.5,
              mb: 1.5,
              p: 1.5,
              bgcolor: 'background.paper',
              borderRadius: '8px',
              lineHeight: 1.6,
            }}
          >
            {fullContext}
          </Typography>
        </Collapse>

        <Button
          size="small"
          color={color}
          onClick={() => { setExpanded((e) => !e); }}
          endIcon={expanded ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
          sx={{ alignSelf: 'flex-start', mt: 'auto', fontWeight: 600 }}
        >
          {expanded ? 'Hide Context' : 'Show Full Context'}
        </Button>
      </CardContent>
    </Card>
  );
};

/* ─── Contradiction card ─────────────────────────────────── */
interface ContraCardProps {
  c: Contradiction;
  isActive: boolean;
  allIds: string[];
  onNavigate: (id: string, dir: 'next' | 'prev') => void;
}

const ContraCard: React.FC<ContraCardProps> = ({ c, isActive, allIds, onNavigate }) => {
  const theme = useTheme();
  const { color, hex, label, Icon } = SEV[c.severity];
  const idx = allIds.indexOf(c.contradictionId);

  return (
    <Card
      id={`contradiction-${c.contradictionId}`}
      elevation={isActive ? 4 : 0}
      variant={isActive ? 'elevation' : 'outlined'}
      sx={{
        borderRadius: '16px',
        mb: 3,
        borderColor: isActive ? alpha(hex, 0.5) : theme.palette.divider,
        borderWidth: isActive ? 2 : 1,
        transition: 'all 0.25s ease',
        '&:hover': {
          boxShadow: `0 8px 24px -6px ${alpha(hex, 0.18)}`,
          transform: 'translateY(-2px)',
        },
      }}
    >
      <CardContent sx={{ p: 3 }}>
        {/* Card header */}
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mb: 2 }}>
          <Icon sx={{ color: hex, mt: 0.25, flexShrink: 0 }} />
          <Typography variant="subtitle1" sx={{ fontWeight: 700, flex: 1, lineHeight: 1.4 }}>
            {c.description}
          </Typography>
          <Chip
            label={`${String(c.confidence)}%`}
            size="small"
            color={color}
            variant="outlined"
            sx={{ fontWeight: 700, flexShrink: 0 }}
          />
        </Box>

        <Chip
          label={label}
          size="small"
          color={color}
          sx={{ fontWeight: 700, mb: 2, fontSize: '0.72rem', letterSpacing: '0.03em' }}
        />

        <Divider sx={{ mb: 2.5 }} />

        {/* Evidence 2-col grid */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: c.evidence.length === 2
              ? { xs: '1fr', md: '1fr 1fr' }
              : '1fr',
            gap: 2,
            mb: 2,
          }}
        >
          {c.evidence.map((ev, i) => (
            <EvidenceBlock key={String(i)} ev={ev} severity={c.severity} index={i} />
          ))}
        </Box>

        {/* Prev / Next navigation */}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
          <Button
            size="small"
            startIcon={<ArrowUpwardIcon />}
            disabled={idx === 0}
            onClick={() => { onNavigate(c.contradictionId, 'prev'); }}
          >
            Previous
          </Button>
          <Button
            size="small"
            endIcon={<ArrowDownwardIcon />}
            disabled={idx === allIds.length - 1}
            onClick={() => { onNavigate(c.contradictionId, 'next'); }}
          >
            Next
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
};

/* ─── Main viewer ────────────────────────────────────────── */
interface ContradictionReportViewerProps {
  report: ContradictionReport;
}

export const ContradictionReportViewer: React.FC<ContradictionReportViewerProps> = ({ report }) => {
  const theme = useTheme();
  const { contradictions } = report;
  const [activeId, setActiveId] = useState<string | null>(null);

  const contradictionMap = useMemo(() => {
    const map = new Map<string, Contradiction>();
    contradictions.forEach((c) => { map.set(c.contradictionId, c); });
    return map;
  }, [contradictions]);

  const grouped = useMemo(() => ({
    critical: contradictions.filter((c) => c.severity === 'critical'),
    moderate: contradictions.filter((c) => c.severity === 'moderate'),
    minor: contradictions.filter((c) => c.severity === 'minor'),
  }), [contradictions]);

  const allIds = useMemo(() => [
    ...grouped.critical.map((c) => c.contradictionId),
    ...grouped.moderate.map((c) => c.contradictionId),
    ...grouped.minor.map((c) => c.contradictionId),
  ], [grouped]);

  const scrollToId = (id: string) => {
    document.getElementById(`contradiction-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setActiveId(id);
  };

  const handleNavigate = (currentId: string, dir: 'next' | 'prev') => {
    const i = allIds.indexOf(currentId);
    const targetId = dir === 'next' ? allIds[i + 1] : allIds[i - 1];
    if (targetId) { scrollToId(targetId); }
  };

  if (contradictions.length === 0) {
    return (
      <Card elevation={0} variant="outlined" sx={{ p: 5, textAlign: 'center', borderRadius: '16px' }}>
        <Typography variant="h6" color="text.secondary">No contradictions found in this report.</Typography>
      </Card>
    );
  }

  const renderGroup = (list: Contradiction[], title: string, sevKey: keyof typeof SEV) => {
    if (list.length === 0) return null;
    const { color, hex } = SEV[sevKey];
    return (
      <Box sx={{ mb: 4 }}>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
          <Chip label={list.length} color={color} size="small" sx={{ fontWeight: 700 }} />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {title}
          </Typography>
          <Box sx={{ flex: 1, height: 2, borderRadius: 1, bgcolor: alpha(hex, 0.2) }} />
        </Stack>
        {list.map((c) => (
          <ContraCard
            key={c.contradictionId}
            c={c}
            isActive={activeId === c.contradictionId}
            allIds={allIds}
            onNavigate={handleNavigate}
          />
        ))}
      </Box>
    );
  };

  return (
    <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start' }}>
      {/* ── LEFT: sticky summary ─────────────────────── */}
      <Box
        sx={{
          width: 260,
          flexShrink: 0,
          position: 'sticky',
          top: 24,
          display: { xs: 'none', lg: 'block' },
        }}
      >
        {/* Stats card */}
        <Card
          elevation={0}
          variant="outlined"
          sx={{ borderRadius: '16px', mb: 2, border: `1px solid ${theme.palette.divider}` }}
        >
          <CardContent sx={{ p: 2.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>
              Summary Statistics
            </Typography>
            <Stack spacing={1}>
              {[
                { label: 'Total', value: contradictions.length, color: 'default' as const },
                { label: 'Critical', value: grouped.critical.length, color: 'error' as const },
                { label: 'Moderate', value: grouped.moderate.length, color: 'warning' as const },
                { label: 'Minor', value: grouped.minor.length, color: 'success' as const },
              ].map((row) => (
                <Box key={row.label} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">{row.label}</Typography>
                  <Chip
                    label={row.value}
                    size="small"
                    color={row.color}
                    variant={row.value > 0 ? 'filled' : 'outlined'}
                    sx={{ fontWeight: 700, minWidth: 36 }}
                  />
                </Box>
              ))}
            </Stack>
          </CardContent>
        </Card>

        {/* Navigation map */}
        <Card
          elevation={0}
          variant="outlined"
          sx={{ borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, maxHeight: 'calc(100dvh - 260px)', overflow: 'auto' }}
        >
          <Box sx={{ px: 2, py: 1.5, borderBottom: `1px solid ${theme.palette.divider}` }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Navigation Map
            </Typography>
          </Box>
          <List dense disablePadding>
            {allIds.map((id, index) => {
              const c = contradictionMap.get(id);
              if (!c) return null;
              const { color, Icon } = SEV[c.severity];
              return (
                <ListItem key={id} disablePadding>
                  <ListItemButton
                    onClick={() => { scrollToId(id); }}
                    selected={activeId === id}
                    sx={{ px: 2, py: 0.75, '&.Mui-selected': { bgcolor: alpha(SEV[c.severity].hex, 0.08) } }}
                  >
                    <ListItemIcon sx={{ minWidth: 32 }}>
                      <Icon sx={{ fontSize: '1rem', color: SEV[c.severity].hex }} />
                    </ListItemIcon>
                    <ListItemText
                      primary={`Contradiction ${String(index + 1)}`}
                      secondary={c.severity.charAt(0).toUpperCase() + c.severity.slice(1)}
                      slotProps={{
                        primary: { variant: 'body2', fontWeight: activeId === id ? 700 : 400 },
                        secondary: { variant: 'caption' },
                      }}
                    />
                    <Chip label="" color={color} size="small" sx={{ width: 8, height: 8, minWidth: 8, p: 0, mr: 0 }} />
                  </ListItemButton>
                  <Divider component="li" />
                </ListItem>
              );
            })}
          </List>
        </Card>
      </Box>

      {/* ── RIGHT: contradictions ────────────────────── */}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        {renderGroup(grouped.critical, 'Critical Contradictions', 'critical')}
        {renderGroup(grouped.moderate, 'Moderate Contradictions', 'moderate')}
        {renderGroup(grouped.minor, 'Minor Contradictions', 'minor')}
      </Box>
    </Box>
  );
};
