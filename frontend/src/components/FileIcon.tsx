
import {
    FileCode,
    FileJson,
    FileType,
    FileText,
    File,
    Database,
    Settings
} from 'lucide-react';

export const FileIcon = ({ fileName, className }: { fileName: string, className?: string }) => {
    const ext = fileName.split('.').pop()?.toLowerCase();

    const iconProps = { className: className || "w-4 h-4" };

    switch (ext) {
        case 'js':
            return <FileCode {...iconProps} className={`${iconProps.className} text-yellow-500`} />;
        case 'jsx':
            return <FileCode {...iconProps} className={`${iconProps.className} text-yellow-600`} />;
        case 'ts':
            return <FileCode {...iconProps} className={`${iconProps.className} text-blue-500`} />;
        case 'tsx':
            return <FileCode {...iconProps} className={`${iconProps.className} text-blue-600`} />;
        case 'css':
        case 'scss':
        case 'less':
            return <FileType {...iconProps} className={`${iconProps.className} text-pink-500`} />;
        case 'json':
            return <FileJson {...iconProps} className={`${iconProps.className} text-green-600`} />;
        case 'md':
            return <FileText {...iconProps} className={`${iconProps.className} text-gray-500`} />;
        case 'sql':
            return <Database {...iconProps} className={`${iconProps.className} text-purple-500`} />;
        case 'config':
        case 'env':
            return <Settings {...iconProps} className={`${iconProps.className} text-gray-600`} />;
        default:
            return <File {...iconProps} className={`${iconProps.className} text-gray-400`} />;
    }
};
