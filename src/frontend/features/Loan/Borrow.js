import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useWeb3React } from "@web3-react/core";
import { Button, Box, Grid, Typography, useTheme, IconButton, CircularProgress, Fade, Stack, Paper } from '@mui/material';
import { ethers } from 'ethers';
import { toast } from 'react-toastify';
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { getTokenInfo, toString } from '../../utils/Helper';
import AssetPoolABI from '../../contracts/AssetPool.json';
import AssetPoolAddress from '../../contracts/AssetPool-address.json';
import GlassCard from '../../components/DesignSystem/GlassCard';
import ModernTextField from '../../components/DesignSystem/ModernTextField';
import { tokens } from '../../styles/designTokens';

const Borrow = () => {
  const navigate = useNavigate();
  const [searchParam,] = useSearchParams();
  const theme = useTheme();
  const { active, account, library } = useWeb3React();
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState({});
  const [borrowableQuota, setBorrowableQuota] = useState(0);
  const [amount, setAmount] = useState('');

  const getBorrowableQuota = useCallback(async tokenObject => {
    try {
      const assetPool = new ethers.Contract(AssetPoolAddress.address, AssetPoolABI.abi, (await library.getSigner()));
      const [userInfo, tokenPrice, poolInfo] = await Promise.all([
        assetPool.getUserInfo(account),
        assetPool.getPriceInWETH(tokenObject.address),
        assetPool.getPool(tokenObject.address)
      ]);
      
      const remainingQuota = userInfo.totalCollateralValue - userInfo.totalBorrowedValue;
      let _quota = Number(ethers.formatUnits(remainingQuota, 18)) / Number(ethers.formatUnits(tokenPrice, 18));
      let _available = Number(ethers.formatUnits(poolInfo.availableLiquidity, tokenObject.decimals));
      setBorrowableQuota(Math.min(_available, _quota));
    } catch (error) {
      console.error(error);
    }
  }, [account, library]);

  const loadBorrowInfo = useCallback(async tokenAddress => {
    setLoading(true);
    try {
      const tokenObject = await getTokenInfo(tokenAddress);
      setToken(tokenObject);
      await getBorrowableQuota(tokenObject);
    } catch (error) {
      console.error(error);
    }
    setLoading(false);
  }, [getBorrowableQuota]);

  useEffect(() => {
    const tokenAddress = searchParam.get('token');
    if (active && tokenAddress) {
      loadBorrowInfo(tokenAddress);
    }
  }, [active, loadBorrowInfo, searchParam]);

  const handleBorrow = async () => {
    setLoading(true);
    try {
      const assetPool = new ethers.Contract(AssetPoolAddress.address, AssetPoolABI.abi, (await library.getSigner()));
      const tx = await assetPool.borrow(token.address, ethers.parseUnits(toString(amount), token.decimals));
      toast.info("Borrowing assets...");
      await tx.wait();
      toast.success(`${token.symbol} borrowed successfully!`);
      setAmount('');
      await getBorrowableQuota(token);
    } catch (error) {
      toast.error("Borrowing failed");
    }
    setLoading(false);
  }

  if (!active) {
    return (
      <Fade in={true}>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <GlassCard sx={{ maxWidth: 400, textAlign: 'center' }}>
            <Typography variant="h6" color="textSecondary">Please connect your wallet to borrow</Typography>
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
              Borrow {token.symbol || 'Assets'}
            </Box>
          }
        >
          <Typography variant="body2" sx={{ color: tokens.colors.textSecondary, mb: 4 }}>
            Borrow against your supplied collateral
          </Typography>

          <Stack spacing={3}>
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1, px: 1 }}>
                <Typography variant="caption" color="textSecondary">Amount to Borrow</Typography>
                <Typography variant="caption" color="textSecondary">
                  Limit: {borrowableQuota.toLocaleString()} {token.symbol}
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
                      onClick={() => setAmount(borrowableQuota.toString())}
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
                  <Typography variant="body2" color="textSecondary">Asset</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{token.name}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="textSecondary">Borrow APY</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: tokens.colors.secondary }}>Variable Rate</Typography>
                </Box>
              </Stack>
            </Paper>

            <Button 
              fullWidth variant="contained" 
              onClick={handleBorrow}
              disabled={loading || !amount || Number(amount) <= 0 || Number(amount) > borrowableQuota}
              sx={{ 
                mt: 2, py: 2, borderRadius: '16px', 
                background: tokens.gradients.primary, 
                color: '#000', fontWeight: 700,
                '&:disabled': { opacity: 0.5 }
              }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : 
                Number(amount) > borrowableQuota ? 'Limit Exceeded' : 'Borrow Assets'}
            </Button>
          </Stack>
        </GlassCard>
      </Box>
    </Fade>
  );
}

export default Borrow;