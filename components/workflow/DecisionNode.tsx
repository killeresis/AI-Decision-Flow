'use client'

import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { DecisionNodeData, NodeExecState } from '@/lib/types'

export type DecisionFlowNode = Node<DecisionNodeData, 'decision'>

const stateStyles: Record<NodeExecState, string> = {
  idle: 'border-slate-200 bg-white',
  running: 'border-amber-400 bg-amber-50 shadow-[0_0_0_3px_rgba(245,158,11,0.25)]',
  yes: 'border-emerald-500 bg-emerald-50',
  no: 'border-red-500 bg-red-50',
  error: 'border-red-700 bg-red-100',
}

export default function DecisionNode({ id, data, selected }: NodeProps<DecisionFlowNode>) {
  const state: NodeExecState = data.execState || 'idle'

  return (
    <div
      className={cn(
        'w-[260px] rounded-xl border-2 p-3 shadow-sm',
        stateStyles[state],
        selected && 'ring-2 ring-slate-400',
      )}
    >
      <Handle type="target" position={Position.Left} className="!h-3 !w-3 !bg-slate-400" />

      <div className="mb-2 flex items-center justify-between gap-2">
        <input
          className="nodrag nopan w-full bg-transparent text-sm font-semibold outline-none"
          value={data.title}
          onChange={(e) => data.onChange?.(id, { title: e.target.value })}
          placeholder="Title"
        />
        <Badge variant={state}>{state}</Badge>
      </div>

      <textarea
        className="nodrag nopan h-20 w-full resize-none rounded-md border border-slate-200 bg-white p-2 text-xs outline-none focus:ring-2 focus:ring-slate-300"
        value={data.prompt}
        onChange={(e) => data.onChange?.(id, { prompt: e.target.value })}
        placeholder="Editable prompt for the YES/NO decision"
      />

      <div className="mt-2 flex justify-between text-[10px] font-semibold">
        <span className="text-emerald-600">YES</span>
        <span className="text-red-600">NO</span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        id="YES"
        style={{ top: '42%' }}
        className="!h-3 !w-3 !bg-emerald-500"
      />
      <Handle
        type="source"
        position={Position.Right}
        id="NO"
        style={{ top: '78%' }}
        className="!h-3 !w-3 !bg-red-500"
      />
    </div>
  )
}
