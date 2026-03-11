import React from 'react';
import { motion } from 'framer-motion';
import { Search, ShieldAlert, Cpu, Database, Activity, Share2 } from 'lucide-react';

const features = [
    {
        title: "Graph-Based Matching",
        description: "Multi-node relationship mapping to identify missing ITC that traditional spreadsheets overlook.",
        icon: Share2,
        color: "text-blue-400"
    },
    {
        title: "AI Risk Scoring",
        description: "Predictive compliance scoring for every supplier in your network using advanced ML models.",
        icon: Cpu,
        color: "text-purple-400"
    },
    {
        title: "Fraud Detection",
        description: "Detect circular trading and bill-only schemes using network-path analysis in real-time.",
        icon: ShieldAlert,
        color: "text-red-400"
    },
    {
        title: "Deep Ingestion",
        description: "Seamlessly connect with SAP, Tally, Zoho, and other major ERPs with a single click.",
        icon: Database,
        color: "text-green-400"
    },
    {
        title: "Semantic Analysis",
        description: "Identify non-obvious discrepancies in item descriptions and tax rates across invoices.",
        icon: Search,
        color: "text-orange-400"
    },
    {
        title: "Live Monitoring",
        description: "Real-time updates as soon as your suppliers file their GSTR-1, giving you instant ITC visibility.",
        icon: Activity,
        color: "text-cyan-400"
    }
];

const Features = () => {
    return (
        <section id="features" className="py-24 px-8 bg-brand-dark overflow-hidden">
            <div className="max-w-7xl mx-auto">
                <div className="text-center mb-16 px-4">
                    <h2 className="text-3xl md:text-5xl font-bold text-white mb-6 tracking-tight">
                        The Next Generation of <br />
                        <span className="gradient-text">GST Intelligence</span>
                    </h2>
                    <p className="text-slate-400 max-w-2xl mx-auto text-lg">
                        Stop relying on row-by-row matching. Switch to a contextual intelligence engine
                        built for the modern enterprise.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {features.map((feature, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, delay: idx * 0.05, ease: "easeOut" }}
                            viewport={{ once: true, margin: "200px" }}
                            className="glass-card flex flex-col items-start text-left"
                        >
                            <div className={`p-3 rounded-xl bg-white/5 mb-6 ${feature.color}`}>
                                <feature.icon className="w-6 h-6" />
                            </div>
                            <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
                            <p className="text-slate-400 text-sm leading-relaxed">{feature.description}</p>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Features;
