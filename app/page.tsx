import FlowEditor from '@/components/workflow/FlowEditor'

export default function Page() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">AI Decision Flow</h1>
        <p className="text-sm text-slate-600">
          Build a YES/NO tree, then Start a run. Inngest walks each node with OpenAI and highlights the path.
        </p>
      </header>
      <FlowEditor />
    </div>
  )
}
