import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, Zap, Shield, BarChart3, Network } from 'lucide-react';

const Hero = () => {
    return (
        <section className="relative pt-32 pb-20 px-8 overflow-hidden min-h-screen flex flex-col items-center justify-center">
            {/* Background Graph Animation Placeholder */}
            <div className="absolute inset-0 z-0">
                <svg className="absolute w-full h-full opacity-20" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <motion.path
                        d="M 10,10 L 90,90 M 10,90 L 90,10"
                        stroke="url(#grad1)"
                        strokeWidth="0.1"
                        fill="none"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 5, repeat: Infinity, repeatType: "reverse" }}
                    />
                    <defs>
                        <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" style={{ stopColor: '#3b82f6', stopOpacity: 1 }} />
                            <stop offset="100%" style={{ stopColor: '#818cf8', stopOpacity: 1 }} />
                        </linearGradient>
                    </defs>
                </svg>
            </div>

            {/* Decorative Orbs */}
            <div className="absolute top-1/4 -left-20 w-80 h-80 bg-blue-500/10 rounded-full blur-[120px]" />
            <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-indigo-500/10 rounded-full blur-[120px]" />

            <div className="relative z-10 max-w-5xl mx-auto text-center">
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5 }}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-brand-blue text-xs font-semibold mb-8 backdrop-blur-sm"
                >
                    <Zap className="w-3 h-3 fill-current" />
                    <span>New: AI-Powered Risk Scoring is here</span>
                </motion.div>

                <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.1 }}
                    className="text-5xl md:text-7xl font-extrabold tracking-tight text-white mb-6 leading-tight"
                >
                    Reconciliation Reimagined <br />
                    <span className="gradient-text">Through Knowledge Graphs</span>
                </motion.h1>

                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed"
                >
                    Automate GST reconciliation with GraphRecon’s intelligence engine.
                    Maximize Input Tax Credit, minimize risk, and ensure total compliance with contextual transaction mapping.
                </motion.p>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.3 }}
                    className="flex flex-col sm:flex-row items-center justify-center gap-4"
                >
                    <Link to="/app" className="btn-primary flex items-center justify-center gap-2 w-full sm:w-auto text-decoration-none">
                        Get Started Now
                        <ArrowRight className="w-4 h-4" />
                    </Link>
                    <button className="btn-secondary w-full sm:w-auto">
                        Book a Demo
                    </button>
                </motion.div>

                {/* Feature Pills */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 1, delay: 0.5 }}
                    className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-4 px-4"
                >
                    {[
                        { icon: Network, text: "Graph Matching" },
                        { icon: Shield, text: "Fraud Detection" },
                        { icon: Zap, text: "Zero Lag Sync" },
                        { icon: BarChart3, text: "Risk Analytics" }
                    ].map((item, idx) => (
                        <div key={idx} className="flex items-center gap-3 text-slate-400 text-sm justify-center md:justify-start">
                            <item.icon className="w-4 h-4 text-brand-blue" />
                            <span>{item.text}</span>
                        </div>
                    ))}
                </motion.div>
            </div>

            {/* Floating Dashboard Preview (Abstract) */}
            <motion.div
                initial={{ opacity: 0, y: 100 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
                className="w-full max-w-4xl mt-20 glass rounded-t-3xl border-b-0 p-4 pb-0 shadow-2xl relative"
            >
                <div className="bg-brand-dark/40 rounded-t-2xl h-[300px] border border-white/5 flex flex-col overflow-hidden">
                    <div className="h-10 border-b border-white/5 flex items-center px-4 gap-2">
                        <div className="w-2 h-2 rounded-full bg-red-500/40" />
                        <div className="w-2 h-2 rounded-full bg-yellow-500/40" />
                        <div className="w-2 h-2 rounded-full bg-green-500/40" />
                    </div>
                    <div className="flex-1 p-6 grid grid-cols-3 gap-6">
                        <div className="col-span-2 space-y-4">
                            <div className="h-32 bg-white/5 rounded-xl border border-white/5 animate-pulse" />
                            <div className="grid grid-cols-2 gap-4">
                                <div className="h-24 bg-white/5 rounded-xl border border-white/5" />
                                <div className="h-24 bg-white/5 rounded-xl border border-white/5" />
                            </div>
                        </div>
                        <div className="h-full bg-white/5 rounded-xl border border-white/5" />
                    </div>
                </div>
            </motion.div>
        </section>
    );
};

export default Hero;
