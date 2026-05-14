import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useWeb3React } from "@web3-react/core";
import { Button, Box, Grid, Typography, useTheme, IconButton, CircularProgress, Fade, Stack, Paper } from '@mui/material';
import { ethers } from 'ethers';
import { StakingPoolABI } from '../../utils/StakingPoolABI';
import { ERC20ABI } from '../../utils/ERC20ABI';
import { toast } from 'react-toastify';
import { getTokenInfo, toString } from '../../utils/Helper';
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import GlassCard from '../../components/DesignSystem/GlassCard';
import ModernTextField from '../../components/DesignSystem/ModernTextField';
import { tokens } from '../../styles/designTokens';

const SupplyFarmingReward = () => {
  const navigate = useNavigate();
  const [searchParam,] = useSearchParams();
  const theme = useTheme();
  const { active, account, library } = useWeb3React();
  const [rewardToken, setRewardToken] = useState({});
  const [farmingPoolAddress, setFarmingPoolAddress] = useState('');
  const [balance, setBalance] = useState(0);
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const getRewardToken = useCallback(async (poolAddress) => {
    try {
      const farmingPool = new ethers.Contract(poolAddress, StakingPoolABI, (await library.getSigner()));
      const _rewardToken = await getTokenInfo(await farmingPool.rewardToken());
      setRewardToken(_rewardToken);
      setFarmingPoolAddress(poolAddress);
    } catch (error) {
      toast.error(`Cannot get pool information`);
      console.error(error);
    }
  }, [library]);

  const getBalance = useCallback(async () => {
    if (farmingPoolAddress === '' || !rewardToken.address) return;
    try {
      const tokenContract = new ethers.Contract(rewardToken.address, ERC20ABI, (await library.getSigner()));
      const _balance = await tokenContract.balanceOf(account);
      setBalance(Number(ethers.formatUnits(_balance, rewardToken.decimals)));
    } catch (error) {
      console.error(error);
    }
  }, [account, library, rewardToken, farmingPoolAddress]);

  const handleSupply = async () => {
    setLoading(true);
    try {
      const tokenContract = new ethers.Contract(rewardToken.address, ERC20ABI, (await library.getSigner()));
      const tx = await tokenContract.transfer(farmingPoolAddress, ethers.parseUnits(toString(amount), rewardToken.decimals));
      toast.info("Transferring rewards...");
      await tx.wait();
      toast.success(`Successfully supplied ${amount} ${rewardToken.symbol}!`);
      setAmount('');
      await getBalance();
    } catch (error) {
      toast.error("Supply failed");
      console.error(error);
    }
    setLoading(false);
  }

  useEffect(() => {
    const poolAddress = searchParam.get('pool');
    if (active && poolAddress) {
      getRewardToken(poolAddress);
    }
  }, [active, searchParam, getRewardToken]);

  useEffect(() => {
    if (active && rewardToken.address) {
      getBalance();
    }
  }, [active, rewardToken, getBalance]);

  if (!active) {
    return (
      <Fade in={true}>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <GlassCard sx={{ maxWidth: 400, textAlign: 'center' }}>
            <Typography variant="h6" color="textSecondary">Please connect your wallet</Typography>
          </GlassCard>
        </Box>
      </Fade>
    );
  }

  if (Object.keys(rewardToken).length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <Typography color="textSecondary">Loading pool information or invalid pool address...</Typography>
      </Box>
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
              Supply Rewards
            </Box>
          }
        >
          <Stack spacing={4}>
            <Box>
              <Typography variant="body2" sx={{ color: tokens.colors.textSecondary, mb: 3 }}>
                Adding rewards to the farming pool for <b>{rewardToken.symbol}</b>. These tokens will be distributed to stakers over time.
              </Typography>

              <Paper sx={{ p: 2, borderRadius: '16px', bgcolor: 'rgba(255, 255, 255, 0.02)', border: `1px solid ${tokens.colors.glassBorder}`, mb: 4 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography variant="caption" color="textSecondary">Available Balance</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700, color: tokens.colors.textPrimary }}>
                      {balance.toFixed(4)} {rewardToken.symbol}
                    </Typography>
                  </Box>
                  <Button 
                    variant="text" 
                    size="small" 
                    onClick={() => setAmount(balance.toString())}
                    sx={{ color: tokens.colors.primary, fontWeight: 700 }}
                  >
                    MAX
                  </Button>
                </Stack>
              </Paper>

              <Stack spacing={1}>
                <Typography variant="caption" color="textSecondary" sx={{ px: 1 }}>Amount to Supply</Typography>
                <ModernTextField 
                  placeholder="0.0"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  endAdornment={rewardToken.symbol}
                />
              </Stack>
            </Box>

            <Button 
              fullWidth variant="contained" 
              onClick={handleSupply}
              disabled={loading || !amount || Number(amount) <= 0 || Number(amount) > balance}
              sx={{ 
                py: 2, borderRadius: '16px', 
                background: tokens.gradients.primary, 
                color: '#000', fontWeight: 800,
                fontSize: '16px',
                '&:disabled': { opacity: 0.5 }
              }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : 'Confirm Supply'}
            </Button>
          </Stack>
        </GlassCard>
      </Box>
    </Fade>
  );
}

export default SupplyFarmingReward;