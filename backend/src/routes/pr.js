import express from 'express';
import { calculateRisk } from '../services/risk.js';
import { buildGraph } from '../services/graph.js';
import path from 'path';

const router = express.Router();

router.post('/', async (req, res) => {
    try {
        const { files } = req.body; // Array of file paths changed in PR
        if (!files || !Array.isArray(files)) {
            return res.status(400).json({ error: 'Invalid input. Expected { files: [] }' });
        }

        // Use current project root for graph (or allow cloning same as analyze)
        const defaultPath = path.resolve(process.cwd(), '../');
        const graph = await buildGraph(defaultPath);

        const report = {
            riskLevel: 'LOW',
            score: 0,
            impactedModules: [],
            violations: [],
            summary: []
        };

        let totalRiskScore = 0;
        const impactedSet = new Set();

        files.forEach(shortName => {
            // Fuzzy match file from PR to Graph ID
            const graphId = Object.keys(graph).find(id => id.endsWith(shortName));

            if (graphId) {
                const node = graph[graphId];
                const risk = calculateRisk(graph, graphId, {}); // No git stats for PR diff yet

                totalRiskScore += risk.score;

                // Collect Impact
                if (risk.details.isCore) report.summary.push(`⚠️ Core module modified: ${shortName}`);

                risk.recommendations.forEach(rec => {
                    if (rec.type === 'VIOLATION') {
                        report.violations.push({ file: shortName, message: rec.message });
                        report.riskLevel = 'HIGH';
                    }
                });

                // Blast Radius
                if (node.resolvedImports) {
                    // Reverse lookup for dependents logic is inside calculateRisk->calculateImpact
                    // But for PR report we want "Who depends on this PR?"
                    // We need to scan the graph for nodes importing THIS node.
                }
            } else {
                report.summary.push(`ℹ️ New file or not found in graph: ${shortName}`);
            }
        });

        // Calculate "Who needs to test?" (Reverse Dependencies)
        Object.values(graph).forEach(node => {
            const importsChangedFile = node.resolvedImports.some(imp =>
                files.some(f => imp.endsWith(f))
            );
            if (importsChangedFile) {
                impactedSet.add(node.id.split('/').pop());
            }
        });

        report.impactedModules = Array.from(impactedSet);

        // Final Score Logic
        if (totalRiskScore > 150 || report.violations.length > 0) report.riskLevel = 'HIGH';
        else if (totalRiskScore > 50) report.riskLevel = 'MEDIUM';

        report.score = totalRiskScore;

        res.json({ status: 'success', report });

    } catch (e) {
        console.error("PR Analysis failed", e);
        res.status(500).json({ error: e.message });
    }
});

export default router;
