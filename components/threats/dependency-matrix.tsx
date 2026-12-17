import { INFRASTRUCTURE } from '@/lib/data'
import { SEVERITY_BG, SEVERITY_TEXT } from '@/lib/severity'
import { cn } from '@/lib/utils'

const SHORT: Record<string, string> = {
  grid: 'GRD',
  food: 'FOD',
  water: 'WTR',
  telecom: 'TEL',
  finance: 'FIN',
  fuel: 'FUL',
  pharma: 'PHA',
  transport: 'TRN',
  health: 'HLT',
  cyber: 'CYB',
}

export function DependencyMatrix() {
  const sectors = INFRASTRUCTURE
  const dependents = (id: string) => sectors.filter((s) => s.dependsOn.includes(id)).length

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0.5 text-[10px]">
          <caption className="sr-only">Infrastructure dependency matrix. Rows depend on columns.</caption>
          <thead>
            <tr>
              <th scope="col" className="w-28 text-left font-mono font-normal text-muted-foreground">
                depends on →
              </th>
              {sectors.map((s) => (
                <th key={s.id} scope="col" className={cn('font-mono font-semibold', SEVERITY_TEXT[s.severity])} title={s.name}>
                  {SHORT[s.id]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sectors.map((row) => (
              <tr key={row.id}>
                <th scope="row" className="truncate pr-2 text-left text-[11px] font-medium whitespace-nowrap">
                  {row.name}
                </th>
                {sectors.map((col) => {
                  const dep = row.dependsOn.includes(col.id)
                  const self = row.id === col.id
                  return (
                    <td key={col.id} className="p-0">
                      <div
                        className={cn(
                          'mx-auto flex size-5 items-center justify-center rounded-[2px]',
                          self ? 'bg-muted/40' : dep ? cn(SEVERITY_BG[col.severity], 'opacity-80') : 'bg-muted/60',
                        )}
                        title={dep ? `${row.name} depends on ${col.name}` : undefined}
                      >
                        {dep && <span className="sr-only">depends</span>}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {[...sectors]
          .sort((a, b) => dependents(b.id) - dependents(a.id))
          .slice(0, 3)
          .map((s) => (
            <div key={s.id} className="rounded-md border bg-surface p-2.5">
              <p className="text-[10px] tracking-wide text-muted-foreground uppercase">Single point of failure</p>
              <p className="mt-0.5 text-xs font-semibold">{s.name}</p>
              <p className="font-mono text-[11px] text-muted-foreground tabular">{dependents(s.id)} dependent sectors</p>
            </div>
          ))}
      </div>
    </div>
  )
}
