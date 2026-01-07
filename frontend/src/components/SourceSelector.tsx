import { useState, useRef } from 'react';
import { Github, FolderUp, Loader2, ArrowRight, FileArchive, Code2, Globe, GitBranch } from 'lucide-react';
import { Logo } from './Logo';
import clsx from 'clsx';
import { uploadProjectFolder, uploadZipFile } from '../lib/upload';

export const SourceSelector = ({ onAnalyze }: { onAnalyze: (param: { repo?: string, path?: string }) => void }) => {
    const [tab, setTab] = useState<'GITHUB' | 'LOCAL'>('GITHUB');
    const [repoUrl, setRepoUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [uploadStatus, setUploadStatus] = useState('');

    const fileInputRef = useRef<HTMLInputElement>(null);
    const zipInputRef = useRef<HTMLInputElement>(null);

    const handleGithubSubmit = () => {
        if (!repoUrl) return;
        setLoading(true);
        onAnalyze({ repo: repoUrl });
    };

    const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setLoading(true);
        setUploadStatus('UPLOADING...');
        const result = await uploadZipFile(file);
        if (result.status === 'success' && result.path) {
            setUploadStatus('ANALYZING...');
            onAnalyze({ path: result.path });
        } else {
            setUploadStatus('FAILED: ' + result.error);
            setLoading(false);
        }
    };

    const handleFolderUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        setLoading(true);
        setUploadStatus('UPLOADING...');
        const result = await uploadProjectFolder(files);
        if (result.status === 'success' && result.path) {
            setUploadStatus('ANALYZING...');
            onAnalyze({ path: result.path });
        } else {
            setUploadStatus('FAILED: ' + result.error);
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center h-full w-full p-6 relative bg-background">

            {/* Split Card Design mimicking GolfSpace Banner */}
            <div className="max-w-5xl w-full flex shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden rounded-none relative z-10">

                {/* BRAND PANEL (LEFT) - The Specific Grey #6E6E6E */}
                <div className="w-2/5 bg-brand-gray p-10 flex flex-col justify-between text-white relative">
                    {/* Content */}
                    <div className="z-10 relative">
                        <div className="flex items-center gap-4 mb-8">
                            <Logo className="text-white" size={48} />
                            <div>
                                <h1 className="font-bold text-2xl tracking-tighter leading-none">CODEIMPACT</h1>
                                <p className="text-[10px] font-mono opacity-70 tracking-widest">SOURCE INTELLIGENCE</p>
                            </div>
                        </div>

                        <h2 className="text-4xl font-bold mb-6 leading-[1.1]">
                            Visualise.<br />
                            Analyze.<br />
                            <span className="text-brand-lime">Optimize.</span>
                        </h2>

                        {/* Usage Info Section */}
                        <div className="space-y-4 text-sm opacity-90 leading-relaxed font-light">
                            <p>
                                <strong>CodeImpact</strong> automatically maps your project's dependency graph to calculate
                                <span className="text-brand-lime font-bold"> Risk Scores</span> and <span className="text-brand-lime font-bold"> Blast Radius</span>.
                            </p>
                            <ul className="list-disc list-inside text-xs opacity-80 space-y-1">
                                <li>Visualize recursive imports & complexity.</li>
                                <li>Identify high-risk files before deployment.</li>
                                <li>Simulate refactoring impact in real-time.</li>
                            </ul>
                        </div>
                    </div>

                    {/* Geometric Decors */}
                    <div className="absolute bottom-0 right-0 w-32 h-32 bg-white/5 rounded-tl-full blur-2xl"></div>
                    <div className="absolute top-0 left-0 w-full h-full opacity-10" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
                </div>

                {/* ACTION PANEL (RIGHT) - Dark Surface */}
                <div className="w-3/5 bg-brand-surface p-12 flex flex-col relative">

                    {/* Tab Switcher - Renamed "GitHub" to "Git Repository" for clarity */}
                    <div className="flex items-center justify-start gap-8 border-b border-white/10 pb-4 mb-10">
                        <button
                            onClick={() => setTab('GITHUB')}
                            className={clsx("text-sm font-bold uppercase tracking-wider transition-all duration-200 pb-1 border-b-2 flex items-center gap-2",
                                tab === 'GITHUB' ? "text-brand-lime border-brand-lime" : "text-gray-500 border-transparent hover:text-white"
                            )}
                        >
                            <GitBranch size={16} /> Git Repository
                        </button>
                        <button
                            onClick={() => setTab('LOCAL')}
                            className={clsx("text-sm font-bold uppercase tracking-wider transition-all duration-200 pb-1 border-b-2 flex items-center gap-2",
                                tab === 'LOCAL' ? "text-brand-lime border-brand-lime" : "text-gray-500 border-transparent hover:text-white"
                            )}
                        >
                            <FolderUp size={16} /> Local Upload
                        </button>
                    </div>

                    {/* Forms */}
                    <div className="flex-1 flex flex-col justify-start">
                        {tab === 'GITHUB' ? (
                            <div className="space-y-6 animate-fade-in">
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-wide">
                                        Git Clone URL / Repository Path
                                    </label>
                                    <div className="flex items-center bg-[#1a1a1a] border border-white/10 p-1 group focus-within:border-brand-lime transition-colors">
                                        <div className="p-3 text-gray-500 group-focus-within:text-brand-lime">
                                            <Github size={20} />
                                        </div>
                                        <input
                                            type="text"
                                            className="flex-1 bg-transparent text-white p-2 outline-none font-mono text-sm placeholder-gray-700"
                                            placeholder="https://github.com/owner/repo"
                                            value={repoUrl}
                                            onChange={(e) => setRepoUrl(e.target.value)}
                                            disabled={loading}
                                        />
                                    </div>
                                    <p className="text-[10px] text-gray-600 mt-2">
                                        Supports public GitHub, GitLab, and Bitbucket URLs.
                                    </p>
                                </div>
                                <button
                                    onClick={handleGithubSubmit}
                                    disabled={loading || !repoUrl}
                                    className="w-full bg-brand-lime text-black py-4 font-black uppercase tracking-widest hover:bg-white transition-colors disabled:opacity-50 disabled:bg-gray-700 mt-4"
                                >
                                    {loading ? <span className="flex items-center justify-center gap-2"><Loader2 className="animate-spin" /> CLONING...</span> : "ANALYZE REPOSITORY"}
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-6 animate-fade-in">
                                <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-wide">
                                    Analyze Local Source Code
                                </label>
                                <div className="grid grid-cols-2 gap-4">
                                    <div
                                        className="border border-dashed border-white/20 hover:border-brand-lime bg-[#1a1a1a] h-40 flex flex-col items-center justify-center cursor-pointer transition-all group"
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        <FolderUp size={32} className="text-gray-600 group-hover:text-brand-lime mb-3 transition-colors" />
                                        <span className="font-bold text-sm text-gray-300">Select Folder</span>
                                        <span className="text-[10px] text-gray-600 font-mono mt-1">Recursive Scan</span>
                                    </div>

                                    <div
                                        className="border border-dashed border-white/20 hover:border-brand-lime bg-[#1a1a1a] h-40 flex flex-col items-center justify-center cursor-pointer transition-all group"
                                        onClick={() => zipInputRef.current?.click()}
                                    >
                                        <FileArchive size={32} className="text-gray-600 group-hover:text-brand-lime mb-3 transition-colors" />
                                        <span className="font-bold text-sm text-gray-300">Select Archive</span>
                                        <span className="text-[10px] text-gray-600 font-mono mt-1">.zip Files</span>
                                    </div>
                                </div>

                                {/* Hidden Inputs */}
                                <input type="file" ref={fileInputRef} className="hidden"
                                    // @ts-ignore
                                    webkitdirectory="" directory="" multiple onChange={handleFolderUpload} />
                                <input type="file" ref={zipInputRef} className="hidden" accept=".zip" onChange={handleZipUpload} />
                            </div>
                        )}

                        {loading && tab === 'LOCAL' && (
                            <div className="mt-6 text-center text-brand-lime text-xs font-bold font-mono animate-pulse">
                                STATUS: {uploadStatus}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="absolute bottom-6 text-xs text-gray-600 font-mono flex items-center gap-2">
                CODEIMPACT <span className="w-1 h-1 bg-gray-600 rounded-full"></span> V1.3.1
            </div>
        </div>
    );
};
