export default function ListingsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8 animate-pulse">
      {/* Top Filter Bar Skeleton */}
      <div className="h-16 w-full rounded-2xl border border-slate-200 bg-white p-3 shadow-sm" />

      {/* Header & Result count Skeleton */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="h-7 w-64 rounded-lg bg-slate-200" />
          <div className="h-4 w-40 rounded bg-slate-100" />
        </div>
        <div className="h-9 w-44 rounded-xl bg-slate-200" />
      </div>

      {/* Grid of 6 Listings Skeleton */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="aspect-[16/10] w-full bg-slate-200" />
            <div className="p-4 space-y-3">
              <div className="flex justify-between items-center">
                <div className="h-6 w-28 rounded bg-slate-200" />
                <div className="h-4 w-12 rounded bg-slate-100" />
              </div>
              <div className="h-5 w-5/6 rounded bg-slate-200" />
              <div className="h-4 w-3/5 rounded bg-slate-100" />
              <div className="pt-2 border-t border-slate-100 flex gap-2">
                <div className="h-5 w-16 rounded bg-slate-100" />
                <div className="h-5 w-16 rounded bg-slate-100" />
                <div className="h-5 w-16 rounded bg-slate-100" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
