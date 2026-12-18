export default function Loading() {
  return (
    <div className="min-h-screen bg-[#f8fafc] pb-16 text-slate-800">
      <div className="mx-auto max-w-[1640px] px-4 pt-8 sm:px-6 lg:px-10">
        <div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-3">
            <div className="h-7 w-72 animate-pulse rounded-full bg-slate-200" />
            <div className="h-8 w-96 max-w-full animate-pulse rounded-lg bg-slate-200" />
          </div>
          <div className="h-11 w-56 animate-pulse rounded-xl bg-slate-200" />
        </div>

        <div className="flex flex-col items-start gap-7 lg:flex-row">
          <aside className="w-full shrink-0 space-y-5 lg:w-[360px] lg:sticky lg:top-6">
            <div className="h-14 animate-pulse rounded-2xl border border-slate-200/80 bg-white" />
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-24 animate-pulse rounded-2xl border border-slate-200/80 bg-white"
              />
            ))}
          </aside>

          <main className="min-w-0 flex-1 space-y-6">
            <div className="h-28 animate-pulse rounded-2xl border border-slate-200/80 bg-white" />
            <div className="h-[500px] animate-pulse rounded-2xl border border-slate-200/80 bg-white" />
            <div className="h-[520px] animate-pulse rounded-2xl border border-slate-200/80 bg-white" />
          </main>
        </div>
      </div>
    </div>
  );
}
