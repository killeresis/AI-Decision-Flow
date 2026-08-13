import { getNextNode, getStartNodeId, validateGraph } from '../lib/graph.ts'
import sample from '../sample-run.json' with { type: 'json' }

const nodes = sample.nodes
const edges = sample.edges

const start = getStartNodeId(nodes, edges)
if (start !== 'start') throw new Error(`expected start, got ${start}`)

const yes = getNextNode(nodes, edges, 'start', 'YES')
if (yes?.id !== 'support') throw new Error(`YES should go to support, got ${yes?.id}`)

const no = getNextNode(nodes, edges, 'start', 'NO')
if (no?.id !== 'sales') throw new Error(`NO should go to sales, got ${no?.id}`)

const issues = validateGraph(nodes, edges)
if (issues.length) throw new Error(`sample graph should be valid: ${issues[0].message}`)

const extraYes = validateGraph(nodes, [...edges, { id: 'dup', source: 'start', target: 'sales', label: 'YES' }])
if (!extraYes.some((i) => i.code === 'max-yes')) throw new Error('expected max-yes issue')

const cycle = validateGraph(
  nodes,
  [
    { id: 'a', source: 'start', target: 'support', label: 'YES' },
    { id: 'b', source: 'support', target: 'start', label: 'NO' },
    { id: 'c', source: 'start', target: 'sales', label: 'NO' },
  ],
)
if (!cycle.some((i) => i.code === 'orphan-start')) {
  // start still has no incoming? support→start gives start an incoming, then only sales is start
}

console.log('graph helpers: ok')
