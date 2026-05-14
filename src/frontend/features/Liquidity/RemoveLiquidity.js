import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useWeb3React } from "@web3-react/core";
import { Button, Grid, Typography, useTheme, Box, Slider, IconButton, CircularProgress, Fade, Stack, Divider, Paper } from '@mui/material';
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { toast } from 'react-toastify';
import { TokenPairABI } from '../../utils/TokenPairABI';
import AMMRouterAddress from '../../contracts/AMMRouter-address.json';
import AMMRouterABI from '../../contracts/AMMRouter.json';
import { ethers } from 'ethers';
import { getErrorMessage, getTokenInfo, toString, isETH } from '../../utils/Helper';
import GlassCard from '../../components/DesignSystem/GlassCard';
import ModernTextField from '../../components/DesignSystem/ModernTextField';
import { tokens } from '../../styles/designTokens';

const RemoveLiquidity = () => {
  const [searchParam,] = useSearchParams();
  const navigate = useNavigate();
  const theme = useTheme();
  const { active, account, library } = useWeb3React();
  const [tokenA, setTokenA] = useState({});
  const [tokenB, setTokenB] = useState({});
  const [reserveA, setReserveA] = useState(0);
  const [reserveB, setReserveB] = useState(0);
  const [pair, setPair] = useState();
  const [balance, setBalance] = useState(0);
  const [amount, setAmount] = useState('');
  const [totalSupply, setTotalSupply] = useState(0);
  const [loading, setLoading] = useState(false);
  const [allowAmount, setAllowAmount] = useState(0);

  const setTokenInfo = useCallback(async (pairAddress) => {
    try {
      const tokenPair = new ethers.Contract(pairAddress, TokenPairABI, (await library.getSigner()));
      const _tokenA = await getTokenInfo(await tokenPair.tokenA());
      const _tokenB = await getTokenInfo(await tokenPair.tokenB());
      setTokenA(_tokenA);
      setTokenB(_tokenB);
      setPair(pairAddress);
    } catch (error) {
      console.error(error);
    }
  }, [library]);

  const getBalance = useCallback(async () => {
    try {
      const tokenPair = new ethers.Contract(pair, TokenPairABI, (await library.getSigner()));
      const _balance = await tokenPair.balanceOf(account);
      setBalance(Number(ethers.formatUnits(_balance)));
    } catch (error) {
      console.error(error);
    }
  }, [account, library, pair]);

  const getReserves = useCallback(async () => {
    try {
      const tokenPair = new ethers.Contract(pair, TokenPairABI, (await library.getSigner()))
      const [_reserveA, _reserveB,] = await tokenPair.getReserves();
      setReserveA(Number(ethers.formatUnits(_reserveA, tokenA.decimals)));
      setReserveB(Number(ethers.formatUnits(_reserveB, tokenB.decimals)));
    } catch (error) {
      console.error(error);
    }
  }, [library, pair, tokenA, tokenB]);

  const getTotalSupply = useCallback(async () => {
    try {
      const tokenPair = new ethers.Contract(pair, TokenPairABI, (await library.getSigner()))
      const _totalSupply = await tokenPair.totalSupply();
      setTotalSupply(Number(ethers.formatUnits(_totalSupply)));
    } catch (error) {
      console.error(error);
    }
  }, [library, pair]);

  const getAllowance = useCallback(async () => {
    try {
      const tokenPair = new ethers.Contract(pair, TokenPairABI, (await library.getSigner()));
      const _allowAmount = await tokenPair.allowance(account, AMMRouterAddress.address);
      setAllowAmount(Number(ethers.formatUnits(_allowAmount)));
    } catch (error) {
      console.error(error);
    }
  }, [account, library, pair]);

  useEffect(() => {
    const pairAddress = searchParam.get('pair');
    if (pairAddress && active) {
      if (!pair) {
        setTokenInfo(pairAddress);
      } else {
        getBalance();
        getTotalSupply();
        getReserves();
        getAllowance();
      }
    }
  }, [pair, active, searchParam, setTokenInfo, getBalance, getReserves, getAllowance, getTotalSupply]);

  const handleSliderChange = (event, value) => {
    const newAmount = (balance * value / 100).toFixed(6);
    setAmount(newAmount);
  };

  const handleApprove = async () => {
    setLoading(true);
    try {
      const tokenPair = new ethers.Contract(pair, TokenPairABI, (await library.getSigner()));
      const tx = await tokenPair.approve(AMMRouterAddress.address, ethers.MaxUint256);
      await tx.wait();
      toast.success("Removal enabled!");
      await getAllowance();
    } catch (error) {
      toast.error("Approval failed");
    }
    setLoading(false);
  }

  const handleRemoveLiquidity = async () => {
    setLoading(true);
    try {
      const ammRouter = new ethers.Contract(AMMRouterAddress.address, AMMRouterABI.abi, (await library.getSigner()));
      const deadline = Math.floor(Date.now() / 1000) + 300;
      let tx;
      const _amount = ethers.parseUnits(toString(amount));
      if (isETH(tokenA)) {
        tx = await ammRouter.removeLiquidityETH(tokenB.address, _amount, 0, 0, account, deadline);
      } else if (isETH(tokenB)) {
        tx = await ammRouter.removeLiquidityETH(tokenA.address, _amount, 0, 0, account, deadline);
      } else {
        tx = await ammRouter.removeLiquidity(tokenA.address, tokenB.address, _amount, 0, 0, account, deadline);
      }
      await tx.wait();
      toast.success("Liquidity removed!");
      setAmount('');
      await getBalance(); await getReserves(); await getTotalSupply();
    } catch (error) {
      toast.error("Removal failed");
    }
    setLoading(false);
  }

  const amountPercent = balance > 0 ? (Number(amount) / balance) * 100 : 0;

  return (
    <Fade in={true} timeout={800}>
      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        {pair ? (
          <GlassCard 
            sx={{ width: '100%', maxWidth: 520 }}
            title={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <IconButton onClick={() => navigate('..')} size="small" sx={{ color: tokens.colors.textPrimary }}>
                  <ArrowBackIcon />
                </IconButton>
                Remove Liquidity
              </Box>
            }
          >
            <Typography variant="body2" sx={{ color: tokens.colors.textSecondary, mb: 4 }}>
              Burn LP tokens to receive your pooled assets
            </Typography>

            <Paper sx={{ p: 3, borderRadius: '24px', bgcolor: 'rgba(255, 255, 255, 0.02)', border: `1px solid ${tokens.colors.glassBorder}`, mb: 3 }}>
              <Typography variant="h2" sx={{ textAlign: 'center', fontWeight: 800, fontFamily: tokens.typography.fontFamilyMono, mb: 1 }}>
                {Math.round(amountPercent)}%
              </Typography>
              <Slider 
                value={amountPercent} 
                onChange={handleSliderChange}
                sx={{ 
                  color: tokens.colors.primary,
                  height: 8,
                  '& .MuiSlider-thumb': {
                    width: 24, height: 24,
                    bgcolor: '#fff',
                    border: `4px solid ${tokens.colors.primary}`,
                    '&:hover, &.Mui-focusVisible': { boxShadow: tokens.shadows.glow }
                  }
                }}
              />
              <Grid container justifyContent="space-between" sx={{ mt: 2 }}>
                {[25, 50, 75, 100].map(pct => (
                  <Button 
                    key={pct}
                    onClick={() => handleSliderChange(null, pct)}
                    size="small"
                    sx={{ 
                      borderRadius: '8px', 
                      bgcolor: 'rgba(255, 255, 255, 0.05)', 
                      color: tokens.colors.textSecondary,
                      fontWeight: 700,
                      '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.1)', color: tokens.colors.primary }
                    }}
                  >
                    {pct}%
                  </Button>
                ))}
              </Grid>
            </Paper>

            <ModernTextField 
              label="LP Tokens to Remove" 
              placeholder="0.0" 
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              sx={{ mb: 1 }}
            />
            <Typography variant="caption" sx={{ color: tokens.colors.textDisabled, px: 1, mb: 3, display: 'block' }}>
              Balance: {balance.toFixed(6)} LP
            </Typography>

            <Box sx={{ display: 'flex', justifyContent: 'center', my: 2 }}>
              <ArrowDownwardIcon sx={{ color: tokens.colors.textDisabled }} />
            </Box>

            <Paper sx={{ p: 3, borderRadius: '24px', bgcolor: 'rgba(255, 255, 255, 0.02)', border: `1px solid ${tokens.colors.glassBorder}`, mb: 4 }}>
              <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 700 }}>You will receive</Typography>
              <Stack spacing={2}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: tokens.colors.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 800, color: '#000' }}>{tokenA.symbol[0]}</Box>
                    <Typography variant="body2">{tokenA.symbol}</Typography>
                  </Box>
                  <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: tokens.typography.fontFamilyMono }}>
                    {totalSupply > 0 ? (reserveA * Number(amount) / totalSupply).toFixed(6) : '0.000000'}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: tokens.colors.secondary, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 800, color: '#fff' }}>{tokenB.symbol[0]}</Box>
                    <Typography variant="body2">{tokenB.symbol}</Typography>
                  </Box>
                  <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: tokens.typography.fontFamilyMono }}>
                    {totalSupply > 0 ? (reserveB * Number(amount) / totalSupply).toFixed(6) : '0.000000'}
                  </Typography>
                </Box>
              </Stack>
            </Paper>

            <Stack spacing={2}>
              {allowAmount < Number(amount) && (
                <Button 
                  fullWidth variant="contained" 
                  onClick={handleApprove}
                  disabled={loading || !amount}
                  sx={{ py: 2, borderRadius: '16px', background: tokens.gradients.primary, color: '#000', fontWeight: 700 }}
                >
                  {loading ? <CircularProgress size={24} color="inherit" /> : 'Enable Removal'}
                </Button>
              )}
              <Button 
                fullWidth variant="contained" 
                onClick={handleRemoveLiquidity}
                disabled={loading || !amount || allowAmount < Number(amount)}
                sx={{ 
                  py: 2, borderRadius: '16px', 
                  background: tokens.gradients.primary, 
                  color: '#000', fontWeight: 700,
                  '&:disabled': { opacity: 0.5 }
                }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : 'Remove'}
              </Button>
            </Stack>
          </GlassCard>
        ) : (
          <GlassCard sx={{ py: 8, textAlign: 'center' }}>
            <Typography variant="h6" color="textSecondary">No pair specified or connection lost</Typography>
            <Button onClick={() => navigate('..')} sx={{ mt: 2, color: tokens.colors.primary }}>Go Back</Button>
          </GlassCard>
        )}
      </Box>
    </Fade>
  );
};

export default RemoveLiquidity;