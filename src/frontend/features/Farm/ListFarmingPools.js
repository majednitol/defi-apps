import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from "react-router-dom";
import {
  Grid, Box, Button, Accordion, AccordionSummary, AccordionDetails,
  Typography, CircularProgress, FormControlLabel, Checkbox, Fade, Stack, Chip, Divider
} from '@mui/material';
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { toast } from 'react-toastify';
import { useWeb3React } from "@web3-react/core";
import { ethers } from 'ethers';
import ManagerAddress from '../../contracts/StakingPoolManager-address.json';
import ManagerABI from '../../contracts/StakingPoolManager.json';
import { StakingPoolABI } from '../../utils/StakingPoolABI';
import { getTokenInfo, getLiquidityPools } from '../../utils/Helper';
import GlassCard from '../../components/DesignSystem/GlassCard';
import { tokens } from '../../styles/designTokens';
import AgricultureIcon from '@mui/icons-material/Agriculture';
import TimerIcon from '@mui/icons-material/Timer';

const ListFarmingPools = () => {
  const navigate = useNavigate();
  const { active, account, library } = useWeb3React();
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [farmingPools, setFarmingPools] = useState([]);
  const [currentBlock, setCurrentBlock] = useState(0);
  const [hideExpired, setHideExpired] = useState(false);

  const getFarmingPools = useCallback(async () => {
    if (!active) return;
    try {
      const signer = (await library.getSigner());
      const stakingPoolManager = new ethers.Contract(ManagerAddress.address, ManagerABI.abi, signer);
      const poolAddresses = await stakingPoolManager.getAllStakingPools();
      const liquidityPools = await getLiquidityPools();
      const pools = [];

      for (const address of poolAddresses) {
        const stakingPool = new ethers.Contract(address, StakingPoolABI, signer);
        const stakedTokenAddress = await stakingPool.stakedToken();
        if (!liquidityPools.has(stakedTokenAddress)) continue;

        const [start, end, perBlock, stakedTotal, rewardTokenAddr, userInfo, pending] = await Promise.all([
          stakingPool.rewardStartBlock(),
          stakingPool.rewardEndBlock(),
          stakingPool.rewardPerBlock(),
          stakingPool.stakedTokenSupply(),
          stakingPool.rewardToken(),
          stakingPool.userInfo(account),
          stakingPool.getPendingReward(account)
        ]);

        const [stakedToken, rewardToken] = await Promise.all([
          getTokenInfo(stakedTokenAddress),
          getTokenInfo(rewardTokenAddr)
        ]);

        const lpInfo = liquidityPools.get(stakedTokenAddress);

        pools.push({
          address, 
          rewardStartBlock: Number(start), 
          rewardEndBlock: Number(end), 
          rewardPerBlock: perBlock,
          stakedToken, 
          rewardToken, 
          stakedAmount: userInfo.amount, 
          pendingReward: pending, 
          stakedTotal,
          tokenA: lpInfo.tokenA,
          tokenB: lpInfo.tokenB
        });
      }
      setFarmingPools(pools);
    } catch (error) {
      toast.error("Cannot fetch farming pools!");
      console.error(error);
    }
  }, [account, library, active]);

  const handleHarvest = async (address) => {
    setLoading(true);
    try {
      const farmingPool = new ethers.Contract(address, StakingPoolABI, (await library.getSigner()));
      const tx = await farmingPool.deposit(0);
      toast.info("Harvesting yield...");
      await tx.wait();
      toast.success("Yield harvested!");
      library.getBlockNumber().then(setCurrentBlock);
      await getFarmingPools();
    } catch (error) {
      toast.error("Harvest failed");
    }
    setLoading(false);
  }

  useEffect(() => {
    if (active) {
      library.getBlockNumber().then(setCurrentBlock);
      getFarmingPools();
    }
  }, [active, library, getFarmingPools]);

  const getStatusChip = (item) => {
    if (currentBlock >= item.rewardEndBlock) return <Chip label="Expired" size="small" sx={{ bgcolor: 'rgba(255, 255, 255, 0.1)', color: tokens.colors.textDisabled }} />;
    if (currentBlock < item.rewardStartBlock) return <Chip label={`Starts in ${item.rewardStartBlock - currentBlock} blocks`} size="small" sx={{ bgcolor: 'rgba(0, 255, 242, 0.1)', color: tokens.colors.primary }} />;
    return <Chip label={`Ends in ${item.rewardEndBlock - currentBlock} blocks`} size="small" sx={{ bgcolor: 'rgba(0, 255, 242, 0.1)', color: tokens.colors.primary }} />;
  };

  return (
    <Fade in={true} timeout={800}>
      <Box sx={{ maxWidth: 900, mx: 'auto' }}>
        <Box sx={{ mb: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography variant="h3" sx={{ fontWeight: 800, background: tokens.gradients.primary, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', mb: 1 }}>
              Yield Farming
            </Typography>
            <Typography variant="body1" sx={{ color: tokens.colors.textSecondary }}>
              Stake LP tokens to earn high-yield rewards
            </Typography>
          </Box>
          <Stack direction="row" spacing={2} alignItems="center">
            <FormControlLabel 
              label={<Typography variant="body2" color="textSecondary">Hide Expired</Typography>}
              control={<Checkbox size="small" checked={hideExpired} onChange={e => setHideExpired(e.target.checked)} sx={{ color: tokens.colors.primary }} />} 
            />
            <Button 
              variant="contained"
              onClick={() => navigate("create")}
              sx={{ 
                background: tokens.gradients.primary, 
                color: '#000', fontWeight: 700,
                borderRadius: '12px', py: 1.5, px: 3
              }}
            >
              New Farm
            </Button>
          </Stack>
        </Box>

        {!active ? (
          <GlassCard sx={{ py: 8, textAlign: 'center' }}>
            <Typography variant="h6" color="textSecondary">Connect wallet to view farming pools</Typography>
          </GlassCard>
        ) : (
          <Stack spacing={3}>
            {farmingPools.filter(p => hideExpired ? p.rewardEndBlock > currentBlock : true).map((item, index) => (
              <Accordion
                key={`farming-pool-${index}`}
                expanded={expanded === item.address}
                onChange={(e, isExp) => setExpanded(isExp ? item.address : false)}
                sx={{ 
                  ...tokens.glassmorphism,
                  bgcolor: expanded === item.address ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.02)',
                  '&:before': { display: 'none' },
                  overflow: 'hidden'
                }}
              >
                <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: tokens.colors.primary }} />}>
                  <Grid container alignItems="center" spacing={2}>
                    <Grid item xs={12} sm={4}>
                      <Stack direction="row" spacing={2} alignItems="center">
                        <Box sx={{ display: 'flex' }}>
                          <Box sx={{ width: 28, height: 28, borderRadius: '50%', bgcolor: tokens.colors.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000', fontWeight: 800, fontSize: 10 }}>{item.tokenA.symbol[0]}</Box>
                          <Box sx={{ width: 28, height: 28, borderRadius: '50%', bgcolor: tokens.colors.secondary, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 10, ml: -1 }}>{item.tokenB.symbol[0]}</Box>
                        </Box>
                        <Box>
                          <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>{item.tokenA.symbol}-{item.tokenB.symbol} LP</Typography>
                          <Typography variant="caption" color="textSecondary">Earn {item.rewardToken.symbol}</Typography>
                        </Box>
                      </Stack>
                    </Grid>
                    <Grid item xs={4} sm={2}>
                      <Typography variant="caption" color="textSecondary" display="block">Earned</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: tokens.colors.primary }}>
                        {parseFloat(ethers.formatUnits(item.pendingReward, item.rewardToken.decimals)).toFixed(4)}
                      </Typography>
                    </Grid>
                    <Grid item xs={4} sm={3}>
                      <Typography variant="caption" color="textSecondary" display="block">Total TVL</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {parseFloat(ethers.formatUnits(item.stakedTotal, item.stakedToken.decimals)).toFixed(2)} LP
                      </Typography>
                    </Grid>
                    <Grid item xs={4} sm={3} textAlign="right">
                      {getStatusChip(item)}
                    </Grid>
                  </Grid>
                </AccordionSummary>
                <AccordionDetails sx={{ px: 4, pb: 4 }}>
                  <Divider sx={{ borderColor: tokens.colors.glassBorder, mb: 3 }} />
                  <Grid container spacing={4} sx={{ mb: 4 }}>
                    <Grid item xs={12} md={6}>
                      <Box sx={{ p: 2, borderRadius: '16px', bgcolor: 'rgba(255, 255, 255, 0.03)' }}>
                        <Typography variant="caption" color="textSecondary">Farming Rate</Typography>
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                          {ethers.formatUnits(item.rewardPerBlock, item.rewardToken.decimals)} {item.rewardToken.symbol} / block
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Box sx={{ p: 2, borderRadius: '16px', bgcolor: 'rgba(255, 255, 255, 0.03)' }}>
                        <Typography variant="caption" color="textSecondary">Your Deposit</Typography>
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                          {ethers.formatUnits(item.stakedAmount, item.stakedToken.decimals)} LP
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={3}>
                      <Button 
                        fullWidth variant="contained"
                        disabled={currentBlock >= item.rewardEndBlock}
                        onClick={() => navigate(`deposit?pool=${item.address}`)}
                        sx={{ background: tokens.gradients.primary, color: '#000', fontWeight: 700, borderRadius: '12px', py: 1.5 }}
                      >
                        Stake LP
                      </Button>
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <Button 
                        fullWidth variant="outlined"
                        disabled={item.stakedAmount == 0}
                        onClick={() => navigate(`withdraw?pool=${item.address}`)}
                        sx={{ borderColor: tokens.colors.glassBorder, color: tokens.colors.textPrimary, borderRadius: '12px', py: 1.5 }}
                      >
                        Unstake
                      </Button>
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <Button 
                        fullWidth variant="contained"
                        disabled={item.pendingReward == 0 || loading}
                        onClick={() => handleHarvest(item.address)}
                        sx={{ bgcolor: tokens.colors.secondary, color: '#fff', fontWeight: 700, borderRadius: '12px', py: 1.5, '&:hover': { bgcolor: '#007bb2' } }}
                      >
                        {loading ? <CircularProgress size={24} color="inherit" /> : 'Harvest'}
                      </Button>
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <Button 
                        fullWidth variant="outlined"
                        onClick={() => navigate(`supply?pool=${item.address}`)}
                        sx={{ borderColor: tokens.colors.glassBorder, color: tokens.colors.textSecondary, borderRadius: '12px', py: 1.5 }}
                      >
                        Refill
                      </Button>
                    </Grid>
                  </Grid>
                </AccordionDetails>
              </Accordion>
            ))}
            {farmingPools.length === 0 && (
              <GlassCard sx={{ py: 8, textAlign: 'center', border: `1px dashed ${tokens.colors.glassBorder}` }}>
                <Typography variant="h6" color="textSecondary">No farming pools active at the moment</Typography>
              </GlassCard>
            )}
          </Stack>
        )}
      </Box>
    </Fade>
  );
}

export default ListFarmingPools;