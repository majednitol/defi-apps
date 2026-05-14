import React from 'react';
import { Box, Typography, Button, InputBase, Paper } from '@mui/material';
import { tokens } from '../../styles/designTokens';

const StyledInput = ({ label, value, onChange, onBlur, balance, onMax, symbol, onSelectToken, id }) => {
  return (
    <Box sx={{ mb: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1, px: 0.5 }}>
        <Typography variant="body2" sx={{ color: tokens.colors.textSecondary, fontWeight: 500 }}>
          {label}
        </Typography>
        <Typography variant="body2" sx={{ color: tokens.colors.textSecondary, fontWeight: 500 }}>
          Balance: <span style={{ color: tokens.colors.textPrimary }}>{balance?.toFixed(4) || '0.0000'}</span>
        </Typography>
      </Box>
      <Paper
        elevation={0}
        sx={{
          p: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          bgcolor: 'rgba(255, 255, 255, 0.03)',
          border: `1px solid ${tokens.colors.glassBorder}`,
          borderRadius: '16px',
          transition: 'border-color 0.2s',
          '&:focus-within': {
            borderColor: tokens.colors.primary,
          },
        }}
      >
        <Box sx={{ flexGrow: 1 }}>
          <InputBase
            id={id}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            placeholder="0.0"
            sx={{
              width: '100%',
              fontSize: '24px',
              fontWeight: 600,
              fontFamily: tokens.typography.fontFamilyMono,
              color: tokens.colors.textPrimary,
            }}
          />
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {onMax && (
            <Button
              size="small"
              onClick={onMax}
              sx={{
                minWidth: 'auto',
                px: 1.5,
                py: 0.5,
                bgcolor: 'rgba(0, 242, 255, 0.1)',
                color: tokens.colors.primary,
                fontWeight: 700,
                fontSize: '12px',
                borderRadius: '8px',
                '&:hover': { bgcolor: 'rgba(0, 242, 255, 0.2)' }
              }}
            >
              MAX
            </Button>
          )}
          <Button
            onClick={onSelectToken}
            sx={{
              bgcolor: tokens.colors.surfaceSecondary,
              color: tokens.colors.textPrimary,
              fontWeight: 700,
              borderRadius: '12px',
              px: 1.5,
              py: 0.5,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              '&:hover': { bgcolor: tokens.colors.surface }
            }}
          >
            {symbol || 'Select'}
            <Typography variant="caption" sx={{ color: tokens.colors.textSecondary }}>▼</Typography>
          </Button>
        </Box>
      </Paper>
    </Box>
  );
};

export default StyledInput;
