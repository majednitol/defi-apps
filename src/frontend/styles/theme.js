import { createTheme } from "@mui/material";
import { tokens } from "./designTokens";

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: tokens.colors.primary,
    },
    secondary: {
      main: tokens.colors.secondary,
    },
    background: {
      default: tokens.colors.background,
      paper: tokens.colors.surface,
    },
    text: {
      primary: tokens.colors.textPrimary,
      secondary: tokens.colors.textSecondary,
    },
  },
  typography: {
    fontFamily: tokens.typography.fontFamilyBody,
    h1: { fontFamily: tokens.typography.fontFamilyHeading, fontWeight: 700 },
    h2: { fontFamily: tokens.typography.fontFamilyHeading, fontWeight: 700 },
    h3: { fontFamily: tokens.typography.fontFamilyHeading, fontWeight: 600 },
    h4: { fontFamily: tokens.typography.fontFamilyHeading, fontWeight: 600 },
    h5: { fontFamily: tokens.typography.fontFamilyHeading, fontWeight: 600 },
    h6: { fontFamily: tokens.typography.fontFamilyHeading, fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  shape: {
    borderRadius: 16,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: tokens.colors.background,
          backgroundImage: `
            radial-gradient(at 0% 0%, rgba(0, 242, 255, 0.05) 0px, transparent 50%),
            radial-gradient(at 100% 100%, rgba(112, 0, 255, 0.05) 0px, transparent 50%)
          `,
          backgroundAttachment: 'fixed',
          minHeight: '100vh',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          padding: '10px 24px',
          transition: 'all 0.2s ease-in-out',
          '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: tokens.shadows.glow,
          },
        },
        containedPrimary: {
          background: tokens.gradients.primary,
          color: '#000',
          '&:hover': {
            background: tokens.gradients.primary,
            opacity: 0.9,
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          ...tokens.glassmorphism,
          backgroundImage: 'none',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            backgroundColor: 'rgba(255, 255, 255, 0.03)',
            borderRadius: 12,
            '& fieldset': {
              borderColor: tokens.colors.glassBorder,
            },
            '&:hover fieldset': {
              borderColor: tokens.colors.primary,
            },
          },
        },
      },
    },
  },
  // Legacy mappings for backward compatibility during refactor
  layout: {
    flex: { display: 'flex' },
    iconButton: { mr: 2, display: { sm: 'none' } },
    titleLaptop: { flexGrow: 1, display: { xs: 'none', sm: 'block' } },
    menuBar: { display: { xs: 'none', sm: 'block' }, marginRight: 4 },
  },
  component: {
    divider: { my: 2, borderColor: tokens.colors.glassBorder },
    primaryButton: {
      background: tokens.gradients.primary,
      color: '#000',
      height: '50px',
      borderRadius: '12px',
    },
    selectButton: {
      minWidth: 'max-content',
      textTransform: 'none',
      height: '50px',
      border: `1px solid ${tokens.colors.glassBorder}`,
      borderRadius: '12px',
      backgroundColor: 'rgba(255, 255, 255, 0.03)',
    },
    hintText: { fontSize: '12px', color: tokens.colors.textSecondary },
  }
});