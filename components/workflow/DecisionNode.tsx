import React from 'react'
import { NodeProps } from 'reactflow'

export default function DecisionNode({ data, id }: NodeProps) {
  const onChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (data?.onChange) data.onChange(id, { ...data, prompt: e.target.value })
  }

  return (
    <div style={{ padding: 8, border: '1px solid #e5e7eb', borderRadius: 6, background: '#fff' }}>
      <div style={{ fontWeight: 700 }}>{data?.title || 'Decision'}</div>
      <textarea
        value={data?.prompt || ''}
        onChange={onChange}
        placeholder="Editable prompt"
        style={{ width: 240, height: 80, marginTop: 8 }}
      />
    </div>
  )
}
