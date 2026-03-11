import React from 'react';
import { motion } from 'framer-motion';

const steps = [
    {
        number: "01",
        title: "Ingest Data",
        description: "Upload JSON, Excel, or connect directly to your ERP. We support all major GSTR formats."
    },
    {
        number: "02",
        title: "Generate Graph",
        description: "Our engine maps every transaction, supplier, and ITC claim into a unified knowledge graph."
    },
    {
        number: "03",
        title: "Analyze & Score",
        description: "AI models run billions of checks to identify gaps, risks, and fraud patterns automatically."
    },
    {
        number: "04",
        title: "Claim ITC",
        description: "Export clean datasets or push reconciled entries back to your ERP for effortless filing."
    }
];

const HowItWorks = () => {
    return (
        <section id="how-it-works" className="py-24 px-8 bg-[#0d0d0d] relative overflow-hidden">
            {/* Background Decorative Line */}
            <div className="absolute top-1/2 left-0 w-full h-px bg-gradient-to-r from-transparent via-blue-900/50 to-transparent hidden lg:block" />

            <div className="max-w-7xl mx-auto relative z-10">
                <div className="text-center mb-20 px-4">
                    <span className="text-brand-blue font-semibold text-sm tracking-widest uppercase mb-4 block">Process Workflow</span>
                    <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">From Data to Decision</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
                    {steps.map((step, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4, delay: idx * 0.1, ease: "easeOut" }}
                            viewport={{ once: true, margin: "200px" }}
                            className="relative"
                        >
                            <div className="text-6xl font-black text-white/5 absolute -top-10 -left-6 z-0 select-none">
                                {step.number}
                            </div>
                            <div className="relative z-10">
                                <div className="w-12 h-12 rounded-full bg-brand-blue/10 border border-brand-blue/30 flex items-center justify-center text-brand-blue font-bold mb-6">
                                    {step.number}
                                </div>
                                <h3 className="text-xl font-bold text-white mb-4">{step.title}</h3>
                                <p className="text-slate-400 text-sm leading-relaxed">
                                    {step.description}
                                </p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default HowItWorks;
