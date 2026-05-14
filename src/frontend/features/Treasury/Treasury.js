import React, { useState, useEffect } from 'react';
import { 
  Box, Typography, Grid, CircularProgress, 
  Table, TableBody, TableCell, TableContainer, 
  TableHead, TableRow, Paper, Button, Chip
} from '@mui/material';
import GlassCard from '../../components/DesignSystem/GlassCard';
import { tokens } from '../../styles/designTokens';
import { useWeb3React } from '@web3-react/core';
import { useNavigate } from 'react-router-dom';
import SecurityIcon from '@mui/icons-material/Security';
import HistoryIcon from '@mui/icons-material/History';
import AddIcon from '@mui/icons-material/Add';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import { ethers } from 'ethers';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

const TreasuryDashboard = () => {
  const { active, account } = useWeb3React();
  const navigate = useNavigate();
  const [safeInfo, setSafeInfo] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTreasuryData();
  }, []);

  const fetchTreasuryData = async () => {
    try {
      if (!safeInfo) setLoading(true);
      const [infoRes, proposalsRes] = await Promise.all([
        fetch(`${API_URL}/api/treasury/info`),
        fetch(`${API_URL}/api/treasury/proposals`)
      ]);
      
      if (!infoRes.ok || !proposalsRes.ok) return;

      const info = await infoRes.json();
      const props = await proposalsRes.json();
      
      if (info && !info.error) setSafeInfo(info);
      if (Array.isArray(props)) setProposals(props);
    } catch (error) {
      console.error('Error fetching treasury data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress sx={{ color: tokens.colors.primary }} />
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Typography variant="h4" sx={{ 
          fontFamily: tokens.typography.fontFamilyHeading,
          fontWeight: 700,
          color: tokens.colors.textPrimary,
          display: 'flex',
          alignItems: 'center',
          gap: 2
        }}>
          <SecurityIcon sx={{ fontSize: 40, color: tokens.colors.primary }} />
          Multisig Treasury Vault
        </Typography>
        <Button 
          variant="contained" 
          startIcon={<AddIcon />}
          onClick={() => navigate('/treasury/propose')}
          sx={{
            background: tokens.gradients.primary,
            borderRadius: '12px',
            px: 3,
            py: 1,
            textTransform: 'none',
            fontSize: '1rem',
            fontWeight: 600,
            '&:hover': {
              opacity: 0.9,
              boxShadow: tokens.shadows.glow
            }
          }}
        >
          New Proposal
        </Button>
      </Box>

      <Grid container spacing={3} mb={6}>
        <Grid item xs={12} md={4}>
          <GlassCard>
            <Box p={3}>
              <Box display="flex" alignItems="center" gap={1.5} mb={2}>
                <AccountBalanceWalletIcon sx={{ color: tokens.colors.primary }} />
                <Typography variant="subtitle1" color={tokens.colors.textSecondary}>
                  Treasury Balance
                </Typography>
              </Box>
              <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                {safeInfo && safeInfo.balance ? ethers.formatEther(safeInfo.balance) : '0'} ETH
              </Typography>
              <Typography variant="body2" color={tokens.colors.textSecondary} sx={{ wordBreak: 'break-all' }}>
                {safeInfo?.address}
              </Typography>
            </Box>
          </GlassCard>
        </Grid>

        <Grid item xs={12} md={4}>
          <GlassCard>
            <Box p={3}>
              <Box display="flex" alignItems="center" gap={1.5} mb={2}>
                <SecurityIcon sx={{ color: tokens.colors.accent }} />
                <Typography variant="subtitle1" color={tokens.colors.textSecondary}>
                  Governance
                </Typography>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                {safeInfo?.threshold || 0}-of-{safeInfo?.owners?.length || 0}
              </Typography>
              <Typography variant="body2" color={tokens.colors.textSecondary}>
                Threshold Signatures Required
              </Typography>
            </Box>
          </GlassCard>
        </Grid>

        <Grid item xs={12} md={4}>
          <GlassCard>
            <Box p={3}>
              <Box display="flex" alignItems="center" gap={1.5} mb={2}>
                <HistoryIcon sx={{ color: tokens.colors.secondary }} />
                <Typography variant="subtitle1" color={tokens.colors.textSecondary}>
                  Active Proposals
                </Typography>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                {proposals.filter(p => p && !p.isExecuted).length}
              </Typography>
              <Typography variant="body2" color={tokens.colors.textSecondary}>
                Pending Executions
              </Typography>
            </Box>
          </GlassCard>
        </Grid>
      </Grid>

      <Typography variant="h5" sx={{ 
        fontFamily: tokens.typography.fontFamilyHeading,
        fontWeight: 600,
        mb: 3,
        display: 'flex',
        alignItems: 'center',
        gap: 1.5
      }}>
        Recent Governance Actions
      </Typography>

      <TableContainer component={Paper} sx={{ 
        background: tokens.colors.glass,
        backdropFilter: 'blur(12px)',
        borderRadius: '24px',
        border: tokens.glassmorphism.border,
        boxShadow: tokens.shadows.glass,
        overflow: 'hidden'
      }}>
        <Table>
          <TableHead sx={{ background: 'rgba(255,255,255,0.05)' }}>
            <TableRow>
              <TableCell sx={{ color: tokens.colors.textSecondary, fontWeight: 600 }}>Proposal Hash</TableCell>
              <TableCell sx={{ color: tokens.colors.textSecondary, fontWeight: 600 }}>Action</TableCell>
              <TableCell sx={{ color: tokens.colors.textSecondary, fontWeight: 600 }}>Status</TableCell>
              <TableCell sx={{ color: tokens.colors.textSecondary, fontWeight: 600 }}>Signatures</TableCell>
              <TableCell sx={{ color: tokens.colors.textSecondary, fontWeight: 600 }} align="right">Manage</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {proposals.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                  <Typography color={tokens.colors.textSecondary}>
                    No proposals found in the treasury history.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              proposals.map((prop) => (
                <TableRow key={prop.hash} sx={{ '&:hover': { background: 'rgba(255,255,255,0.02)' } }}>
                  <TableCell sx={{ color: tokens.colors.textPrimary, fontFamily: tokens.typography.fontFamilyMono }}>
                    {prop.hash ? `${prop.hash.slice(0, 10)}...${prop.hash.slice(-8)}` : 'N/A'}
                  </TableCell>
                  <TableCell sx={{ color: tokens.colors.textPrimary }}>
                    {prop.value && Number(prop.value) > 0 ? `Transfer ${ethers.formatEther(prop.value)} ETH` : 'Contract Interaction'}
                  </TableCell>
                  <TableCell>
                    <Chip 
                      label={prop.isExecuted ? 'Executed' : 'Pending'} 
                      size="small"
                      sx={{ 
                        background: prop.isExecuted ? 'rgba(14, 203, 129, 0.1)' : 'rgba(240, 185, 11, 0.1)',
                        color: prop.isExecuted ? tokens.colors.success : tokens.colors.warning,
                        fontWeight: 600,
                        border: `1px solid ${prop.isExecuted ? tokens.colors.success : tokens.colors.warning}33`
                      }} 
                    />
                  </TableCell>
                  <TableCell sx={{ color: tokens.colors.textPrimary }}>
                    {prop.confirmations} / {prop.requiredConfirmations}
                  </TableCell>
                  <TableCell align="right">
                    <Button 
                      variant="outlined" 
                      size="small"
                      onClick={() => navigate(`/treasury/proposal/${prop.hash}`)}
                      sx={{ 
                        borderColor: tokens.colors.primary, 
                        color: tokens.colors.primary,
                        textTransform: 'none',
                        '&:hover': { borderColor: tokens.colors.accent, background: 'rgba(0, 242, 255, 0.05)' }
                      }}
                    >
                      View Details
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default TreasuryDashboard;
