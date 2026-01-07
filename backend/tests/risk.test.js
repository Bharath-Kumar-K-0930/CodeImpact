
import assert from 'assert';
import { calculateRisk } from '../src/services/risk.js';

console.log("Running Risk Engine Tests...");

// Mock Graph Data
const mockGraph = {
    'fileA.js': { id: 'fileA.js', imports: [], exports: [], resolvedImports: ['fileB.js', 'fileC.js'] }, // Dep A relies on B, C
    'fileB.js': { id: 'fileB.js', imports: [], exports: [], resolvedImports: ['fileC.js'] },
    'fileC.js': { id: 'fileC.js', imports: [], exports: [], resolvedImports: [] },
    'src/core/utils.js': { id: 'src/core/utils.js', imports: [], exports: [], resolvedImports: [] } // Explicit 'core' in path
};

// Test 1: Leaf Node Risk
try {
    const result = calculateRisk(mockGraph, 'fileC.js', {});
    // Direct dependents (Impact): A, B rely on C. Impact Score should be > 0.
    // Length direct = 2. 2 * 10 = 20.
    assert.ok(result.details.impactScore >= 20, 'Impact score should reflect dependents');
    console.log("✅ Test 1 Passed: Impact Calculation");
} catch (e) {
    console.error("❌ Test 1 Failed:", e.message);
    process.exit(1);
}

// Test 2: Core Module Detection
try {
    const result = calculateRisk(mockGraph, 'src/core/utils.js', {});
    assert.strictEqual(result.details.isCore, true, 'Should detect core module path');
    const hasCaution = result.recommendations.some(r => r.type === 'CAUTION');
    assert.strictEqual(hasCaution, true, 'Should recommend CAUTION for core module');
    console.log("✅ Test 2 Passed: Core Detection");
} catch (e) {
    console.error("❌ Test 2 Failed:", e.message);
    process.exit(1);
}

// Test 3: Recommendation Engine (Missing Tests)
try {
    // fileA matches heuristics (no test file in graph).
    const result = calculateRisk(mockGraph, 'fileA.js', {});
    const hasTestRec = result.recommendations.some(r => r.type === 'TEST');
    // It depends on the risk level. fileA has 0 dependents, so Low impact. 
    // But Test Score is 100 (penalty).
    // Risk = (Depth*0.15) + (Impact*0.25) + (History*0.2) + (Test*0.3).
    // Test=100 -> 30pts. Impact=0 -> 0. Depth=0 -> 0. History=0 -> 0.
    // Total = 30. Risk Level = LOW.
    // Rec logic: `if (testScore > 50 && level !== 'LOW')`.
    // It returns LOW, so NO recommendation?
    // Let's force it to be Medium. Give it some fake history.

    const resultRisky = calculateRisk(mockGraph, 'fileA.js', { churn: 1, bugRate: 0.5 }); // High history
    console.log("DEBUG Result:", JSON.stringify(resultRisky, null, 2));
    const hasTestRecRisky = resultRisky.recommendations.some(r => r.type === 'TEST');
    assert.strictEqual(hasTestRecRisky, true, 'Should recommend tests for Risky files');
    console.log("✅ Test 3 Passed: Recommendation Logic");
} catch (e) {
    console.error("❌ Test 3 Failed:", e.message);
    process.exit(1);
}

console.log("\nAll Tests Passed Successfully! 🚀");
