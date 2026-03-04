import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import AutoAwesomeMotionIcon from '@mui/icons-material/AutoAwesomeMotion';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import DashboardIcon from '@mui/icons-material/Dashboard';
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import LightModeIcon from '@mui/icons-material/LightMode';
import LogoutIcon from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import TranslateOutlinedIcon from '@mui/icons-material/TranslateOutlined';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import { alpha, useTheme } from '@mui/material/styles';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import React, { useMemo, useState } from 'react';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';

import { useThemeMode } from '@app/providers/ThemeProvider';
import { useToast } from '@app/providers/ToastProvider';
import { ROUTE_PATHS } from '@app/routes/routePaths';

import { useAuth } from '@features/auth/hooks/useAuth';

import { SkipNav, KeyboardHelpModal } from '@shared/components/accessibility';
import type { Shortcut } from '@shared/hooks/useKeyboardShortcuts';
import { useKeyboardShortcuts } from '@shared/hooks/useKeyboardShortcuts';
import { getErrorMessage } from '@shared/utils/error';

/* ─── Constants ────────────────────────────────────────── */
const SIDEBAR_EXPANDED = 220;
const SIDEBAR_COLLAPSED = 72;
const GOLD = '#C9A227';

interface NavItem {
  icon: React.ReactNode;
  label: string;
  path: string;
}

const navItems: NavItem[] = [
  { icon: <DashboardIcon />, label: 'Dashboard', path: '/dashboard' },
  { icon: <ArticleOutlinedIcon />, label: 'Documents', path: ROUTE_PATHS.documents },
  { icon: <AutoAwesomeMotionIcon />, label: 'Contradictions', path: ROUTE_PATHS.contradictionAnalysis },
  { icon: <MenuBookOutlinedIcon />, label: 'Legal Research', path: ROUTE_PATHS.legalResearch },
  { icon: <GavelOutlinedIcon />, label: 'Draft Generation', path: ROUTE_PATHS.draftGeneration },
  { icon: <TranslateOutlinedIcon />, label: 'Translation', path: ROUTE_PATHS.translation },
  { icon: <HelpOutlineIcon />, label: 'Help Center', path: ROUTE_PATHS.help },
];

/* ─── Shared icon button row ───────────────────────────── */
interface IconRowProps {
  icon: React.ReactNode;
  label: string;
  isActive?: boolean;
  expanded: boolean;
  onClick?: () => void;
  to?: string;
}

function IconRow({ icon, label, isActive = false, expanded, onClick, to }: IconRowProps): React.JSX.Element {
  const theme = useTheme();

  const inner = (
    <Box
      component={to ? RouterLink : 'button'}
      {...(to ? { to } : {})}
      onClick={onClick}
      aria-label={label}
      sx={{
        /* reset button defaults */
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        textDecoration: 'none',
        /* layout */
        display: 'flex',
        alignItems: 'center',
        justifyContent: expanded ? 'flex-start' : 'center',
        width: '100%',
        gap: 1.5,
        px: expanded ? 2 : 0,
        py: 0,
        height: 48,
        borderRadius: '12px',
        position: 'relative',
        overflow: 'hidden',
        /* colours */
        color: isActive ? GOLD : theme.palette.text.secondary,
        bgcolor: isActive
          ? alpha(GOLD, theme.palette.mode === 'dark' ? 0.18 : 0.10)
          : 'transparent',
        /* active bar */
        ...(isActive && {
          '&::before': {
            content: '""',
            position: 'absolute',
            left: 0,
            top: '18%',
            height: '64%',
            width: 3,
            borderRadius: '0 3px 3px 0',
            bgcolor: GOLD,
          },
        }),
        /* transitions */
        transition: 'background 0.18s ease, color 0.18s ease',
        /* hover */
        '&:hover': {
          bgcolor: isActive
            ? alpha(GOLD, 0.22)
            : alpha(GOLD, 0.07),
          color: GOLD,
          boxShadow: `inset 0 0 0 1px ${alpha(GOLD, 0.15)}`,
        },
        '&:hover .row-icon': {
          transform: 'scale(1.18)',
          color: GOLD,
        },
      }}
    >
      {/* Icon */}
      <Box
        className="row-icon"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          fontSize: '1.3rem',
          color: isActive ? GOLD : 'inherit',
          transition: 'transform 0.18s cubic-bezier(.34,1.56,.64,1), color 0.18s ease',
        }}
      >
        {icon}
      </Box>

      {/* Label — fades in when expanded */}
      {expanded && (
        <Typography
          variant="body2"
          noWrap
          sx={{
            fontWeight: isActive ? 700 : 500,
            color: isActive ? GOLD : theme.palette.text.primary,
            fontSize: '0.875rem',
            lineHeight: 1,
          }}
        >
          {label}
        </Typography>
      )}
    </Box>
  );

  return expanded ? inner : (
    <Tooltip title={label} placement="right" arrow>
      {inner}
    </Tooltip>
  );
}

