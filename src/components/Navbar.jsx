import React from 'react';
import { motion } from 'framer-motion';
import { Network } from 'lucide-react';
import { Link } from 'react-router-dom';

const Navbar = () => {
    return (
        <motion.nav
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 glass bg-brand-dark/50 backdrop-blur-md"
        >
            <div className="flex items-center gap-2">
                <div className="w-10 h-10 bg-brand-blue rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                    <Network className="text-white w-6 h-6" />
                </div>
                <span className="text-xl font-bold tracking-tight text-white">Graph<span className="text-brand-blue">Recon</span></span>
            </div>

            <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-400">
                <Link to="/app" className="hover:text-white transition-colors text-slate-200">Compliance Audit</Link>
                <Link to="/graph" className="hover:text-white transition-colors">Deep Entity Graph</Link>
                <a href="#how-it-works" className="hover:text-white transition-colors">Methodology</a>
                <button className="btn-primary py-2 text-sm px-6">Live Portal</button>
            </div>

            <div className="md:hidden">
                {/* Mobile menu button could go here */}
                <button className="text-white">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7"></path></svg>
                </button>
            </div>
        </motion.nav>
    );
};

export default Navbar;
