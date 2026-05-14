import React from 'react';
import { Paper, Box, Typography } from '@mui/material';
import { tokens } from '../../styles/designTokens';

const GlassCard = ({ title, children, sx = {}, headerAction }) => {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, sm: 4 },
        display: 'flex',
        flexDirection: 'column',
        ...tokens.glassmorphism,
        ...sx
      }}
    >
      {(title || headerAction) && (
        <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {title && (
            <Typography variant="h5" sx={{ fontFamily: tokens.typography.fontFamilyHeading, fontWeight: 700 }}>
              {title}
            </Typography>
          )}
          {headerAction}
        </Box>
      )}
      {children}
    </Paper>
  );
};

export default GlassCard;
