import { useEffect, useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/cn'
import { normalizeApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import { useSetLicenseModule } from '../modules.queries'
import { MODULE_CHOICES, MODULE_LABEL, choiceLastDay, choiceToBody, formatDay, initialChoice, todayInCaracas, validateUntil } from '../modules.utils'

function summary(choice, lastDay) {
  if (choice === 'off') return 'Oculto en la app.'
  if (choice === 'permanent') return 'Visible sin vencimiento.'
  return lastDay ? `Visible hasta el ${formatDay(lastDay)} inclusive (hora de Venezuela).` : 'Elige hasta qué día estará visible.'
}

/**
 * Cambia un módulo de una licencia: Apagado | Permanente | 15 días | 30 días | Hasta fecha.
 * `owner` solo se usa en el subtítulo.
 */
export function ModuleDialog({ open, onOpenChange, licenseId, moduleKey, state, owner }) {
  const mutation = useSetLicenseModule()
  const [choice, setChoice] = useState('off')
  const [until, setUntil] = useState('')
  const [error, setError] = useState(null)
  const today = todayInCaracas()

  useEffect(() => {
    if (!open) return
    const initial = initialChoice(state)
    setChoice(initial.choice)
    setUntil(initial.until)
    setError(null)
  }, [open, state])

  const pending = mutation.isPending
  const untilError = choice === 'until' ? validateUntil(until) : null
  const lastDay = choiceLastDay(choice, until)

  const pick = (value) => {
    setChoice(value)
    setError(null)
    if (value === 'until' && !until) setUntil(today)
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    if (untilError) return setError(untilError)
    try {
      await mutation.mutateAsync({ licenseId, moduleKey, body: choiceToBody(choice, until) })
      toast.success(choice === 'off' ? `${MODULE_LABEL[moduleKey]} apagado` : `${MODULE_LABEL[moduleKey]} activado`)
      onOpenChange(false)
    } catch (err) {
      setError(normalizeApiError(err).message || 'No se pudo guardar el cambio.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent size="md">
        <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <DialogTitle>{MODULE_LABEL[moduleKey] ?? moduleKey}</DialogTitle>
            {owner && <DialogDescription>{owner}</DialogDescription>}
          </DialogHeader>

          <DialogBody className="space-y-4">
            <div role="radiogroup" aria-label="Disponibilidad" className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-surface-2 p-1 sm:grid-cols-5">
              {MODULE_CHOICES.map((option) => {
                const selected = option.value === choice
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => pick(option.value)}
                    className={cn(
                      'flex h-9 items-center justify-center rounded-md px-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                      option.value === 'until' && 'col-span-2 sm:col-span-1',
                      selected ? 'bg-surface text-fg shadow-sm' : 'text-fg-muted hover:text-fg'
                    )}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>

            {choice === 'until' && (
              <Input
                type="date"
                aria-label="Visible hasta (hora de Venezuela)"
                min={today}
                value={until}
                invalid={Boolean(error && untilError)}
                onChange={(event) => {
                  setUntil(event.target.value)
                  setError(null)
                }}
              />
            )}

            <p className="text-sm text-fg-muted">{summary(choice, lastDay)}</p>
            {error && <Alert variant="danger">{error}</Alert>}
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Cancelar
            </Button>
            <Button type="submit" loading={pending}>
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
