import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartCard, ChartLegend } from '@/components/charts/chart-card'
import { axisProps, useChartTheme } from '@/components/charts/chart-theme'
import { ChartTooltip } from '@/components/charts/chart-tooltip'
import { formatNumber } from '@/lib/format'
import { ACTIVITY_CATEGORIES } from '../activity-events'
import { seriesByCategory } from '../activity.utils'

/** Color de cada categoría: las 6 series validadas + gris para "Sistema" (lo menos relevante). */
function categoryColors(theme) {
  return {
    estudios: theme.series[0],
    sesiones: theme.series[1],
    documentos: theme.series[2],
    live: theme.series[3],
    dictado: theme.series[4],
    musica: theme.series[5],
    sistema: theme.subtle,
  }
}

/** Barras apiladas por día y categoría a partir de GET /usage/activity. */
export function ActivityChart({ summary, loading, title = 'Eventos por día', description, className, height = 260 }) {
  const theme = useChartTheme()
  const colors = categoryColors(theme)
  const rows = useMemo(() => seriesByCategory(summary?.series), [summary])
  const totals = useMemo(() => {
    const sums = Object.fromEntries(ACTIVITY_CATEGORIES.map((c) => [c.key, 0]))
    for (const row of rows) for (const c of ACTIVITY_CATEGORIES) sums[c.key] += row[c.key]
    return sums
  }, [rows])
  const total = rows.reduce((sum, row) => sum + row.total, 0)
  const visible = ACTIVITY_CATEGORIES.filter((c) => totals[c.key] > 0)

  return (
    <ChartCard
      title={title}
      description={description ?? (summary ? `Últimos ${summary.days} días, por categoría` : undefined)}
      loading={loading && !summary}
      empty={!loading && total === 0}
      emptyDescription="No hay eventos en este período."
      height={height}
      className={className}
      legend={<ChartLegend items={visible.map((c) => ({ label: c.label, color: colors[c.key], value: formatNumber(totals[c.key]) }))} />}
      table={{
        columns: [{ key: 'label', header: 'Día' }, ...visible.map((c) => ({ key: c.key, header: c.label, align: 'right' })), { key: 'total', header: 'Total', align: 'right' }],
        rows: rows.map((row) => ({ ...row, key: row.date })),
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 4, left: -20, bottom: 0 }} barCategoryGap="20%">
          <CartesianGrid vertical={false} stroke={theme.grid} strokeWidth={1} />
          <XAxis dataKey="label" {...axisProps(theme)} interval="preserveStartEnd" minTickGap={24} />
          <YAxis allowDecimals={false} {...axisProps(theme)} width={44} />
          <Tooltip cursor={{ fill: theme.grid, fillOpacity: 0.4 }} content={<ChartTooltip />} />
          {visible.map((c, index) => (
            <Bar
              key={c.key}
              dataKey={c.key}
              name={c.label}
              stackId="eventos"
              fill={colors[c.key]}
              maxBarSize={28}
              radius={index === visible.length - 1 ? [3, 3, 0, 0] : 0}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
