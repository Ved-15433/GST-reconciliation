import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Mail } from 'lucide-react';

const CTA = () => {
    return (
        <section id="enterprise" className="py-24 px-8 relative">
            <div className="max-w-5xl mx-auto">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 30 }}
                    whileInView={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    viewport={{ once: true, margin: "200px" }}
                    className="relative glass rounded-[2.5rem] p-12 md:p-20 overflow-hidden text-center isolate"
                >
                    {/* Decorative Gradients */}
                    <div className="absolute top-0 right-0 w-1/2 h-full bg-blue-600/10 -skew-x-12 transform-gpu -z-10 blur-3xl" />
                    <div className="absolute bottom-0 left-0 w-1/2 h-full bg-indigo-600/10 skew-x-12 transform-gpu -z-10 blur-3xl text-white" />

                    <h2 className="text-4xl md:text-6xl font-bold text-white mb-8 tracking-tight">
                        Ready to secure your <br />
                        <span className="gradient-text">GST Compliance?</span>
                    </h2>
                    <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto mb-12">
                        Join forward-thinking enterprises using GraphRecon to automate their financial intelligence.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
                        <button className="btn-primary w-full sm:w-auto px-10 py-4 text-lg flex items-center justify-center gap-2">
                            Start Free Trial
                            <ArrowRight className="w-5 h-5" />
                        </button>
                        <button className="btn-secondary w-full sm:w-auto px-10 py-4 text-lg flex items-center justify-center gap-2">
                            <Mail className="w-5 h-5" />
                            Contact Sales
                        </button>
                    </div>
                </motion.div>
            </div>
        </section>
    );
};

export default CTA;
