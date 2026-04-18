import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './styles/tokens.css';

import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import SkillDemand from './pages/SkillDemand';
import Recommendations from './pages/Recommendations';
import Resume from './pages/Resume';
import Analytics from './pages/Analytics';

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-layout">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/skills" element={<SkillDemand />} />
            <Route path="/recommendations" element={<Recommendations />} />
            <Route path="/resume" element={<Resume />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
