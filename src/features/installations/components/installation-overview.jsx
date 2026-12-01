import { Activity, Cpu, FolderHeart, HardDrive, RadioTower, Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DescriptionList } from '@/components/ui/description-list'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { EventIcon } from '@/features/activity/components/event-icon'
import { activityByTypeRows } from '@/features/activity/activity.utils'
import { LANGUAGE_LABEL, VOICE_REPORT_STATE_META } from '@/lib/constants'
import { humanizeMacModel } from '@/lib/device-description'
import { formatGigabytes, formatMegabytes, formatNumber } from '@/lib/format'
import { ACCOUNT_TYPE_LABEL, LICENSE_STATE_LABEL, LIVE_NETWORK_LABEL, LIVE_STATUS_META, liveStatus, metaLabel, osLabel } from '../installations.utils'

function SectionCard({ icon: Icon, title, description, children, className }) {
  return (
    <Card className={className}>
      <CardHeader className="flex-row items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/20 text-fg-muted">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

const bool = (value, yes = 'Sí', no = 'No') => (value === true ? yes : value === false ? no : null)
const count = (value) => (value == null ? null : formatNumber(value))

function EquipmentCard({ meta }) {
  const model = meta.machine_model ? humanizeMacModel(meta.machine_model)?.label ?? meta.machine_model : null
  return (
    <SectionCard icon={Cpu} title="Equipo" description="Datos del equipo y de la app en su último envío.">
      <DescriptionList
        items={[
          { label: 'Sistema', value: osLabel(meta) },
          { label: 'Modelo', value: model },
          { label: 'Arquitectura', value: meta.arch },
          { label: 'Procesador', value: meta.cpu_cores != null ? `${formatNumber(meta.cpu_cores)} núcleos` : null },
          { label: 'Memoria', value: meta.ram_gb != null ? formatGigabytes(meta.ram_gb) : null },
          { label: 'Idioma de la app', value: meta.language ? LANGUAGE_LABEL[meta.language] ?? meta.language : null },
          { label: 'Tipo de cuenta', value: metaLabel(ACCOUNT_TYPE_LABEL, meta.account_type) },
          { label: 'Licencia según la app', value: metaLabel(LICENSE_STATE_LABEL, meta.license_state) },
        ]}
      />
    </SectionCard>
  )
}

function LiveCard({ item }) {
  const live = item.meta?.live ?? {}
  const status = LIVE_STATUS_META[liveStatus(item)]
  return (
    <SectionCard icon={RadioTower} title="MediFrame Live" description="Transmisión del estudio a otros dispositivos de la red local.">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {status ? (
            <Badge variant={status.tone} dot>
              {status.label}
            </Badge>
          ) : (
            <span className="text-sm text-fg-subtle">Sin datos de Live</span>
          )}
          {live.running === true && live.viewers != null && (
            <Badge variant="neutral">
              {formatNumber(live.viewers)} {live.viewers === 1 ? 'visor conectado' : 'visores conectados'}
            </Badge>
          )}
        </div>
        <DescriptionList
          items={[
            { label: 'Activado', value: bool(live.enabled) },
            { label: 'Servidor encendido', value: bool(live.running) },
            { label: 'Visores', value: count(live.viewers) },
            { label: 'Puerto', value: live.port != null ? String(live.port) : null },
            { label: 'Red', value: metaLabel(LIVE_NETWORK_LABEL, live.network) },
          ]}
        />
      </div>
    </SectionCard>
  )
}

function FeaturesCard({ meta }) {
  const features = meta.features ?? {}
  const dictation = features.dictation ? VOICE_REPORT_STATE_META[features.dictation] : null
  return (
    <SectionCard icon={Sparkles} title="Funciones" description="Funciones opcionales disponibles en esta instalación.">
      <DescriptionList
        items={[
          { label: 'Comandos de voz', value: bool(features.voice_commands, 'Activados', 'Desactivados') },
          {
            label: 'Dictado por voz',
            value: dictation ? (
              <Badge variant={dictation.tone} dot>
                {dictation.label}
              </Badge>
            ) : features.dictation ? (
              String(features.dictation)
            ) : null,
          },
        ]}
      />
    </SectionCard>
  )
}

function StorageCard({ meta }) {
  const storage = meta.storage ?? {}
  return (
    <SectionCard icon={HardDrive} title="Almacenamiento" description="Espacio que ocupa MediFrame en el equipo.">
      <DescriptionList
        items={[
          { label: 'Fotos y videos', value: storage.multimedia_mb != null ? formatMegabytes(storage.multimedia_mb) : null },
          { label: 'Base de datos', value: storage.database_mb != null ? formatMegabytes(storage.database_mb) : null },
          { label: 'Disco libre', value: storage.free_disk_gb != null ? formatGigabytes(storage.free_disk_gb) : null },
        ]}
      />
    </SectionCard>
  )
}

function ContentCard({ meta }) {
  const counts = meta.counts ?? {}
  const rows = [
    ['Fotos', counts.photos],
    ['Videos', counts.videos],
    ['Informes', counts.reports],
    ['Plantillas', counts.templates],
    ['Tipos de estudio', counts.study_types],
    ['Titulares', counts.main_users],
    ['Sub-usuarios', counts.sub_users],
  ]
  return (
    <SectionCard icon={FolderHeart} title="Contenido" description="Totales guardados en la base local de la app.">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {rows.map(([label, value]) => (
          <div key={label} className="rounded-lg bg-surface-2 p-3">
            <dt className="truncate text-xs text-fg-muted">{label}</dt>
            <dd className="text-xl font-semibold tabular-nums text-fg">{formatNumber(value)}</dd>
          </div>
        ))}
      </dl>
    </SectionCard>
  )
}

/** Conteo por tipo de evento de los últimos 30 días (activity_by_type del detalle). */
export function ActivityByTypeCard({ byType, loading, className }) {
  const rows = activityByTypeRows(byType)
  const total = rows.reduce((sum, row) => sum + row.count, 0)
  return (
    <SectionCard icon={Activity} title="Actividad 30 días" description={total ? `${formatNumber(total)} eventos por tipo.` : 'Eventos por tipo.'} className={className}>
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState compact icon={Activity} title="Sin eventos" description="Esta instalación no ha enviado eventos en los últimos 30 días." />
      ) : (
        <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {rows.map((row) => (
            <li key={row.type} className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2">
                <EventIcon type={row.type} className="h-7 w-7" />
                <span className="truncate text-sm text-fg">{row.label}</span>
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-fg">{formatNumber(row.count)}</span>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}

/** Tarjetas con los detalles que envía la app en `meta` (equipo, Live, funciones, almacenamiento, contenido). */
export function InstallationMetaCards({ item }) {
  const meta = item.meta
  if (!meta) return null
  return (
    <>
      <EquipmentCard meta={meta} />
      <LiveCard item={item} />
      <ContentCard meta={meta} />
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
        <StorageCard meta={meta} />
        <FeaturesCard meta={meta} />
      </div>
    </>
  )
}
