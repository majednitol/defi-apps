import React, { useState } from 'react';
import { 
  Box, Typography, TextField, Button, 
  MenuItem, Select, FormControl, InputLabel,
  Alert, CircularProgress
} from '@mui/material';
import GlassCard from '../../components/DesignSystem/GlassCard';
import { tokens } from '../../styles/designTokens';
import { useWeb3React } from '@web3-react/core';
import { useNavigate } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SendIcon from '@mui/icons-material/Send';
import Safe from '@safe-global/protocol-kit';
import { ethers } from 'ethers';
import safeConfig from '../../contracts/safe-config.json';
import { toast } from 'react-toastify';

const CreateProposal = () => {
  const { active, library, account } = useWeb3React();
  const navigate = useNavigate();
  const [type, setType] = useState('transfer');
  const [target, setTarget] = useState('');
  const [value, setValue] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!active) {
      toast.error("Please connect your wallet first");
      return;
    }

    try {
      setLoading(true);
      
      // Handle different module export patterns
      let SafeModule = Safe;
      if (Safe.default) SafeModule = Safe.default;
      if (SafeModule.default) SafeModule = SafeModule.default;
      
      const protocolKit = await SafeModule.init({
        provider: window.ethereum,
        signer: account,
        safeAddress: safeConfig.safeAddress
      });

      const safeTransactionData = {
        to: target,
        value: ethers.parseEther(value).toString(),
        data: '0x' // Default for simple transfer
      };

      const safeTransaction = await protocolKit.createTransaction({ transactions: [safeTransactionData] });
      const safeTxHash = await protocolKit.getTransactionHash(safeTransaction);
      const signature = await protocolKit.signHash(safeTxHash);

      // Submit to Safe Transaction Service with all required fields
      const proposeUrl = `https://safe-transaction-sepolia.safe.global/api/v1/safes/${safeConfig.safeAddress}/multisig-transactions/`;
      const response = await fetch(proposeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: safeTransaction.data.to,
          value: safeTransaction.data.value,
          data: safeTransaction.data.data,
          operation: safeTransaction.data.operation,
          safeTxGas: safeTransaction.data.safeTxGas,
          baseGas: safeTransaction.data.baseGas,
          gasPrice: safeTransaction.data.gasPrice,
          gasToken: safeTransaction.data.gasToken,
          refundReceiver: safeTransaction.data.refundReceiver,
          nonce: safeTransaction.data.nonce,
          safeTxHash: safeTxHash,
          contractTransactionHash: safeTxHash,
          sender: account,
          signature: signature.data
        })
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Transaction Service Error: ${errorData}`);
      }
      
      toast.success("Proposal created and signed successfully!");
      navigate('/treasury');
    } catch (error) {
      console.error('Error creating proposal:', error);
      toast.error(`Failed to create proposal: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box maxWidth="600px" mx="auto">
      <Button 
        startIcon={<ArrowBackIcon />} 
        onClick={() => navigate('/treasury')}
        sx={{ mb: 3, color: tokens.colors.textSecondary, textTransform: 'none' }}
      >
        Back to Dashboard
      </Button>

      <GlassCard>
        <Box p={4}>
          <Typography variant="h5" sx={{ 
            fontFamily: tokens.typography.fontFamilyHeading,
            fontWeight: 700,
            mb: 4
          }}>
            Create Governance Proposal
          </Typography>

          <form onSubmit={handleSubmit}>
            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel sx={{ color: tokens.colors.textSecondary }}>Proposal Type</InputLabel>
              <Select
                value={type}
                label="Proposal Type"
                onChange={(e) => setType(e.target.value)}
                sx={{ 
                  background: 'rgba(255,255,255,0.05)',
                  color: tokens.colors.textPrimary,
                  borderRadius: '12px'
                }}
              >
                <MenuItem value="transfer">Treasury Fund Transfer</MenuItem>
                <MenuItem value="parameter">Protocol Parameter Change</MenuItem>
                <MenuItem value="upgrade">Contract Upgrade</MenuItem>
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="Target Address"
              variant="outlined"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="0x..."
              sx={{ mb: 3, '& .MuiInputBase-root': { borderRadius: '12px' } }}
              InputLabelProps={{ sx: { color: tokens.colors.textSecondary } }}
            />

            <TextField
              fullWidth
              label="Value (ETH)"
              variant="outlined"
              type="number"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="0.0"
              sx={{ mb: 3, '& .MuiInputBase-root': { borderRadius: '12px' } }}
              InputLabelProps={{ sx: { color: tokens.colors.textSecondary } }}
            />

            <TextField
              fullWidth
              label="Description / Rationale"
              variant="outlined"
              multiline
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              sx={{ mb: 4, '& .MuiInputBase-root': { borderRadius: '12px' } }}
              InputLabelProps={{ sx: { color: tokens.colors.textSecondary } }}
            />

            <Button
              fullWidth
              type="submit"
              variant="contained"
              disabled={loading}
              endIcon={loading ? <CircularProgress size={20} /> : <SendIcon />}
              sx={{
                background: tokens.gradients.primary,
                borderRadius: '12px',
                py: 1.5,
                fontWeight: 700,
                textTransform: 'none',
                fontSize: '1.1rem'
              }}
            >
              {loading ? 'Processing...' : 'Submit Proposal'}
            </Button>
          </form>
        </Box>
      </GlassCard>
    </Box>
  );
};

export default CreateProposal;
