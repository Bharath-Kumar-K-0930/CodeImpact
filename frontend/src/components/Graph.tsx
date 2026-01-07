
'use client';

import { useCallback, useEffect, useMemo } from 'react';
import ReactFlow, {
    Background,
    Controls,
    useNodesState,
    useEdgesState,
    addEdge,
    MarkerType
} from 'reactflow';
import 'reactflow/dist/style.css';
import { FileIcon } from './FileIcon';

// Layout helper (basic random/force positioning or simpler dagre)
// For MVP we will just place them in a grid or random to verify connectivity
// For MVP we will just place them in a grid or random to verify connectivity
const initialNodes: any[] = [];
const initialEdges: any[] = [];

export default function DependencyGraph({ data, selectedId, onSelect, simulationMode = false }: { data: any, selectedId: string | null, onSelect: (id: string) => void, simulationMode?: boolean }) {
    const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

    // Transform API graph data to React Flow Format
    useEffect(() => {
        if (!data) return;

        const newNodes: any[] = [];
        const newEdges: any[] = [];
        const fileIds = Object.keys(data);

        // Simple positioning algorithm (Grid Layout)
        const cols = Math.ceil(Math.sqrt(fileIds.length));
        const spacing = 250;

        fileIds.forEach((fileId, index) => {
            const file = data[fileId];
            const col = index % cols;
            const row = Math.floor(index / cols);

            // Determine if node is in "Blast Radius" of selectedId
            // A node is in radius if:
            // 1. It IS the selected file
            // 2. It imports the selected file (Direct Dependent)
            // 3. The selected file imports IT (Direct Dependency) - optional but good context

            let isDimmed = false;
            let isHighlighted = false;

            if (selectedId) {
                const selectedNode = data[selectedId];
                const isSelected = fileId === selectedId;
                const isDirectDependent = selectedNode?.resolvedImports?.includes(fileId); // dependency of selected

                // Check reverse dependency (file imports selected)
                // In a real app we'd use the pre-calculated impact list, but here we can check edges
                const importsSelected = file.resolvedImports.includes(selectedId);

                if (isSelected || isDirectDependent || importsSelected) {
                    isHighlighted = true;
                } else {
                    isDimmed = true;
                }
            }

            // Node Color based on Risk
            const riskLevel = file.risk?.level || 'LOW';
            let bg = '#fff';
            let border = '#e2e8f0';
            let opacity = 1;

            if (isDimmed) {
                opacity = 0.3;
                border = '#f1f5f9';
            } else {
                if (fileId === selectedId) {
                    border = '#3b82f6';
                    bg = '#eff6ff';
                } else if (riskLevel === 'HIGH') {
                    border = '#fecaca';
                } else if (riskLevel === 'MEDIUM') {
                    border = '#fed7aa';
                }
            }

            newNodes.push({
                id: fileId,
                data: {
                    label: (
                        <div className="flex items-center gap-2">
                            <FileIcon fileName={fileId} className="w-4 h-4" />
                            <span className="font-bold">{fileId.split('/').pop()}</span>
                        </div>
                    )
                },
                position: { x: col * spacing, y: row * spacing },
                style: {
                    border: `2px solid ${border}`,
                    background: bg,
                    width: 180,
                    borderRadius: 8,
                    padding: 10,
                    fontSize: 12,
                    boxShadow: isDimmed ? 'none' : '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                    opacity: opacity,
                    transition: 'all 0.3s ease'
                }
            });

            // Edges
            file.resolvedImports.forEach((target: string) => {
                // 2. Identify Dependencies (Incoming & Outgoing)
                const isRelated = (!selectedId || fileId === selectedId || target === selectedId);
                const isIncoming = target === selectedId; // Something depends on ME

                // SIMULATION: If I am removed (Selected), incoming dependents break
                const isBroken = simulationMode && isIncoming;
                const isHighlighted = simulationMode ? isBroken : isRelated;

                // Dim edges if not connected to highlighted nodes
                const isEdgeRelevant = !selectedId || isHighlighted;

                newEdges.push({
                    id: `${fileId}-${target}`,
                    source: fileId,
                    target: target,
                    animated: true,
                    markerEnd: { type: MarkerType.ArrowClosed },
                    style: {
                        stroke: isBroken ? '#ef4444' : (isEdgeRelevant ? '#94a3b8' : '#e2e8f0'),
                        strokeWidth: isHighlighted ? 2 : 1,
                        opacity: isEdgeRelevant ? 1 : 0.2
                    }
                });

                if (isBroken) {
                    // Force Node Color to Red if it's broken
                    const nodeIndex = newNodes.findIndex(n => n.id === fileId);
                    if (nodeIndex !== -1) {
                        newNodes[nodeIndex].style.border = '2px solid #ef4444';
                        newNodes[nodeIndex].style.background = '#fef2f2';
                    }
                }
            });
        });

        setNodes(newNodes);
        setEdges(newEdges);
    }, [data, selectedId]);

    const onNodeClick = useCallback((event: any, node: any) => {
        onSelect(node.id);
    }, [onSelect]);

    return (
        <div className="w-full h-full bg-slate-50">
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeClick={onNodeClick}
                fitView
            >
                <Background color="#ccc" gap={20} />
                <Controls />
            </ReactFlow>
        </div>
    );
}

