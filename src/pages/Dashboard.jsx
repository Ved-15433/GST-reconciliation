import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FileUp, Database, Play, AlertCircle, TrendingDown,
    Users, Layers, Search, Filter, ChevronRight,
    Info, CheckCircle2, XCircle, Share2, Network
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import ForceGraph2D from 'react-force-graph-2d';
import axios from 'axios';

const Dashboard = () => {
    const location = useLocation();
    const [selectedRow, setSelectedRow] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [summary, setSummary] = useState({
        total_invoices: 0,
        mismatches: 0,
        risk_score: 0,
        itc_at_risk: 0
    });
    const [mismatches, setMismatches] = useState([]);
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const [mappingData, setMappingData] = useState(null);
    const [userMapping, setUserMapping] = useState({});
    const [pendingFile, setPendingFile] = useState(null);
    const [filterType, setFilterType] = useState('ALL');
    const fileInputRef = useRef(null);

    // PERSISTENCE EFFECT: Load existing data on mount
    useEffect(() => {
        const loadExistingData = async () => {
            try {
                const response = await axios.get('http://127.0.0.1:8000/api/reconciliation-summary');
                if (response.data.status === 'success') {
                    const data = response.data;
                    setSummary({
                        total_invoices: data.summary.total_count,
                        mismatches: data.summary.mismatches,
                        risk_score: data.summary.global_risk_score,
                        itc_at_risk: data.summary.itc_at_risk
                    });
                    setMismatches(data.mismatches);
                }
            } catch (error) {
                console.warn("Could not retrieve existing session data", error);
            }
        };
        loadExistingData();
    }, []);

    const stats = [
        { label: 'Total Invoices', value: (summary.total_invoices || 0).toLocaleString(), icon: Database, color: 'text-blue-400' },
        { label: 'Mismatches', value: summary.mismatches || 0, icon: AlertCircle, color: 'text-red-400' },
        { label: 'Risk Score', value: `${summary.risk_score || 0}/100`, icon: TrendingDown, color: 'text-yellow-400' },
        { label: 'ITC at Risk', value: `₹${(summary.itc_at_risk || 0).toLocaleString()}`, icon: Users, color: 'text-purple-400' },
    ];

    const handleFileUpload = async (event) => {
        const selectedFile = event.target.files[0];
        if (!selectedFile) return;

        const formData = new FormData();
        formData.append('file', selectedFile);

        setIsProcessing(true);
        try {
            const response = await axios.post('http://127.0.0.1:8000/api/upload-invoice', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            const data = response.data;

            if (data.status === 'mapping_required') {
                setMappingData(data.mapping_info);
                setUserMapping(data.mapping_info.suggested_mapping || {});
                setPendingFile(selectedFile);
                setIsProcessing(false);
                return;
            }

            if (data.status === 'success') {
                setSummary({
                    total_invoices: data.summary.total_count,
                    mismatches: data.summary.mismatches,
                    risk_score: data.summary.global_risk_score,
                    itc_at_risk: data.summary.itc_at_risk
                });
                setMismatches(data.mismatches);
                if (data.graph_visualization) setGraphData(data.graph_visualization);
            }
            setIsProcessing(false);
        } catch (error) {
            console.error("Upload failed", error);
            setIsProcessing(false);
            const errorDetail = error.response?.data?.detail || "Ensure backend is running and file format is valid.";
            alert(`Upload failed: ${errorDetail}`);
        }
    };

    const submitManualMapping = async () => {
        if (!pendingFile) return;

        const formData = new FormData();
        formData.append('file', pendingFile);
        formData.append('manual_mapping', JSON.stringify(userMapping));

        setIsProcessing(true);
        try {
            const response = await axios.post('http://127.0.0.1:8000/api/upload-invoice', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            const data = response.data;
            if (data.status === 'success') {
                setSummary({
                    total_invoices: data.summary.total_count,
                    mismatches: data.summary.mismatches,
                    risk_score: data.summary.global_risk_score,
                    itc_at_risk: data.summary.itc_at_risk
                });
                setMismatches(data.mismatches);
                if (data.graph_visualization) setGraphData(data.graph_visualization);
                setMappingData(null);
            }
            setIsProcessing(false);
        } catch (error) {
            alert("Mapping submission failed.");
            setIsProcessing(false);
        }
    };

    const handleRunRecon = () => {
        setIsProcessing(true);
        setTimeout(() => {
            setIsProcessing(false);
        }, 2000);
    };

    return (
        <div className="flex h-screen bg-brand-dark text-slate-200 overflow-hidden">
            {/* Sidebar */}
            <aside className="w-72 border-r border-white/5 bg-[#0d0d0d] flex flex-col p-6">
                <div className="flex items-center gap-2 mb-10">
                    <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                        <div className="w-8 h-8 bg-brand-blue rounded-lg flex items-center justify-center">
                            <Share2 className="text-white w-5 h-5" />
                        </div>
                        <span className="text-xl font-bold tracking-tight text-white">Graph<span className="text-brand-blue">Recon</span></span>
                    </Link>
                </div>

                <nav className="flex-1 space-y-6">
                    <div>
                        <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-4">Data Actions</p>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileUpload}
                            style={{ display: 'none' }}
                            accept=".csv"
                        />
                        <button
                            onClick={() => fileInputRef.current.click()}
                            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-sm border border-white/5 mb-3"
                        >
                            <FileUp className="w-4 h-4 text-brand-blue" />
                            Upload GST (CSV)
                        </button>
                        <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-sm border border-white/5 mb-3">
                            <Layers className="w-4 h-4 text-purple-400" />
                            Load Sample Dataset
                        </button>
                        <Link to="/graph" className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-sm border border-white/5">
                            <Network className="w-4 h-4 text-emerald-400" />
                            GST Knowledge Graph
                        </Link>
                    </div>

                    <div className="pt-6 border-t border-white/5">
                        <button
                            onClick={handleRunRecon}
                            disabled={isProcessing}
                            className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 py-4"
                        >
                            {isProcessing ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : <Play className="w-4 h-4" />}
                            Run Reconciliation
                        </button>
                    </div>
                </nav>

                <div className="mt-auto p-4 rounded-xl bg-blue-500/5 border border-blue-500/10">
                    <div className="flex items-center gap-2 text-blue-400 mb-2">
                        <Info className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase tracking-tight">AI Note</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                        GraphRecon is currently scanning for <b>circular trading</b> patterns in your GSTR-2A data.
                    </p>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto relative cyber-grid">
                <header className="h-20 border-b border-white/5 flex items-center justify-between px-8 bg-brand-dark/50 backdrop-blur-xl sticky top-0 z-10">
                    <div>
                        <h2 className="text-xl font-bold text-white tracking-tight">Intelligence Dashboard</h2>
                        <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Active Reconciliation Period: MAR 2024</p>
                    </div>
                    <div className="flex items-center gap-6">
                        <div className="flex -space-x-2">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="w-8 h-8 rounded-full border-2 border-brand-dark bg-brand-gray flex items-center justify-center text-[10px] font-bold text-slate-400">
                                    {String.fromCharCode(64 + i)}
                                </div>
                            ))}
                        </div>
                        <div className="h-8 w-px bg-white/5" />
                        <button className="p-2.5 hover:bg-white/5 rounded-xl transition-all relative group">
                            <div className="w-2 h-2 bg-red-500 rounded-full absolute top-2 right-2 border-2 border-brand-dark animate-pulse" />
                            <Search className="w-5 h-5 text-slate-400 group-hover:text-white transition-colors" />
                        </button>
                    </div>
                </header>

                <div className="p-8 space-y-8 max-w-7xl mx-auto">

                    {/* Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {stats.map((stat, i) => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, y: 15 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.1, ease: "easeOut" }}
                                className={`glass-card group !py-5 ${stat.label === 'Mismatches' ? 'glow-card-red' : stat.label === 'Risk Score' ? 'glow-card-blue' : ''}`}
                            >
                                <div className="flex items-center justify-between mb-4">
                                    <div className={`p-2 rounded-lg bg-white/5 border border-white/5 group-hover:scale-110 transition-transform duration-300`}>
                                        <stat.icon className={`w-5 h-5 ${stat.color}`} />
                                    </div>
                                    <TrendingDown className="w-4 h-4 text-green-500/30" />
                                </div>
                                <div>
                                    <span className="text-slate-500 text-[11px] font-bold uppercase tracking-wider block mb-1">{stat.label}</span>
                                    <div className="text-3xl font-bold text-white tracking-tighter">{stat.value}</div>
                                </div>
                            </motion.div>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Table Area */}
                        <div className="lg:col-span-2 space-y-6">
                            <div className="glass-card !p-0 overflow-hidden border-white/5">
                                <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/[0.01]">
                                    <div>
                                        <h3 className="font-bold text-white">Reconciliation Audit Trail</h3>
                                        <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Invoices detected with mismatch flags</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <div className="bg-white/5 rounded-lg flex p-1 border border-white/5">
                                            <button
                                                onClick={() => setFilterType('ALL')}
                                                className={`px-3.5 py-1.5 rounded-md text-[11px] font-bold uppercase transition-all ${filterType === 'ALL' ? 'bg-brand-blue text-white shadow-lg shadow-blue-500/20' : 'text-slate-500 hover:text-white'}`}
                                            >
                                                All
                                            </button>
                                            <button
                                                onClick={() => setFilterType('FLAGGED')}
                                                className={`px-3.5 py-1.5 rounded-md text-[11px] font-bold uppercase transition-all ${filterType === 'FLAGGED' ? 'bg-brand-blue text-white shadow-lg shadow-blue-500/20' : 'text-slate-500 hover:text-white'}`}
                                            >
                                                Flagged
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead>
                                            <tr className="bg-white/[0.02] text-slate-500 text-[10px] uppercase font-bold tracking-widest">
                                                <th className="px-6 py-4">Supplier / Vendor</th>
                                                <th className="px-6 py-4">Reference</th>
                                                <th className="px-6 py-4">Amount</th>
                                                <th className="px-6 py-4">Verdict</th>
                                                <th className="px-6 py-4"></th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5">
                                            {mismatches.filter(row => filterType === 'ALL' || row.status !== 'Clean').length > 0 ? mismatches.filter(row => filterType === 'ALL' || row.status !== 'Clean').map((row, idx) => (
                                                <motion.tr
                                                    key={idx}
                                                    initial={{ opacity: 0, x: -10 }}
                                                    animate={{ opacity: 1, x: 0 }}
                                                    transition={{ delay: idx * 0.03 }}
                                                    onClick={() => setSelectedRow(row)}
                                                    className={`hover:bg-white/[0.04] transition-all cursor-pointer group ${selectedRow?.invoice_no === row.invoice_no ? 'table-row-active' : ''}`}
                                                >
                                                    <td className="px-6 py-4 font-medium text-white">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-[10px] font-bold text-blue-400 border border-blue-500/20">
                                                                {(row.supplier || 'NA').substring(0, 2)}
                                                            </div>
                                                            {row.supplier}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 text-slate-400 font-mono text-[11px]">{row.invoice_no}</td>
                                                    <td className="px-6 py-4 text-slate-200 font-bold">₹{row.amount.toLocaleString()}</td>
                                                    <td className="px-6 py-4">
                                                        <span className={`status-tag ${row.status === 'Clean' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                                                            {row.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        <ChevronRight className={`w-4 h-4 text-slate-600 transition-all ${selectedRow?.invoice_no === row.invoice_no ? 'translate-x-1 text-brand-blue' : 'group-hover:translate-x-1'}`} />
                                                    </td>
                                                </motion.tr>
                                            )) : (
                                                <tr>
                                                    <td colSpan="5" className="px-6 py-12 text-center text-slate-500 text-xs italic opacity-50">
                                                        No transaction data imported. Awaiting CSV ingestion.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        {/* AI Explanation / Discovery Panel */}
                        <div className="space-y-6 sticky top-28 h-fit min-h-[600px]">
                            <AnimatePresence>
                                {selectedRow ? (
                                    <motion.div
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        className="glass-card flex flex-col glow-card-blue !border-brand-blue/20 w-full overflow-hidden"
                                    >
                                        <div className="flex items-center gap-4 mb-8">
                                            <div className="w-12 h-12 rounded-2xl bg-brand-blue/10 flex items-center justify-center border border-brand-blue/20 shadow-inner">
                                                <Search className="w-6 h-6 text-brand-blue" />
                                            </div>
                                            <div>
                                                <h4 className="text-white font-bold tracking-tight">Audit Intelligence</h4>
                                                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Forensic Node Analysis</p>
                                            </div>
                                        </div>

                                        <div className="space-y-8">
                                            {/* Keyed Content Switcher - Only animates text/status */}
                                            <AnimatePresence mode="wait">
                                                <motion.div
                                                    key={selectedRow.invoice_no}
                                                    initial={{ opacity: 0, x: 10 }}
                                                    animate={{ opacity: 1, x: 0 }}
                                                    exit={{ opacity: 0, x: -10 }}
                                                    transition={{ duration: 0.2 }}
                                                >
                                                    <div className={`mb-8 p-6 rounded-3xl border relative overflow-hidden group ${(selectedRow.status || '').toLowerCase() === 'clean' ? 'bg-green-500/5 border-green-500/10' : 'bg-red-500/5 border-red-500/10'}`}>
                                                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                                                            {(selectedRow.status || '').toLowerCase() === 'clean' ? <CheckCircle2 className="w-12 h-12" /> : <AlertCircle className="w-12 h-12" />}
                                                        </div>
                                                        <div className="flex items-center gap-2 mb-3">
                                                            <div className={`w-2 h-2 rounded-full ${(selectedRow.status || '').toLowerCase() === 'clean' ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`} />
                                                            <span className={`text-[10px] uppercase tracking-widest font-bold ${(selectedRow.status || '').toLowerCase() === 'clean' ? 'text-green-500' : 'text-red-500'}`}>
                                                                {(selectedRow.status || '').toLowerCase() === 'clean' ? 'Validation Passed' : 'Risk Detected'}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-slate-400 leading-relaxed font-medium min-h-[40px]">
                                                            {selectedRow.ai_analysis || ((selectedRow.status || '').toLowerCase() === 'clean'
                                                                ? "Engine verified 100% GSTR-1 & 2B compliance for this transaction reference."
                                                                : "Record mismatch detected. Verify vendor filing status immediately.")}
                                                        </p>
                                                    </div>
                                                </motion.div>
                                            </AnimatePresence>

                                            <div>
                                                <div className="flex items-center justify-between mb-4 px-1">
                                                    <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Relationship Map</p>
                                                    <div className="flex gap-1">
                                                        <div className="w-1.5 h-1.5 rounded-full bg-brand-blue animate-pulse" />
                                                        <div className="w-1.5 h-1.5 rounded-full bg-brand-blue/30" />
                                                    </div>
                                                </div>
                                                <div className="h-64 bg-black/40 rounded-3xl border border-white/5 overflow-hidden shadow-inner relative group/graph">
                                                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.05)_0%,transparent_100%)]" />
                                                    <ForceGraph2D
                                                        graphData={graphData}
                                                        nodeRelSize={10}
                                                        linkDirectionalParticles={4}
                                                        linkDirectionalParticleSpeed={0.005}
                                                        linkColor={() => '#444'}
                                                        linkWidth={2}
                                                        width={360}
                                                        height={256}
                                                        enableNodeDrag={true}
                                                        enableZoomInteraction={true}
                                                        onEngineStop={(fg) => {
                                                            if (fg) fg.zoomToFit(200, 30);
                                                        }}
                                                        nodeCanvasObject={(node, ctx, globalScale) => {
                                                            const label = node.label;
                                                            const fontSize = 11 / globalScale;
                                                            ctx.font = `600 ${fontSize}px Outfit, sans-serif`;
                                                            ctx.textAlign = 'center';
                                                            ctx.textBaseline = 'middle';

                                                            // Main Circle
                                                            ctx.fillStyle = node.color;
                                                            ctx.beginPath();
                                                            ctx.arc(node.x, node.y, 4, 0, 2 * Math.PI, false);
                                                            ctx.fill();

                                                            // Sublte Outer Ring
                                                            ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
                                                            ctx.lineWidth = 1 / globalScale;
                                                            ctx.beginPath();
                                                            ctx.arc(node.x, node.y, 5, 0, 2 * Math.PI, false);
                                                            ctx.stroke();

                                                            ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
                                                            ctx.shadowBlur = 4 / globalScale;
                                                            ctx.fillStyle = 'rgba(255, 255, 255, 1)';
                                                            ctx.fillText(label, node.x, node.y + 11);
                                                            ctx.shadowBlur = 0;
                                                        }}
                                                        backgroundColor="transparent"
                                                    />
                                                </div>
                                                <p className="text-[10px] text-slate-600 mt-2 italic text-center">Interactive Graph • Auto-Generated Relationship Map</p>
                                            </div>

                                            <div className="flex gap-3 mt-auto">
                                                <button className="flex-1 btn-primary text-xs py-3 flex items-center justify-center gap-2">
                                                    <CheckCircle2 className="w-3 h-3" />
                                                    Approve ITC
                                                </button>
                                                <button className="flex-1 btn-secondary text-xs py-3 flex items-center justify-center gap-2 border-red-500/20 text-red-400">
                                                    <XCircle className="w-3 h-3" />
                                                    Reject claim
                                                </button>
                                            </div>
                                        </div>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        className="glass-card border-dashed border-white/10 flex flex-col items-center justify-center py-20 text-center opacity-50 h-[600px]"
                                    >
                                        <Search className="w-10 h-10 text-slate-600 mb-4" />
                                        <p className="text-sm text-slate-500 max-w-[200px]">Select a row to see AI-generated relationship audit</p>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </main>
            {/* Intelligent Column Mapping Modal */}
            <AnimatePresence>
                {mappingData && (
                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-6"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
                            className="glass-card w-full max-w-2xl p-8 border-brand-blue/30 shadow-2xl shadow-brand-blue/10"
                        >
                            <div className="flex items-center gap-4 mb-6">
                                <div className="w-12 h-12 bg-brand-blue/20 rounded-2xl flex items-center justify-center border border-brand-blue/30">
                                    <Layers className="text-brand-blue w-6 h-6" />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-bold text-white tracking-tight">Intelligent Schema Mapping</h2>
                                    <p className="text-sm text-slate-400">Map your CSV columns to GraphRecon internal fields</p>
                                </div>
                            </div>

                            <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-4 custom-scrollbar mb-8">
                                {['invoice_no', 'supplier_gstin', 'purchaser_gstin', 'taxable_value'].map(field => (
                                    <div key={field} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10 group hover:border-brand-blue/30 transition-all">
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-widest text-brand-blue mb-1">{field.replace('_', ' ')}</p>
                                            <p className="text-[10px] text-slate-500">Required field for reconciliation engine</p>
                                        </div>
                                        <select
                                            className="bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:border-brand-blue/50 outline-none w-1/2"
                                            value={userMapping[field] || ''}
                                            onChange={(e) => setUserMapping({ ...userMapping, [field]: e.target.value })}
                                        >
                                            <option value="">Select column...</option>
                                            {mappingData.headers.map(h => (
                                                <option key={h} value={h}>{h}</option>
                                            ))}
                                        </select>
                                    </div>
                                ))}
                            </div>

                            <div className="flex gap-4">
                                <button
                                    onClick={() => setMappingData(null)}
                                    className="flex-1 px-6 py-4 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-bold transition-all border border-white/5"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={submitManualMapping}
                                    className="flex-1 px-6 py-4 rounded-2xl bg-brand-blue hover:bg-brand-blue/80 text-white font-bold transition-all shadow-lg shadow-brand-blue/20"
                                >
                                    Process Dashboard
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Dashboard;
