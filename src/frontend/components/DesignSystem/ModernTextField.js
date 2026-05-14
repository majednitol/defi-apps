import React from 'react';
import { TextField, styled } from '@mui/material';
import { tokens } from '../../styles/designTokens';

const StyledTextField = styled(TextField)({
  '& .MuiOutlinedInput-root': {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: '16px',
    color: tokens.colors.textPrimary,
    fontFamily: tokens.typography.fontFamilyBody,
    '& fieldset': {
      borderColor: tokens.colors.glassBorder,
      transition: 'all 0.2s ease-in-out',
    },
    '&:hover fieldset': {
      borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    '&.Mui-focused fieldset': {
      borderColor: tokens.colors.primary,
      borderWidth: '1px',
    },
  },
  '& .MuiInputLabel-root': {
    color: tokens.colors.textSecondary,
    '&.Mui-focused': {
      color: tokens.colors.primary,
    },
  },
});

const ModernTextField = (props) => {
  return <StyledTextField {...props} fullWidth variant="outlined" />;
};

export default ModernTextField;
