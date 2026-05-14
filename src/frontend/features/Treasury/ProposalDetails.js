import React, { useState, useEffect } from 'react';
import { 
  Box, Typography, Button, CircularProgress, 
  Paper, Grid, Chip, Divider, Stack
} from '@mui/material';
import GlassCard from '../../components/DesignSystem/GlassCard';
import { tokens } from '../../styles/designTokens';
import { useWeb3React } from '@web3-react/core';
import { useParams, useNavigate } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import Safe from '@safe-global/protocol-kit';
import { ethers } from 'ethers';
import safeConfig from '../../contracts/safe-config.json';
import { toast } from 'react-toastify';

const ProposalDetails = () => {
  const { hash } = useParams();
  const { active, library, account } = useWeb3React();
  const navigate = useNavigate();
  const [proposal, setProposal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchProposalDetails();
  }, [hash]);

  const fetchProposalDetails = async () => {
    try {
      setLoading(true);
      const url = `https://safe-transaction-sepolia.safe.global/api/v1/multisig-transactions/${hash}/`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Proposal not found');
      const data = await res.json();
      setProposal(data);
    } catch (error) {
      console.error('Error fetching proposal:', error);
      toast.error("Failed to load proposal details");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    try {
      setActionLoading(true);
      let SafeModule = Safe;
      if (Safe.default) SafeModule = Safe.default;
      if (SafeModule.default) SafeModule = SafeModule.default;
      const protocolKit = await SafeModule.init({
        provider: window.ethereum,
        signer: account,
        safeAddress: safeConfig.safeAddress
      });

      const signature = await protocolKit.signHash(hash);
      
      const confirmUrl = `https://safe-transaction-sepolia.safe.global/api/v1/multisig-transactions/${hash}/confirmations/`;
      const response = await fetch(confirmUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signature: signature.data })
      });

      if (!response.ok) throw new Error(await response.text());
      
      toast.success("Proposal approved successfully!");
      fetchProposalDetails();
    } catch (error) {
      console.error('Approval error:', error);
      toast.error(`Approval failed: ${error.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleExecute = async () => {
    try {
      setActionLoading(true);
      
      const SafeApiKit = (await import('@safe-global/api-kit')).default;
      let SafeModule = Safe;
      if (Safe.default) SafeModule = Safe.default;
      if (SafeModule.default) SafeModule = SafeModule.default;

      const protocolKit = await SafeModule.init({
        provider: window.ethereum,
        signer: account,
        safeAddress: safeConfig.safeAddress
      });

      // Manual fetch to bypass SDK routing issues
      const txUrl = `https://safe-transaction-sepolia.safe.global/api/v1/multisig-transactions/${hash}/`;
      const txRes = await fetch(txUrl);
      if (!txRes.ok) throw new Error('Transaction not found on Safe Service');
      const safeTxData = await txRes.json();
      
      // Reconstruct the transaction object
      const safeTransaction = await protocolKit.createTransaction({
        transactions: [{
          to: safeTxData.to,
          value: safeTxData.value,
          data: safeTxData.data || '0x',
          operation: safeTxData.operation
        }],
        options: {
          nonce: safeTxData.nonce,
          safeTxGas: safeTxData.safeTxGas,
          baseGas: safeTxData.baseGas,
          gasPrice: safeTxData.gasPrice,
          gasToken: safeTxData.gasToken,
          refundReceiver: safeTxData.refundReceiver
        }
      });

      // Add all existing signatures from the service
      safeTxData.confirmations.forEach(conf => {
        safeTransaction.addSignature({
          signer: conf.owner,
          data: conf.signature,
          staticPart: () => conf.signature,
          dynamicPart: () => ''
        });
      });

      const response = await protocolKit.executeTransaction(safeTransaction);
      
      toast.info("Execution transaction sent...");
      if (response.transactionResponse) {
        await response.transactionResponse.wait();
      }
      
      toast.success("Proposal executed successfully!");
      navigate('/treasury');
    } catch (error) {
      console.error('Execution error:', error);
      toast.error(`Execution failed: ${error.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={10}>
        <CircularProgress sx={{ color: tokens.colors.primary }} />
      </Box>
    );
  }

  if (!proposal) return <Typography>Proposal not found</Typography>;

  const canExecute = proposal.confirmations.length >= proposal.confirmationsRequired && !proposal.isExecuted;
  const alreadySigned = proposal.confirmations.some(c => c.owner.toLowerCase() === account?.toLowerCase());

  return (
    <Box maxWidth="800px" mx="auto">
      <Button 
        startIcon={<ArrowBackIcon />} 
        onClick={() => navigate('/treasury')}
        sx={{ mb: 3, color: tokens.colors.textSecondary, textTransform: 'none' }}
      >
        Back to Treasury
      </Button>

      <GlassCard title="Proposal Details">
        <Box p={2}>
          <Grid container spacing={4}>
            <Grid item xs={12} md={8}>
              <Stack spacing={3}>
                <Box>
                  <Typography variant="caption" color="textSecondary" gutterBottom>PROPOSAL HASH</Typography>
                  <Typography variant="body1" sx={{ fontFamily: tokens.typography.fontFamilyMono, wordBreak: 'break-all' }}>
                    {proposal.safeTxHash}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="textSecondary" gutterBottom>ACTION</Typography>
                  <Typography variant="h6">
                    {Number(proposal.value) > 0 
                      ? `Transfer ${ethers.formatEther(proposal.value)} ETH` 
                      : 'Contract Interaction'}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    To: {proposal.to}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="textSecondary" gutterBottom>STATUS</Typography>
                  <Box mt={1}>
                    <Chip 
                      label={proposal.isExecuted ? 'Executed' : 'Pending'} 
                      color={proposal.isExecuted ? 'success' : 'warning'}
                      variant="outlined"
                    />
                  </Box>
                </Box>
              </Stack>
            </Grid>

            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 3, borderRadius: '16px', background: 'rgba(255,255,255,0.02)', border: tokens.glassmorphism.border }}>
                <Typography variant="subtitle2" mb={2} fontWeight={700}>Signatures</Typography>
                <Stack spacing={1.5}>
                  <Box display="flex" justifyContent="space-between">
                    <Typography variant="body2" color="textSecondary">Required</Typography>
                    <Typography variant="body2" fontWeight={600}>{proposal.confirmationsRequired}</Typography>
                  </Box>
                  <Box display="flex" justifyContent="space-between">
                    <Typography variant="body2" color="textSecondary">Received</Typography>
                    <Typography variant="body2" fontWeight={600}>{proposal.confirmations.length}</Typography>
                  </Box>
                  <Divider sx={{ my: 1 }} />
                  {proposal.confirmations.map((c, i) => (
                    <Box key={i} display="flex" alignItems="center" gap={1}>
                      <CheckCircleIcon sx={{ fontSize: 16, color: tokens.colors.success }} />
                      <Typography variant="caption" sx={{ fontFamily: tokens.typography.fontFamilyMono }}>
                        {c.owner.slice(0, 6)}...{c.owner.slice(-4)}
                      </Typography>
                    </Box>
                  ))}
                </Stack>

                <Box mt={4}>
                  {!proposal.isExecuted && (
                    <Stack spacing={2}>
                      <Button
                        fullWidth
                        variant="contained"
                        disabled={actionLoading || alreadySigned}
                        onClick={handleApprove}
                        startIcon={<CheckCircleIcon />}
                        sx={{ 
                          background: tokens.gradients.secondary,
                          borderRadius: '12px',
                          textTransform: 'none'
                        }}
                      >
                        {alreadySigned ? 'Already Signed' : 'Approve'}
                      </Button>
                      
                      {canExecute && (
                        <Button
                          fullWidth
                          variant="contained"
                          disabled={actionLoading}
                          onClick={handleExecute}
                          startIcon={<PlayArrowIcon />}
                          sx={{ 
                            background: tokens.gradients.primary,
                            borderRadius: '12px',
                            textTransform: 'none',
                            color: '#000',
                            fontWeight: 700
                          }}
                        >
                          Execute
                        </Button>
                      )}
                    </Stack>
                  )}
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Box>
      </GlassCard>
    </Box>
  );
};

export default ProposalDetails;
