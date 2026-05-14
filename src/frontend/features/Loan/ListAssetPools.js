import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from "react-router-dom";
import {
  Grid, Box, Button, Accordion, AccordionSummary, AccordionDetails,
  Typography, CircularProgress, Fade, Stack, Divider, Chip
} from '@mui/material';
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { toast } from 'react-toastify';
import { useWeb3React } from "@web3-react/core";
import { ethers } from 'ethers';
import AssetPoolAddress from '../../contracts/AssetPool-address.json';
import SDFTAddress from '../../contracts/SimpleDeFiToken-address.json';
import FooAddress from '../../contracts/FooToken-address.json';
import BarAddress from '../../contracts/BarToken-address.json';
import WETHAddress from '../../contracts/WETH-address.json';
import AssetPoolABI from '../../contracts/AssetPool.json';
import { getTokenInfo, formatInterest, formatEtherOrNA, boolOrNA } from '../../utils/Helper';
import GlassCard from '../../components/DesignSystem/GlassCard';
import { tokens } from '../../styles/designTokens';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';

const ListAssetPools = () => {
  const navigate = useNavigate();
  const { active, account, library } = useWeb3React();
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [userInfo, setUserInfo] = useState({});
  const [pools, setPools] = useState([]);
  const [INACTIVE, ACTIVE] = [0, 1];

  const getPools = useCallback(async (assetPool) => {
    try {
      const _pools = [];
      const tokenAddresses = [
        WETHAddress.address, 
        SDFTAddress.address,
        FooAddress.address, 
        BarAddress.address
      ];
      
      for (const tokenAddress of tokenAddresses) {
        try {
          const poolInfo = await assetPool.getPool(tokenAddress);
          
          if (poolInfo.shareToken === ethers.ZeroAddress) {
            console.warn(`Pool for ${tokenAddress} not initialized.`);
            continue;
          }

          const userPoolData = await assetPool.getUserPoolData(account, tokenAddress);
          
          /* global BigInt */
          let walletBalance = BigInt(0);
          if (tokenAddress.toLowerCase() === WETHAddress.address.toLowerCase()) {
            walletBalance = await library.getBalance(account);
          } else {
            const tokenContract = new ethers.Contract(tokenAddress, ["function balanceOf(address) view returns (uint256)"], library);
            walletBalance = await tokenContract.balanceOf(account);
          }

          const assetToken = WETHAddress.address.toLowerCase() === tokenAddress.toLowerCase() ? 
            { address: tokenAddress, name: "Ethereum", symbol: "ETH", decimals: 18 } : 
            await getTokenInfo(tokenAddress);

          _pools.push({
            assetToken,
            borrowInterest: poolInfo.borrowRate,
            lendingInterest: poolInfo.lendingRate,
            totalLiquidity: poolInfo.totalLiquidity,
            availableLiquidity: poolInfo.availableLiquidity,
            liquidityBalance: userPoolData.compoundedLiquidityBalance,
            BorrowBalance: userPoolData.compoundedBorrowBalance,
            walletBalance: walletBalance,
            status: Number(poolInfo.status),
          });
        } catch (poolErr) {
          console.error(`Error fetching pool for ${tokenAddress}:`, poolErr);
          // Don't toast for every token, just log it
        }
      }
      setPools(_pools);
    } catch (error) {
      toast.error("Critical error fetching pools!");
      console.error(error);
    }
  }, [account]);

  const getUserInfo = useCallback(async (assetPool) => {
    try {
      const info = await assetPool.getUserInfo(account);
      const isHealthy = await assetPool.isAccountHealthy(account);
      setUserInfo({
        totalDeposit: info.totalLiquidityValue,
        totalBorrow: info.totalBorrowedValue,
        maxBorrowable: info.totalCollateralValue,
        isAccountHealthy: isHealthy,
      });
    } catch (error) {
      console.error(error);
    }
  }, [account]);

  const loadPoolsAndUserInfo = useCallback(async () => {
    setLoading(true);
    try {
      const signer = (await library.getSigner());
      const assetPool = new ethers.Contract(AssetPoolAddress.address, AssetPoolABI.abi, signer);
      await Promise.all([getPools(assetPool), getUserInfo(assetPool)]);
    } catch (error) {
      console.error(error);
    }
    setLoading(false);
  }, [getPools, getUserInfo, library]);

  useEffect(() => {
    if (active) loadPoolsAndUserInfo();
  }, [active, loadPoolsAndUserInfo]);

  const DashboardStat = ({ title, value, unit, icon: Icon, color }) => (
    <Box sx={{ p: 2, borderRadius: '20px', bgcolor: 'rgba(255, 255, 255, 0.03)', border: `1px solid ${tokens.colors.glassBorder}`, flex: 1 }}>
      <Stack direction="row" spacing={2} alignItems="center">
        <Box sx={{ p: 1, borderRadius: '12px', bgcolor: `${color}15`, display: 'flex' }}>
          <Icon sx={{ color: color, fontSize: 20 }} />
        </Box>
        <Box>
          <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600 }}>{title}</Typography>
          <Typography variant="body1" sx={{ fontWeight: 700, fontFamily: tokens.typography.fontFamilyMono }}>
            {value} <span style={{ fontSize: '10px', color: tokens.colors.textSecondary }}>{unit}</span>
          </Typography>
        </Box>
      </Stack>
    </Box>
  );

  return (
    <Fade in={true} timeout={800}>
      <Box sx={{ maxWidth: 1000, mx: 'auto' }}>
        <Box sx={{ mb: 4 }}>
          <Typography variant="h3" sx={{ fontWeight: 800, background: tokens.gradients.primary, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', mb: 1 }}>
            Lending & Borrowing
          </Typography>
          <Typography variant="body1" sx={{ color: tokens.colors.textSecondary }}>
            Supply assets to earn interest or borrow against your collateral
          </Typography>
        </Box>

        {active && userInfo.totalDeposit !== undefined && (
          <GlassCard sx={{ mb: 4, p: 3 }}>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
              <DashboardStat title="Total Deposited" value={parseFloat(ethers.formatEther(userInfo.totalDeposit)).toFixed(4)} unit="ETH" icon={AccountBalanceIcon} color={tokens.colors.primary} />
              <DashboardStat title="Total Borrowed" value={parseFloat(ethers.formatEther(userInfo.totalBorrow)).toFixed(4)} unit="ETH" icon={TrendingUpIcon} color={tokens.colors.secondary} />
              <DashboardStat title="Borrowing Power" value={parseFloat(ethers.formatEther(userInfo.maxBorrowable)).toFixed(4)} unit="ETH" icon={AccountBalanceIcon} color={tokens.colors.primary} />
              <Box sx={{ p: 2, borderRadius: '20px', bgcolor: 'rgba(255, 255, 255, 0.03)', border: `1px solid ${tokens.colors.glassBorder}`, minWidth: 150 }}>
                <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>Health Factor</Typography>
                <Chip 
                  icon={<HealthAndSafetyIcon sx={{ fontSize: '16px !important' }} />}
                  label={userInfo.isAccountHealthy ? "Healthy" : "At Risk"} 
                  size="small"
                  sx={{ 
                    bgcolor: userInfo.isAccountHealthy ? 'rgba(0, 255, 242, 0.1)' : 'rgba(246, 70, 93, 0.1)',
                    color: userInfo.isAccountHealthy ? tokens.colors.primary : tokens.colors.error,
                    fontWeight: 700
                  }} 
                />
              </Box>
            </Stack>
          </GlassCard>
        )}

        {!active ? (
          <GlassCard sx={{ py: 8, textAlign: 'center' }}>
            <Typography variant="h6" color="textSecondary">Connect wallet to view asset pools</Typography>
          </GlassCard>
        ) : loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress color="primary" />
          </Box>
        ) : (
          <Stack spacing={3}>
            {pools.map((pool, index) => (
              <Accordion 
                key={`asset-pool-${index}`}
                expanded={expanded === pool.assetToken.address}
                onChange={(e, isExp) => setExpanded(isExp ? pool.assetToken.address : false)}
                sx={{ 
                  ...tokens.glassmorphism,
                  bgcolor: expanded === pool.assetToken.address ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.02)',
                  '&:before': { display: 'none' },
                  overflow: 'hidden'
                }}
              >
                <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: tokens.colors.primary }} />}>
                  <Grid container alignItems="center" spacing={2}>
                    <Grid item xs={12} sm={4}>
                      <Stack direction="row" spacing={2} alignItems="center">
                        <Box sx={{ width: 40, height: 40, borderRadius: '12px', bgcolor: 'rgba(255, 255, 255, 0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: tokens.colors.primary }}>
                          {pool.assetToken.symbol[0]}
                        </Box>
                        <Box>
                          <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>{pool.assetToken.name}</Typography>
                          <Typography variant="caption" color="textSecondary">{pool.assetToken.symbol}</Typography>
                        </Box>
                      </Stack>
                    </Grid>
                    <Grid item xs={4} sm={2.5}>
                      <Typography variant="caption" color="textSecondary" display="block">Lending APY</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: tokens.colors.primary }}>{formatInterest(pool.lendingInterest)}</Typography>
                    </Grid>
                    <Grid item xs={4} sm={2.5}>
                      <Typography variant="caption" color="textSecondary" display="block">Borrow APY</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: tokens.colors.secondary }}>{formatInterest(pool.borrowInterest)}</Typography>
                    </Grid>
                    <Grid item xs={4} sm={3} textAlign="right">
                      <Chip 
                        label={pool.status === ACTIVE ? "Active" : "Inactive"} 
                        size="small" 
                        sx={{ bgcolor: pool.status === ACTIVE ? 'rgba(0, 255, 242, 0.1)' : 'rgba(255, 255, 255, 0.05)', color: pool.status === ACTIVE ? tokens.colors.primary : tokens.colors.textDisabled }} 
                      />
                    </Grid>
                  </Grid>
                </AccordionSummary>
                <AccordionDetails sx={{ px: 4, pb: 4 }}>
                  <Divider sx={{ borderColor: tokens.colors.glassBorder, mb: 3 }} />
                  <Grid container spacing={4} sx={{ mb: 4 }}>
                    <Grid item xs={12} md={6}>
                      <Stack spacing={2}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" color="textSecondary">Total Pool Liquidity</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{parseFloat(ethers.formatUnits(pool.totalLiquidity, pool.assetToken.decimals)).toFixed(2)} {pool.assetToken.symbol}</Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" color="textSecondary">Available to Borrow</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{parseFloat(ethers.formatUnits(pool.availableLiquidity, pool.assetToken.decimals)).toFixed(2)} {pool.assetToken.symbol}</Typography>
                        </Box>
                      </Stack>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Stack spacing={1.5}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" color="textSecondary">Wallet Balance</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: tokens.colors.primary }}>
                            {parseFloat(ethers.formatUnits(pool.walletBalance, pool.assetToken.decimals)).toFixed(4)} {pool.assetToken.symbol}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" color="textSecondary">Your Lent Balance</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{parseFloat(ethers.formatUnits(pool.liquidityBalance, pool.assetToken.decimals)).toFixed(4)} {pool.assetToken.symbol}</Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" color="textSecondary">Your Borrowed Balance</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: tokens.colors.secondary }}>{parseFloat(ethers.formatUnits(pool.BorrowBalance, pool.assetToken.decimals)).toFixed(4)} {pool.assetToken.symbol}</Typography>
                        </Box>
                      </Stack>
                    </Grid>
                  </Grid>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={3}>
                      <Button 
                        fullWidth variant="contained"
                        disabled={pool.status !== ACTIVE}
                        onClick={() => navigate(`deposit?token=${pool.assetToken.address}`)}
                        sx={{ background: tokens.gradients.primary, color: '#000', fontWeight: 700, borderRadius: '12px', py: 1.5 }}
                      >
                        Supply
                      </Button>
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <Button 
                        fullWidth variant="outlined"
                        onClick={() => navigate(`withdraw?token=${pool.assetToken.address}`)}
                        sx={{ borderColor: tokens.colors.glassBorder, color: tokens.colors.textPrimary, borderRadius: '12px', py: 1.5 }}
                      >
                        Withdraw
                      </Button>
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <Button 
                        fullWidth variant="contained"
                        disabled={pool.status !== ACTIVE}
                        onClick={() => navigate(`borrow?token=${pool.assetToken.address}`)}
                        sx={{ bgcolor: tokens.colors.secondary, color: '#fff', fontWeight: 700, borderRadius: '12px', py: 1.5, '&:hover': { bgcolor: '#007bb2' } }}
                      >
                        Borrow
                      </Button>
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <Button 
                        fullWidth variant="outlined"
                        onClick={() => navigate(`repay?token=${pool.assetToken.address}`)}
                        sx={{ borderColor: tokens.colors.glassBorder, color: tokens.colors.textSecondary, borderRadius: '12px', py: 1.5 }}
                      >
                        Repay
                      </Button>
                    </Grid>
                  </Grid>
                </AccordionDetails>
              </Accordion>
            ))}
          </Stack>
        )}
      </Box>
    </Fade>
  );
};

export default ListAssetPools;