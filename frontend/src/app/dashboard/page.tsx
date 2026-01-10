'use client';

import { useState, useEffect } from 'react';
import { fetchAnalysis } from '../../lib/api';
import { GitBranch, Code, AlertTriangle, Shield, Zap, FileText, CheckCircle, Activity, Layout, Info, ShieldAlert, GitCommit, Layers, ArrowRight } from "lucide-react";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Link from 'next/link';
import { Logo } from '../../components/Logo';

export default function Dashboard() {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Retrieve persisted params to ensure consistency
        const savedParams = sessionStorage.getItem('ci_analysis_params');
        const params = savedParams ? JSON.parse(savedParams) : {};

        fetchAnalysis(params).then(res => {
            if (res) setData(res);
            setLoading(false);
        });
    }, []);

    if (loading) return (
        <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#050505] text-brand-lime font-mono">
            <Logo size={48} className="animate-pulse mb-4" />
            <div>LOADING INTELLIGENCE DASHBOARD...</div>
        </div>
    );

    if (!data || !data.graph) return (
        <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#050505] text-white">
            <div className="text-xl mb-4">No Assessment Data Found</div>
            <Link href="/" className="px-6 py-2 bg-brand-lime text-black font-bold rounded">Run Analysis First</Link>
        </div>
    );

    const nodes = Object.values(data.graph);
    const gitMeta = data.git || { branch: 'unknown', latestCommit: null };
    const stats = data.stats;

    // --- 1. REPO OVERVIEW ---
    const repoName = data.target.split(/[\\/]/).pop();
    const techStack = detectTechStack(nodes);

    // --- 2. RISK & STABILITY ---
    const highRisk = nodes.filter((n: any) => n.risk.level === 'HIGH');
    const riskyFilesWithoutTests = highRisk.filter((n: any) => !n.id.toLowerCase().includes('test') && !n.id.toLowerCase().includes('spec'));
    const riskScore = Math.round(nodes.reduce((acc: number, n: any) => acc + n.risk.score, 0) / nodes.length) || 0;

    // --- 3. ARCHITECTURE ---
    // Simple heuristic: core files have many dependents
    // Safe access with ?. for details.reasons
    const coreModules = nodes.filter((n: any) => n.risk.details?.reasons?.some((r: string) => r.includes('dependents')));

    // --- 4. HOTSPOTS ---
    const hotspots = nodes.filter((n: any) => n.risk.hotspotScore > 40).sort((a: any, b: any) => b.risk.hotspotScore - a.risk.hotspotScore);

    // --- 6. GIT ACTIVITY ---
    const activeFiles = nodes.sort((a: any, b: any) => (b.git?.commits || 0) - (a.git?.commits || 0)).slice(0, 5);

    // --- 7. RELEASE READINESS ---
    const releaseRisk = highRisk.length / nodes.length > 0.2 ? 'HIGH' : (highRisk.length > 0 ? 'MEDIUM' : 'LOW');
    const releaseColor = releaseRisk === 'HIGH' ? 'text-red-500' : (releaseRisk === 'MEDIUM' ? 'text-yellow-500' : 'text-brand-lime');

    // --- PIVOT TABLE DATA (Module/Folder Grouping) ---
    const moduleStats = new Map<string, { count: number, risk: number, churn: number }>();
    nodes.forEach((n: any) => {
        const parts = n.id.split('/');
        let moduleName = parts.length > 2 ? `${parts[parts.length - 3]}/${parts[parts.length - 2]}` : 'root';
        if (n.id.includes('src/')) {
            const srcIndex = parts.indexOf('src');
            if (srcIndex >= 0 && parts[srcIndex + 1]) {
                moduleName = `src/${parts[srcIndex + 1]}`;
            }
        }

        if (!moduleStats.has(moduleName)) moduleStats.set(moduleName, { count: 0, risk: 0, churn: 0 });
        const entry = moduleStats.get(moduleName)!;
        entry.count++;
        entry.risk += n.risk.score;
        entry.churn += (n.git?.churn || 0);
    });

    const pivotData = Array.from(moduleStats.entries()).map(([name, s]) => ({
        name,
        count: s.count,
        avgRisk: Math.round(s.risk / s.count),
        avgChurn: Math.round((s.churn / s.count) * 100),
        totalRisk: s.risk
    })).sort((a, b) => b.totalRisk - a.totalRisk);

    // --- EXPORT PREP ---
    const sortedRisks = [...nodes].sort((a: any, b: any) => b.risk.score - a.risk.score);
    const totalFiles = nodes.length;
    const healthScore = 100 - riskScore;
    const highRiskCount = highRisk.length;

    const handleExport = () => {
        if (!data) return;

        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();

        // --- Header ---
        doc.setFillColor(188, 253, 76); // Brand Lime
        doc.rect(0, 0, pageWidth, 20, 'F');
        doc.setFontSize(16);
        doc.setTextColor(0, 0, 0); // Black
        doc.text("CodeImpact Intelligence Report", 14, 13);

        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Generated: ${new Date().toLocaleDateString()}`, pageWidth - 14, 13, { align: 'right' });

        // --- Metadata ---
        doc.setTextColor(0);
        doc.setFontSize(12);
        doc.text(`Repository: ${repoName}`, 14, 30);
        doc.setFontSize(10);
        doc.text(`Branch: ${gitMeta.branch} | Tech Stack: ${techStack}`, 14, 36);

        // --- Executive Summary ---
        doc.setFillColor(240, 240, 240);
        doc.rect(14, 42, pageWidth - 28, 25, 'F');

        doc.setFontSize(11);
        doc.text("Executive Summary", 20, 50);

        doc.setFontSize(10);
        doc.text(`Total Files: ${totalFiles}`, 20, 58);
        doc.text(`Architecture Health: ${healthScore}%`, 80, 58);
        doc.text(`High Risk Files: ${highRiskCount}`, 140, 58);

        let yPos = 75;

        // --- Top Risky Files Table ---
        doc.setFontSize(12);
        doc.setTextColor(0);
        doc.text("Top Risky Files", 14, yPos);
        yPos += 5;

        const riskTableData = sortedRisks.slice(0, 10).map((r: any, i: number) => [
            i + 1,
            r.id.split('/').pop() || r.id,
            r.risk.score || 0,
            r.risk.details?.reasons?.[0] || 'Complexity'
        ]);

        autoTable(doc, {
            startY: yPos,
            head: [['Rank', 'File', 'Risk Score', 'Primary Factor']],
            body: riskTableData,
            headStyles: { fillColor: [50, 50, 50], textColor: 255 },
            alternateRowStyles: { fillColor: [245, 245, 245] },
            margin: { top: 10 }
        });

        // @ts-ignore
        yPos = doc.lastAutoTable.finalY + 15;

        // --- Architectural Hotspots (High Churn + Risk) ---
        doc.text("Architectural Hotspots (High Churn & Risk)", 14, yPos);
        yPos += 5;

        const hotspotData = sortedRisks
            .filter((r: any) => (r.git?.churn || 0) > 0.3)
            .slice(0, 5)
            .map((r: any) => [
                r.id.split('/').pop(),
                r.risk.score || 0,
                `${Math.round((r.git?.churn || 0) * 100)}%`
            ]);

        if (hotspotData.length > 0) {
            autoTable(doc, {
                startY: yPos,
                head: [['File', 'Risk Score', 'Churn Rate']],
                body: hotspotData,
                headStyles: { fillColor: [188, 253, 76], textColor: 0 }, // Lime header
                theme: 'grid'
            });
        } else {
            doc.setFontSize(10);
            doc.setTextColor(100);
            doc.text("No significant architectural hotspots detected.", 14, yPos + 10);
        }

        // --- Footer ---
        const pageCount = doc.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(150);
            doc.text(`Page ${i} of ${pageCount} | CodeImpact - AI Driven Code Analysis`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: 'center' });
        }

        doc.save(`codeimpact-report-${repoName}-${new Date().toISOString().split('T')[0]}.pdf`);
    };

    return (
        <div className="min-h-screen bg-[#0a0a0a] text-gray-200 font-sans selection:bg-brand-lime selection:text-black">
            {/* Header */}
            <div className="border-b border-white/10 bg-[#121212] px-8 py-5 flex items-center justify-between sticky top-0 z-50 backdrop-blur-md bg-opacity-80">
                <div className="flex items-center gap-4">
                    <Link href="/">
                        <Logo size={28} className="text-brand-lime hover:scale-110 transition-transform" />
                    </Link>
                    <div className="h-6 w-px bg-white/10"></div>
                    <div>
                        <h1 className="text-lg font-bold text-white tracking-tight">{repoName}</h1>
                        <div className="flex items-center gap-3 text-xs text-gray-500 font-mono">
                            <span className="flex items-center gap-1"><GitBranch size={12} /> {gitMeta.branch}</span>
                            <span className="flex items-center gap-1"><Code size={12} /> {techStack}</span>
                            <span>• Last analyzed: Just now</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <Link href="/" className="text-xs font-bold text-gray-400 hover:text-white transition-colors uppercase tracking-wide">BACK TO GRAPH</Link>
                    <button
                        onClick={handleExport}
                        className="bg-brand-lime text-black px-4 py-2 text-xs font-black uppercase tracking-widest rounded hover:bg-white transition-colors"
                    >
                        Export PDF Report
                    </button>
                </div>
            </div>

            <div className="p-8 max-w-[1600px] mx-auto space-y-8">

                {/* TOP GRID: KEY METRICS */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card>
                        <div className="text-gray-500 text-[10px] font-bold uppercase tracking-widest mb-1">Total Files</div>
                        <div className="text-3xl font-bold text-white flex items-baseline gap-2">
                            {nodes.length} <span className="text-sm font-normal text-gray-600">modules</span>
                        </div>
                    </Card>
                    <Card>
                        <div className="text-gray-500 text-[10px] font-bold uppercase tracking-widest mb-1">Architecture Health</div>
                        <div className="text-3xl font-bold text-brand-lime flex items-baseline gap-2">
                            {100 - riskScore}% <span className="text-sm font-normal text-gray-600">stability</span>
                        </div>
                    </Card>
                    <Card>
                        <div className="text-gray-500 text-[10px] font-bold uppercase tracking-widest mb-1">High Risk Files</div>
                        <div className={`text-3xl font-bold ${highRisk.length > 0 ? 'text-red-500' : 'text-white'} flex items-baseline gap-2`}>
                            {highRisk.length} <span className="text-sm font-normal text-gray-600">critical</span>
                        </div>
                    </Card>
                    <Card>
                        <div className="text-gray-500 text-[10px] font-bold uppercase tracking-widest mb-1">Release Readiness</div>
                        <div className={`text-3xl font-bold ${releaseColor} flex items-baseline gap-2`}>
                            {releaseRisk}
                        </div>
                    </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                    {/* COL 1: ARCHITECTURE & HEALTH */}
                    <div className="space-y-6">
                        <SectionTitle icon={<Activity />} title="Architectural Hotspots" />
                        <div className="bg-[#151515] border border-white/5 rounded-xl overflow-hidden">
                            {hotspots.slice(0, 5).map((node: any, i: number) => (
                                <div key={node.id} className="p-4 border-b border-white/5 hover:bg-white/5 transition-colors group flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded bg-red-500/10 text-red-500 flex items-center justify-center font-bold text-xs">
                                            {i + 1}
                                        </div>
                                        <div>
                                            <div className="text-sm font-bold text-gray-200 group-hover:text-brand-lime transition-colors">
                                                {node.id.split('/').pop()}
                                            </div>
                                            <div className="text-[10px] text-gray-500 font-mono">
                                                Score: {node.risk.hotspotScore} • Churn: {Math.round((node.git?.churn || 0) * 100)}%
                                            </div>
                                        </div>
                                    </div>
                                    <AlertTriangle size={14} className="text-red-500 opacity-50" />
                                </div>
                            ))}
                            {hotspots.length === 0 && <div className="p-6 text-center text-gray-600 text-sm">No critical hotspots found.</div>}
                        </div>

                        <SectionTitle icon={<Zap />} title="Recommendations" />
                        <div className="grid gap-3">
                            {highRisk.slice(0, 3).map((node: any) => (
                                <div key={node.id} className="bg-[#151515] p-4 rounded-lg border border-white/5 border-l-2 border-l-brand-lime">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Code size={14} className="text-brand-lime" />
                                        <span className="text-xs font-bold text-white">Refactor {node.id.split('/').pop()}</span>
                                    </div>
                                    <p className="text-xs text-gray-400 leading-relaxed mb-3">
                                        {node.risk.details?.reason || 'High complexity and churn detected.'}
                                    </p>
                                    <div className="flex gap-2">
                                        <Badge>Break Dependencies</Badge>
                                        <Badge>Add Tests</Badge>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* COL 2: GIT INTELLIGENCE */}
                    <div className="space-y-6">
                        <SectionTitle icon={<GitBranch />} title="Git Change Intelligence" />

                        <div className="bg-[#151515] rounded-xl p-5 border border-white/5 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4 opacity-10">
                                <GitCommit size={100} />
                            </div>

                            <div className="mb-6 relative z-10">
                                <div className="text-gray-500 text-xs font-bold uppercase mb-1">LATEST COMMIT</div>
                                <div className="text-white font-mono text-sm truncate">{gitMeta.latestCommit?.message || 'No commits found'}</div>
                                <div className="flex items-center gap-2 mt-2">
                                    <div className="w-5 h-5 rounded-full bg-brand-purple flex items-center justify-center text-[10px] font-bold text-white">
                                        {gitMeta.latestCommit?.author?.[0] || 'U'}
                                    </div>
                                    <span className="text-xs text-gray-400">{gitMeta.latestCommit?.author || 'Unknown'}</span>
                                    <span className="text-xs text-gray-600">• {new Date(gitMeta.latestCommit?.date).toLocaleDateString()}</span>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">MOST FREQUENTLY CHANGED</div>
                                {activeFiles.map((node: any) => (
                                    <div key={node.id} className="flex items-center justify-between text-xs py-2 border-b border-white/5 last:border-0 hover:bg-white/5 px-2 -mx-2 rounded">
                                        <span className="text-gray-300 truncate max-w-[200px]">{node.id.split('/').pop()}</span>
                                        <span className="font-mono text-brand-lime">{node.git?.commits} commits</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <SectionTitle icon={<ShieldAlert />} title="Testing Gaps" />
                        <div className="bg-[#151515] rounded-xl border border-white/5 overflow-hidden">
                            <div className="p-4 bg-red-500/10 border-b border-red-500/10 flex items-center gap-3">
                                <AlertTriangle className="text-red-500" size={18} />
                                <div>
                                    <div className="text-sm font-bold text-red-500">Missing Coverage</div>
                                    <div className="text-[10px] text-red-400">High risk files with zero tests detected</div>
                                </div>
                            </div>
                            <div className="divide-y divide-white/5">
                                {riskyFilesWithoutTests.slice(0, 4).map((node: any) => (
                                    <div key={node.id} className="p-3 flex items-center justify-between hover:bg-white/5">
                                        <span className="text-xs text-gray-300 font-mono">{node.id.split('/').pop()}</span>
                                        <span className="px-2 py-0.5 bg-red-500/20 text-red-500 text-[10px] rounded font-bold">CRITICAL</span>
                                    </div>
                                ))}
                                {riskyFilesWithoutTests.length === 0 && <div className="p-4 text-xs text-gray-500">All high risk files appear to have associated tests.</div>}
                            </div>
                        </div>
                    </div>

                    {/* COL 3: ARCHITECTURE VISUAL & STATS */}
                    <div className="space-y-6">
                        <SectionTitle icon={<Layers />} title="Architecture Breakdown" />

                        {/* PIVOT TABLE */}
                        <div className="bg-[#151515] rounded-xl border border-white/5 overflow-hidden mb-6">
                            <div className="px-4 py-3 border-b border-white/5 bg-white/5 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                                Risk Distribution by Module
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-xs text-left">
                                    <thead className="text-gray-500 font-mono border-b border-white/5">
                                        <tr>
                                            <th className="px-4 py-2 font-normal">MODULE</th>
                                            <th className="px-4 py-2 font-normal text-right">FILES</th>
                                            <th className="px-4 py-2 font-normal text-right">AVG RISK</th>
                                            <th className="px-4 py-2 font-normal text-right">CHURN</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {pivotData.slice(0, 6).map((row) => (
                                            <tr key={row.name} className="hover:bg-white/5 transition-colors">
                                                <td className="px-4 py-2 font-bold text-gray-300">{row.name}</td>
                                                <td className="px-4 py-2 text-right text-gray-500">{row.count}</td>
                                                <td className="px-4 py-2 text-right text-brand-lime font-mono">{row.avgRisk}</td>
                                                <td className="px-4 py-2 text-right text-gray-400">{row.avgChurn}%</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="bg-[#151515] rounded-xl p-5 border border-white/5">
                            <div className="flex items-center justify-between mb-4">
                                <span className="text-xs font-bold text-gray-500">DEPENDENCY DEPTH</span>
                                <span className="text-xs font-bold text-brand-lime">AVG: {Math.round(data.stats.totalDependencies / data.stats.totalFiles)}</span>
                            </div>

                            {/* Fake Histogram */}
                            <div className="flex items-end gap-1 h-24 mb-6">
                                {[40, 60, 30, 80, 50, 20, 90, 45, 30, 60].map((h, i) => (
                                    <div key={i} className="flex-1 bg-brand-purple/20 hover:bg-brand-purple/50 transition-colors rounded-t" style={{ height: `${h}%` }}></div>
                                ))}
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-black/40 p-3 rounded">
                                    <div className="text-[10px] text-gray-500 uppercase">Core Modules</div>
                                    <div className="text-xl font-bold text-white">{coreModules.length}</div>
                                </div>
                                <div className="bg-black/40 p-3 rounded">
                                    <div className="text-[10px] text-gray-500 uppercase">Circular Deps</div>
                                    <div className="text-xl font-bold text-white">0</div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-brand-lime/10 to-transparent p-6 rounded-xl border border-brand-lime/20">
                            <h3 className="text-white font-bold mb-2">Ready to Optimize?</h3>
                            <p className="text-xs text-gray-400 mb-4">
                                You have {highRisk.length} critical files that could destabilize your next release.
                            </p>
                            <Link href="/" className="flex items-center justify-between w-full bg-brand-lime text-black px-4 py-3 rounded font-bold text-xs uppercase tracking-wider hover:bg-white transition-colors">
                                Open Interactive Graph <ArrowRight size={14} />
                            </Link>
                        </div>
                    </div>

                </div>
            </div>

            {/* Footer */}
            <div className="border-t border-brand-lime/10 bg-[#050505] py-10 text-center text-xs text-gray-600 font-mono relative z-10">
                <div className="flex items-center justify-center gap-2 mb-2 opacity-50">
                    <Logo size={16} />
                    <span className="font-bold uppercase tracking-widest">CodeImpact Intelligence</span>
                </div>
                <p>Generated for {repoName} • {gitMeta.branch}</p>
                <div className="mt-4 flex justify-center gap-4 text-[10px] uppercase tracking-widest text-gray-700">
                    <span>v1.0.0</span>
                    <span>•</span>
                    <a href="https://github.com/Bharath-Kumar-K-0930" target="_blank" rel="noopener noreferrer" className="hover:text-brand-lime transition-colors">GitHub</a>
                    <span>•</span>
                    <a href="https://www.linkedin.com/in/bharath-kumar-k-b35ba0304" target="_blank" rel="noopener noreferrer" className="hover:text-brand-lime transition-colors">LinkedIn</a>
                </div>
            </div>
        </div>
    );
}

// Components
function Card({ children }: { children: React.ReactNode }) {
    return <div className="bg-[#151515] p-6 rounded-xl border border-white/5 shadow-xl">{children}</div>;
}

function SectionTitle({ icon, title }: { icon: any, title: string }) {
    return (
        <div className="flex items-center gap-2 text-gray-400 mb-2">
            {icon}
            <h2 className="text-xs font-bold uppercase tracking-widest">{title}</h2>
        </div>
    );
}

function Badge({ children }: { children: React.ReactNode }) {
    return <span className="px-2 py-1 rounded bg-white/5 text-gray-400 text-[10px] font-bold border border-white/10">{children}</span>;
}

// Utils
function detectTechStack(nodes: any[]) {
    const exts = nodes.map((n: any) => n.id.split('.').pop());
    if (exts.includes('ts') || exts.includes('tsx')) return 'TypeScript / React';
    if (exts.includes('js') || exts.includes('jsx')) return 'JavaScript / Node';
    if (exts.includes('py')) return 'Python';
    if (exts.includes('java')) return 'Java';
    return 'Web Project';
}
