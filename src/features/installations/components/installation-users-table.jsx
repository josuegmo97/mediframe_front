import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { DataTable } from '@/components/ui/data-table'
import { EmptyState } from '@/components/ui/empty-state'
import { RelativeTime } from '@/components/ui/relative-time'
import { APP_USER_KIND_LABEL, appUserLabels, userActivitySummary } from '@/features/activity/activity.utils'
import { formatNumber } from '@/lib/format'
import { licenseDisplayName } from '@/lib/license-resolution'

/** "Titular 1 · Dra. Ana Pérez": el médico sale de la licencia que la app informa para ese titular. */
function UserName({ user, label }) {
  const license = user.license
  const doctor = license ? licenseDisplayName(license) : null
  return (
    <span className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
      <span className="whitespace-nowrap font-medium text-fg">{label}</span>
      {doctor && (
        <>
          <span className="text-fg-subtle" aria-hidden="true">·</span>
          {license.id ? (
            <Link to={`/licencias/${license.id}`} onClick={(event) => event.stopPropagation()} className="truncate text-fg-muted underline-offset-2 hover:text-primary hover:underline">
              {doctor}
            </Link>
          ) : (
            <span className="truncate text-fg-muted">{doctor}</span>
          )}
        </>
      )}
    </span>
  )
}

function KindCell({ user, parentLabel }) {
  const kind = APP_USER_KIND_LABEL[user.kind]
  if (!kind) return <span className="text-fg-subtle">—</span>
  return (
    <div className="min-w-0">
      <Badge variant={user.kind === 'owner' ? 'info' : 'neutral'}>{kind}</Badge>
      {user.kind === 'sub' && parentLabel && <p className="mt-1 text-xs text-fg-subtle">de {parentLabel}</p>}
    </div>
  )
}

function StateCell({ user }) {
  if (user.disabled) return <Badge variant="warning" dot>Deshabilitado</Badge>
  if (!user.in_snapshot) {
    return (
      <span title="No aparece en el último envío de la app; puede haber sido eliminado.">
        <Badge variant="outline">Solo actividad</Badge>
      </span>
    )
  }
  return <Badge variant="success" dot>Habilitado</Badge>
}

const num = (value) => <span className="tabular-nums text-fg">{formatNumber(value)}</span>

function UserCard({ user, label, parentLabel }) {
  const summary = userActivitySummary(user.by_type)
  return (
    <article className="rounded-xl border border-border bg-surface p-4 shadow-card dark:shadow-none">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-fg">
            <UserName user={user} label={label} />
          </p>
          <p className="text-xs text-fg-subtle">
            Última actividad <RelativeTime value={user.last_seen_at} className="text-fg-subtle" />
          </p>
        </div>
        <StateCell user={user} />
      </div>
      <div className="mt-2">
        <KindCell user={user} parentLabel={parentLabel} />
      </div>
      <dl className="mt-3 grid grid-cols-4 gap-2 text-center">
        {[
          ['Pacientes', user.patients],
          ['Historias', user.histories],
          ['Fotos', user.photos],
          ['Eventos', user.events],
        ].map(([title, value]) => (
          <div key={title} className="rounded-lg bg-surface-2 py-2">
            <dd className="text-base font-semibold tabular-nums text-fg">{formatNumber(value)}</dd>
            <dt className="text-[11px] text-fg-subtle">{title}</dt>
          </div>
        ))}
      </dl>
      {summary && <p className="mt-3 text-xs text-fg-muted">{summary}</p>}
    </article>
  )
}

/**
 * Desglose por usuario de la app (GET /usage/:deviceId → users). Los usuarios son anónimos:
 * se numeran "Titular N" / "Sub-usuario N" según el orden que envía la app.
 */
export function InstallationUsersTable({ users, loading, onSelectUser }) {
  const labels = useMemo(() => appUserLabels(users), [users])
  const rows = users ?? []
  const labelOf = (user) => labels.get(user.ref)?.label ?? '—'
  const parentOf = (user) => labels.get(user.ref)?.parentLabel ?? null

  const columns = [
    { key: 'user', header: 'Usuario', cell: (user) => <UserName user={user} label={labelOf(user)} /> },
    { key: 'kind', header: 'Tipo', cell: (user) => <KindCell user={user} parentLabel={parentOf(user)} /> },
    { key: 'state', header: 'Estado', hideBelow: 'lg', cell: (user) => <StateCell user={user} /> },
    { key: 'patients', header: 'Pacientes', align: 'right', cell: (user) => num(user.patients) },
    { key: 'histories', header: 'Historias', align: 'right', cell: (user) => num(user.histories) },
    { key: 'photos', header: 'Fotos', align: 'right', hideBelow: 'xl', cell: (user) => num(user.photos) },
    { key: 'videos', header: 'Videos', align: 'right', hideBelow: 'xl', cell: (user) => num(user.videos) },
    { key: 'events', header: 'Eventos 90 d', align: 'right', cell: (user) => num(user.events) },
    { key: 'last', header: 'Última actividad', hideBelow: 'md', cell: (user) => <RelativeTime value={user.last_seen_at} /> },
    {
      key: 'summary',
      header: 'Resumen 90 d',
      hideBelow: 'xl',
      cell: (user) => <span className="text-xs text-fg-muted">{userActivitySummary(user.by_type) || '—'}</span>,
    },
  ]

  return (
    <div className="space-y-3">
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(user) => user.ref}
        loading={loading}
        skeletonRows={3}
        caption="Usuarios de la app en esta instalación"
        onRowClick={onSelectUser ? (user) => onSelectUser(user.ref) : undefined}
        renderCard={(user) => (
          <div
            role={onSelectUser ? 'button' : undefined}
            tabIndex={onSelectUser ? 0 : undefined}
            onClick={onSelectUser ? () => onSelectUser(user.ref) : undefined}
            onKeyDown={
              onSelectUser
                ? (event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      onSelectUser(user.ref)
                    }
                  }
                : undefined
            }
            className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <UserCard user={user} label={labelOf(user)} parentLabel={parentOf(user)} />
          </div>
        )}
        emptyState={<EmptyState icon={Users} title="Sin datos por usuario" description="Esta instalación aún no envía el desglose por titular y sub-usuario." />}
      />
      {rows.length > 0 && (
        <p className="text-xs text-fg-subtle">
          La app no envía nombres: cada usuario se identifica de forma anónima. Los conteos de pacientes, historias, fotos y videos vienen del último envío; los eventos, de los últimos 90 días. Selecciona un usuario para ver su actividad.
        </p>
      )}
    </div>
  )
}
