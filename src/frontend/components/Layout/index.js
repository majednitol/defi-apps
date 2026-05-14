import * as React from 'react';
import {
  AppBar, Box, Divider, Drawer, IconButton, List, ListItem, ListItemButton,
  ListItemText, Menu, MenuItem, Toolbar, Tooltip, Typography, Button, Container, useTheme, Avatar
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { Link, useLocation } from "react-router-dom";
import { useWeb3React } from "@web3-react/core";
import { injectedConnector, walletConnectConnector, switchNetwork, SEPOLIA_NETWORK_ID, LOCAL_NETWORK_ID } from "../Wallet";
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import PopupState, { bindTrigger, bindMenu } from 'material-ui-popup-state';
import { tokens } from '../../styles/designTokens';

const drawerWidth = 240;
const navItems = [
  { title: 'Home', link: '/' },
  { title: 'Swap', link: '/swap' },
  { title: 'Liquidity', link: '/liquidity' },
  { title: 'Stake', link: '/stake' },
  { title: 'Farm', link: '/farm' },
  { title: 'Loan', link: '/loan' },
  { title: 'Treasury', link: '/treasury' }
];
const appName = 'DefiApps';

const Layout = ({ children }) => {
  const theme = useTheme();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const { active, account, activate, deactivate, chainId } = useWeb3React();
  const isWrongNetwork = active && chainId !== SEPOLIA_NETWORK_ID && chainId !== LOCAL_NETWORK_ID;

  const connect = async (connector) => {
    try {
      await activate(connector);
    } catch (error) {
      console.error(error);
    }
  };

  const disconnect = async () => {
    try {
      await deactivate();
    } catch (error) {
      console.error(error);
    }
  }

  const handleDrawerToggle = () => {
    setMobileOpen(prevState => !prevState);
  };

  const drawer = (
    <Box onClick={handleDrawerToggle} sx={{ textAlign: 'center', height: '100%', bgcolor: tokens.colors.background }}>
      <Typography variant="h5" sx={{ my: 4, fontFamily: tokens.typography.fontFamilyHeading, fontWeight: 700, color: tokens.colors.primary }}>
        {appName}
      </Typography>
      <Divider sx={{ borderColor: tokens.colors.glassBorder }} />
      <List>
        {navItems.map((item, index) => (
          <ListItem key={`menu-item-${index}`} disablePadding component={Link} to={item.link}>
            <ListItemButton sx={{ textAlign: 'center', py: 2 }}>
              <ListItemText 
                primary={item.title} 
                primaryTypographyProps={{ 
                  fontWeight: location.pathname === item.link ? 700 : 500,
                  color: location.pathname === item.link ? tokens.colors.primary : tokens.colors.textSecondary
                }} 
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar 
        position="fixed" 
        sx={{ 
          background: 'rgba(11, 14, 17, 0.7)', 
          backdropFilter: 'blur(10px)',
          borderBottom: `1px solid ${tokens.colors.glassBorder}`,
          boxShadow: 'none',
        }}
      >
        <Container maxWidth="xl">
          <Toolbar disableGutters sx={{ justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <IconButton
                color="inherit"
                aria-label="open drawer"
                edge="start"
                onClick={handleDrawerToggle}
                sx={{ mr: 2, display: { sm: 'none' } }}
              >
                <MenuIcon />
              </IconButton>
              
              <Typography
                variant="h5"
                component={Link}
                to="/"
                sx={{
                  mr: 4,
                  display: { xs: 'none', sm: 'flex' },
                  fontFamily: tokens.typography.fontFamilyHeading,
                  fontWeight: 800,
                  letterSpacing: '-0.5px',
                  color: tokens.colors.textPrimary,
                  textDecoration: 'none',
                  background: tokens.gradients.primary,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {appName}
              </Typography>

              <Box sx={{ display: { xs: 'none', sm: 'flex' }, gap: 1 }}>
                {navItems.map((item, index) => (
                  <Button
                    key={`nav-${index}`}
                    component={Link}
                    to={item.link}
                    sx={{
                      color: location.pathname === item.link ? tokens.colors.primary : tokens.colors.textSecondary,
                      fontWeight: location.pathname === item.link ? 700 : 500,
                      px: 2,
                      '&:hover': {
                        color: tokens.colors.primary,
                        background: 'rgba(255, 255, 255, 0.05)',
                      }
                    }}
                  >
                    {item.title}
                  </Button>
                ))}
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              {isWrongNetwork && (
                <Button 
                  variant="contained" 
                  onClick={switchNetwork}
                  sx={{
                    background: tokens.colors.error,
                    color: '#fff',
                    fontWeight: 700,
                    borderRadius: '12px',
                    '&:hover': {
                      background: '#ff4d4d',
                    }
                  }}
                >
                  Switch to Sepolia
                </Button>
              )}
              {active ? (
                <Tooltip title="Wallet Settings">
                  <Button 
                    onClick={disconnect}
                    sx={{
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: `1px solid ${tokens.colors.glassBorder}`,
                      borderRadius: '12px',
                      color: tokens.colors.textPrimary,
                      textTransform: 'none',
                      px: 2,
                      '&:hover': {
                        borderColor: tokens.colors.primary,
                        background: 'rgba(0, 242, 255, 0.05)',
                      }
                    }}
                  >
                    <AccountBalanceWalletIcon sx={{ mr: 1, color: tokens.colors.primary }} />
                    <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: tokens.typography.fontFamilyMono }}>
                      {`${account.substring(0, 6)}...${account.substring(38)}`}
                    </Typography>
                  </Button>
                </Tooltip>
              ) : (
                <PopupState variant="popover" popupId="popup-select-connector">
                  {popupState => (
                    <React.Fragment>
                      <Button 
                        variant="contained" 
                        {...bindTrigger(popupState)}
                        sx={{
                          background: tokens.gradients.primary,
                          color: '#000',
                          fontWeight: 700,
                          borderRadius: '12px',
                          boxShadow: tokens.shadows.glow,
                          '&:hover': {
                            opacity: 0.9,
                          }
                        }}
                      >
                        Connect Wallet
                      </Button>
                      <Menu 
                        {...bindMenu(popupState)}
                        PaperProps={{
                          sx: {
                            mt: 1.5,
                            minWidth: 180,
                            ...tokens.glassmorphism,
                            bgcolor: tokens.colors.surface,
                            backgroundImage: 'none',
                          }
                        }}
                      >
                        <MenuItem sx={{ py: 1.5 }} onClick={() => { connect(injectedConnector); popupState.close(); }}>Injected (MetaMask)</MenuItem>
                        <MenuItem sx={{ py: 1.5 }} onClick={() => { connect(walletConnectConnector); popupState.close(); }}>WalletConnect</MenuItem>
                      </Menu>
                    </React.Fragment>
                  )}
                </PopupState>
              )}
            </Box>
          </Toolbar>
        </Container>
      </AppBar>

      <Box component="nav">
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': { 
              boxSizing: 'border-box', 
              width: drawerWidth,
              bgcolor: tokens.colors.background,
              backgroundImage: 'none',
              borderRight: `1px solid ${tokens.colors.glassBorder}`
            },
          }}
        >
          {drawer}
        </Drawer>
      </Box>

      <Box component="main" sx={{ flexGrow: 1, py: { xs: 4, sm: 8 }, px: { xs: 2, sm: 4 } }}>
        <Toolbar />
        <Container maxWidth="lg">
          {children}
        </Container>
      </Box>

      <Box 
        component="footer" 
        sx={{ 
          py: 4, 
          textAlign: 'center', 
          borderTop: `1px solid ${tokens.colors.glassBorder}`,
          color: tokens.colors.textDisabled
        }}
      >
        <Typography variant="body2">
          &copy; {new Date().getFullYear()} DefiApps Modern Ecosystem. Built with passion for Decentralized Finance.
        </Typography>
      </Box>
    </Box>
  );
}

export default Layout;