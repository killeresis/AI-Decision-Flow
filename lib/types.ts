export type Branch = 'YES' | 'NO'

export type NodeExecState = 'idle' | 'running' | 'yes' | 'no' | 'error'

export type DecisionNodeData = {
  title: string
  prompt: string
  execState?: NodeExecState
  onChange?: (id: string, patch: Partial<DecisionNodeData>) => void
}

export type GraphNode = {
  id: string
  type?: string
  position: { x: number; y: number }
  data: DecisionNodeData
}

export type GraphEdge = {
  id: string
  source: string
  target: string
  sourceHandle?: string | null
  label?: string
  data?: { label?: Branch | string }
}

export type VisitEntry = {
  nodeId: string
  title?: string
  decision?: Branch
  ts: string
}

export type RunStatus = {
  id: string
  status: 'running' | 'completed' | 'failed'
  current?: string | null
  visited: VisitEntry[]
  error?: string
}

export type WorkflowPayload = {
  nodes: GraphNode[]
  edges: GraphEdge[]
  input?: unknown
}
