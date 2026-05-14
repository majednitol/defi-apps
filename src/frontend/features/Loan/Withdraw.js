import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useWeb3React } from "@web3-react/core";
import { Button, Box, Grid, Typography, useTheme, IconButton, CircularProgress, Fade, Stack, Paper, Divider } from '@mui/material';
import { ethers } from 'ethers';
import { toast } from 'react-toastify';
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { getTokenInfo, toString } from '../../utils/Helper';
import { ERC20ABI } from '../../utils/ERC20ABI';
import AssetPoolABI from '../../contracts/AssetPool.json';
import AssetPoolAddress from '../../contracts/AssetPool-address.json';
import GlassCard from '../../components/DesignSystem/GlassCard';
import ModernTextField from '../../components/DesignSystem/ModernTextField';
import { tokens } from '../../styles/designTokens';

const Withdraw = () => {
  const navigate = useNavigate();
  const [searchParam,] = useSearchParams();
  const theme = useTheme();
  const { active, account, library } = useWeb3React();
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState({});
  const [depositBalance, setDepositBalance] = useState(0);
  const [amount, setAmount] = useState('');

  const getWithdrawableBalance = useCallback(async tokenObject => {
    try {
      const assetPool = new ethers.Contract(AssetPoolAddress.address, AssetPoolABI.abi, (await library.getSigner()));
      let _balance = await assetPool.getUserCompoundedLiquidityBalance(account, tokenObject.address);
      _balance = Number(ethers.formatUnits(_balance, tokenObject.decimals));
      const poolInfo = await assetPool.getPool(tokenObject.address);
      let _available = Number(ethers.formatUnits(poolInfo.availableLiquidity, tokenObject.decimals));
      setDepositBalance(Math.min(_available, _balance));
    } catch (error) {
      toast.error("Cannot get deposit balance!");
      console.error(error);
    }
  }, [account, library]);

  const loadWithdrawInfo = useCallback(async tokenAddress => {
    setLoading(true);
    try {
      const tokenObject = await getTokenInfo(tokenAddress);
      setToken(tokenObject);
      await getWithdrawableBalance(tokenObject);
    } catch (error) {
      toast.error("Failed to load withdrawal information!");
      console.log(error);
    }
    setLoading(false);
  }, [getWithdrawableBalance]);

  const getShareBalance = async (assetPool, tokenAddress) => {
    try {
      const pool = await assetPool.getPool(tokenAddress);
      const shareContract = new ethers.Contract(pool.shareToken, ERC20ABI, (await library.getSigner()));
      return await shareContract.balanceOf(account);
    } catch (error) {
      console.log(error);
    }
    return 0;
  };

  const handleWithdraw = async () => {
    setLoading(true);
    try {
      const assetPool = new ethers.Contract(AssetPoolAddress.address, AssetPoolABI.abi, (await library.getSigner()));
      let tx;
      if (depositBalance <= Number(amount)) {
        const shareBalance = await getShareBalance(assetPool, token.address);
        tx = await assetPool.withdrawByShare(token.address, shareBalance);
      } else {
        tx = await assetPool.withdrawByAmount(token.address, ethers.parseUnits(toString(amount), token.decimals));
      }
      toast.info("Withdrawing assets...");
      await tx.wait();
      toast.success(`Successfully withdrawn ${token.symbol}!`);
      setAmount('');
      await getWithdrawableBalance(token);
    } catch (error) {
      toast.error("Withdraw failed!");
      console.error(error);
    }
    setLoading(false);
  };

  useEffect(() => {
    const tokenAddress = searchParam.get('token');
    if (active && tokenAddress) {
      loadWithdrawInfo(tokenAddress);
    }
  }, [active, searchParam, loadWithdrawInfo]);

  if (!active) {
    return (
      <Fade in={true}>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <GlassCard sx={{ maxWidth: 400, textAlign: 'center' }}>
            <Typography variant="h6" color="textSecondary">Connect wallet to withdraw assets</Typography>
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
              Withdraw {token.symbol || 'Asset'}
            </Box>
          }
        >
          <Typography variant="body2" sx={{ color: tokens.colors.textSecondary, mb: 4 }}>
            Withdraw your supplied assets from the protocol
          </Typography>

          <Stack spacing={3}>
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1, px: 1 }}>
                <Typography variant="caption" color="textSecondary">Amount to Withdraw</Typography>
                <Typography variant="caption" color="textSecondary">
                  Available: {depositBalance.toLocaleString()} {token.symbol}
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
                      onClick={() => setAmount(depositBalance.toString())}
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
                  <Typography variant="body2" color="textSecondary">Action</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>Unlending</Typography>
                </Box>
              </Stack>
            </Paper>

            <Button 
              fullWidth variant="contained" 
              onClick={handleWithdraw}
              disabled={loading || !amount || Number(amount) <= 0 || Number(amount) > depositBalance}
              sx={{ 
                mt: 2, py: 2, borderRadius: '16px', 
                background: tokens.gradients.primary, 
                color: '#000', fontWeight: 700,
                '&:disabled': { opacity: 0.5 }
              }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : 
                Number(amount) > depositBalance ? 'Insufficient Balance' : 'Withdraw Asset'}
            </Button>
          </Stack>
        </GlassCard>
      </Box>
    </Fade>
  );
};

export default Withdraw;