import React, { useState, useEffect, useCallback, useRef } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import * as d3 from 'd3';
import {
    Search,
    Filter,
    Info,
    Circle,
    Database,
    Network,
    ChevronLeft,
    Zap,
    Download,
    RefreshCw,
    X,
    FileText,
    User,
    ArrowLeftRight
} from 'lucide-react';
import Navbar from '../components/Navbar';

const KnowledgeGraph = () => {
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const [selectedNode, setSelectedNode] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('ALL');
    const fgRef = useRef();
    const containerRef = useRef();
    const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });

    useEffect(() => {
        const updateDimensions = () => {
            if (containerRef.current) {
                setDimensions({
                    width: containerRef.current.offsetWidth,
                    height: containerRef.current.offsetHeight
                });
            }
        };

        const timer = setTimeout(updateDimensions, 100);
        window.addEventListener('resize', updateDimensions);
        fetchGraphData();

        return () => {
            window.removeEventListener('resize', updateDimensions);
            clearTimeout(timer);
        };
    }, []);

    const fetchGraphData = async () => {
        setIsLoading(true);
        try {
            const response = await axios.get('http://localhost:8000/api/knowledge-graph?limit=500');
            // Basic data normalization
            const data = response.data || { nodes: [], links: [] };
            setGraphData(data);
        } catch (error) {
            console.error("Error fetching KG:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const getNodeColor = (type) => {
        switch (type) {
            case 'Taxpayer': return '#3b82f6';
            case 'Invoice': return '#f59e0b';
            case 'Transaction': return '#10b981';
            default: return '#94a3b8';
        }
    };

    const isHighlighted = (node) => {
        if (!node) return false;
        const nodeLabel = String(node.label || node.id || '').toLowerCase();
        const nodeId = String(node.id || '').toLowerCase();
        const sTerm = searchTerm.toLowerCase();

        if (filterType === 'ALL' && !searchTerm) return true;
        if (filterType !== 'ALL' && node.type !== filterType) return false;
        if (searchTerm && !nodeLabel.includes(sTerm) && !nodeId.includes(sTerm)) return false;
        return true;
    };

    const handleNodeClick = useCallback((node) => {
        if (!node || !fgRef.current) return;
        setSelectedNode(node);
        fgRef.current.centerAt(node.x, node.y, 800);
        fgRef.current.zoom(3.5, 800);
    }, []);

    const jumpToCluster = (index) => {
        if (graphData.nodes.length === 0) return;
        // Simple heuristic: top vs bottom clusters based on Y position
        const sortedNodes = [...graphData.nodes].sort((a, b) => (a.y || 0) - (b.y || 0));
        const node = index === 0 ? sortedNodes[0] : sortedNodes[sortedNodes.length - 1];

        if (fgRef.current && node) {
            fgRef.current.centerAt(node.x, node.y, 800);
            fgRef.current.zoom(2.2, 800);
        }
    };

    return (
        <div className="min-h-screen bg-brand-dark text-slate-300 font-sans selection:bg-brand-blue/30 overflow-hidden flex flex-col">
            <Navbar />

            <div className="flex-1 flex pt-20 relative overflow-hidden">
                {/* Control Panel (Left Sidebar) */}
                <div className="w-80 border-r border-white/5 bg-brand-dark/50 backdrop-blur-xl p-6 flex flex-col gap-6 z-10 shrink-0">
                    <div>
                        <h2 className="text-white font-bold text-lg mb-1 flex items-center gap-2">
                            <Database className="w-5 h-5 text-brand-blue" />
                            Forensic Engine
                        </h2>
                        <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Inter-Corporate GST Network</p>
                    </div>

                    {/* Search & Filter */}
                    <div className="space-y-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                            <input
                                type="text"
                                placeholder="Search GSTIN / Entity..."
                                className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-xs focus:border-brand-blue/50 outline-none transition-all"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>

                        <div className="flex flex-col gap-2">
                            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold px-1">Highlight Mode</span>
                            <div className="grid grid-cols-2 gap-2">
                                {['ALL', 'Taxpayer', 'Invoice', 'Transaction'].map(type => (
                                    <button
                                        key={type}
                                        onClick={() => setFilterType(type)}
                                        className={`py-2 px-3 rounded-lg text-[10px] font-bold uppercase transition-all border ${filterType === type ? 'bg-brand-blue/10 border-brand-blue text-brand-blue' : 'bg-white/5 border-white/5 text-slate-500 hover:text-slate-300'}`}
                                    >
                                        {type}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                        <div className="p-4 rounded-2xl bg-brand-blue/5 border border-brand-blue/10 mb-4">
                            <div className="flex items-center gap-2 mb-2">
                                <Zap className="w-3 h-3 text-brand-blue" />
                                <span className="text-[10px] text-brand-blue font-bold uppercase tracking-widest">Network Stats</span>
                            </div>
                            <div className="space-y-2">
                                <div className="flex justify-between items-center text-xs">
                                    <span className="text-slate-500">Entities</span>
                                    <span className="text-white font-mono">{graphData.nodes.length}</span>
                                </div>
                                <div className="flex justify-between items-center text-xs">
                                    <span className="text-slate-500">Active Links</span>
                                    <span className="text-white font-mono">{graphData.links.length}</span>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold px-1">Investigative Jumps</span>
                            <div className="flex flex-col gap-2">
                                <button
                                    onClick={() => jumpToCluster(0)}
                                    className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 hover:border-brand-blue/30 hover:bg-brand-blue/5 transition-all group"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
                                            <Network className="w-4 h-4" />
                                        </div>
                                        <div className="text-left">
                                            <p className="text-xs font-bold text-white leading-none">Cluster Alpha</p>
                                            <p className="text-[9px] text-slate-500 mt-1 uppercase tracking-tighter">North Hub Network</p>
                                        </div>
                                    </div>
                                    <ChevronLeft className="w-4 h-4 text-slate-600 rotate-180" />
                                </button>

                                <button
                                    onClick={() => jumpToCluster(1)}
                                    className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5 hover:border-brand-blue/30 hover:bg-brand-blue/5 transition-all group"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
                                            <Network className="w-4 h-4" />
                                        </div>
                                        <div className="text-left">
                                            <p className="text-xs font-bold text-white leading-none">Cluster Beta</p>
                                            <p className="text-[9px] text-slate-500 mt-1 uppercase tracking-tighter">Supply Chain Pivot</p>
                                        </div>
                                    </div>
                                    <ChevronLeft className="w-4 h-4 text-slate-600 rotate-180" />
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-white/5">
                        <button
                            onClick={fetchGraphData}
                            className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold transition-all ${isLoading ? 'opacity-50 pointer-events-none' : ''}`}
                        >
                            <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
                            Sync Data
                        </button>
                    </div>
                </div>

                {/* Main Graph Area */}
                <div ref={containerRef} className="flex-1 bg-[#050507] relative overflow-hidden h-full">
                    {graphData.nodes.length > 0 && dimensions.width > 0 ? (
                        <ForceGraph2D
                            ref={fgRef}
                            width={dimensions.width}
                            height={dimensions.height}
                            graphData={graphData}
                            nodeLabel={n => `${n.type}: ${n.label}`}
                            nodeColor={n => isHighlighted(n) ? getNodeColor(n.type) : 'rgba(50,50,50,0.1)'}
                            nodeRelSize={2}
                            linkDirectionalParticles={0}
                            onNodeClick={handleNodeClick}
                            backgroundColor="#050507"
                            linkColor={l => {
                                const targetId = l.target?.id ?? l.target;
                                const targetNode = graphData.nodes.find(n => n.id === targetId);
                                if (!targetNode) return 'rgba(255, 255, 255, 0.01)';

                                const props = targetNode.properties || {};
                                const isHighRisk = props.risk_level === 'High' || props.status === 'High Risk' || props.status === 'Mismatch' || (props.risk_score && props.risk_score > 70);
                                const isSafe = props.risk_level === 'Low' || props.status === 'Clean';

                                const highlighted = isHighlighted(targetNode);

                                if (isHighRisk) {
                                    return highlighted ? 'rgba(255, 0, 51, 0.8)' : 'rgba(255, 0, 51, 0.15)';
                                }
                                if (isSafe || targetNode.type === 'Transaction') {
                                    return highlighted ? 'rgba(57, 255, 20, 0.8)' : 'rgba(57, 255, 20, 0.15)';
                                }

                                return `rgba(255, 255, 255, ${highlighted ? 0.12 : 0.01})`;
                            }}
                            onEngineStop={fg => {
                                if (fg && !selectedNode) fg.zoomToFit(800, 100);
                            }}
                            nodeCanvasObject={(node, ctx, globalScale) => {
                                if (!node) return;
                                const isTaxpayer = node.type === 'Taxpayer';
                                const highlighted = isHighlighted(node);

                                const radius = (isTaxpayer ? 5 : 3.5) * (highlighted ? 1.2 : 1);
                                const rawLabel = String(node.label || node.id || 'Unknown');
                                const label = rawLabel.length > 22 ? rawLabel.substring(0, 19) + '...' : rawLabel;
                                const opacity = highlighted ? 1 : 0.04;

                                const fontSize = (isTaxpayer ? 11 : 9.5) / globalScale;
                                ctx.font = `${isTaxpayer ? '700' : '400'} ${fontSize}px Outfit, sans-serif`;

                                if (highlighted) {
                                    ctx.shadowColor = getNodeColor(node.type);
                                    ctx.shadowBlur = (isTaxpayer ? 25 : 15) / globalScale;
                                    ctx.strokeStyle = getNodeColor(node.type) + '33';
                                    ctx.lineWidth = 2 / globalScale;
                                    ctx.beginPath();
                                    ctx.arc(node.x, node.y, radius + 2 / globalScale, 0, 2 * Math.PI, false);
                                    ctx.stroke();
                                }

                                ctx.fillStyle = getNodeColor(node.type);
                                ctx.globalAlpha = opacity;
                                ctx.beginPath();
                                ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI, false);
                                ctx.fill();
                                ctx.globalAlpha = 1.0;
                                ctx.shadowBlur = 0;

                                if (highlighted || globalScale > 2.5) {
                                    ctx.textAlign = 'center';
                                    ctx.textBaseline = 'middle';
                                    ctx.fillStyle = highlighted ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.1)';
                                    ctx.fillText(label, node.x, node.y + (radius + 7 / globalScale));
                                }
                            }}
                        />
                    ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="text-center">
                                <Network className="w-12 h-12 text-slate-800 mx-auto mb-4 animate-pulse" />
                                <p className="text-slate-600 font-bold uppercase tracking-widest text-[10px]">Graphing Entities...</p>
                            </div>
                        </div>
                    )}

                    {isLoading && (
                        <div className="absolute top-6 right-6 flex items-center gap-3 px-4 py-2 bg-brand-blue/10 border border-brand-blue/20 rounded-full backdrop-blur-md">
                            <RefreshCw className="w-3 h-3 text-brand-blue animate-spin" />
                            <span className="text-[10px] text-brand-blue font-bold uppercase tracking-widest">Syncing Nodes...</span>
                        </div>
                    )}
                </div>

                {/* Insight Panel (Right Sidebar) */}
                <AnimatePresence>
                    {selectedNode && (
                        <motion.div
                            initial={{ x: 400 }}
                            animate={{ x: 0 }}
                            exit={{ x: 400 }}
                            className="w-96 border-l border-white/5 bg-brand-dark/80 backdrop-blur-2xl p-8 sticky top-0 h-screen z-20 flex flex-col"
                        >
                            <button
                                onClick={() => setSelectedNode(null)}
                                className="absolute top-6 right-6 p-2 rounded-full hover:bg-white/5 transition-colors"
                            >
                                <X className="w-5 h-5 text-slate-500" />
                            </button>

                            <div className="mb-10 pt-4">
                                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest mb-4`}
                                    style={{ backgroundColor: getNodeColor(selectedNode.type) + '20', color: getNodeColor(selectedNode.type) }}>
                                    <Circle className="w-2 h-2 fill-current" />
                                    {selectedNode.type}
                                </div>
                                <h3 className="text-2xl font-bold text-white leading-tight break-all">{selectedNode.label || selectedNode.id}</h3>
                                <p className="text-sm text-slate-500 mt-2 font-mono text-[10px]">ID: {selectedNode.id}</p>
                            </div>

                            <div className="flex-1 overflow-y-auto space-y-8 custom-scrollbar pr-2">
                                <section>
                                    <h4 className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-4 flex items-center gap-2 border-b border-white/5 pb-2">
                                        <Info className="w-3 h-3" />
                                        Entity Metadata
                                    </h4>
                                    <div className="space-y-4">
                                        {Object.entries(selectedNode.properties || {}).map(([key, val]) => (
                                            <div key={key} className="group p-3 rounded-xl hover:bg-white/5 transition-all">
                                                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-tight mb-1">{key.replace('_', ' ')}</p>
                                                <p className="text-sm text-white font-medium break-all">{String(val)}</p>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            </div>

                            <div className="pt-8 border-t border-white/5 flex gap-3">
                                <button className="flex-1 py-3.5 bg-brand-blue text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/20 hover:scale-[1.02] active:scale-95 transition-all">
                                    Deep Forensic Audit
                                </button>
                                <button className="p-3.5 bg-white/5 hover:bg-white/10 rounded-xl transition-all">
                                    <Download className="w-4 h-4 text-white" />
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default KnowledgeGraph;
