import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from "react-router-dom";
import {
  Grid, Box, Button, Accordion, AccordionSummary, AccordionDetails,
  Typography, CircularProgress, Fade, Stack, Divider
} from '@mui/material';
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { ethers } from 'ethers';
import { useWeb3React } from "@web3-react/core";
import { toast } from 'react-toastify';
import FactoryABI from '../../contracts/PairFactory.json';
import FactoryAddress from '../../contracts/PairFactory-address.json';
import { TokenPairABI } from '../../utils/TokenPairABI';
import { getTokenInfo } from '../../utils/Helper';
import { localProvider } from '../../components/Wallet';
import GlassCard from '../../components/DesignSystem/GlassCard';
import { tokens } from '../../styles/designTokens';
import AddIcon from '@mui/icons-material/Add';

const ListLiquidity = () => {
  const navigate = useNavigate();
  const { active, account, library } = useWeb3React();
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [liquidity, setLiquidity] = useState([]);
  const [sharePercent, setSharePercent] = useState(0);
  const [pooledTokenA, setPooledTokenA] = useState(0);
  const [pooledTokenB, setPooledTokenB] = useState(0);

  const getLiquidity = useCallback(async () => {
    if (!active) return;
    setLoading(true);
    let tmpLiq = [];
    try {
      let factory = new ethers.Contract(FactoryAddress.address, FactoryABI.abi, (await library.getSigner()));
      const nPairs = await factory.allPairsLength();

      for (let i = 0; i < nPairs; i++) {
        let pairAddress = await factory.allPairs(i);
        let tokenPair = new ethers.Contract(pairAddress, TokenPairABI, (await library.getSigner()));
        let tmpBalance = await tokenPair.balanceOf(account);
        let balance = Number(ethers.formatUnits(tmpBalance, 18));
        if (balance > 0) {
          let tokenA = await getTokenInfo(await tokenPair.tokenA());
          let tokenB = await getTokenInfo(await tokenPair.tokenB());
          tmpLiq.push({ pairAddress, balance, tokenA, tokenB });
        }
      }
      setLiquidity(tmpLiq);
    } catch (error) {
      toast.error("Cannot get liquidity for current user!");
      console.error(error);
    }
    setLoading(false);
  }, [account, active, library]);

  const handleAccordionChange = (pair) => async (event, isExpanded) => {
    setExpanded(isExpanded ? pair.pairAddress : false);
    if (!isExpanded) return;

    try {
      let lpToken = new ethers.Contract(pair.pairAddress, TokenPairABI, localProvider);
      let totalSupply = await lpToken.totalSupply();
      let shareRatio = pair.balance / Number(ethers.formatUnits(totalSupply, 18));
      setSharePercent(100 * shareRatio);

      let [rA, rB] = await lpToken.getReserves();
      setPooledTokenA(Number(ethers.formatUnits(rA, pair.tokenA.decimals)) * shareRatio);
      setPooledTokenB(Number(ethers.formatUnits(rB, pair.tokenB.decimals)) * shareRatio);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    getLiquidity();
  }, [getLiquidity]);

  return (
    <Fade in={true} timeout={800}>
      <Box sx={{ maxWidth: 800, mx: 'auto' }}>
        <Box sx={{ mb: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <Box>
            <Typography variant="h3" sx={{ fontWeight: 800, background: tokens.gradients.primary, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', mb: 1 }}>
              Your Liquidity
            </Typography>
            <Typography variant="body1" sx={{ color: tokens.colors.textSecondary }}>
              Remove liquidity to receive tokens back
            </Typography>
          </Box>
          <Button 
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate("add")}
            sx={{ 
              background: tokens.gradients.primary, 
              color: '#000', 
              fontWeight: 700,
              borderRadius: '12px',
              py: 1.5, px: 3
            }}
          >
            Add Liquidity
          </Button>
        </Box>

        {!active ? (
          <GlassCard sx={{ py: 8, textAlign: 'center' }}>
            <Typography variant="h6" color="textSecondary">Please connect your wallet to view liquidity positions</Typography>
          </GlassCard>
        ) : loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress color="primary" />
          </Box>
        ) : liquidity.length > 0 ? (
          <Stack spacing={3}>
            {liquidity.map((item, index) => (
              <Accordion
                key={`liq-list-${index}`}
                expanded={expanded === item.pairAddress}
                onChange={handleAccordionChange(item)}
                sx={{ 
                  ...tokens.glassmorphism,
                  bgcolor: expanded === item.pairAddress ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.02)',
                  transition: 'all 0.3s ease',
                  '&:before': { display: 'none' },
                  overflow: 'hidden'
                }}
              >
                <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: tokens.colors.primary }} />}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', pr: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Box sx={{ display: 'flex' }}>
                        <Box sx={{ width: 32, height: 32, borderRadius: '50%', bgcolor: tokens.colors.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000', fontWeight: 800, fontSize: 12 }}>{item.tokenA.symbol[0]}</Box>
                        <Box sx={{ width: 32, height: 32, borderRadius: '50%', bgcolor: tokens.colors.secondary, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 12, ml: -1 }}>{item.tokenB.symbol[0]}</Box>
                      </Box>
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>{item.tokenA.symbol}/{item.tokenB.symbol}</Typography>
                    </Box>
                    <Box sx={{ textAlign: 'right' }}>
                      <Typography variant="caption" sx={{ color: tokens.colors.textSecondary, display: 'block' }}>LP Balance</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: tokens.typography.fontFamilyMono }}>{item.balance.toFixed(4)}</Typography>
                    </Box>
                  </Box>
                </AccordionSummary>
                <AccordionDetails sx={{ px: 4, pb: 4 }}>
                  <Divider sx={{ borderColor: tokens.colors.glassBorder, mb: 3 }} />
                  <Stack spacing={2} sx={{ mb: 4 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="textSecondary">Pooled {item.tokenA.symbol}</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{pooledTokenA.toFixed(4)}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="textSecondary">Pooled {item.tokenB.symbol}</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{pooledTokenB.toFixed(4)}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="textSecondary">Pool Share</Typography>
                      <Typography variant="body2" sx={{ color: tokens.colors.primary, fontWeight: 700 }}>{sharePercent.toFixed(2)}%</Typography>
                    </Box>
                  </Stack>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Button 
                        fullWidth variant="outlined" 
                        onClick={() => navigate(`remove?pair=${item.pairAddress}`)}
                        sx={{ borderColor: tokens.colors.glassBorder, color: tokens.colors.textPrimary, borderRadius: '12px', py: 1.5 }}
                      >
                        Remove
                      </Button>
                    </Grid>
                    <Grid item xs={6}>
                      <Button 
                        fullWidth variant="contained" 
                        onClick={() => navigate(`add?pair=${item.pairAddress}`)}
                        sx={{ background: tokens.gradients.primary, color: '#000', fontWeight: 700, borderRadius: '12px', py: 1.5 }}
                      >
                        Add
                      </Button>
                    </Grid>
                  </Grid>
                </AccordionDetails>
              </Accordion>
            ))}
          </Stack>
        ) : (
          <GlassCard sx={{ py: 8, textAlign: 'center', border: `1px dashed ${tokens.colors.glassBorder}` }}>
            <Typography variant="h6" color="textSecondary" sx={{ mb: 3 }}>No active liquidity positions found</Typography>
            <Button 
              variant="contained" 
              onClick={() => navigate("add")}
              sx={{ background: tokens.gradients.primary, color: '#000', fontWeight: 700, borderRadius: '12px' }}
            >
              Start Providing Liquidity
            </Button>
          </GlassCard>
        )}
      </Box>
    </Fade>
  );
}

export default ListLiquidity;