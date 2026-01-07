
import path from 'path';
import { glob } from 'glob';
import { parseFile } from './parser.js';

// Graph Data Structure: Map<FilePath, NodeData>
// NodeData: { id: string, imports: string[], exports: string[] }

export const buildGraph = async (rootDir, onProgress) => {
    // 1. Find all files
    // Ignore node_modules, dist, .git, etc.
    const files = await glob('**/*.{js,jsx,ts,tsx}', {
        cwd: rootDir,
        ignore: ['**/node_modules/**', '**/dist/**', '**/.next/**', '**/.git/**'],
        absolute: true
    });

    const graph = {};

    console.log(`Analyzing ${files.length} files in ${rootDir}...`);

    // 2. Parse each file
    const fileSet = new Set();
    const normalizedFiles = files.map(file => {
        // Normalize path to forward slashes for consistency (Windows fix)
        const normalized = file.split(path.sep).join('/');
        fileSet.add(normalized);
        return { original: file, normalized };
    });

    let processedRequest = 0;
    normalizedFiles.forEach(({ original, normalized }) => {
        processedRequest++;
        if (onProgress) onProgress(normalized.split('/').pop(), processedRequest, files.length);

        const { imports, exports } = parseFile(original);

        graph[normalized] = {
            id: normalized,
            imports: imports, // Raw imports, need resolution
            exports: exports,
            resolvedImports: [] // To be filled
        };
    });

    // 3. Resolve Imports
    // This is the tricky part: resolving './utils' to '.../src/utils.js'
    Object.values(graph).forEach(node => {
        node.imports.forEach(imp => {
            const resolved = resolveImport(node.id, imp, fileSet);
            if (resolved) {
                node.resolvedImports.push(resolved);
            }
        });
    });

    return graph;
};

// Simple resolver helper
const resolveImport = (currentFile, importPath, fileSet) => {
    // We only care about relative imports for now or aliases if configured
    // Skipping 'react', 'fs' etc.
    if (!importPath.startsWith('.') && !importPath.startsWith('/')) {
        return null; // External dependency
    }

    const currentDir = path.dirname(currentFile);
    const extensions = ['.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.js'];

    // Try explicit path
    let candidate = path.resolve(currentDir, importPath).split(path.sep).join('/');

    // Check exact match (rare for imports without ext)
    if (fileSet.has(candidate)) return candidate;

    // Check extensions
    for (const ext of extensions) {
        const tryPath = candidate + ext;
        if (fileSet.has(tryPath)) return tryPath;
    }

    return null; // Could not resolve (maybe dynamic or webpack alias)
};
