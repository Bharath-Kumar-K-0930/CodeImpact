
import { AlertTriangle, ShieldCheck, Activity, Layers, X, ExternalLink, ShieldAlert, GitCommit, Zap } from 'lucide-react';
import { RiskBadge } from './RiskBadge';
import clsx from 'clsx';
import Link from 'next/link';

export const DetailsPanel = ({ file, simulationMode, onToggleSimulation }: { file: any, simulationMode?: boolean, onToggleSimulation?: () => void }) => {
    if (!file) {
        return (
            <div className="w-96 h-full border-l border-gray-200 bg-white p-8 flex flex-col items-center justify-center text-gray-400">
                <ShieldAlert size={48} className="mb-4 opacity-20" />
                <p className="text-center mb-6">Select a file to view detailed risk analysis.</p>
                <Link href="/dashboard" className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg text-sm font-bold hover:bg-indigo-100 transition-colors">
                    View Team Dashboard
                </Link>
            </div>
        );
    }

    const { risk } = file;
    const { details } = risk;

    return (
        <div className="w-96 h-full border-l border-gray-200 bg-white flex flex-col shadow-xl">
            <div className="p-6 border-b">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <div className="overflow-hidden">
                        <h2 className="text-xl font-bold break-all leading-tight">{file.id.split('/').pop()}</h2>
                        <div className="text-xs text-gray-500 mt-1 font-mono truncate" title={file.id}>{file.id}</div>
                    </div>
                    {onToggleSimulation && (
                        <button
                            onClick={onToggleSimulation}
                            className={clsx(
                                "p-2 rounded-full transition-all shrink-0 ml-2",
                                simulationMode ? "bg-red-100 text-red-600 shadow-inner ring-2 ring-red-200" : "bg-gray-100 text-gray-400 hover:bg-gray-200"
                            )}
                            title="Simulate Removal Impact"
                        >
                            <Zap size={20} fill={simulationMode ? "currentColor" : "none"} />
                        </button>
                    )}
                </div>

                {simulationMode && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 animate-pulse flex items-center gap-2">
                        <Zap size={14} className="fill-current" />
                        <div>
                            <strong>Simulation Active</strong>
                            <p>Showing "Broken" paths if removed.</p>
                        </div>
                    </div>
                )}

                <div className="flex flex-col gap-2">
                    <RiskBadge level={risk.level} score={risk.score} />
                    {details.reason && (
                        <div className="text-xs text-gray-500 font-mono bg-gray-50 px-2 py-1 rounded border border-gray-100">
                            Reason: {details.reason}
                        </div>
                    )}
                </div>
            </div>

            <div className="p-6 flex-1 overflow-y-auto space-y-6">

                {/* Score Breakdown */}
                <div>
                    <h3 className="text-sm font-bold text-gray-900 mb-3 uppercase tracking-wider">Impact Summary</h3>
                    <div className="space-y-3">
                        <MetricRow icon={<Activity size={16} />} label="Blast Radius" value={details.impactScore} max={100} color="bg-blue-500" />
                        <MetricRow icon={<Layers size={16} />} label="Dep. Depth" value={details.depthScore} max={100} color="bg-purple-500" />
                        <MetricRow icon={<AlertTriangle size={16} />} label="Stability" value={details.historyScore} max={100} color="bg-orange-500" />
                        <MetricRow icon={<ShieldCheck size={16} />} label="Test Coverage" value={details.testScore} max={100} color="bg-red-500" inverted />
                    </div>
                </div>

                {/* Hotspot Indicator */}
                {risk.hotspotScore > 50 && (
                    <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg flex items-center gap-2 text-orange-800">
                        <Activity className="text-orange-600" size={20} />
                        <div>
                            <div className="font-bold text-sm">🔥 Architectural Hotspot</div>
                            <div className="text-xs">High Churn + High Impact.</div>
                        </div>
                    </div>
                )}

                {/* Impact List */}
                <div>
                    <h3 className="text-sm font-bold text-gray-900 mb-3 uppercase tracking-wider">
                        Dependencies ({file.imports.length})
                    </h3>
                    <div className="space-y-1">
                        {file.imports.length === 0 && <span className="text-gray-400 text-sm">No imports (Leaf node)</span>}
                        {file.imports.map((imp: string, i: number) => (
                            <div key={i} className="text-sm text-gray-600 bg-gray-50 p-2 rounded border border-gray-100 truncate">
                                ↳ {imp}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Exports */}
                <div>
                    <h3 className="text-sm font-bold text-gray-900 mb-3 uppercase tracking-wider">
                        Exports
                    </h3>
                    <div className="flex flex-wrap gap-2">
                        {file.exports.length === 0 && <span className="text-gray-400 text-sm">No named exports</span>}
                        {file.exports.map((exp: string, i: number) => (
                            <span key={i} className="text-xs font-mono bg-blue-50 text-blue-700 px-2 py-1 rounded border border-blue-100">
                                {exp}
                            </span>
                        ))}
                    </div>
                </div>


                {/* Recommendations */}
                {risk.recommendations && risk.recommendations.length > 0 && (
                    <div className="space-y-2">
                        <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Recommendations</h3>
                        {risk.recommendations.map((rec: any, i: number) => {
                            const isViolation = rec.type === 'VIOLATION';
                            return (
                                <div key={i} className={clsx(
                                    "p-3 border rounded-lg text-sm",
                                    isViolation ? "bg-red-50 border-red-200 text-red-800" : "bg-indigo-50 border-indigo-100 text-indigo-800"
                                )}>
                                    <strong className={clsx("block text-xs font-bold mb-1", isViolation ? "text-red-900" : "text-indigo-900")}>
                                        {isViolation ? "⚠️ ARCHITECTURE VIOLATION" : rec.type}
                                    </strong>
                                    {rec.message}
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

const MetricRow = ({ icon, label, value, max, color, inverted }: any) => {
    const percentage = Math.min(100, Math.max(0, (value / max) * 100));
    return (
        <div className="flex items-center gap-3">
            <div className="text-gray-400">{icon}</div>
            <div className="flex-1">
                <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-gray-700">{label}</span>
                    <span className="text-gray-500">{value}</span>
                </div>
                <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div
                        className={`h-full ${color}`}
                        style={{ width: `${percentage}%` }}
                    />
                </div>
            </div>
        </div>
    )
}
