import type { Branch, GraphEdge, GraphNode } from './types'

export function edgeBranch(edge: GraphEdge): Branch | null {
  const raw = String(edge.sourceHandle || edge.label || edge.data?.label || '').toUpperCase()
  if (raw === 'YES' || raw === 'NO') return raw
  return null
}

export function getStartNodeId(nodes: GraphNode[], edges: GraphEdge[]): string | null {
  const incoming = new Set(edges.map((e) => e.target))
  const starts = nodes.filter((n) => !incoming.has(n.id))
  return starts.length === 1 ? starts[0].id : starts[0]?.id ?? null
}

export function getNextNodeId(edges: GraphEdge[], nodeId: string, choice: Branch): string | null {
  const found = edges.find((e) => e.source === nodeId && edgeBranch(e) === choice)
  return found ? found.target : null
}

export function getNextNode(
  nodes: GraphNode[],
  edges: GraphEdge[],
  nodeId: string,
  choice: Branch,
): GraphNode | null {
  const nextId = getNextNodeId(edges, nodeId, choice)
  if (!nextId) return null
  return nodes.find((n) => n.id === nextId) ?? null
}

export function getOutgoingEdges(edges: GraphEdge[], nodeId: string) {
  return edges.filter((e) => e.source === nodeId)
}

export type GraphIssue = { code: string; message: string }

export function validateGraph(nodes: GraphNode[], edges: GraphEdge[]): GraphIssue[] {
  const issues: GraphIssue[] = []
  if (nodes.length === 0) {
    issues.push({ code: 'empty', message: 'Add at least one decision node.' })
    return issues
  }

  const incoming = new Set(edges.map((e) => e.target))
  const starts = nodes.filter((n) => !incoming.has(n.id))

  if (starts.length === 0) {
    issues.push({
      code: 'orphan-start',
      message: 'No start node: every node has an incoming edge. Leave one node with no incoming edge.',
    })
  } else if (starts.length > 1) {
    issues.push({
      code: 'orphan-start',
      message: `Multiple start nodes (${starts.map((s) => s.data.title || s.id).join(', ')}). Connect extras so only one node has no incoming edge.`,
    })
  } else {
    const start = starts[0]
    const startOut = getOutgoingEdges(edges, start.id)
    if (startOut.length === 0 && nodes.length > 1) {
      issues.push({
        code: 'orphan-start',
        message: `Start node "${start.data.title || start.id}" has no outgoing edges.`,
      })
    }
  }

  for (const node of nodes) {
    const out = getOutgoingEdges(edges, node.id)
    const yes = out.filter((e) => edgeBranch(e) === 'YES')
    const no = out.filter((e) => edgeBranch(e) === 'NO')
    const unknown = out.filter((e) => edgeBranch(e) === null)
    const label = node.data.title || node.id
    if (yes.length > 1) {
      issues.push({ code: 'max-yes', message: `"${label}" has more than one YES out-edge.` })
    }
    if (no.length > 1) {
      issues.push({ code: 'max-no', message: `"${label}" has more than one NO out-edge.` })
    }
    if (unknown.length > 0) {
      issues.push({ code: 'edge-label', message: `"${label}" has an unlabeled out-edge. Use YES or NO.` })
    }
  }

  return issues
}
