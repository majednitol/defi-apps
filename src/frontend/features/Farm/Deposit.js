import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useWeb3React } from "@web3-react/core";
import { Button, Box, Grid, Typography, useTheme, IconButton, CircularProgress, Fade, Stack, Paper } from '@mui/material';
import { ethers } from 'ethers';
import { ERC20ABI } from '../../utils/ERC20ABI';
import { StakingPoolABI } from '../../utils/StakingPoolABI';
import { toast } from 'react-toastify';
import { getTokenInfo, toString } from '../../utils/Helper';
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import GlassCard from '../../components/DesignSystem/GlassCard';
import ModernTextField from '../../components/DesignSystem/ModernTextField';
import { tokens } from '../../styles/designTokens';

const Deposit = () => {
  const navigate = useNavigate();
  const [searchParam,] = useSearchParams();
  const theme = useTheme();
  const { active, account, library } = useWeb3React();
  const [farmingPoolAddress, setFarmingPoolAddress] = useState('');
  const [stakedToken, setStakedToken] = useState({});
  const [balance, setBalance] = useState(0);
  const [allow, setAllow] = useState(0);
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const getStakedTokenInfo = useCallback(async (poolAddress) => {
    if (Object.keys(stakedToken).length > 0) return;
    try {
      const farmingPool = new ethers.Contract(poolAddress, StakingPoolABI, (await library.getSigner()));
      const _stakedToken = await getTokenInfo(await farmingPool.stakedToken());
      setStakedToken(_stakedToken);
      setFarmingPoolAddress(poolAddress);
    } catch (error) {
      console.error(error);
    }
  }, [library, stakedToken]);

  const getBalance = useCallback(async () => {
    if (farmingPoolAddress === '' || !active) return;
    try {
      const tokenContact = new ethers.Contract(stakedToken.address, ERC20ABI, (await library.getSigner()));
      const _balance = await tokenContact.balanceOf(account);
      setBalance(Number(ethers.formatUnits(_balance, stakedToken.decimals)));
    } catch (error) {
      console.error(error);
    }
  }, [account, library, stakedToken, farmingPoolAddress, active]);

  const checkAllowance = useCallback(async () => {
    if (farmingPoolAddress === '' || !active) return;
    try {
      const tokenContract = new ethers.Contract(stakedToken.address, ERC20ABI, (await library.getSigner()));
      let _allow = await tokenContract.allowance(account, farmingPoolAddress);
      setAllow(Number(ethers.formatUnits(_allow, stakedToken.decimals)));
    } catch (error) {
      console.error(error);
    }
  }, [account, library, stakedToken, farmingPoolAddress, active]);

  const handleApprove = async () => {
    setLoading(true);
    try {
      const tokenContract = new ethers.Contract(stakedToken.address, ERC20ABI, (await library.getSigner()));
      const tx = await tokenContract.approve(farmingPoolAddress, ethers.MaxUint256);
      await tx.wait();
      toast.success('Staking approved!');
      await checkAllowance();
    } catch (error) {
      toast.error("Approval failed");
    }
    setLoading(false);
  }

  const handleDeposit = async () => {
    setLoading(true);
    try {
      const farmingPool = new ethers.Contract(farmingPoolAddress, StakingPoolABI, (await library.getSigner()));
      const tx = await farmingPool.deposit(ethers.parseUnits(toString(amount), stakedToken.decimals));
      toast.info("Staking LP tokens...");
      await tx.wait();
      toast.success(`Successfully staked LP tokens!`);
      setAmount('');
      await checkAllowance();
      await getBalance();
    } catch (error) {
      toast.error("Staking failed");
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
    if (farmingPoolAddress) {
      checkAllowance();
      getBalance();
    }
  }, [farmingPoolAddress, checkAllowance, getBalance]);

  if (!active) {
    return (
      <Fade in={true}>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <GlassCard sx={{ maxWidth: 400, textAlign: 'center' }}>
            <Typography variant="h6" color="textSecondary">Please connect your wallet to farm</Typography>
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
              Stake LP Tokens
            </Box>
          }
        >
          <Typography variant="body2" sx={{ color: tokens.colors.textSecondary, mb: 4 }}>
            Deposit your LP tokens to start farming rewards
          </Typography>

          <Stack spacing={3}>
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1, px: 1 }}>
                <Typography variant="caption" color="textSecondary">Amount to Stake</Typography>
                <Typography variant="caption" color="textSecondary">
                  Available: {balance.toLocaleString()} LP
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
                  <Typography variant="body2" color="textSecondary">Transaction Type</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>Yield Farming</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="textSecondary">Pool Address</Typography>
                  <Typography variant="caption" sx={{ fontWeight: 600, color: tokens.colors.textSecondary }}>
                    {farmingPoolAddress.substring(0, 6)}...{farmingPoolAddress.substring(38)}
                  </Typography>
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
                  {loading ? <CircularProgress size={24} color="inherit" /> : `Enable LP Tokens`}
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
                  Number(amount) > balance ? 'Insufficient LP Balance' : 'Stake LP'}
              </Button>
            </Stack>
          </Stack>
        </GlassCard>
      </Box>
    </Fade>
  );
}

export default Deposit;