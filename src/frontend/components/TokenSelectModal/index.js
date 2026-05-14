import { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  Typography,
  Box,
  Stack,
  Fade,
} from "@mui/material";
import ClearOutlinedIcon from "@mui/icons-material/ClearOutlined";
import { SuppotedTokens } from "../../utils/Tokens";
import { getTokenInfo } from '../../utils/Helper';
import WETH from '../../contracts/WETH-address.json'
import { tokens as designTokens } from '../../styles/designTokens';
import ModernTextField from '../DesignSystem/ModernTextField';

const TokenSelectModal = ({ open, handleClose, selectToken, erc20Only, customTokens }) => {
  const [tokens, setTokens] = useState([]);
  const [search, setSearch] = useState('');

  const getSupportedTokens = useCallback(async () => {
    if (customTokens && customTokens.length > 0) {
      setTokens(customTokens);
      return;
    }
    const _tokens = [{
      address: WETH.address,
      name: 'Ether',
      symbol: 'ETH',
      decimals: 18
    }, {
      address: WETH.address,
      name: 'Wrapped ETH',
      symbol: 'WETH',
      decimals: 18
    }];
    if (erc20Only) {
      _tokens.shift();
    }
    for (let address of SuppotedTokens) {
      _tokens.push(await getTokenInfo(address));
    }
    setTokens(_tokens);
  }, [erc20Only, customTokens]);

  useEffect(() => {
    getSupportedTokens();
  }, [getSupportedTokens])

  const filteredTokens = tokens.filter(t => 
    t && (
      (t.symbol && t.symbol.toLowerCase().includes(search.toLowerCase())) || 
      (t.name && t.name.toLowerCase().includes(search.toLowerCase()))
    )
  );

  return (
    <Dialog 
      open={open} 
      onClose={handleClose}
      PaperProps={{
        sx: {
          ...designTokens.glassmorphism,
          bgcolor: 'rgba(30, 35, 41, 0.95)',
          backgroundImage: 'none',
          maxWidth: '400px',
          width: '100%',
        }
      }}
    >
      <DialogTitle sx={{ p: 3, pb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: designTokens.colors.textPrimary }}>
          Select a Token
        </Typography>
        <IconButton onClick={handleClose} size="small" sx={{ color: designTokens.colors.textSecondary }}>
          <ClearOutlinedIcon />
        </IconButton>
      </DialogTitle>
      
      <Box sx={{ px: 3, mb: 2 }}>
        <ModernTextField 
          placeholder="Search name or paste address"
          value={search}
          onChange={e => setSearch(e.target.value)}
          autoFocus
        />
      </Box>

      <DialogContent sx={{ p: 0, pb: 2, minHeight: '300px' }}>
        <List sx={{ pt: 0 }}>
          {filteredTokens.map((item, index) => (
            <ListItem key={index} disablePadding>
              <ListItemButton 
                onClick={() => { handleClose(); selectToken(item); setSearch(''); }}
                sx={{ 
                  px: 3, py: 2,
                  transition: 'all 0.2s',
                  '&:hover': { 
                    bgcolor: 'rgba(255, 255, 255, 0.05)',
                  }
                }}
              >
                <Stack direction="row" spacing={2} alignItems="center">
                  <Box sx={{ 
                    width: 36, height: 36, 
                    borderRadius: '50%', 
                    bgcolor: 'rgba(255, 255, 255, 0.05)', 
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 800, color: designTokens.colors.primary,
                    border: `1px solid ${designTokens.colors.glassBorder}`
                  }}>
                    {item.symbol ? item.symbol[0] : '?'}
                  </Box>
                  <Box>
                    <Typography variant="body1" sx={{ fontWeight: 700, color: designTokens.colors.textPrimary }}>
                      {item.symbol}
                    </Typography>
                    <Typography variant="caption" sx={{ color: designTokens.colors.textSecondary }}>
                      {item.name}
                    </Typography>
                  </Box>
                </Stack>
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </DialogContent>
    </Dialog>
  );
}

export default TokenSelectModal;