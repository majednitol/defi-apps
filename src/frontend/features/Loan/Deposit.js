import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useWeb3React } from "@web3-react/core";
import { Button, Box, Grid, Typography, useTheme, IconButton, CircularProgress, Fade, Stack, Paper, Divider } from '@mui/material';
import { ethers } from 'ethers';
import { ERC20ABI } from '../../utils/ERC20ABI';
import { toast } from 'react-toastify';
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { getTokenInfo, toString } from '../../utils/Helper';
import AssetPoolABI from '../../contracts/AssetPool.json';
import AssetPoolAddress from '../../contracts/AssetPool-address.json';
import GlassCard from '../../components/DesignSystem/GlassCard';
import ModernTextField from '../../components/DesignSystem/ModernTextField';
import { tokens } from '../../styles/designTokens';

const Deposit = () => {
  const navigate = useNavigate();
  const [searchParam,] = useSearchParams();
  const theme = useTheme();
  const { active, account, library } = useWeb3React();
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState({});
  const [balance, setBalance] = useState(0);
  const [amount, setAmount] = useState('');
  const [allow, setAllow] = useState(0);

  const getBalance = useCallback(async tokenObject => {
    try {
      const tokenContract = new ethers.Contract(tokenObject.address, ERC20ABI, (await library.getSigner()));
      const _balance = await tokenContract.balanceOf(account);
      setBalance(Number(ethers.formatUnits(_balance, tokenObject.decimals)));
    } catch (error) {
      toast.error("Cannot get token balance!");
      console.error(error);
    }
  }, [library, account]);

  const checkAllowance = useCallback(async tokenObject => {
    try {
      const tokenContract = new ethers.Contract(tokenObject.address, ERC20ABI, (await library.getSigner()));
      let _allow = await tokenContract.allowance(account, AssetPoolAddress.address);
      setAllow(Number(ethers.formatUnits(_allow, tokenObject.decimals)));
    } catch (error) {
      console.error(error);
    }
  }, [account, library]);

  const loadDepositInfo = useCallback(async tokenAddress => {
    setLoading(true);
    try {
      const tokenObject = await getTokenInfo(tokenAddress);
      setToken(tokenObject);
      await getBalance(tokenObject);
      await checkAllowance(tokenObject);
    } catch (error) {
      toast.error("Failed to load deposit information!");
      console.log(error);
    }
    setLoading(false);
  }, [getBalance, checkAllowance]);

  const handleApprove = async () => {
    setLoading(true);
    try {
      const tokenContract = new ethers.Contract(token.address, ERC20ABI, (await library.getSigner()));
      const tx = await tokenContract.approve(AssetPoolAddress.address, ethers.MaxUint256);
      await tx.wait()
      toast.success(`${token.symbol} approved!`);
      await checkAllowance(token);
    } catch (error) {
      toast.error("Approval failed!");
    }
    setLoading(false);
  }

  const handleDeposit = async () => {
    setLoading(true);
    try {
      const assetPool = new ethers.Contract(AssetPoolAddress.address, AssetPoolABI.abi, (await library.getSigner()));
      const tx = await assetPool.deposit(token.address, ethers.parseUnits(toString(amount), token.decimals));
      toast.info("Processing deposit...");
      await tx.wait();
      toast.success(`Successfully supplied ${token.symbol}!`);
      setAmount('');
      await checkAllowance(token);
      await getBalance(token);
    } catch (error) {
      toast.error("Deposit failed!");
    }
    setLoading(false);
  }

  useEffect(() => {
    const tokenAddress = searchParam.get('token');
    if (active && tokenAddress) {
      loadDepositInfo(tokenAddress);
    }
  }, [active, loadDepositInfo, searchParam]);

  if (!active) {
    return (
      <Fade in={true}>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <GlassCard sx={{ maxWidth: 400, textAlign: 'center' }}>
            <Typography variant="h6" color="textSecondary">Connect wallet to supply assets</Typography>
          </GlassCard>
        </Box>
      </Fade>
    );
  }

  return (
    <Fade in={true} timeout={800}>
      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        <GlassCard 
          sx={{ width: '100%', maxWidth: 500 }}
          title={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <IconButton onClick={() => navigate('..')} size="small" sx={{ color: tokens.colors.textPrimary }}>
                <ArrowBackIcon />
              </IconButton>
              Supply {token.symbol || 'Asset'}
            </Box>
          }
        >
          <Typography variant="body2" sx={{ color: tokens.colors.textSecondary, mb: 4 }}>
            Lend your assets to the protocol and earn yield
          </Typography>

          <Stack spacing={3}>
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1, px: 1 }}>
                <Typography variant="caption" color="textSecondary">Amount to Supply</Typography>
                <Typography variant="caption" color="textSecondary">
                  Wallet: {balance.toLocaleString()} {token.symbol}
                </Typography>
              </Box>
              <ModernTextField 
                placeholder="0.0"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                InputProps={{
                  endAdornment: (
                    <Button 
                      size="small" 
                      onClick={() => setAmount(balance.toString())}
                      sx={{ color: tokens.colors.primary, fontWeight: 700, minWidth: 'auto' }}
                    >
                      MAX
                    </Button>
                  )
                }}
              />
            </Box>

            <Paper sx={{ p: 3, borderRadius: '24px', bgcolor: 'rgba(255, 255, 255, 0.02)', border: `1px solid ${tokens.colors.glassBorder}` }}>
              <Stack spacing={2}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="textSecondary">Token</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{token.name}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="textSecondary">Lending APY</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: tokens.colors.primary }}>Variable Rate</Typography>
                </Box>
              </Stack>
            </Paper>

            <Stack spacing={2} sx={{ mt: 2 }}>
              {allow < Number(amount) && (
                <Button 
                  fullWidth variant="contained" 
                  onClick={handleApprove}
                  disabled={loading || !amount || Number(amount) <= 0}
                  sx={{ py: 2, borderRadius: '16px', background: tokens.gradients.primary, color: '#000', fontWeight: 700 }}
                >
                  {loading ? <CircularProgress size={24} color="inherit" /> : `Enable ${token.symbol}`}
                </Button>
              )}
              <Button 
                fullWidth variant="contained" 
                onClick={handleDeposit}
                disabled={loading || !amount || Number(amount) <= 0 || allow < Number(amount) || Number(amount) > balance}
                sx={{ 
                  py: 2, borderRadius: '16px', 
                  background: tokens.gradients.primary, 
                  color: '#000', fontWeight: 700,
                  '&:disabled': { opacity: 0.5 }
                }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : 
                  Number(amount) > balance ? 'Insufficient Balance' : 'Supply Asset'}
              </Button>
            </Stack>
          </Stack>
        </GlassCard>
      </Box>
    </Fade>
  );
};

export default Deposit;