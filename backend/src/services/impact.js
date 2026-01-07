
/**
 * Impact Analysis Service
 * Calculates Direct and Indirect dependents (Reverse Dependency Graph)
 */

export const calculateImpact = (graph, targetFileId) => {
    // 1. Build Reverse Graph (Who imports me?)
    // This could be cached, but for MVP we build it on the fly or pass it in
    // Efficient way: Pre-calculate reverse edges once during graph build, but here we iterate.

    const reverseGraph = {}; // File -> [Files that import it]

    Object.values(graph).forEach(node => {
        node.resolvedImports.forEach(importedPath => {
            if (!reverseGraph[importedPath]) reverseGraph[importedPath] = [];
            reverseGraph[importedPath].push(node.id); // 'node.id' imports 'importedPath'
        });
    });

    const directDependents = reverseGraph[targetFileId] || [];
    const allIndirect = new Set();

    // BFS for indirect
    const queue = [...directDependents];
    const visited = new Set([targetFileId, ...directDependents]);

    while (queue.length > 0) {
        const current = queue.shift();

        const parents = reverseGraph[current] || [];
        parents.forEach(p => {
            if (!visited.has(p)) {
                visited.add(p);
                allIndirect.add(p);
                queue.push(p);
            }
        });
    }

    return {
        direct: directDependents,
        indirect: Array.from(allIndirect),
        reverseGraph // returning this optionally for visualization
    };
};
