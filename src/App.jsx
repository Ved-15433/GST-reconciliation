import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Features from './components/Features';
import HowItWorks from './components/HowItWorks';
import CTA from './components/CTA';
import Footer from './components/Footer';
import Dashboard from './pages/Dashboard';
import KnowledgeGraph from './pages/KnowledgeGraph';

const LandingPage = () => (
  <div className="min-h-screen bg-brand-dark overflow-x-hidden">
    <Navbar />
    <main>
      <Hero />
      <Features />
      <HowItWorks />
      <CTA />
    </main>
    <Footer />
  </div>
);

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/app" element={<Dashboard />} />
        <Route path="/graph" element={<KnowledgeGraph />} />
      </Routes>
    </Router>
  );
}

export default App;
