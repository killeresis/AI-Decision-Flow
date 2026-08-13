import React, { useCallback, useEffect, useState } from 'react'
import ReactFlow, {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  Connection,
  Edge,
  Node,
  NodeChange,
  EdgeChange,
  Controls,
  useNodesState,
  useEdgesState,
} from 'reactflow'
import 'reactflow/dist/style.css'
import DecisionNode from './DecisionNode'

const NODE_STORAGE_KEY = 'ai:nodes'
const EDGE_STORAGE_KEY = 'ai:edges'

const nodeTypes = { decision: DecisionNode }

export default function FlowEditor() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node[]>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge[]>([])

  useEffect(() => {
    const rawNodes = localStorage.getItem(NODE_STORAGE_KEY)
    const rawEdges = localStorage.getItem(EDGE_STORAGE_KEY)
    if (rawNodes) setNodes(JSON.parse(rawNodes))
    if (rawEdges) setEdges(JSON.parse(rawEdges))
  }, [setNodes, setEdges])

  useEffect(() => {
    localStorage.setItem(NODE_STORAGE_KEY, JSON.stringify(nodes))
  }, [nodes])

  useEffect(() => {
    localStorage.setItem(EDGE_STORAGE_KEY, JSON.stringify(edges))
  }, [edges])

  const [edgeLabel, setEdgeLabel] = useState<'YES' | 'NO'>('YES')

  const onConnect = useCallback((params: Edge | Connection) => {
    // Enforce YES/NO maximum per source
    const src = (params as any).source
    const existing = edges.filter((e) => e.source === src)
    const typeLabel = edgeLabel || 'YES'
    const hasSame = existing.some((e) => (e.data?.label || '').toUpperCase() === typeLabel)
    if (hasSame) return // ignore extra connects of same label

    const newEdge = {
      ...(params as Edge),
      id: `e${Math.random().toString(36).slice(2, 9)}`,
      style: { stroke: typeLabel === 'YES' ? 'green' : 'red' },
      data: { label: typeLabel },
      label: typeLabel,
    }

    setEdges((eds) => addEdge(newEdge as Edge, eds))
  }, [edges, setEdges, edgeLabel])

  const onNodesChangeWrapped = (changes: NodeChange[]) => {
    onNodesChange(changes)
  }

  const onEdgesChangeWrapped = (changes: EdgeChange[]) => {
    setEdges((eds) => applyEdgeChanges(changes, eds))
  }

  const addDecisionNode = () => {
    const id = `${Date.now()}`
    const newNode: Node = {
      id,
      position: { x: 250 + Math.random() * 200, y: 100 + Math.random() * 200 },
      data: { title: 'Decision', prompt: '', onChange: (nodeId: string, data: any) => {
        setNodes((nds) => nds.map((n) => n.id === nodeId ? { ...n, data } : n))
      } },
      type: 'decision',
    }
    setNodes((nds) => nds.concat(newNode))
  }

  const deleteSelected = () => {
    // simple: clear all selected nodes/edges
    setNodes((nds) => nds.filter((n) => !n.selected))
    setEdges((eds) => eds.filter((e) => !e.selected))
  }

  // Simple validation: prevent orphan start (node with no incoming marked as start)
  // and ensure at most one YES and one NO per node enforced on connect

  return (
    <div style={{ height: 600, border: '1px solid #e5e7eb' }}>
      <div style={{ padding: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
        <button onClick={addDecisionNode}>Add Decision</button>
        <button onClick={deleteSelected}>Delete Selected</button>
        <div style={{ marginLeft: 8 }}>Edge label:</div>
        <button onClick={() => setEdgeLabel('YES')} style={{ background: edgeLabel === 'YES' ? '#d1fae5' : undefined }}>YES</button>
        <button onClick={() => setEdgeLabel('NO')} style={{ background: edgeLabel === 'NO' ? '#fee2e2' : undefined }}>NO</button>
      </div>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChangeWrapped}
        onEdgesChange={onEdgesChangeWrapped}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
      >
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  )
}
