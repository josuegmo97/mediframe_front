import * as licensesApi from '@/api/licenses.api'
import { useLicenseUpdate } from '@/features/licenses/licenses.queries'

/** Nueva solicitud de términos: invalida las aceptaciones anteriores. */
export function useRequestLicenseTerms() {
  return useLicenseUpdate((id) => licensesApi.requestLicenseTerms(id))
}

export function useCancelLicenseTerms() {
  return useLicenseUpdate((id) => licensesApi.cancelLicenseTermsRequest(id))
}
