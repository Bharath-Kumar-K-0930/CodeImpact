import { useState, useRef } from 'react';
import { Folder, AlertCircle, FolderUp, Loader2, FileArchive, Search, GitBranch, DownloadCloud } from 'lucide-react';
import { FileIcon } from './FileIcon';
import clsx from 'clsx';
import { uploadProjectFolder, uploadZipFile } from '../lib/upload';
import { Logo } from './Logo';

export const Sidebar = ({ files, onSelect, selectedId, onAnalyze }: { files: any[], onSelect: (id: string) => void, selectedId: string | null, onAnalyze: (params: any) => void }) => {
    const [repoUrl, setRepoUrl] = useState('');
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const zipInputRef = useRef<HTMLInputElement>(null);

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        setUploading(true);
        const result = await uploadProjectFolder(files);
        if (result.status === 'success' && result.path) {
            onAnalyze({ path: result.path });
        } else {
            alert("Upload failed: " + result.error);
        }
        setUploading(false);
    };

    const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        const result = await uploadZipFile(file);
        if (result.status === 'success' && result.path) {
            onAnalyze({ path: result.path });
        } else {
            alert("Upload failed: " + result.error);
        }
        setUploading(false);
    };

    return (
        <div className="w-80 h-full bg-brand-surface border-r border-white/5 flex flex-col z-20">
            {/* Header */}
            <div className="p-4 border-b border-white/5 bg-[#1a1a1a]">
                <div className="flex items-center justify-between mb-2 px-1">
                    <span className="text-[10px] text-gray-500 font-mono tracking-widest font-bold">SOURCE CONTROLS</span>
                    <span className="text-[10px] text-gray-600 font-mono">{files.length} ITEMS</span>
                </div>

                {/* Git Clone Input */}
                <div className="flex flex-col gap-2 mb-4">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Input Source</label>
                    <div className="flex items-center bg-[#252525] p-1 border border-transparent focus-within:border-brand-gray transition-colors rounded-sm group relative">
                        <input
                            type="text"
                            placeholder="https://github.com/..."
                            className="flex-1 bg-transparent text-xs text-white outline-none font-mono placeholder-gray-600 px-2 leading-none h-8"
                            value={repoUrl}
                            onChange={(e) => setRepoUrl(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && onAnalyze({ repo: repoUrl })}
                        />
                        {/* Clear button if has text */}
                        {repoUrl && (
                            <button onClick={() => setRepoUrl('')} className="bg-transparent text-gray-500 hover:text-white p-1">
                                <Search size={12} className="rotate-45" /> {/* Close Icon hack */}
                            </button>
                        )}
                    </div>
                </div>

                {/* Local Upload Actions */}
                <div className="flex gap-2 mb-4">
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="flex-1 bg-[#252525] hover:bg-white/10 text-gray-400 py-3 text-[10px] uppercase font-bold transition-colors flex items-center justify-center gap-2 rounded-sm border border-transparent hover:border-gray-600"
                    >
                        {uploading ? <Loader2 size={14} className="animate-spin" /> : <FolderUp size={14} />} Folder
                    </button>
                    <button
                        onClick={() => zipInputRef.current?.click()}
                        disabled={uploading}
                        className="flex-1 bg-[#252525] hover:bg-white/10 text-gray-400 py-3 text-[10px] uppercase font-bold transition-colors flex items-center justify-center gap-2 rounded-sm border border-transparent hover:border-gray-600"
                    >
                        <FileArchive size={14} /> Archive
                    </button>
                </div>

                {/* BIG ANALYZE BUTTON */}
                <button
                    onClick={() => onAnalyze({ repo: repoUrl })}
                    disabled={!repoUrl || uploading}
                    className="w-full py-3 bg-brand-lime hover:bg-white text-black text-xs font-black uppercase tracking-widest transition-all rounded-sm shadow-[0_0_15px_rgba(188,253,76,0.1)] hover:shadow-[0_0_25px_rgba(188,253,76,0.4)] disabled:opacity-50 disabled:shadow-none disabled:bg-gray-800 disabled:text-gray-500 cursor-pointer"
                >
                    {uploading ? "Analyzing..." : "Analyze Repo"}
                </button>

                {/* Inputs */}
                <input type="file" ref={fileInputRef} className="hidden"
                    // @ts-ignore
                    webkitdirectory="" directory="" multiple onChange={handleUpload} />
                <input type="file" ref={zipInputRef} className="hidden" accept=".zip" onChange={handleZipUpload} />
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto">
                {files.map((file) => {
                    const riskLevel = file.risk?.level || 'LOW';
                    const active = selectedId === file.id;

                    return (
                        <div
                            key={file.id}
                            onClick={() => onSelect(file.id)}
                            className={clsx(
                                "flex items-center gap-3 px-5 py-3 border-l-2 cursor-pointer text-sm transition-all",
                                active
                                    ? "bg-white/5 border-brand-lime text-white"
                                    : "border-transparent text-gray-400 hover:bg-white/5 hover:text-gray-200"
                            )}
                        >
                            <FileIcon fileName={file.id} className={clsx("shrink-0", active ? "opacity-100" : "opacity-50")} />
                            <span className="truncate font-mono text-xs tracking-tight flex-1" title={file.id}>
                                {file.id.split('/').pop()}
                            </span>

                            {riskLevel === 'HIGH' && <div className="w-1.5 h-1.5 bg-brand-error rounded-full" />}
                        </div>
                    )
                })}
            </div>

            <div className="p-3 border-t border-white/5 bg-[#1a1a1a] text-center">
                <div className="inline-block px-2 py-1 bg-brand-lime text-black text-[10px] font-bold rounded-sm">
                    READY
                </div>
            </div>
        </div>
    );
};
