import { useEffect } from 'react';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';

import { ProfileForm } from '@features/auth/components/ProfileForm';
import { ChangePasswordForm } from '@features/auth/components/ChangePasswordForm';
import { UsageStatsCard } from '@features/auth/components/UsageStatsCard';

const ProfilePage = (): JSX.Element => {
    // Set document title
    useEffect(() => {
        document.title = 'Nyaya-Sahayak - Profile';
    }, []);

    return (
        <Container maxWidth="lg" sx={{ py: 4 }}>
            <Typography variant="h4" component="h1" gutterBottom sx={{ mb: 4, fontWeight: 'bold' }}>
                Account Settings
            </Typography>

            <Grid container spacing={4}>
                <Grid item xs={12} md={8}>
                    <Paper elevation={0} variant="outlined" sx={{ p: 4, mb: 4 }}>
                        <Typography variant="h6" gutterBottom sx={{ mb: 3 }}>
                            Personal Information
                        </Typography>
                        <ProfileForm />
                    </Paper>

                    <Paper elevation={0} variant="outlined" sx={{ p: 4 }}>
                        <Typography variant="h6" gutterBottom sx={{ mb: 3 }}>
                            Change Password
                        </Typography>
                        <Box sx={{ maxWidth: 400 }}>
                            <ChangePasswordForm />
                        </Box>
                    </Paper>
                </Grid>

                <Grid item xs={12} md={4}>
                    <UsageStatsCard />
                </Grid>
            </Grid>
        </Container>
    );
};

export default ProfilePage;
