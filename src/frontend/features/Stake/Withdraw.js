import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useWeb3React } from "@web3-react/core";
import { Button, Box, Grid, Typography, useTheme, IconButton, CircularProgress, Fade, Stack, Paper } from '@mui/material';
import { ethers } from 'ethers';
import { StakingPoolABI } from '../../utils/StakingPoolABI';
import { toast } from 'react-toastify';
import { getTokenInfo, toString } from '../../utils/Helper';
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import GlassCard from '../../components/DesignSystem/GlassCard';
import ModernTextField from '../../components/DesignSystem/ModernTextField';
import { tokens } from '../../styles/designTokens';

const Withdraw = () => {
  const navigate = useNavigate();
  const [searchParam,] = useSearchParams();
  const theme = useTheme();
  const { active, account, library } = useWeb3React();
  const [stakingPoolAddress, setStakingPoolAddress] = useState('');
  const [stakedToken, setStakedToken] = useState({});
  const [stakedAmount, setStakedAmount] = useState(0);
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const getStakedTokenInfo = useCallback(async (poolAddress) => {
    if (Object.keys(stakedToken).length > 0) return;
    try {
      const stakingPool = new ethers.Contract(poolAddress, StakingPoolABI, (await library.getSigner()));
      const _stakedToken = await getTokenInfo(await stakingPool.stakedToken());
      setStakedToken(_stakedToken);
      setStakingPoolAddress(poolAddress);
    } catch (error) {
      console.error(error);
    }
  }, [library, stakedToken]);

  const getStakedAmountInfo = useCallback(async () => {
    if (stakingPoolAddress === '' || !active) return;
    try {
      const stakingPool = new ethers.Contract(stakingPoolAddress, StakingPoolABI, (await library.getSigner()));
      const userInfo = await stakingPool.userInfo(account);
      setStakedAmount(Number(ethers.formatUnits(userInfo.amount, stakedToken.decimals)));
    } catch (error) {
      console.error(error);
    }
  }, [account, library, stakedToken, stakingPoolAddress, active]);

  const handleWithdraw = async () => {
    setLoading(true);
    try {
      const stakingPool = new ethers.Contract(stakingPoolAddress, StakingPoolABI, (await library.getSigner()));
      const tx = await stakingPool.withdraw(ethers.parseUnits(toString(amount), stakedToken.decimals));
      toast.info("Unstaking tokens...");
      await tx.wait();
      toast.success(`Successfully withdrawn ${stakedToken.symbol}!`);
      setAmount('');
      await getStakedAmountInfo();
    } catch (error) {
      toast.error("Withdraw failed");
    }
    setLoading(false);
  }

  useEffect(() => {
    const poolAddress = searchParam.get('pool');
    if (active && poolAddress) {
      getStakedTokenInfo(poolAddress);
    }
  }, [active, getStakedTokenInfo, searchParam]);

  useEffect(() => {
    if (stakingPoolAddress) {
      getStakedAmountInfo();
    }
  }, [stakingPoolAddress, getStakedAmountInfo]);

  if (!active) {
    return (
      <Fade in={true}>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <GlassCard sx={{ maxWidth: 400, textAlign: 'center' }}>
            <Typography variant="h6" color="textSecondary">Please connect your wallet to unstake</Typography>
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
              Unstake {stakedToken.symbol || 'Tokens'}
            </Box>
          }
        >
          <Typography variant="body2" sx={{ color: tokens.colors.textSecondary, mb: 4 }}>
            Withdraw your tokens from the pool
          </Typography>

          <Stack spacing={3}>
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1, px: 1 }}>
                <Typography variant="caption" color="textSecondary">Amount to Unstake</Typography>
                <Typography variant="caption" color="textSecondary">
                  Your Stake: {stakedAmount.toLocaleString()} {stakedToken.symbol}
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
                      onClick={() => setAmount(stakedAmount.toString())}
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
                  <Typography variant="body2" color="textSecondary">Transaction Type</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>Unstaking</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="textSecondary">Token</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{stakedToken.symbol}</Typography>
                </Box>
              </Stack>
            </Paper>

            <Button 
              fullWidth variant="contained" 
              onClick={handleWithdraw}
              disabled={loading || !amount || Number(amount) <= 0 || Number(amount) > stakedAmount}
              sx={{ 
                mt: 2, py: 2, borderRadius: '16px', 
                background: tokens.gradients.primary, 
                color: '#000', fontWeight: 700,
                '&:disabled': { opacity: 0.5 }
              }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : 
                Number(amount) > stakedAmount ? 'Insufficient Staked Balance' : 'Unstake'}
            </Button>
          </Stack>
        </GlassCard>
      </Box>
    </Fade>
  );
}

export default Withdraw;