"use client"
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
  const [runId, setRunId] = useState<string | null>(null)
  const [runInput, setRunInput] = useState<string>('')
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

  const startRun = async () => {
    const body = { nodes, edges, input: runInput }
    const res = await fetch('/api/workflow/run', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const data = await res.json()
    if (data?.runId) setRunId(data.runId)
  }

  useEffect(() => {
    if (!runId) return
    const t = setInterval(async () => {
      const r = await fetch(`/api/workflow/status?runId=${runId}`).then((r) => r.json())
      if (r?.visited) {
        const visited = Array.isArray(r.visited) ? r.visited : []
        const visitedIds = visited.map((v: any) => v.nodeId || v)

        // update node styles based on state
        setNodes((nds) => nds.map((n) => {
          const isCurrent = r.current === n.id
          const wasVisited = visitedIds.includes(n.id)
          const entry = visited.find((v: any) => v.nodeId === n.id)
          let style: any = {}
          if (isCurrent) style = { background: '#fef3c7', border: '2px solid #f59e0b' } // running
          else if (wasVisited && entry?.decision === 'YES') style = { background: '#dcfce7', border: '2px solid #059669' }
          else if (wasVisited && entry?.decision === 'NO') style = { background: '#fee2e2', border: '2px solid #dc2626' }
          else style = {}
          return { ...n, style }
        }))

        // animate edges for traversed pairs
        const edgeAnimations = new Set<string>()
        for (let i = 0; i < visitedIds.length - 1; i++) {
          const a = visitedIds[i]
          const b = visitedIds[i+1]
          const match = edges.find((e) => e.source === a && e.target === b)
          if (match) edgeAnimations.add(match.id)
        }
        setEdges((eds) => eds.map((e) => ({ ...e, animated: edgeAnimations.has(e.id) })))

        // update logs panel state
        setLogs(visited.map((v: any) => ({ nodeId: v.nodeId, decision: v.decision, ts: v.ts })))
      }
      if (r?.status && r.status !== 'running') {
        clearInterval(t)
        setRunId(null)
      }
    }, 1000)
    return () => clearInterval(t)
  }, [runId, setNodes])

  const [logs, setLogs] = useState<{ nodeId: string; decision?: string; ts?: string }[]>([])
  return (
    <div style={{ display: 'flex', gap: 12 }}>
      <div style={{ width: '70%', height: 600, border: '1px solid #e5e7eb' }}>
        <div style={{ padding: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
          <button onClick={addDecisionNode}>Add Decision</button>
          <button onClick={deleteSelected}>Delete Selected</button>
          <input value={runInput} onChange={(e) => setRunInput(e.target.value)} placeholder="Run input (JSON or text)" style={{ marginLeft: 8 }} />
          <button onClick={startRun} style={{ marginLeft: 4 }}>Start</button>
          <div style={{ marginLeft: 8 }}>Edge label:</div>
          <button onClick={() => setEdgeLabel('YES')} style={{ background: edgeLabel === 'YES' ? '#d1fae5' : undefined }}>YES</button>
          <button onClick={() => setEdgeLabel('NO')} style={{ background: edgeLabel === 'NO' ? '#fee2e2' : undefined }}>NO</button>

          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
            <button onClick={() => {
              const data = { nodes, edges }
              const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
              const url = URL.createObjectURL(blob)
              const a = document.createElement('a')
              a.href = url
              a.download = 'workflow-export.json'
              a.click()
              URL.revokeObjectURL(url)
            }}>Export JSON</button>
            <label style={{ cursor: 'pointer', padding: '6px 8px', border: '1px solid #e5e7eb', borderRadius: 4 }}>
              Import JSON
              <input type="file" accept="application/json" style={{ display: 'none' }} onChange={async (e) => {
                const f = e.target.files?.[0]
                if (!f) return
                const text = await f.text()
                try {
                  const parsed = JSON.parse(text)
                  if (parsed.nodes) setNodes(parsed.nodes)
                  if (parsed.edges) setEdges(parsed.edges)
                } catch (err) {
                  alert('Invalid JSON')
                }
              }} />
            </label>
          </div>
        </div>

        <div style={{ height: 'calc(100% - 48px)' }}>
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
      </div>

      <div style={{ width: '30%', border: '1px solid #e5e7eb', padding: 8, height: 600, overflow: 'auto' }}>
        <h3>Execution Logs</h3>
        <div style={{ fontSize: 12, color: '#374151' }}>
          {logs.length === 0 ? <div>No logs yet</div> : logs.map((l, i) => (
            <div key={`${l.nodeId}-${i}`} style={{ padding: 6, borderBottom: '1px solid #f3f4f6' }}>
              <div style={{ fontWeight: 700 }}>{l.nodeId} — {l.decision}</div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>{l.ts}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
