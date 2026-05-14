import { useState, useEffect, useCallback } from 'react';
import { Button, Grid, Typography, Box, useTheme, Fade, CircularProgress, Stack } from '@mui/material';
import { localProvider } from '../../components/Wallet';
import { ethers } from 'ethers';
import TokenABI from '../../contracts/SimpleDeFiToken.json';
import TokenAddress from '../../contracts/SimpleDeFiToken-address.json';
import { useWeb3React } from "@web3-react/core";
import { toast } from 'react-toastify';
import GlassCard from '../../components/DesignSystem/GlassCard';
import ModernTextField from '../../components/DesignSystem/ModernTextField';
import { tokens } from '../../styles/designTokens';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import SendIcon from '@mui/icons-material/Send';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';

const TokenOperations = () => {
  const theme = useTheme();
  const { active, account, library } = useWeb3React();
  const [totalSupply, setTotalSupply] = useState('0');
  const [yourBalance, setYourBalance] = useState('0');
  const [addressNormal, setAddressNormal] = useState('');
  const [amountNormal, setAmountNormal] = useState('');
  const [addressBurn, setAddressBurn] = useState('');
  const [amountBurn, setAmountBurn] = useState('');
  const [symbol, setSymbol] = useState('SDT');
  const [loading, setLoading] = useState(false);

  const getTotalSupply = useCallback(async () => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/api/tokens/${TokenAddress.address}`);
      const data = await response.json();
      if (data.totalSupply) {
        setTotalSupply(Number(ethers.formatEther(data.totalSupply)).toLocaleString());
        setSymbol(data.symbol || 'SDFT');
      }
    } catch (error) {
      console.error('Cannot get total supply from API', error);
    }
  }, []);

  const getYourBalance = useCallback(async () => {
    if (!active || !account) return;
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/api/tokens/${TokenAddress.address}/balance/${account}`);
      const data = await response.json();
      if (data.balance) {
        setYourBalance(Number(ethers.formatEther(data.balance)).toLocaleString());
      }
    } catch (error) {
      console.error('Cannot get your balance from API', error);
    }
  }, [account, active]);

  const handleTransfer = async (autoBurn) => {
    if (!active) {
      toast.error('Please connect your wallet first!');
      return;
    }

    const address = autoBurn ? addressBurn : addressNormal;
    const amount = autoBurn ? amountBurn : amountNormal;

    if (!ethers.isAddress(address)) {
      toast.error(`Invalid recipient address!`);
      return;
    }
    if (!amount || isNaN(amount)) {
      toast.error(`Invalid amount!`);
      return;
    }
    
    setLoading(true);
    try {
      const contract = new ethers.Contract(TokenAddress.address, TokenABI.abi, (await library.getSigner()));
      const tx = autoBurn ?
        await contract.transferWithAutoBurn(address, ethers.parseUnits(amount.toString(), 'ether')) :
        await contract.transfer(address, ethers.parseUnits(amount.toString(), 'ether'));
      
      toast.info("Transaction Submitted!");
      await tx.wait();
      toast.success("Transfer Successful!");
      
      if (autoBurn) { setAddressBurn(''); setAmountBurn(''); }
      else { setAddressNormal(''); setAmountNormal(''); }
      
      getTotalSupply();
      getYourBalance();
    } catch (error) {
      toast.error(`Transfer failed!`);
      console.error(error);
    }
    setLoading(false);
  }

  useEffect(() => {
    getTotalSupply();
    getYourBalance();
  }, [getTotalSupply, getYourBalance]);

  const StatCard = ({ title, value, icon: Icon, color }) => (
    <GlassCard sx={{ height: '100%', position: 'relative', overflow: 'hidden' }}>
      <Box sx={{ position: 'absolute', top: -10, right: -10, opacity: 0.1 }}>
        <Icon sx={{ fontSize: 100, color: color }} />
      </Box>
      <Typography variant="body2" sx={{ color: tokens.colors.textSecondary, mb: 1, fontWeight: 600 }}>
        {title}
      </Typography>
      <Typography variant="h4" sx={{ fontFamily: tokens.typography.fontFamilyMono, fontWeight: 700, color: tokens.colors.textPrimary }}>
        {value} <span style={{ fontSize: '16px', color: tokens.colors.textSecondary }}>{symbol}</span>
      </Typography>
    </GlassCard>
  );

  return (
    <Fade in={true} timeout={800}>
      <Box>
        <Box sx={{ mb: 6 }}>
          <Typography variant="h3" gutterBottom sx={{ fontWeight: 800, background: tokens.gradients.primary, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Simple DeFi Token
          </Typography>
          <Typography variant="body1" sx={{ color: tokens.colors.textSecondary, maxWidth: 600 }}>
            Manage your SDT assets, view total ecosystem supply, and perform secure transfers with optional deflationary burn mechanisms.
          </Typography>
        </Box>

        <Grid container spacing={4} sx={{ mb: 6 }}>
          <Grid item xs={12} md={6}>
            <StatCard title="Total Ecosystem Supply" value={totalSupply} icon={AccountBalanceIcon} color={tokens.colors.primary} />
          </Grid>
          <Grid item xs={12} md={6}>
            <StatCard title="Your Wallet Balance" value={yourBalance} icon={SendIcon} color={tokens.colors.secondary} />
          </Grid>
        </Grid>

        <Grid container spacing={4}>
          <Grid item xs={12} md={6}>
            <GlassCard title="Standard Transfer">
              <Stack spacing={3} sx={{ mt: 2 }}>
                <ModernTextField 
                  label="Recipient Address" 
                  placeholder="0x..." 
                  value={addressNormal}
                  onChange={e => setAddressNormal(e.target.value)}
                />
                <ModernTextField 
                  label="Amount (SDT)" 
                  placeholder="0.0" 
                  value={amountNormal}
                  onChange={e => setAmountNormal(e.target.value)}
                />
                <Button 
                  variant="contained" 
                  fullWidth 
                  onClick={() => handleTransfer(false)}
                  disabled={loading || !active}
                  startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SendIcon />}
                  sx={{ 
                    py: 2, 
                    borderRadius: '16px',
                    background: tokens.gradients.primary,
                    color: '#000',
                    fontWeight: 700
                  }}
                >
                  {loading ? 'Processing...' : 'Send Tokens'}
                </Button>
              </Stack>
            </GlassCard>
          </Grid>

          <Grid item xs={12} md={6}>
            <GlassCard title="Deflationary Transfer">
              <Box sx={{ mb: 3, p: 2, borderRadius: '12px', bgcolor: 'rgba(246, 70, 93, 0.1)', border: `1px solid rgba(246, 70, 93, 0.2)` }}>
                <Typography variant="caption" sx={{ color: tokens.colors.error, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <LocalFireDepartmentIcon fontSize="small" /> 10% of the amount will be burnt automatically
                </Typography>
              </Box>
              <Stack spacing={3}>
                <ModernTextField 
                  label="Recipient Address" 
                  placeholder="0x..." 
                  value={addressBurn}
                  onChange={e => setAddressBurn(e.target.value)}
                />
                <ModernTextField 
                  label="Amount (SDT)" 
                  placeholder="0.0" 
                  value={amountBurn}
                  onChange={e => setAmountBurn(e.target.value)}
                />
                <Button 
                  variant="contained" 
                  fullWidth 
                  onClick={() => handleTransfer(true)}
                  disabled={loading || !active}
                  startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <LocalFireDepartmentIcon />}
                  sx={{ 
                    py: 2, 
                    borderRadius: '16px',
                    bgcolor: tokens.colors.error,
                    color: '#fff',
                    fontWeight: 700,
                    '&:hover': { bgcolor: '#d32f2f' }
                  }}
                >
                  {loading ? 'Processing...' : 'Burn & Send'}
                </Button>
              </Stack>
            </GlassCard>
          </Grid>
        </Grid>
      </Box>
    </Fade>
  );
};

export default TokenOperations;