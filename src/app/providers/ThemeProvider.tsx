import CssBaseline from '@mui/material/CssBaseline';
import {
  ThemeProvider as MuiThemeProvider,
  createTheme,
  responsiveFontSizes,
} from '@mui/material/styles';
import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { storage } from '@shared/utils/storage';

import type { PropsWithChildren } from 'react';

type ThemeMode = 'light' | 'dark';

interface ThemeModeContextValue {
  mode: ThemeMode;
  toggleMode: () => void;
}

const THEME_MODE_KEY = 'nyaya.theme.mode';

const ThemeModeContext = createContext<ThemeModeContextValue | undefined>(undefined);

const getInitialMode = (): ThemeMode => {
  const persisted = storage.get(THEME_MODE_KEY);
  return persisted === 'light' ? 'light' : 'dark'; // default: dark
};

/* ─── Design tokens ──────────────────────────────────────── */
const NAVY = {
  bg: '#0B1220',   // app background
  card: '#121A2B',   // card surface
  surface2: '#1A2438',   // secondary surface
  sidebar: '#0E1628',   // sidebar background
  border: '#2A3550',   // subtle border
};

const GOLD = {
  main: '#C8A74E',
  hover: '#B8963E',
  light: 'rgba(200,167,78,0.15)',
};

const ACCENT = '#4DA3FF'; // blue links / focus

const TEXT = {
  primary: '#E6EAF2',
  secondary: '#A8B3CF',
  muted: '#6E7B9B',
};

/* ─── Light-mode overrides (readable, still legal-branded) ─ */
const LIGHT = {
  bg: '#F3F5FA',
  card: '#FFFFFF',
  surf2: '#EAEEF7',
  border: '#D5DCF0',
};

