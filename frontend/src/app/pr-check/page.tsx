'use client';

import { useState } from 'react';
import { GitPullRequest, AlertTriangle, CheckCircle, ShieldAlert, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import clsx from 'clsx';

export default function PRCheckPage() {
    const [input, setInput] = useState('');
    const [report, setReport] = useState<any>(null);
    const [loading, setLoading] = useState(false);

    const handleAnalyze = async () => {
        setLoading(true);
        const files = input.split('\n').map(l => l.trim()).filter(l => l);

        try {
            const res = await fetch('http://localhost:4000/api/pr', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ files })
            });
            const data = await res.json();
            if (data.status === 'success') {
                setReport(data.report);
            }
        } catch (e) {
            console.error(e);
        }
        setLoading(false);
    };

    return (
        <div className="min-h-screen bg-gray-50 text-slate-800 font-sans">
            {/* Nav */}
            <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                <h1 className="text-xl font-bold text-indigo-900 flex items-center gap-2">
                    <GitPullRequest /> PR Risk Analyzer
                </h1>
                <div className="flex gap-4 text-sm font-medium">
                    <Link href="/dashboard" className="text-gray-500 hover:text-indigo-600">Dashboard</Link>
                    <Link href="/" className="text-gray-500 hover:text-indigo-600">Graph</Link>
                </div>
            </div>

            <div className="max-w-4xl mx-auto p-8">
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
                    <h2 className="text-lg font-bold mb-4">Paste Changed Files</h2>
                    <p className="text-xs text-gray-500 mb-2">Simulate a `git diff --name-only` output.</p>
                    <textarea
                        className="w-full h-40 p-4 border border-gray-200 rounded-lg font-mono text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                        placeholder={`src/components/Graph.tsx\nbackend/src/server.js`}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                    />
                    <button
                        onClick={handleAnalyze}
                        disabled={loading}
                        className="mt-4 bg-indigo-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-indigo-700 disabled:opacity-50 transition-all flex items-center gap-2"
                    >
                        {loading ? 'Analyzing...' : 'Analyze Risk'} <ArrowRight size={16} />
                    </button>
                </div>

                {report && (
                    <div className="space-y-6 animate-fade-in">
                        {/* Summary Card */}
                        <div className={clsx(
                            "p-6 rounded-xl border-l-8 shadow-sm flex items-center justify-between",
                            report.riskLevel === 'HIGH' ? "bg-red-50 border-red-500" : (report.riskLevel === 'MEDIUM' ? "bg-orange-50 border-orange-500" : "bg-green-50 border-green-500")
                        )}>
                            <div>
                                <h3 className={clsx("text-2xl font-bold", report.riskLevel === 'HIGH' ? "text-red-900" : "text-gray-900")}>
                                    Risk Level: {report.riskLevel}
                                </h3>
                                <p className="text-sm opacity-80 mt-1">Risk Score: {report.score} / Impacted Modules: {report.impactedModules.length}</p>
                            </div>
                            {report.riskLevel === 'HIGH' ? <ShieldAlert size={40} className="text-red-600" /> : <CheckCircle size={40} className="text-green-600" />}
                        </div>

                        {/* Violations */}
                        {report.violations.length > 0 && (
                            <div className="bg-white rounded-xl border border-red-200 overflow-hidden">
                                <div className="bg-red-50 px-6 py-3 border-b border-red-100 font-bold text-red-800 flex items-center gap-2">
                                    <AlertTriangle size={18} /> Blocking Violations
                                </div>
                                <div className="p-6 space-y-3">
                                    {report.violations.map((v: any, i: number) => (
                                        <div key={i} className="flex gap-3 text-sm">
                                            <span className="font-mono text-gray-700 bg-gray-100 px-2 rounded h-fit">{v.file}</span>
                                            <span className="text-red-600">{v.message}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Blast Radius / Impacted Teams */}
                        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                            <div className="bg-gray-50 px-6 py-3 border-b border-gray-200 font-bold text-gray-700">
                                Blast Radius (Impacted Modules)
                            </div>
                            <div className="p-6">
                                {report.impactedModules.length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                        {report.impactedModules.map((mod: string, i: number) => (
                                            <span key={i} className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-sm border border-indigo-100">
                                                {mod}
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-gray-500 italic">No external modules impacted. Safe change.</p>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