/* ─── MainLayout ─────────────────────────────────────────── */
export const MainLayout = (): React.JSX.Element => {
  const navigate = useNavigate();
  const location = useLocation();
  const { mode, toggleMode } = useThemeMode();
  const { showToast } = useToast();
  const { logout } = useAuth();
  const theme = useTheme();

  const [helpOpen, setHelpOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const shortcuts: Shortcut[] = useMemo(
    () => [
      { key: '?', shiftKey: true, description: 'Show keyboard shortcuts', action: () => { setHelpOpen(true); } },
      { key: 'd', altKey: true, description: 'Go to Documents', action: () => { navigate(ROUTE_PATHS.documents); } },
      { key: 'a', altKey: true, description: 'Go to Contradictions', action: () => { navigate(ROUTE_PATHS.contradictionAnalysis); } },
      { key: 'r', altKey: true, description: 'Go to Legal Research', action: () => { navigate(ROUTE_PATHS.legalResearch); } },
      { key: 'g', altKey: true, description: 'Go to Draft Generation', action: () => { navigate(ROUTE_PATHS.draftGeneration); } },
      { key: 't', altKey: true, description: 'Go to Translation', action: () => { navigate(ROUTE_PATHS.translation); } },
      { key: 'h', altKey: true, description: 'Go to Help Center', action: () => { navigate(ROUTE_PATHS.help); } },
      { key: 'l', altKey: true, description: 'Toggle theme', action: toggleMode },
      { key: 'p', altKey: true, description: 'Go to Profile', action: () => { navigate(ROUTE_PATHS.profile); } },
    ],
    [navigate, toggleMode],
  );

  useKeyboardShortcuts(shortcuts);

  const handleLogout = async (): Promise<void> => {
    try {
      await logout();
      showToast('You have been signed out.', { severity: 'info' });
    } catch (error: unknown) {
      showToast(getErrorMessage(error), { severity: 'warning' });
    }
    navigate(ROUTE_PATHS.login, { replace: true });
  };

  const sidebarWidth = sidebarOpen ? SIDEBAR_EXPANDED : SIDEBAR_COLLAPSED;

  return (
    <Box sx={{ display: 'flex', height: '100dvh', overflow: 'hidden' }}>
      <SkipNav />

      {/* ══════════════════════ SIDEBAR ══════════════════════ */}
      <Box
        component="aside"
        sx={{
          width: sidebarWidth,
          flexShrink: 0,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',   /* ← 3-section layout */
          bgcolor: theme.palette.background.paper,
          borderRight: `1px solid ${theme.palette.divider}`,
          transition: 'width 0.28s cubic-bezier(0.4, 0, 0.2, 1)',
          overflowX: 'hidden',
          overflowY: 'hidden',               /* no scrollbar */
          zIndex: (t) => t.zIndex.drawer,
        }}
      >
        {/* ── TOP: hamburger + brand ──────────────────────── */}
        <Box>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: sidebarOpen ? 'flex-start' : 'center',
              height: 64,
              px: 1.5,
              gap: 1.5,
              borderBottom: `1px solid ${theme.palette.divider}`,
            }}
          >
            <Tooltip title={sidebarOpen ? 'Collapse' : 'Expand'} placement="right" arrow>
              <Box
                component="button"
                onClick={() => { setSidebarOpen((p) => !p); }}
                aria-label="Toggle sidebar"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 40,
                  height: 40,
                  flexShrink: 0,
                  border: 'none',
                  bgcolor: 'transparent',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  color: sidebarOpen ? GOLD : theme.palette.text.secondary,
                  transform: sidebarOpen ? 'rotate(90deg)' : 'none',
                  transition: 'transform 0.25s ease, color 0.18s ease, background 0.18s ease',
                  '&:hover': { bgcolor: alpha(GOLD, 0.08), color: GOLD },
                }}
              >
                <MenuIcon fontSize="small" />
              </Box>
            </Tooltip>

            {sidebarOpen && (
              <Typography
                component={RouterLink}
                to="/dashboard"
                variant="h6"
                sx={{
                  color: GOLD,
                  fontFamily: '"Fraunces", serif',
                  fontWeight: 900,
                  letterSpacing: '-0.02em',
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                  lineHeight: 1,
                }}
              >
                Nyaya-Sahayak
              </Typography>
            )}
          </Box>
        </Box>

        {/* ── CENTRE: primary navigation ──────────────────── */}
        <Box
          component="nav"
          aria-label="Primary navigation"
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',    /* icons centred vertically */
            gap: 0.5,
            px: 1,
            py: 2,
          }}
        >
          {navItems.map((item) => (
            <IconRow
              key={item.path}
              icon={item.icon}
              label={item.label}
              isActive={location.pathname.startsWith(item.path)}
              expanded={sidebarOpen}
              to={item.path}
            />
          ))}
        </Box>

        {/* ── BOTTOM: utility actions ──────────────────────── */}
        <Box>
          <Divider sx={{ mx: 1 }} />
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 0.5,
              px: 1,
              py: 1.5,
            }}
          >
            <IconRow
              icon={mode === 'light' ? <DarkModeIcon /> : <LightModeIcon />}
              label={mode === 'light' ? 'Dark Mode' : 'Light Mode'}
              expanded={sidebarOpen}
              onClick={toggleMode}
            />
            <IconRow
              icon={<AccountCircleIcon />}
              label="Profile"
              expanded={sidebarOpen}
              to={ROUTE_PATHS.profile}
            />
            <IconRow
              icon={<LogoutIcon />}
              label="Logout"
              expanded={sidebarOpen}
              onClick={() => { void handleLogout(); }}
            />
          </Box>
        </Box>
      </Box>

      {/* ══════════════════ MAIN CONTENT ═════════════════════ */}
      <Box
        component="main"
        id="main-content"
        role="main"
        sx={{
          flex: 1,
          height: '100%',
          overflowY: 'auto',
          bgcolor: 'background.default',
          px: 3,          /* 24px left + right */
          pt: 3,          /* 24px top */
          pb: 4,          /* 32px bottom */
          boxSizing: 'border-box',
        }}
      >
        <Outlet />
      </Box>

      <KeyboardHelpModal
        open={helpOpen}
        onClose={() => { setHelpOpen(false); }}
        shortcuts={shortcuts}
      />
    </Box>
  );
};

export default MainLayout;
