
import express from 'express';
import path from 'path';
import { buildGraph } from '../services/graph.js';
import { calculateRisk } from '../services/risk.js';
import { analyzeGitHistory, cloneRepository } from '../services/git.js';

const router = express.Router();

// SSE Endpoint
router.get('/', async (req, res) => {
    // Headers for SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const sendEvent = (type, data) => {
        res.write(`data: ${JSON.stringify({ type, ...data })}\n\n`);
    };

    try {
        const defaultPath = path.resolve(process.cwd(), '../');
        let targetPath = req.query.path;
        const repoUrl = req.query.repo;

        if (repoUrl) {
            sendEvent('status', { message: 'Cloning Repository...' });
            targetPath = await cloneRepository(repoUrl);
        } else if (!targetPath) {
            targetPath = defaultPath;
        }

        console.log(`Received analysis request for: ${targetPath}`);
        sendEvent('status', { message: 'Scanning Files...' });

        // 1. Build Static Graph (with progress)
        const graph = await buildGraph(targetPath, (file, current, total) => {
            sendEvent('progress', { file, current, total });
        });

        // 2. Fetch Git History
        sendEvent('status', { message: 'Analyzing Git History...' });
        const { fileStats: gitStats, metadata: gitMetadata } = await analyzeGitHistory(targetPath, graph);

        // 3. Enhance Graph with Risk Scores (combining Static + Git)
        sendEvent('status', { message: 'Calculating Risk Scores...' });
        Object.keys(graph).forEach(fileId => {
            const fileGit = gitStats[fileId] || { churn: 0, bugRate: 0, commits: 0 };
            const riskData = calculateRisk(graph, fileId, fileGit);

            graph[fileId].risk = riskData;
            graph[fileId].git = {
                commits: fileGit.commits,
                bugFixes: fileGit.bugFixes || 0,
                authors: Array.from(fileGit.authors || [])
            };
        });

        // Calculate basic stats
        const stats = {
            totalFiles: Object.keys(graph).length,
            totalDependencies: Object.values(graph).reduce((acc, node) => acc + node.resolvedImports.length, 0),
            highRiskFiles: Object.values(graph).filter(n => n.risk.level === 'HIGH').length
        };

        // Send Final Result
        sendEvent('complete', {
            status: 'success',
            target: targetPath,
            stats: stats,
            git: gitMetadata,
            graph: graph
        });

        res.end();

    } catch (error) {
        console.error('Analysis failed:', error);
        sendEvent('error', { message: error.message });
        res.end();
    }
});

export default router;
