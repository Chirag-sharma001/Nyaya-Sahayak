import CloseIcon from '@mui/icons-material/Close';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import React from 'react';

import type { DrawerProps } from '@mui/material/Drawer';

export interface AppDrawerProps extends DrawerProps {
    title?: string;
    onClose: () => void;
    width?: number | string;
}

export const AppDrawer: React.FC<AppDrawerProps> = ({
    title,
    onClose,
    children,
    width = 400,
    anchor = 'right',
    ...rest
}) => {
    return (
        <Drawer anchor={anchor} onClose={onClose} {...rest}>
            <Box sx={{ width, display: 'flex', flexDirection: 'column', height: '100%' }} role="presentation">
                {title && (
                    <>
                        <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <Typography variant="h6" component="div">
                                {title}
                            </Typography>
                            <IconButton onClick={onClose} edge="end" aria-label="close">
                                <CloseIcon />
                            </IconButton>
                        </Box>
                        <Divider />
                    </>
                )}
                <Box sx={{ p: 2, flexGrow: 1, overflowY: 'auto' }}>
                    {children}
                </Box>
            </Box>
        </Drawer>
    );
};
