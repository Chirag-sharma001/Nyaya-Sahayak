import Box from '@mui/material/Box';
import React from 'react';
import { Outlet } from 'react-router-dom';

/**
 * MainLayout – Task 7.1
 *
 * Provides a two-section layout:
 *   Left  → Sidebar  (240 px wide, full viewport height, fixed)
 *   Right → Main content (remaining width, independently scrollable)
 *
 * Usage: wrap your routes with this component and render children via <Outlet />.
 */
export const MainLayout = (): React.JSX.Element => {
    return (
        <Box
            sx={{
                display: 'flex',
                height: '100dvh',
                overflow: 'hidden',
            }}
        >
            {/* ── Left Sidebar ────────────────────────────────── */}
            <Box
                component="aside"
                sx={{
                    width: 240,
                    flexShrink: 0,
                    height: '100%',
                    borderRight: 1,
                    borderColor: 'divider',
                    bgcolor: 'background.paper',
                    overflowY: 'auto',
                }}
            >
                {/* Sidebar content goes here (navigation items, logo, etc.) */}
            </Box>

            {/* ── Main Content ─────────────────────────────────── */}
            <Box
                component="main"
                sx={{
                    flex: 1,
                    height: '100%',
                    overflowY: 'auto',
                    bgcolor: 'background.default',
                }}
            >
                <Outlet />
            </Box>
        </Box>
    );
};

export default MainLayout;
