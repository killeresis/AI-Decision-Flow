'use client'

import {
  addEdge,
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Download, Play, Plus, Trash2, Upload } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import DecisionNode, { type DecisionFlowNode } from '@/components/workflow/DecisionNode'
import { edgeBranch, validateGraph } from '@/lib/graph'
import type { DecisionNodeData, GraphEdge, GraphNode, NodeExecState, RunStatus, VisitEntry } from '@/lib/types'

const STORAGE_KEY = 'ai-decision-flow:graph'
const nodeTypes = { decision: DecisionNode }

const defaultNodes: Node<DecisionNodeData, 'decision'>[] = [
  {
    id: 'start',
    type: 'decision',
    position: { x: 60, y: 160 },
    data: { title: 'Start', prompt: 'Is this a support request?' },
  },
  {
    id: 'support',
    type: 'decision',
    position: { x: 420, y: 40 },
    data: { title: 'Support', prompt: 'Route this to the support team.' },
  },
  {
    id: 'sales',
    type: 'decision',
    position: { x: 420, y: 280 },
    data: { title: 'Sales', prompt: 'Route this to the sales team.' },
  },
]

const defaultEdges: Edge[] = [
  styledEdge({
    id: 'e-yes',
    source: 'start',
    target: 'support',
    sourceHandle: 'YES',
    label: 'YES',
    data: { label: 'YES' },
  }),
  styledEdge({
    id: 'e-no',
    source: 'start',
    target: 'sales',
    sourceHandle: 'NO',
    label: 'NO',
    data: { label: 'NO' },
  }),
]

function styledEdge(edge: Edge): Edge {
  const branch = edgeBranch(edge as GraphEdge)
  return {
    ...edge,
    label: branch || edge.label,
    data: { ...edge.data, label: branch || edge.data?.label },
    style: { stroke: branch === 'NO' ? '#dc2626' : '#16a34a', strokeWidth: 2 },
    labelStyle: { fill: branch === 'NO' ? '#dc2626' : '#16a34a', fontWeight: 700, fontSize: 11 },
  }
}

function persistableNodes(nodes: Node<DecisionNodeData>[]): GraphNode[] {
  return nodes.map((n) => ({
    id: n.id,
    type: n.type,
    position: n.position,
    data: { title: n.data.title, prompt: n.data.prompt },
  }))
}

export default function FlowEditor() {
  return (
    <ReactFlowProvider>
      <EditorInner />
    </ReactFlowProvider>
  )
}

