import React from 'react';
import { Routes, Route } from 'react-router-dom';
import TreasuryDashboard from './Treasury';
import CreateProposal from './CreateProposal';
import ProposalDetails from './ProposalDetails';

const TreasuryRouter = () => {
  return (
    <Routes>
      <Route path="/" element={<TreasuryDashboard />} />
      <Route path="/propose" element={<CreateProposal />} />
      <Route path="/proposal/:hash" element={<ProposalDetails />} />
    </Routes>
  );
};

export default TreasuryRouter;
