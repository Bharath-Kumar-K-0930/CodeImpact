
/**
 * Risk Scoring Engine
 * Formula: Risk = (Depth * 0.2) + (Impact * 0.3) + (History * 0.2) + (Tests * 0.3)
 */

import { calculateImpact } from './impact.js';
import fs from 'fs';
import path from 'path';

// Load config synchronously for simplicity in MVP
const configPath = path.resolve(process.cwd(), 'src/config/risk-rules.json');
let config = { architecture: { forbidden: [] }, thresholds: { highRisk: 70 } };
try {
    if (fs.existsSync(configPath)) {
        config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    }
} catch (e) {
    console.error("Failed to load risk config", e);
}


export const calculateRisk = (graph, fileId, fileGitStats = {}) => {
    const node = graph[fileId];
    if (!node) return null;

    // 1. Calculate Impact (Blast Radius)
    const { direct, indirect } = calculateImpact(graph, fileId);

    const N_direct = direct.length;
    const N_indirect = indirect.length;

    // Score: Impact (Capped at 100)
    // Formula: (Direct * 10) + (Indirect * 5)
    const impactScore = Math.min(100, (N_direct * 10) + (N_indirect * 5));

    // 2. Dependency Depth (How deep is this file?)
    // A file with 0 imports is a Leaf (Depth 0). A file importing a Leaf is Depth 1.
    // For simplicity in MVP, we use "Incoming Depth" - how many layers deep is it needed?
    // Actually, "Depth" usually means "Low level utility" vs "High level controller".
    // Let's use inverted depth: High usage = High importance.
    // Re-using impact score logic partially here, or simplified:
    const depthScore = Math.min(100, (N_direct + N_indirect) * 2);

    // 3. History (Git Churn)
    // Input is now the specific stats for this file
    const fileGit = fileGitStats || { churn: 0, bugRate: 0 };
    const historyScore = Math.min(100, (fileGit.churn * 20) + (fileGit.bugRate * 50));

    // 4. Test Coverage
    // Rough heuristic: Does a file named `fileId.test.js` or `fileId.spec.js` exist?
    const hasTest = hasTestFile(graph, fileId);
    const testScore = hasTest ? 0 : 100; // Penalty: 100 if no test

    // 5. Core Module Detection
    const isCore = N_direct > 5 || fileId.includes('core') || fileId.includes('shared') || fileId.includes('utils') || fileId.includes('service') || fileId.includes('auth');
    const coreScore = isCore ? 100 : 0;

    // 5. Architecture Drift Analysis
    const violations = [];
    if (config.architecture && config.architecture.forbidden) {
        config.architecture.forbidden.forEach(rule => {
            if (fileId.includes(rule.from)) {
                node.imports.forEach(imp => {
                    if (imp.includes(rule.to)) violations.push(rule.message);
                });
                if (node.resolvedImports) {
                    node.resolvedImports.forEach(imp => {
                        if (imp.includes(rule.to)) violations.push(rule.message);
                    });
                }
            }
        });
    }

    // Weighted Formula
    // Risk Score = (Dependency Weight × 0.4) + (Change Frequency × 0.3) + (Test Coverage Weakness × 0.2) + (Core Logic Flag × 0.1)
    const weights = { dep: 0.4, churn: 0.3, test: 0.2, core: 0.1 };

    // Normalize Churn Score (0-1 -> 0-100)
    const churnScore = Math.min(100, (fileGit.churn || 0) * 100);

    let totalRisk = (depthScore * weights.dep) + (churnScore * weights.churn) + (testScore * weights.test) + (coreScore * weights.core);

    // Force HIGH for architecture violations
    if (violations.length > 0) totalRisk = 100;

    const level = getRiskLevel(totalRisk);

    // Generate Human-Readable Reason
    const reasons = [];
    if (isCore) reasons.push("Core file");
    if (N_direct > 0) reasons.push(`${N_direct} dependents`);
    if (testScore > 0) reasons.push("no tests");
    if (churnScore > 50) reasons.push("high churn");
    if (violations.length > 0) reasons.push("arch violation");

    // Fallback reason
    const reasonStr = reasons.length > 0 ? reasons.join(', ') : "Low complexity";

    const recommendations = [];
    // ... existing recommendations logic ...

    // Add Architecture Violations
    const uniqueViolations = [...new Set(violations)];
    uniqueViolations.forEach(msg => {
        recommendations.push({ type: 'VIOLATION', message: msg });
    });

    if (testScore > 50 && level !== 'LOW') {
        recommendations.push({ type: 'TEST', message: 'Add missing unit tests. This file is critical.' });
    }
    if (churnScore > 50) {
        recommendations.push({ type: 'REFACTOR', message: 'High churn detected. Consider refactoring.' });
    }
    if (impactScore > 60) {
        recommendations.push({ type: 'NOTIFY', message: `High Impact: Notify ${N_direct} dependent teams/owners.` });
    }
    if (isCore) {
        recommendations.push({ type: 'CAUTION', message: 'Core module modification. Run full regression suite.' });
    }

    // Hotspot Calculation
    const hotspotScore = Math.min(100, (historyScore * 0.6) + (impactScore * 0.4));

    return {
        score: Math.round(totalRisk),
        hotspotScore: Math.round(hotspotScore),
        details: {
            impactScore, // Keep for backward compat
            depthScore,
            historyScore,
            testScore,
            coreScore,
            directDependents: N_direct,
            indirectDependents: N_indirect,
            isCore,
            reason: reasonStr, // New Field for UI
            reasons: reasons // Expose raw array for filtering
        },
        level: level,
        recommendations: recommendations
    };
};

const getRiskLevel = (score) => {
    if (score <= (config.thresholds.mediumRisk || 30)) return 'LOW';
    if (score <= (config.thresholds.highRisk || 70)) return 'MEDIUM';
    return 'HIGH';
};

// Heuristic to check if a test file exists in the graph
const hasTestFile = (graph, filePath) => {
    // Simple check: same name with .test or .spec
    // D:/project/utils.js -> D:/project/utils.test.js
    const ext = filePath.split('.').pop();
    const basePath = filePath.slice(0, -(ext.length + 1));

    const candidates = [
        `${basePath}.test.${ext}`,
        `${basePath}.spec.${ext}`,
        `${basePath}.test.js`,
        `${basePath}.spec.js`,
        `${basePath}.test.ts`,
        `${basePath}.spec.ts`
    ];

    return candidates.some(c => graph[c] !== undefined);
};
