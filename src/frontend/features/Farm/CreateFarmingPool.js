import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWeb3React } from "@web3-react/core";
import { Button, Box, Grid, Typography, useTheme, IconButton, CircularProgress, Fade, Stack, Paper, Divider } from '@mui/material';
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import { toast } from 'react-toastify';
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import TokenSelectModal from '../../components/TokenSelectModal';
import { ethers } from 'ethers';
import ManagerAddress from '../../contracts/StakingPoolManager-address.json';
import ManagerABI from '../../contracts/StakingPoolManager.json';
import { toString, getLiquidityPools } from '../../utils/Helper';
import GlassCard from '../../components/DesignSystem/GlassCard';
import ModernTextField from '../../components/DesignSystem/ModernTextField';
import { tokens } from '../../styles/designTokens';

const CreateFarmingPool = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const { active, library } = useWeb3React();
  const [liquidityPools, setLiquidityPools] = useState(new Map());
  const [stakedToken, setStakedToken] = useState({});
  const [rewardToken, setRewardToken] = useState({});
  const [rewardPerBlock, setRewardPerBlock] = useState('100');
  const [startBlock, setStartBlock] = useState('0');
  const [endBlock, setEndBlock] = useState('0');
  const [tokenIndex, setTokenIndex] = useState(0); 
  const [openModalStaked, setOpenModalStaked] = useState(false);
  const [openModalReward, setOpenModalReward] = useState(false);
  const [currentBlock, setCurrentBlock] = useState(0);
  const [loading, setLoading] = useState(false);

  const handleSelectToken = token => {
    if (tokenIndex === 0) {
      setStakedToken(token);
    } else {
      setRewardToken(token);
    }
  }

  const handleCreate = async () => {
    setLoading(true);
    try {
      const stakingPoolManager = new ethers.Contract(ManagerAddress.address, ManagerABI.abi, (await library.getSigner()));
      const tx = await stakingPoolManager.createStakingPool(
        stakedToken.address, 
        rewardToken.address,
        ethers.parseUnits(toString(rewardPerBlock), rewardToken.decimals), 
        startBlock, 
        endBlock
      );
      toast.info("Creating yield farm...");
      await tx.wait();
      toast.success(`Farming pool created successfully!`);
      navigate('..');
    } catch (error) {
      toast.error("Farm creation failed");
      console.error(error);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (active) {
      getLiquidityPools().then(setLiquidityPools);
      library.getBlockNumber().then(setCurrentBlock);
    }
  }, [active, library]);

  if (!active) {
    return (
      <Fade in={true}>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <GlassCard sx={{ maxWidth: 400, textAlign: 'center' }}>
            <Typography variant="h6" color="textSecondary">Please connect your wallet to create a farm</Typography>
          </GlassCard>
        </Box>
      </Fade>
    );
  }

  const isFormValid = stakedToken.address && rewardToken.address && Number(startBlock) < Number(endBlock) && Number(rewardPerBlock) > 0;

  return (
    <Fade in={true} timeout={800}>
      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        <GlassCard 
          sx={{ width: '100%', maxWidth: 600 }}
          title={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <IconButton onClick={() => navigate('..')} size="small" sx={{ color: tokens.colors.textPrimary }}>
                <ArrowBackIcon />
              </IconButton>
              Initialize New Farm
            </Box>
          }
        >
          <Typography variant="body2" sx={{ color: tokens.colors.textSecondary, mb: 4 }}>
            Configure the parameters for a new yield farming pool
          </Typography>

          <Stack spacing={4}>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="textSecondary" sx={{ mb: 1, display: 'block', px: 1 }}>Staked Asset (LP)</Typography>
                <Button
                  fullWidth
                  onClick={() => { setOpenModalStaked(true); setTokenIndex(0); }}
                  sx={{ 
                    justifyContent: 'space-between',
                    bgcolor: 'rgba(255, 255, 255, 0.03)',
                    border: `1px solid ${tokens.colors.glassBorder}`,
                    borderRadius: '16px',
                    py: 2, px: 2,
                    color: stakedToken.symbol ? tokens.colors.textPrimary : tokens.colors.textDisabled,
                    textTransform: 'none',
                    '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.05)', borderColor: tokens.colors.primary }
                  }}
                  endIcon={<KeyboardArrowDownIcon />}
                >
                  {stakedToken.symbol || "Select LP Token"}
                </Button>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="textSecondary" sx={{ mb: 1, display: 'block', px: 1 }}>Reward Token</Typography>
                <Button
                  fullWidth
                  onClick={() => { setOpenModalReward(true); setTokenIndex(1); }}
                  sx={{ 
                    justifyContent: 'space-between',
                    bgcolor: 'rgba(255, 255, 255, 0.03)',
                    border: `1px solid ${tokens.colors.glassBorder}`,
                    borderRadius: '16px',
                    py: 2, px: 2,
                    color: rewardToken.symbol ? tokens.colors.textPrimary : tokens.colors.textDisabled,
                    textTransform: 'none',
                    '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.05)', borderColor: tokens.colors.primary }
                  }}
                  endIcon={<KeyboardArrowDownIcon />}
                >
                  {rewardToken.symbol || "Select Reward Token"}
                </Button>
              </Grid>
            </Grid>

            <Divider sx={{ borderColor: tokens.colors.glassBorder }} />

            <Stack spacing={3}>
              <Box>
                <Typography variant="caption" color="textSecondary" sx={{ mb: 1, display: 'block', px: 1 }}>Reward Rate (Per Block)</Typography>
                <ModernTextField 
                  placeholder="100.0"
                  value={rewardPerBlock}
                  onChange={e => setRewardPerBlock(e.target.value)}
                />
              </Box>

              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="caption" color="textSecondary" sx={{ mb: 1, display: 'block', px: 1 }}>Start Block</Typography>
                  <ModernTextField 
                    placeholder={currentBlock.toString()}
                    value={startBlock}
                    onChange={e => setStartBlock(e.target.value)}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="caption" color="textSecondary" sx={{ mb: 1, display: 'block', px: 1 }}>End Block</Typography>
                  <ModernTextField 
                    placeholder={(currentBlock + 1000).toString()}
                    value={endBlock}
                    onChange={e => setEndBlock(e.target.value)}
                  />
                </Grid>
              </Grid>
            </Stack>

            <Paper sx={{ p: 2.5, borderRadius: '20px', bgcolor: 'rgba(255, 255, 255, 0.02)', border: `1px solid ${tokens.colors.glassBorder}` }}>
              <Stack spacing={1.5}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="textSecondary">Current Block</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: tokens.typography.fontFamilyMono }}>{currentBlock}</Typography>
                </Box>
                {Number(startBlock) < currentBlock && Number(startBlock) !== 0 && (
                  <Typography variant="caption" sx={{ color: tokens.colors.warning }}>
                    Warning: Start block is in the past.
                  </Typography>
                )}
                {Number(startBlock) >= Number(endBlock) && Number(endBlock) !== 0 && (
                  <Typography variant="caption" sx={{ color: tokens.colors.error }}>
                    Error: Start block must be before end block.
                  </Typography>
                )}
              </Stack>
            </Paper>

            <Button 
              fullWidth variant="contained" 
              onClick={handleCreate}
              disabled={loading || !isFormValid}
              sx={{ 
                py: 2, borderRadius: '16px', 
                background: tokens.gradients.primary, 
                color: '#000', fontWeight: 800,
                fontSize: '16px',
                '&:disabled': { opacity: 0.5 }
              }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : 'Launch Farming Pool'}
            </Button>
          </Stack>
        </GlassCard>

        <TokenSelectModal 
          open={openModalReward}
          handleClose={() => setOpenModalReward(false)}
          selectToken={handleSelectToken}
          erc20Only={true}
        />
        <TokenSelectModal 
          open={openModalStaked}
          handleClose={() => setOpenModalStaked(false)}
          selectToken={handleSelectToken}
          customTokens={Array.from(liquidityPools.entries())
            .filter(entry => entry[1] && entry[1].tokenA && entry[1].tokenB)
            .map((value) => ({
              "address": value[0],
              "name": `${value[1].tokenA.symbol}/${value[1].tokenB.symbol} LP`,
              "symbol": `${value[1].tokenA.symbol}-${value[1].tokenB.symbol}`,
              "decimals": 18
            }))}
        />
      </Box>
    </Fade>
  );
}

export default CreateFarmingPool;