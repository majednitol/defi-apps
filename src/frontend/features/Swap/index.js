import { useState, useEffect, useCallback } from 'react';
import { useWeb3React } from "@web3-react/core";
import { Box, Button, Collapse, CircularProgress, Typography, IconButton, useTheme, Fade } from '@mui/material';
import { ethers } from 'ethers';
import { toast } from 'react-toastify';
import AMMRouterAddress from '../../contracts/AMMRouter-address.json';
import AMMRouterABI from '../../contracts/AMMRouter.json';
import TokenSelectModal from '../../components/TokenSelectModal';
import SwapVertIcon from "@mui/icons-material/SwapVert";
import { buildGraphFromEdges, findAllPaths } from '../../utils/Graph';
import FactoryABI from '../../contracts/PairFactory.json';
import FactoryAddress from '../../contracts/PairFactory-address.json';
import { localProvider } from '../../components/Wallet';
import { TokenPairABI } from '../../utils/TokenPairABI';
import { getErrorMessage, getTokenInfo, toString, isETH } from '../../utils/Helper';
import { ERC20ABI } from '../../utils/ERC20ABI';
import WETH from '../../contracts/WETH-address.json';
import WETHABI from '../../contracts/WETH.json';
import GlassCard from '../../components/DesignSystem/GlassCard';
import StyledInput from '../../components/DesignSystem/StyledInput';
import { tokens } from '../../styles/designTokens';

const MODE_SWAP = 0;
const MODE_WRAP = 1;
const MODE_UNWRAP = 2;

