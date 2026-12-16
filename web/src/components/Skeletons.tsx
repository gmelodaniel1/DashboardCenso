export function KpiRowSkeleton() {
  return (
    <div
      className="panel-clean grid grid-cols-1 divide-y divide-border-line md:grid-cols-5 md:divide-x md:divide-y-0"
      aria-label="Carregando indicadores principais"
    >
      {Array.from({ length: 5 }).map((_, idx) => (
        <div key={idx} className="space-y-2 px-4 py-3">
          <div className="skeleton-clean h-3 w-24" />
          <div className="skeleton-clean h-7 w-16" />
          <div className="skeleton-clean h-3 w-28" />
        </div>
      ))}
    </div>
  )
}

export function CockpitMainSkeleton() {
  return (
    <div className="space-y-4">
      <KpiRowSkeleton />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-10">
        <div className="panel-clean flex h-[480px] flex-col justify-between p-4 lg:col-span-6 lg:h-[520px]">
          <div className="skeleton-clean h-4 w-52" />
          <div className="skeleton-clean my-3 flex-1" />
          <div className="skeleton-clean h-3 w-48" />
        </div>
        <div className="panel-clean flex h-[480px] flex-col gap-3 p-4 lg:col-span-4 lg:h-[520px]">
          <div className="skeleton-clean h-7 w-full" />
          {Array.from({ length: 7 }).map((_, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="skeleton-clean h-3 w-36" />
              <div className="skeleton-clean h-1.5 w-full" />
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="panel-clean h-[300px] p-4">
          <div className="skeleton-clean h-full w-full" />
        </div>
        <div className="panel-clean h-[300px] p-4">
          <div className="skeleton-clean h-full w-full" />
        </div>
      </div>
    </div>
  )
}