function EditorInner() {
  const [nodes, setNodes, onNodesChange] = useNodesState<DecisionFlowNode>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [hydrated, setHydrated] = useState(false)
  const [runInput, setRunInput] = useState('User says: I need help with my account.')
  const [runId, setRunId] = useState<string | null>(null)
  const [runStatus, setRunStatus] = useState<RunStatus | null>(null)
  const [logs, setLogs] = useState<VisitEntry[]>([])
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const attachHandlers = useCallback((list: Node<DecisionNodeData>[]): DecisionFlowNode[] => {
    return list.map((n) => ({
      ...n,
      type: 'decision',
      data: {
        ...n.data,
        onChange: (nodeId: string, patch: Partial<DecisionNodeData>) => {
          setNodes((curr) =>
            curr.map((node) =>
              node.id === nodeId ? { ...node, data: { ...node.data, ...patch } } : node,
            ),
          )
        },
      },
    }))
  }, [setNodes])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as { nodes?: GraphNode[]; edges?: Edge[] }
        if (parsed.nodes?.length) setNodes(attachHandlers(parsed.nodes))
        else setNodes(attachHandlers(defaultNodes))
        if (parsed.edges) setEdges(parsed.edges.map(styledEdge))
        else setEdges(defaultEdges)
      } else {
        setNodes(attachHandlers(defaultNodes))
        setEdges(defaultEdges)
      }
    } catch {
      setNodes(attachHandlers(defaultNodes))
      setEdges(defaultEdges)
    }
    setHydrated(true)
  }, [attachHandlers, setEdges, setNodes])

  useEffect(() => {
    if (!hydrated) return
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ nodes: persistableNodes(nodes), edges }))
  }, [nodes, edges, hydrated])

  const issues = useMemo(
    () => validateGraph(persistableNodes(nodes), edges as GraphEdge[]),
    [nodes, edges],
  )

  const onConnect = useCallback(
    (params: Connection) => {
      const branch = params.sourceHandle === 'NO' ? 'NO' : 'YES'
      const taken = edges.some((e) => e.source === params.source && edgeBranch(e as GraphEdge) === branch)
      if (taken) return
      setEdges((eds) =>
        addEdge(
          styledEdge({
            ...params,
            id: `e-${params.source}-${branch}-${Date.now()}`,
            label: branch,
            data: { label: branch },
            sourceHandle: branch,
          } as Edge),
          eds,
        ),
      )
    },
    [edges, setEdges],
  )

  const isValidConnection = useCallback(
    (c: Connection | Edge) => {
      const branch = c.sourceHandle === 'NO' ? 'NO' : 'YES'
      return !edges.some((e) => e.source === c.source && edgeBranch(e as GraphEdge) === branch)
    },
    [edges],
  )

  const addDecisionNode = () => {
    const id = crypto.randomUUID()
    setNodes((nds) =>
      attachHandlers([
        ...nds,
        {
          id,
          type: 'decision',
          position: { x: 180 + Math.random() * 220, y: 80 + Math.random() * 220 },
          data: { title: 'Decision', prompt: '' },
        },
      ]),
    )
  }

  const deleteSelected = () => {
    setNodes((nds) => nds.filter((n) => !n.selected))
    setEdges((eds) => eds.filter((e) => !e.selected))
  }

  const applyRunHighlight = useCallback(
    (status: RunStatus) => {
      const visitedIds = status.visited.map((v) => v.nodeId)
      const byId = new Map(status.visited.map((v) => [v.nodeId, v]))
      setNodes((nds) =>
        nds.map((n) => {
          let execState: NodeExecState = 'idle'
          if (status.status === 'failed' && status.current === n.id) execState = 'error'
          else if (status.current === n.id && status.status === 'running') execState = 'running'
          else if (byId.get(n.id)?.decision === 'YES') execState = 'yes'
          else if (byId.get(n.id)?.decision === 'NO') execState = 'no'
          return { ...n, data: { ...n.data, execState } }
        }),
      )
      setEdges((eds) =>
        eds.map((e) => {
          const traversed = visitedIds.some((id, i) => id === e.source && visitedIds[i + 1] === e.target)
          return { ...e, animated: traversed }
        }),
      )
    },
    [setEdges, setNodes],
  )

  const startRun = async () => {
    setError(null)
    if (issues.length > 0) {
      setError(issues[0].message)
      return
    }
    setLogs([])
    setRunStatus(null)
    setNodes((nds) => nds.map((n) => ({ ...n, data: { ...n.data, execState: 'idle' } })))
    setEdges((eds) => eds.map((e) => ({ ...e, animated: false })))

    const res = await fetch('/api/workflow/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nodes: persistableNodes(nodes), edges, input: runInput }),
    })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error || 'Failed to start run')
      return
    }
    setRunId(data.runId)
  }

  useEffect(() => {
    if (!runId) return
    const t = setInterval(async () => {
      const res = await fetch(`/api/workflow/status?runId=${runId}`)
      if (!res.ok) return
      const status = (await res.json()) as RunStatus
      setRunStatus(status)
      setLogs(status.visited || [])
      applyRunHighlight(status)
      if (status.status !== 'running') {
        clearInterval(t)
        setRunId(null)
        if (status.status === 'failed') setError(status.error || 'Run failed')
      }
    }, 700)
    return () => clearInterval(t)
  }, [runId, applyRunHighlight])

  const exportJson = () => {
    const blob = new Blob(
      [JSON.stringify({ nodes: persistableNodes(nodes), edges, input: runInput }, null, 2)],
      { type: 'application/json' },
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'workflow-export.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const importJson = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as { nodes?: GraphNode[]; edges?: Edge[]; input?: string }
      if (!parsed.nodes) throw new Error('missing nodes')
      setNodes(attachHandlers(parsed.nodes))
      setEdges((parsed.edges || []).map(styledEdge))
      if (typeof parsed.input === 'string') setRunInput(parsed.input)
      setError(null)
    } catch {
      setError('Invalid workflow JSON')
    }
  }

  return (
    <div className="flex gap-3">
      <div className="h-[640px] w-[70%] overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-2">
          <Button size="sm" onClick={addDecisionNode}>
            <Plus className="h-3.5 w-3.5" /> Add Decision
          </Button>
          <Button size="sm" variant="destructive" onClick={deleteSelected}>
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </Button>
          <Input
            className="max-w-xs"
            value={runInput}
            onChange={(e) => setRunInput(e.target.value)}
            placeholder="Run input"
          />
          <Button size="sm" onClick={startRun} disabled={!!runId}>
            <Play className="h-3.5 w-3.5" /> {runId ? 'Running…' : 'Start'}
          </Button>
          <div className="ml-auto flex gap-2">
            <Button size="sm" variant="outline" onClick={exportJson}>
              <Download className="h-3.5 w-3.5" /> Export JSON
            </Button>
            <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> Import JSON
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void importJson(f)
                e.target.value = ''
              }}
            />
          </div>
        </div>

        {error ? (
          <div className="border-b border-red-100 bg-red-50 px-3 py-1.5 text-xs text-red-700">{error}</div>
        ) : null}
        {issues.length > 0 && !error ? (
          <div className="border-b border-amber-100 bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
            {issues[0].message}
          </div>
        ) : null}

        <div className="h-[calc(100%-48px)]">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            isValidConnection={isValidConnection}
            nodeTypes={nodeTypes}
            fitView
            deleteKeyCode={['Backspace', 'Delete']}
          >
            <Background />
            <Controls />
            <MiniMap />
          </ReactFlow>
        </div>
      </div>

      <div className="h-[640px] w-[30%] overflow-auto rounded-xl border border-slate-200 bg-white p-3">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Execution Logs</h3>
          <Badge variant={runStatus?.status === 'failed' ? 'error' : runId ? 'running' : logs.length ? 'yes' : 'idle'}>
            {runStatus?.status || (runId ? 'running' : 'idle')}
          </Badge>
        </div>
        {logs.length === 0 ? (
          <p className="text-xs text-slate-500">No steps yet. Click Start to walk the graph.</p>
        ) : (
          <ol className="space-y-2">
            {logs.map((l, i) => (
              <li key={`${l.nodeId}-${i}`} className="rounded-md border border-slate-100 p-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">
                    {i + 1}. {l.title || l.nodeId}
                  </span>
                  <Badge variant={l.decision === 'NO' ? 'no' : 'yes'}>{l.decision}</Badge>
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  {l.ts ? new Date(l.ts).toLocaleTimeString() : ''}
                </div>
              </li>
            ))}
          </ol>
        )}
        {runStatus?.error ? <p className="mt-3 text-xs text-red-600">{runStatus.error}</p> : null}
      </div>
    </div>
  )
}
