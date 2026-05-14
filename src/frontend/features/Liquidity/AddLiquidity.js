import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useWeb3React } from "@web3-react/core";
import { Button, Box, Grid, Typography, useTheme, IconButton, CircularProgress, Fade, Paper, Stack } from '@mui/material';
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { toast } from 'react-toastify';
import { TokenPairABI } from '../../utils/TokenPairABI';
import { ethers } from 'ethers';
import { getTokenInfo, getErrorMessage, toString, isETH } from '../../utils/Helper';
import { ERC20ABI } from '../../utils/ERC20ABI';
import AMMRouterAddress from '../../contracts/AMMRouter-address.json';
import AMMRouterABI from '../../contracts/AMMRouter.json';
import TokenSelectModal from '../../components/TokenSelectModal';
import GlassCard from '../../components/DesignSystem/GlassCard';
import StyledInput from '../../components/DesignSystem/StyledInput';
import { tokens } from '../../styles/designTokens';
import AddIcon from '@mui/icons-material/Add';

const AddLiquidity = () => {
  const [searchParam,] = useSearchParams();
  const navigate = useNavigate();
  const theme = useTheme();
  const { active, account, library } = useWeb3React();
  const [amountA, setAmountA] = useState('');
  const [amountB, setAmountB] = useState('');
  const [allowA, setAllowA] = useState(false);
  const [allowB, setAllowB] = useState(false);
  const [allowAmountA, setAllowAmountA] = useState(0);
  const [allowAmountB, setAllowAmountB] = useState(0);
  const [balanceA, setBalanceA] = useState(0);
  const [balanceB, setBalanceB] = useState(0);
  const [reserveA, setReserveA] = useState(0);
  const [reserveB, setReserveB] = useState(0);
  const [tokenA, setTokenA] = useState({});
  const [tokenB, setTokenB] = useState({});
  const [pair, setPair] = useState('');
  const [availableBalance, setAvailableBalance] = useState(false);
  const [loading, setLoading] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  const [tokenIndex, setTokenIndex] = useState(0); 
  const [tokensSelected, setTokenSelected] = useState(false);

  const indexTokenA = 0;
  const indexTokenB = 1;

  const fetchTokenInfo = useCallback(async (pairAddress) => {
    if (tokensSelected) return;
    try {
      const tokenPair = new ethers.Contract(pairAddress, TokenPairABI, (await library.getSigner()));
      const _tokenA = await getTokenInfo(await tokenPair.tokenA());
      const _tokenB = await getTokenInfo(await tokenPair.tokenB());
      setTokenA(_tokenA);
      setTokenB(_tokenB);
      setTokenSelected(true);
    } catch (error) {
      console.error(error);
    }
  }, [library, tokensSelected]);

  const getReserves = useCallback(async () => {
    if (!tokensSelected) return;
    try {
      const ammRouter = new ethers.Contract(AMMRouterAddress.address, AMMRouterABI.abi, (await library.getSigner()));
      const [_reserveA, _reserveB, _pairAddress] = await ammRouter.getReserves(tokenA.address, tokenB.address);
      setPair(_pairAddress);
      setReserveA(Number(ethers.formatUnits(_reserveA, tokenA.decimals)));
      setReserveB(Number(ethers.formatUnits(_reserveB, tokenB.decimals)));
    } catch (error) {
      setPair('');
      console.log(error);
    }
  }, [library, tokenA, tokenB, tokensSelected]);

  const getBalances = useCallback(async () => {
    if (!tokensSelected || !active) return;
    try {
      if (isETH(tokenA)) {
        setBalanceA(Number(ethers.formatUnits(await library.getBalance(account))));
      } else {
        const _tokenA = new ethers.Contract(tokenA.address, ERC20ABI, (await library.getSigner()));
        setBalanceA(Number(ethers.formatUnits(await _tokenA.balanceOf(account), tokenA.decimals)));
      }
      if (isETH(tokenB)) {
        setBalanceB(Number(ethers.formatUnits(await library.getBalance(account))));
      } else {
        const _tokenB = new ethers.Contract(tokenB.address, ERC20ABI, (await library.getSigner()));
        setBalanceB(Number(ethers.formatUnits(await _tokenB.balanceOf(account), tokenB.decimals)));
      }
    } catch (error) {
      console.error(error);
    }
  }, [account, library, tokenA, tokenB, tokensSelected, active]);

  const checkAllowances = useCallback(async () => {
    if (!tokensSelected || !active) return;
    try {
      if (isETH(tokenA)) { setAllowA(true); } 
      else {
        const _tokenA = new ethers.Contract(tokenA.address, ERC20ABI, (await library.getSigner()));
        let _allowA = await _tokenA.allowance(account, AMMRouterAddress.address);
        let val = Number(ethers.formatUnits(_allowA, tokenA.decimals));
        setAllowAmountA(val);
        setAllowA(val >= Number(amountA));
      }
      if (isETH(tokenB)) { setAllowB(true); } 
      else {
        const _tokenB = new ethers.Contract(tokenB.address, ERC20ABI, (await library.getSigner()));
        let _allowB = await _tokenB.allowance(account, AMMRouterAddress.address);
        let val = Number(ethers.formatUnits(_allowB, tokenB.decimals));
        setAllowAmountB(val);
        setAllowB(val >= Number(amountB));
      }
    } catch (error) {
      console.error(error);
    }
  }, [account, library, tokenA, tokenB, amountA, amountB, tokensSelected, active]);

  useEffect(() => {
    const pairAddress = searchParam.get('pair');
    if (active && pairAddress) {
      fetchTokenInfo(pairAddress);
      getReserves();
      getBalances();
      checkAllowances();
    } else if (tokensSelected) {
      getReserves();
      getBalances();
      checkAllowances();
    }
  }, [active, searchParam, tokensSelected, checkAllowances, getBalances, getReserves, fetchTokenInfo]);

  const handleSelectToken = (token) => {
    if (tokenIndex === indexTokenA) {
      setTokenA(token);
    } else {
      setTokenB(token);
    }
    if (Object.keys(tokenA).length > 0 || Object.keys(tokenB).length > 0) {
      setTokenSelected(true);
    }
  };

  const handleChange = e => {
    let val = e.target.value;
    if (e.target.id === 'tokenA') {
      setAmountA(val);
      let _amountB = amountB;
      if (pair && reserveA > 0) {
        _amountB = (val * reserveB / reserveA).toFixed(4);
        setAmountB(_amountB);
      }
      setAvailableBalance(Number(val) <= balanceA && Number(_amountB) <= balanceB);
    } else {
      setAmountB(val);
      let _amountA = amountA;
      if (pair && reserveB > 0) {
        _amountA = (val * reserveA / reserveB).toFixed(4);
        setAmountA(_amountA);
      }
      setAvailableBalance(Number(_amountA) <= balanceA && Number(val) <= balanceB);
    }
  }

  const handleApprove = async (index) => {
    setLoading(true);
    const [token, amount] = index === indexTokenA ? [tokenA, amountA] : [tokenB, amountB];
    try {
      const tokenContract = new ethers.Contract(token.address, ERC20ABI, (await library.getSigner()));
      const tx = await tokenContract.approve(AMMRouterAddress.address, ethers.MaxUint256);
      await tx.wait();
      toast.success(`${token.symbol} enabled!`);
      await checkAllowances();
    } catch (error) {
      toast.error(getErrorMessage(error, `Cannot enable ${token.symbol}`));
    }
    setLoading(false);
  }

  const handleAddLiquidity = async () => {
    setLoading(true);
    try {
      const ammRouter = new ethers.Contract(AMMRouterAddress.address, AMMRouterABI.abi, (await library.getSigner()));
      const deadline = Math.floor(Date.now() / 1000) + 300;
      let tx;
      const _a = ethers.parseUnits(toString(amountA), tokenA.decimals);
      const _b = ethers.parseUnits(toString(amountB), tokenB.decimals);

      if (isETH(tokenA)) {
        tx = await ammRouter.addLiquidityETH(tokenB.address, _b, 0, 0, account, deadline, { value: _a });
      } else if (isETH(tokenB)) {
        tx = await ammRouter.addLiquidityETH(tokenA.address, _a, 0, 0, account, deadline, { value: _b });
      } else {
        tx = await ammRouter.addLiquidity(tokenA.address, tokenB.address, _a, _b, 0, 0, account, deadline);
      }
      await tx.wait();
      toast.success(`Liquidity added!`);
      setAmountA(''); setAmountB('');
      await getBalances(); await getReserves();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to add liquidity"));
    }
    setLoading(false);
  }

  const getPrice = (index) => {
    const [r0, r1] = index === 0 ? [reserveA, reserveB] : [reserveB, reserveA];
    const [a0, a1] = index === 0 ? [amountA, amountB] : [amountB, amountA];
    const ret = pair ? r1 / r0 : Number(a1) / Number(a0);
    return isNaN(ret) ? "0.00" : ret.toFixed(4);
  }

  const getSharePercent = () => {
    let share = 100 * Number(amountA) / (Number(amountA) + Number(reserveA));
    return isNaN(share) || share < 0.01 ? "< 0.01" : share.toFixed(2)
  }

  return (
    <Fade in={true} timeout={800}>
      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        <GlassCard 
          sx={{ width: '100%', maxWidth: 520 }}
          title={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <IconButton onClick={() => navigate('..')} size="small" sx={{ color: tokens.colors.textPrimary }}>
                <ArrowBackIcon />
              </IconButton>
              Add Liquidity
            </Box>
          }
        >
          <Typography variant="body2" sx={{ color: tokens.colors.textSecondary, mb: 4 }}>
            Receive LP tokens and earn 0.3% trading fees
          </Typography>

          <StyledInput 
            id="tokenA"
            label="First Token"
            value={amountA}
            onChange={handleChange}
            balance={balanceA}
            symbol={tokenA.symbol}
            onSelectToken={() => { setOpenModal(true); setTokenIndex(0); }}
          />

          <Box sx={{ display: 'flex', justifyContent: 'center', my: -1, zIndex: 1 }}>
            <Paper sx={{ p: 0.5, borderRadius: '50%', bgcolor: tokens.colors.surfaceSecondary, border: `4px solid ${tokens.colors.background}` }}>
              <AddIcon sx={{ color: tokens.colors.primary }} />
            </Paper>
          </Box>

          <StyledInput 
            id="tokenB"
            label="Second Token"
            value={amountB}
            onChange={handleChange}
            balance={balanceB}
            symbol={tokenB.symbol}
            onSelectToken={() => { setOpenModal(true); setTokenIndex(1); }}
          />

          {tokensSelected ? (
            <Box sx={{ mt: 4, p: 3, borderRadius: '24px', bgcolor: 'rgba(255, 255, 255, 0.02)', border: `1px solid ${tokens.colors.glassBorder}` }}>
              <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 700 }}>Prices and Pool Share</Typography>
              <Grid container spacing={2}>
                <Grid item xs={4}>
                  <Stack alignItems="center">
                    <Typography variant="body2" sx={{ fontFamily: tokens.typography.fontFamilyMono, fontWeight: 700 }}>{getPrice(1)}</Typography>
                    <Typography variant="caption" color="textSecondary">{tokenA.symbol} per {tokenB.symbol}</Typography>
                  </Stack>
                </Grid>
                <Grid item xs={4}>
                  <Stack alignItems="center">
                    <Typography variant="body2" sx={{ fontFamily: tokens.typography.fontFamilyMono, fontWeight: 700 }}>{getPrice(0)}</Typography>
                    <Typography variant="caption" color="textSecondary">{tokenB.symbol} per {tokenA.symbol}</Typography>
                  </Stack>
                </Grid>
                <Grid item xs={4}>
                  <Stack alignItems="center">
                    <Typography variant="body2" sx={{ fontFamily: tokens.typography.fontFamilyMono, fontWeight: 700 }}>{getSharePercent()}%</Typography>
                    <Typography variant="caption" color="textSecondary">Share of Pool</Typography>
                  </Stack>
                </Grid>
              </Grid>
            </Box>
          ) : (
            <Box sx={{ mt: 2, p: 2, textAlign: 'center', borderRadius: '16px', border: `1px dashed ${tokens.colors.glassBorder}` }}>
              <Typography variant="body2" color="textSecondary">Select a pair of tokens to view pool info</Typography>
            </Box>
          )}

          <Box sx={{ mt: 4 }}>
            {!active ? (
              <Button fullWidth variant="contained" disabled sx={{ py: 2, borderRadius: '16px' }}>Connect Wallet</Button>
            ) : tokensSelected ? (
              <Stack spacing={2}>
                {!allowA && !isETH(tokenA) && (
                  <Button 
                    fullWidth variant="contained" 
                    onClick={() => handleApprove(0)}
                    disabled={loading}
                    sx={{ py: 2, borderRadius: '16px', background: tokens.gradients.primary, color: '#000', fontWeight: 700 }}
                  >
                    Enable {tokenA.symbol}
                  </Button>
                )}
                {!allowB && !isETH(tokenB) && (
                  <Button 
                    fullWidth variant="contained" 
                    onClick={() => handleApprove(1)}
                    disabled={loading}
                    sx={{ py: 2, borderRadius: '16px', background: tokens.gradients.primary, color: '#000', fontWeight: 700 }}
                  >
                    Enable {tokenB.symbol}
                  </Button>
                )}
                <Button 
                  fullWidth variant="contained" 
                  onClick={handleAddLiquidity}
                  disabled={loading || !allowA || !allowB || !amountA || !amountB || Number(amountA) > balanceA || Number(amountB) > balanceB}
                  sx={{ 
                    py: 2, borderRadius: '16px', 
                    background: tokens.gradients.primary, 
                    color: '#000', fontWeight: 700,
                    '&:disabled': { opacity: 0.5 }
                  }}
                >
                  {loading ? <CircularProgress size={24} color="inherit" /> : 
                    (Number(amountA) > balanceA || Number(amountB) > balanceB) ? 'Insufficient Balance' : 'Supply'}
                </Button>
              </Stack>
            ) : null}
          </Box>
        </GlassCard>

        <TokenSelectModal 
          open={openModal} 
          handleClose={() => setOpenModal(false)} 
          selectToken={handleSelectToken} 
        />
      </Box>
    </Fade>
  );
}

export default AddLiquidity;