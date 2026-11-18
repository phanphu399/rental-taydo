export default function RootLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-12 animate-pulse">
      {/* Hero skeleton */}
      <div className="mx-auto max-w-4xl text-center space-y-4 pt-8">
        <div className="mx-auto h-6 w-48 rounded-full bg-slate-200" />
        <div className="mx-auto h-12 w-3/4 rounded-2xl bg-slate-200" />
        <div className="mx-auto h-4 w-1/2 rounded-lg bg-slate-100" />
        
        {/* Search bar skeleton */}
        <div className="mt-8 mx-auto h-16 max-w-3xl rounded-2xl bg-slate-200/80 shadow-sm" />
      </div>

      {/* Grid of cards skeleton */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 pt-6">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="aspect-[16/10] w-full bg-slate-200" />
            <div className="p-4 space-y-3">
              <div className="flex justify-between">
                <div className="h-6 w-24 rounded bg-slate-200" />
                <div className="h-4 w-12 rounded bg-slate-100" />
              </div>
              <div className="h-5 w-4/5 rounded bg-slate-200" />
              <div className="h-4 w-3/5 rounded bg-slate-100" />
              <div className="pt-2 border-t border-slate-100 flex gap-2">
                <div className="h-5 w-14 rounded bg-slate-100" />
                <div className="h-5 w-14 rounded bg-slate-100" />
                <div className="h-5 w-14 rounded bg-slate-100" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
