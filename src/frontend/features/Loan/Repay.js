import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useWeb3React } from "@web3-react/core";
import { Button, Box, Grid, Typography, useTheme, IconButton, CircularProgress, Fade, Stack, Paper } from '@mui/material';
import { ethers } from 'ethers';
import { ERC20ABI } from '../../utils/ERC20ABI';
import { toast } from 'react-toastify';
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { getTokenInfo, toString } from '../../utils/Helper';
import AssetPoolABI from '../../contracts/AssetPool.json';
import AssetPoolAddress from '../../contracts/AssetPool-address.json';
import GlassCard from '../../components/DesignSystem/GlassCard';
import ModernTextField from '../../components/DesignSystem/ModernTextField';
import { tokens } from '../../styles/designTokens';

const Repay = () => {
  const navigate = useNavigate();
  const [searchParam,] = useSearchParams();
  const theme = useTheme();
  const { active, account, library } = useWeb3React();
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState({});
  const [payoffAmount, setPayoffAmount] = useState(0);
  const [maxRepayAmount, setMaxRepayAmount] = useState(0);
  const [amount, setAmount] = useState('');
  const [allow, setAllow] = useState(0);

  const getMaxRepayAmountInfo = useCallback(async tokenObject => {
    try {
      const tokenContract = new ethers.Contract(tokenObject.address, ERC20ABI, (await library.getSigner()));
      const assetPool = new ethers.Contract(AssetPoolAddress.address, AssetPoolABI.abi, (await library.getSigner()));
      
      const [balance, userPoolData] = await Promise.all([
        tokenContract.balanceOf(account),
        assetPool.getUserPoolData(account, tokenObject.address)
      ]);
      
      const _balance = Number(ethers.formatUnits(balance, tokenObject.decimals));
      const _compoundBorrow = Number(ethers.formatUnits(userPoolData.compoundedBorrowBalance, tokenObject.decimals));
      
      setPayoffAmount(_compoundBorrow);
      setMaxRepayAmount(Math.min(_compoundBorrow, _balance));
    } catch (error) {
      console.error(error);
    }
  }, [account, library]);

  const checkAllowance = useCallback(async tokenObject => {
    try {
      const tokenContract = new ethers.Contract(tokenObject.address, ERC20ABI, (await library.getSigner()));
      let _allow = await tokenContract.allowance(account, AssetPoolAddress.address);
      setAllow(Number(ethers.formatUnits(_allow, tokenObject.decimals)));
    } catch (error) {
      console.error(error);
    }
  }, [account, library]);

  const loadRepayInfo = useCallback(async tokenAddress => {
    setLoading(true);
    try {
      const tokenObject = await getTokenInfo(tokenAddress);
      setToken(tokenObject);
      await Promise.all([getMaxRepayAmountInfo(tokenObject), checkAllowance(tokenObject)]);
    } catch (error) {
      console.error(error);
    }
    setLoading(false);
  }, [checkAllowance, getMaxRepayAmountInfo]);

  useEffect(() => {
    const tokenAddress = searchParam.get('token');
    if (active && tokenAddress) {
      loadRepayInfo(tokenAddress);
    }
  }, [active, loadRepayInfo, searchParam]);

  const handleApprove = async () => {
    setLoading(true);
    try {
      const tokenContract = new ethers.Contract(token.address, ERC20ABI, (await library.getSigner()));
      const tx = await tokenContract.approve(AssetPoolAddress.address, ethers.MaxUint256);
      await tx.wait();
      toast.success("Repayment approved!");
      await checkAllowance(token);
    } catch (error) {
      toast.error("Approval failed");
    }
    setLoading(false);
  }

  const handleRepay = async () => {
    setLoading(true);
    try {
      const assetPool = new ethers.Contract(AssetPoolAddress.address, AssetPoolABI.abi, (await library.getSigner()));
      let tx;
      if (payoffAmount <= Number(amount)) {
        const userPoolData = await assetPool.getUserPoolData(account, token.address);
        tx = await assetPool.repayByShare(token.address, userPoolData.borrowShares);
      } else {
        tx = await assetPool.repayByAmount(token.address, ethers.parseUnits(toString(amount), token.decimals));
      }
      toast.info("Repaying loan...");
      await tx.wait();
      toast.success("Loan repaid successfully!");
      setAmount('');
      await Promise.all([getMaxRepayAmountInfo(token), checkAllowance(token)]);
    } catch (error) {
      toast.error("Repayment failed");
    }
    setLoading(false);
  }

  if (!active) {
    return (
      <Fade in={true}>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <GlassCard sx={{ maxWidth: 400, textAlign: 'center' }}>
            <Typography variant="h6" color="textSecondary">Please connect your wallet to repay</Typography>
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
              Repay {token.symbol || 'Loan'}
            </Box>
          }
        >
          <Typography variant="body2" sx={{ color: tokens.colors.textSecondary, mb: 4 }}>
            Repay your borrowed assets to improve health factor
          </Typography>

          <Stack spacing={3}>
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1, px: 1 }}>
                <Typography variant="caption" color="textSecondary">Amount to Repay</Typography>
                <Typography variant="caption" color="textSecondary">
                  Debt: {payoffAmount.toLocaleString()} {token.symbol}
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
                      onClick={() => setAmount(maxRepayAmount.toString())}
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
                  <Typography variant="body2" color="textSecondary">Available Balance</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{maxRepayAmount.toLocaleString()} {token.symbol}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="textSecondary">Remaining Debt</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{Math.max(0, payoffAmount - Number(amount)).toLocaleString()} {token.symbol}</Typography>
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
                  {loading ? <CircularProgress size={24} color="inherit" /> : `Enable Repayment`}
                </Button>
              )}
              <Button 
                fullWidth variant="contained" 
                onClick={handleRepay}
                disabled={loading || !amount || Number(amount) <= 0 || allow < Number(amount) || Number(amount) > maxRepayAmount}
                sx={{ 
                  py: 2, borderRadius: '16px', 
                  background: tokens.gradients.primary, 
                  color: '#000', fontWeight: 700,
                  '&:disabled': { opacity: 0.5 }
                }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : 
                  Number(amount) > maxRepayAmount ? 'Insufficient Balance' : 'Repay Loan'}
              </Button>
            </Stack>
          </Stack>
        </GlassCard>
      </Box>
    </Fade>
  );
}

export default Repay;