/* ─── Provider ───────────────────────────────────────────── */
export const AppThemeProvider = ({ children }: PropsWithChildren): React.JSX.Element => {
  const [mode, setMode] = useState<ThemeMode>(() => getInitialMode());

  const toggleMode = useCallback(() => {
    setMode((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      storage.set(THEME_MODE_KEY, next);
      return next;
    });
  }, []);

  const theme = useMemo(() => {
    const isDark = mode === 'dark';

    const baseTheme = createTheme({
      palette: {
        mode,

        /* ── Gold primary ──────────────────────────── */
        primary: {
          main: GOLD.main,
          light: '#D4B96A',
          dark: GOLD.hover,
          contrastText: '#0B1220',
        },

        /* ── Blue secondary / accent ───────────────── */
        secondary: {
          main: ACCENT,
          light: '#79BCFF',
          dark: '#2A82E8',
          contrastText: '#0B1220',
        },

        /* ── Backgrounds ───────────────────────────── */
        background: {
          default: isDark ? NAVY.bg : LIGHT.bg,
          paper: isDark ? NAVY.card : LIGHT.card,
        },

        /* ── Text ──────────────────────────────────── */
        text: {
          primary: isDark ? TEXT.primary : '#1A2138',
          secondary: isDark ? TEXT.secondary : '#4A566E',
          disabled: isDark ? TEXT.muted : '#8A96AE',
        },

        /* ── Divider ───────────────────────────────── */
        divider: isDark ? NAVY.border : LIGHT.border,

        /* ── Semantic status colors ────────────────── */
        success: {
          main: '#4CAF50',
          light: '#81C784',
          dark: '#388E3C',
          contrastText: '#fff',
        },
        warning: {
          main: '#FFB020',
          light: '#FFCA62',
          dark: '#E08000',
          contrastText: isDark ? '#0B1220' : '#fff',
        },
        error: {
          main: '#FF5252',
          light: '#FF8A80',
          dark: '#D32F2F',
          contrastText: '#fff',
        },
        info: {
          main: ACCENT,
          light: '#79BCFF',
          dark: '#2A82E8',
          contrastText: '#0B1220',
        },
      },

      /* ── Shape ─────────────────────────────────────── */
      shape: { borderRadius: 14 },

      /* ── Typography ────────────────────────────────── */
      typography: {
        fontFamily: '"Manrope", "Segoe UI", sans-serif',
        h1: { fontFamily: '"Fraunces", serif' },
        h2: { fontFamily: '"Fraunces", serif' },
        h3: { fontFamily: '"Fraunces", serif' },
        h4: { fontFamily: '"Fraunces", serif' },
        h5: { fontFamily: '"Fraunces", serif' },
      },

      /* ── Component overrides ───────────────────────── */
      components: {

        /* MuiCssBaseline — global body background */
        MuiCssBaseline: {
          styleOverrides: {
            body: {
              backgroundColor: isDark ? NAVY.bg : LIGHT.bg,
            },
          },
        },

        /* Buttons — gold rounded */
        MuiButton: {
          defaultProps: { disableElevation: true },
          styleOverrides: {
            root: {
              borderRadius: 10,
              fontWeight: 600,
              textTransform: 'none',
              letterSpacing: '0.01em',
            },
            containedPrimary: {
              backgroundColor: GOLD.main,
              color: '#0B1220',
              '&:hover': { backgroundColor: GOLD.hover },
            },
          },
        },

        /* Cards — 14px radius, subtle border, hover glow */
        MuiCard: {
          styleOverrides: {
            root: {
              borderRadius: 14,
              backgroundImage: 'none',
              border: `1px solid ${isDark ? NAVY.border : LIGHT.border}`,
              backgroundColor: isDark ? NAVY.card : LIGHT.card,
              transition: 'box-shadow 0.2s ease, transform 0.2s ease',
              '&:hover': {
                boxShadow: isDark
                  ? `0 0 0 1px ${GOLD.main}33, 0 8px 24px -6px rgba(0,0,0,0.4)`
                  : `0 0 0 1px ${GOLD.main}55, 0 8px 24px -6px rgba(0,0,0,0.12)`,
              },
            },
          },
        },

        /* Paper */
        MuiPaper: {
          styleOverrides: {
            root: {
              backgroundImage: 'none',
              borderColor: isDark ? NAVY.border : LIGHT.border,
            },
          },
        },

        /* Chip */
        MuiChip: {
          styleOverrides: {
            root: { fontWeight: 600, borderRadius: 8 },
          },
        },

        /* TextField / OutlinedInput */
        MuiOutlinedInput: {
          styleOverrides: {
            root: {
              borderRadius: 10,
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: isDark ? NAVY.border : LIGHT.border,
              },
              '&:hover .MuiOutlinedInput-notchedOutline': {
                borderColor: GOLD.main,
              },
              '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                borderColor: GOLD.main,
              },
            },
          },
        },

        /* AppBar */
        MuiAppBar: {
          styleOverrides: {
            root: {
              backgroundImage: 'none',
              backgroundColor: isDark ? NAVY.sidebar : LIGHT.card,
              borderBottom: `1px solid ${isDark ? NAVY.border : LIGHT.border}`,
              boxShadow: 'none',
            },
          },
        },

        /* Drawer / sidebar surface */
        MuiDrawer: {
          styleOverrides: {
            paper: {
              backgroundColor: isDark ? NAVY.sidebar : LIGHT.card,
              borderRight: `1px solid ${isDark ? NAVY.border : LIGHT.border}`,
              backgroundImage: 'none',
            },
          },
        },

        /* Table */
        MuiTableHead: {
          styleOverrides: {
            root: {
              '& .MuiTableCell-head': {
                backgroundColor: isDark ? NAVY.surface2 : LIGHT.surf2,
                fontWeight: 700,
                color: isDark ? TEXT.secondary : '#4A566E',
              },
            },
          },
        },

        /* Tooltip */
        MuiTooltip: {
          styleOverrides: {
            tooltip: {
              borderRadius: 8,
              backgroundColor: isDark ? '#2A3550' : '#1A2438',
              fontSize: '0.75rem',
              fontWeight: 500,
            },
            arrow: {
              color: isDark ? '#2A3550' : '#1A2438',
            },
          },
        },

        /* Dialog */
        MuiDialog: {
          styleOverrides: {
            paper: {
              backgroundImage: 'none',
              backgroundColor: isDark ? NAVY.card : LIGHT.card,
              border: `1px solid ${isDark ? NAVY.border : LIGHT.border}`,
              borderRadius: 16,
            },
          },
        },

        /* ListItemButton — for sidebar items */
        MuiListItemButton: {
          styleOverrides: {
            root: {
              borderRadius: 10,
              '&.Mui-selected': {
                backgroundColor: GOLD.light,
                '&:hover': { backgroundColor: 'rgba(200,167,78,0.22)' },
              },
            },
          },
        },

        /* Snackbar */
        MuiSnackbarContent: {
          styleOverrides: {
            root: {
              backgroundColor: isDark ? NAVY.surface2 : '#1A2438',
              color: TEXT.primary,
              borderRadius: 10,
              border: `1px solid ${NAVY.border}`,
            },
          },
        },
      },
    });

    return responsiveFontSizes(baseTheme);
  }, [mode]);

  const contextValue = useMemo(
    () => ({ mode, toggleMode }),
    [mode, toggleMode],
  );

  return (
    <ThemeModeContext.Provider value={contextValue}>
      <MuiThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </MuiThemeProvider>
    </ThemeModeContext.Provider>
  );
};

export const useThemeMode = (): ThemeModeContextValue => {
  const context = useContext(ThemeModeContext);
  if (!context) {
    throw new Error('useThemeMode must be used within AppThemeProvider.');
  }
  return context;
};