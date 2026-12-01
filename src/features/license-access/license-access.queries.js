import * as licensesApi from '@/api/licenses.api'
import { useLicenseUpdate } from '@/features/licenses/licenses.queries'

/** Pausa o reanuda una licencia en uso (actualiza lista y detalle de licencias). */
export function useSetLicensePaused() {
  return useLicenseUpdate(({ id, paused }) => licensesApi.setLicensePaused(id, paused))
}