const Swap = () => {
  const theme = useTheme();
  const { active, account, library } = useWeb3React();
  const [openModal, setOpenModal] = useState(false);
  const [tokenIndex, setTokenIndex] = useState(0); 
  const [tokenA, setTokenA] = useState({});
  const [tokenB, setTokenB] = useState({});
  const [amountA, setAmountA] = useState('');
  const [amountB, setAmountB] = useState('');
  const [balanceA, setBalanceA] = useState(0);
  const [balanceB, setBalanceB] = useState(0);
  const [price, setPrice] = useState(0);
  const [priceImpact, setPriceImpact] = useState(0);
  const [allowAmount, setAllowAmount] = useState(0);
  const [paths, setPaths] = useState([]);
  const [bestPath, setBestPath] = useState();
  const [loading, setLoading] = useState(false);
  const [graph, setGraph] = useState(new Map());
  const [tokensSelected, setTokensSelected] = useState(false);
  const [swapMode, setSwapMode] = useState(MODE_SWAP);

  const indexTokenA = 0;
  const indexTokenB = 1;

  const selectToken = (_tokenA, _tokenB) => {
    if (Object.keys(_tokenA).length > 0 && Object.keys(_tokenB).length > 0) {
      const resetToken = () => {
        setTokensSelected(false);
        tokenIndex === indexTokenA ? setTokenA({}) : setTokenB({});
      }
      if (_tokenA.address === _tokenB.address) {
        if (_tokenA.address === WETH.address && _tokenA.symbol !== _tokenB.symbol) {
          if (isETH(_tokenA)) {
            setSwapMode(MODE_WRAP);
          } else {
            setSwapMode(MODE_UNWRAP);
          }
        } else {
          resetToken();
          toast.error('The selected tokens are identical, please select another token!');
          return;
        }
      } else {
        const _paths = findAllPaths(_tokenA.address, _tokenB.address, graph);
        if (_paths.length <= 0) {
          resetToken();
          toast.error(`There is no swap path from ${_tokenA.symbol} to ${_tokenB.symbol}!`);
          return;
        }
        setSwapMode(MODE_SWAP);
        setPaths(_paths);
      }
    }
    setTokenA(_tokenA);
    setTokenB(_tokenB);
    setAmountA('');
    setAmountB('');
    setPrice(0);
    setAllowAmount(0);
    setBestPath([]);
    setTokensSelected(true);
  }

  const initGraph = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/api/pools/amm`);
      const pools = await response.json();
      const edgeList = [];
      
      for (const pool of pools) {
        // Fetch token metadata from API for each token in the pool
        const [tokenARes, tokenBRes] = await Promise.all([
          fetch(`${process.env.REACT_APP_API_URL}/api/tokens/${pool.token0}`),
          fetch(`${process.env.REACT_APP_API_URL}/api/tokens/${pool.token1}`)
        ]);
        const _tokenA = await tokenARes.json();
        const _tokenB = await tokenBRes.json();
        edgeList.push([_tokenA, _tokenB]);
      }

      const _graph = buildGraphFromEdges(edgeList);
      setGraph(_graph);
      if (edgeList.length > 0) {
        const [_tokenA, _tokenB] = edgeList[0];
        setTokenA(_tokenA);
        setTokenB(_tokenB);
        setTokensSelected(true);
        const _paths = findAllPaths(_tokenA.address, _tokenB.address, _graph);
        setPaths(_paths);
      }
    } catch (error) {
      toast.error("Cannot initiate data for swapping!")
      console.error(error);
    }
    setLoading(false);
  }, []);

  const checkAllowance = useCallback(async () => {
    if (!tokensSelected || isETH(tokenA) || !active) return;
    try {
      const _token = new ethers.Contract(tokenA.address, ERC20ABI, (await library.getSigner()));
      let _allow = await _token.allowance(account, AMMRouterAddress.address);
      setAllowAmount(Number(ethers.formatUnits(_allow, tokenA.decimals)));
    } catch (error) {
      console.error(error);
    }
  }, [account, library, tokenA, tokensSelected, active]);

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

  useEffect(() => {
    if (!graph && swapMode === MODE_SWAP) initGraph();
    if (active) {
      checkAllowance();
      getBalances();
    }
  }, [active, checkAllowance, getBalances, graph, initGraph, swapMode]);

  const handleMax = () => {
    setAmountA(balanceA);
    if (swapMode === MODE_SWAP) getReceivingAmount(balanceA);
    else setAmountB(balanceA);
  }

  const handleChange = e => {
    let val = e.target.value;
    if (e.target.id === 'tokenA') {
      setAmountA(val);
      if (swapMode !== MODE_SWAP) setAmountB(val);
    } else {
      setAmountB(val);
      if (swapMode !== MODE_SWAP) setAmountA(val);
    }
  }

  const getReceivingAmount = async (amount) => {
    const _amount = amount || amountA;
    if (!_amount || _amount <= 0) return;
    setLoading(true);
    try {
      let max = -1;
      let _bestPath = null;
      for (const path of paths) {
        const pathStr = path.join(',');
        const amountInWei = ethers.parseUnits(toString(_amount), tokenA.decimals).toString();
        const response = await fetch(`${process.env.REACT_APP_API_URL}/api/router/amounts-out?amountIn=${amountInWei}&path=${pathStr}`);
        const data = await response.json();
        const amounts = data.amounts;
        const out = Number(ethers.formatUnits(amounts[amounts.length - 1], tokenB.decimals));
        if (out > max) { max = out; _bestPath = path; }
      }
      setAmountB(max.toFixed(6));
      setBestPath(_bestPath);
      setPrice(_amount / max);
    } catch (error) {
      console.error('API Error in getReceivingAmount:', error);
    }
    setLoading(false);
  }

  const getSpendingAmount = async () => {
    if (!amountB || amountB <= 0) return;
    setLoading(true);
    try {
      let min = Number.MAX_SAFE_INTEGER;
      let _bestPath = null;
      for (const path of paths) {
        const pathStr = path.join(',');
        const amountOutWei = ethers.parseUnits(toString(amountB), tokenB.decimals).toString();
        const response = await fetch(`${process.env.REACT_APP_API_URL}/api/router/amounts-in?amountOut=${amountOutWei}&path=${pathStr}`);
        const data = await response.json();
        const amounts = data.amounts;
        const inp = Number(ethers.formatUnits(amounts[0], tokenA.decimals));
        if (inp < min) { min = inp; _bestPath = path; }
      }
      setAmountA(min.toFixed(6));
      setBestPath(_bestPath);
      setPrice(min / amountB);
    } catch (error) {
      console.error('API Error in getSpendingAmount:', error);
    }
    setLoading(false);
  }

  const estimatePriceImpact = async (ammRouter, path, newPrice) => {
    if (!graph || typeof graph.get !== 'function') return;
    let oldPrice = 1;
    for (let i = 0; i < path.length - 1; i++) {
      const [rA, rB] = await ammRouter.getReserves(path[i], path[i + 1]);
      const nodeA = graph.get(path[i]);
      const nodeB = graph.get(path[i + 1]);
      if (!nodeA || !nodeB) continue;
      oldPrice *= Number(ethers.formatUnits(rA, nodeA.token.decimals)) / 
                 Number(ethers.formatUnits(rB, nodeB.token.decimals));
    }
    setPriceImpact(100 * (newPrice / oldPrice - 1));
  }

  const handleApprove = async () => {
    setLoading(true);
    try {
      const _token = new ethers.Contract(tokenA.address, ERC20ABI, (await library.getSigner()));
      const tx = await _token.approve(AMMRouterAddress.address, ethers.MaxUint256);
      await tx.wait();
      toast.success(`${tokenA.symbol} enabled!`);
      await checkAllowance();
    } catch (error) {
      toast.error(getErrorMessage(error, "Approval failed"));
    }
    setLoading(false);
  }

  const handleSwapAction = async () => {
    setLoading(true);
    try {
      if (swapMode !== MODE_SWAP) {
        const contract = new ethers.Contract(WETH.address, WETHABI.abi, (await library.getSigner()));
        const tx = await (swapMode === MODE_WRAP ? 
          contract.deposit({ value: ethers.parseUnits(toString(amountA)) }) : 
          contract.withdraw(ethers.parseUnits(toString(amountA))));
        await tx.wait();
        toast.success(`${swapMode === MODE_WRAP ? 'Wrap' : 'Unwrap'} successful!`);
      } else {
        const ammRouter = new ethers.Contract(AMMRouterAddress.address, AMMRouterABI.abi, (await library.getSigner()));
        const deadline = Math.floor(Date.now() / 1000) + 300;
        let tx;
        const _amountA = ethers.parseUnits(toString(amountA), tokenA.decimals);
        const _amountB = ethers.parseUnits(toString(amountB), tokenB.decimals);
        const minOut = ethers.parseUnits(toString(amountB * 0.99), tokenB.decimals);
        const maxIn = ethers.parseUnits(toString(amountA * 1.01), tokenA.decimals);

        if (isETH(tokenA)) {
          tx = await ammRouter.swapExactETHForTokens(minOut, bestPath, account, deadline, { value: _amountA });
        } else if (isETH(tokenB)) {
          tx = await ammRouter.swapExactTokensForETH(_amountA, minOut, bestPath, account, deadline);
        } else {
          tx = await ammRouter.swapExactTokensForTokens(_amountA, minOut, bestPath, account, deadline);
        }
        await tx.wait();
        toast.success("Swap successful!");
      }
      setAmountA(''); setAmountB('');
      await getBalances(); await checkAllowance();
    } catch (error) {
      toast.error(getErrorMessage(error, "Transaction failed"));
    }
    setLoading(false);
  }

  return (
    <Fade in={true} timeout={800}>
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <GlassCard 
          title="Swap" 
          sx={{ width: '100%', maxWidth: 480 }}
          headerAction={
            <Typography variant="caption" sx={{ color: tokens.colors.textDisabled, fontFamily: tokens.typography.fontFamilyMono }}>
              Slippage: 0.5%
            </Typography>
          }
        >
          <Typography variant="body2" sx={{ color: tokens.colors.textSecondary, mb: 3 }}>
            Trade tokens in an instant
          </Typography>

          <StyledInput 
            id="tokenA"
            label="From"
            value={amountA}
            onChange={handleChange}
            onBlur={() => swapMode === MODE_SWAP && getReceivingAmount()}
            balance={balanceA}
            onMax={handleMax}
            symbol={tokenA.symbol}
            onSelectToken={() => { setOpenModal(true); setTokenIndex(indexTokenA); }}
          />

          <Box sx={{ display: 'flex', justifyContent: 'center', my: -1.5, zIndex: 1 }}>
            <IconButton 
              onClick={() => selectToken(tokenB, tokenA)}
              sx={{ 
                bgcolor: tokens.colors.surfaceSecondary,
                border: `4px solid ${tokens.colors.background}`,
                color: tokens.colors.primary,
                '&:hover': { bgcolor: tokens.colors.surface, transform: 'rotate(180deg)' },
                transition: 'all 0.3s ease'
              }}
            >
              <SwapVertIcon />
            </IconButton>
          </Box>

          <StyledInput 
            id="tokenB"
            label="To (Estimated)"
            value={amountB}
            onChange={handleChange}
            onBlur={() => swapMode === MODE_SWAP && getSpendingAmount()}
            balance={balanceB}
            symbol={tokenB.symbol}
            onSelectToken={() => { setOpenModal(true); setTokenIndex(indexTokenB); }}
          />

          <Collapse in={price > 0 || swapMode !== MODE_SWAP}>
            <Box sx={{ p: 2, mt: 1, borderRadius: '16px', bgcolor: 'rgba(255, 255, 255, 0.02)', border: `1px solid ${tokens.colors.glassBorder}` }}>
              {swapMode === MODE_SWAP ? (
                <>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="caption" color="textSecondary">Price</Typography>
                    <Typography variant="caption" sx={{ fontFamily: tokens.typography.fontFamilyMono }}>
                      1 {tokenB.symbol} = {price.toFixed(4)} {tokenA.symbol}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="caption" color="textSecondary">Price Impact</Typography>
                    <Typography variant="caption" sx={{ color: priceImpact > 5 ? tokens.colors.error : tokens.colors.success }}>
                      {priceImpact.toFixed(2)}%
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="caption" color="textSecondary">Route</Typography>
                    <Typography variant="caption">{tokenA.symbol} → {tokenB.symbol}</Typography>
                  </Box>
                </>
              ) : (
                <Typography variant="caption" color="textSecondary">
                  Rate: 1 ETH = 1 WETH
                </Typography>
              )}
            </Box>
          </Collapse>

          <Box sx={{ mt: 3 }}>
            {!active ? (
              <Button fullWidth variant="contained" disabled sx={{ py: 2, borderRadius: '16px' }}>
                Connect Wallet to Swap
              </Button>
            ) : allowAmount < Number(amountA) && swapMode === MODE_SWAP && !isETH(tokenA) ? (
              <Button 
                fullWidth 
                variant="contained" 
                onClick={handleApprove}
                disabled={loading}
                sx={{ py: 2, borderRadius: '16px', background: tokens.gradients.primary, color: '#000', fontWeight: 700 }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : `Enable ${tokenA.symbol}`}
              </Button>
            ) : (
              <Button 
                fullWidth 
                variant="contained" 
                onClick={handleSwapAction}
                disabled={loading || !amountA || Number(amountA) > balanceA}
                sx={{ 
                  py: 2, 
                  borderRadius: '16px', 
                  background: tokens.gradients.primary, 
                  color: '#000', 
                  fontWeight: 700,
                  '&:disabled': { opacity: 0.5, color: '#000' }
                }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : 
                  Number(amountA) > balanceA ? 'Insufficient Balance' : 
                  swapMode === MODE_SWAP ? 'Swap' : swapMode === MODE_WRAP ? 'Wrap' : 'Unwrap'
                }
              </Button>
            )}
          </Box>
        </GlassCard>

        <TokenSelectModal 
          open={openModal} 
          handleClose={() => setOpenModal(false)} 
          selectToken={token => tokenIndex === indexTokenA ? selectToken(token, tokenB) : selectToken(tokenA, token)} 
        />
      </Box>
    </Fade>
  );
}

export default Swap;