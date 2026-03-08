import { Grid } from '@/components/Grid';

export default function DocumentPage({ params }: { params: { id: string } }) {
  // Wait for React to resolve params (Next 15+ handles it properly, but here we can just use the prop)
  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 overflow-hidden">
      <div className="border-b bg-white px-4 py-2 flex items-center justify-between shadow-sm">
        <h2 className="text-xl font-semibold text-gray-800 tracking-tight">
          Spreadsheet Editor
        </h2>
        {/* We can add active users presence here */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">Saving...</span>
        </div>
      </div>
      
      {/* The actual scrollable grid area */}
      <div className="flex-1 overflow-auto relative bg-[#f1f3f4]">
        <Grid docId={params.id} />
      </div>
    </div>
  );
}
