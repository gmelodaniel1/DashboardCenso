export function ContextualStripSkeleton() {
  return (
    <div
      className="surface-contextual flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
      aria-hidden="true"
    >
      <div className="flex-1 space-y-2">
        <div className="skeleton-block h-3.5 w-32" />
        <div className="skeleton-block h-4 w-full max-w-xl" />
      </div>
      <div className="flex gap-2">
        <div className="skeleton-block h-8 w-28" />
        <div className="skeleton-block h-8 w-32" />
      </div>
    </div>
  )
}

export function KpiRowSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
      aria-label="Carregando indicadores principais"
    >
      {Array.from({ length: 5 }).map((_, idx) => (
        <div key={idx} className="card-surface flex flex-col justify-between gap-3 p-4">
          <div className="flex items-center justify-between">
            <div className="skeleton-block h-3.5 w-24" />
            <div className="skeleton-block h-5 w-5" />
          </div>
          <div className="skeleton-block h-8 w-20" />
          <div className="skeleton-block h-3 w-32" />
        </div>
      ))}
    </div>
  )
}

export function MapSectionSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      aria-label="Carregando seção do mapa interativo"
    >
      <div className="card-surface flex min-h-[420px] flex-col justify-between p-5 lg:col-span-7">
        <div className="flex items-center justify-between">
          <div className="skeleton-block h-5 w-48" />
          <div className="skeleton-block h-6 w-28" />
        </div>
        <div className="skeleton-block my-4 flex-1" />
        <div className="flex gap-4">
          <div className="skeleton-block h-3.5 w-32" />
          <div className="skeleton-block h-3.5 w-32" />
        </div>
      </div>

      <div className="card-surface flex min-h-[420px] flex-col gap-4 p-5 lg:col-span-5">
        <div className="flex items-center justify-between">
          <div className="skeleton-block h-5 w-40" />
          <div className="skeleton-block h-7 w-24" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="flex justify-between">
                <div className="skeleton-block h-3.5 w-28" />
                <div className="skeleton-block h-3.5 w-10" />
              </div>
              <div className="skeleton-block h-2 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function AnalyticsSectionSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      aria-label="Carregando gráficos analíticos"
    >
      <div className="card-surface flex min-h-[300px] flex-col gap-4 p-5 lg:col-span-7">
        <div className="skeleton-block h-5 w-56" />
        <div className="skeleton-block h-3.5 w-72" />
        <div className="skeleton-block mt-2 flex-1" />
      </div>
      <div className="card-surface flex min-h-[300px] flex-col gap-4 p-5 lg:col-span-5">
        <div className="skeleton-block h-5 w-44" />
        <div className="skeleton-block h-3.5 w-56" />
        <div className="skeleton-block mt-2 flex-1" />
      </div>
    </div>
  )
}
