import { LICENSE_STATUS } from '@/lib/constants'
import { effectiveLicenseStatus } from '@/lib/license-code'

/** Pausada por un administrador: la app la trata como "cuenta en mantenimiento". */
export function isLicensePaused(license, now = Date.now()) {
  return Boolean(license?.paused) && effectiveLicenseStatus(license, now) === LICENSE_STATUS.IN_USE
}
