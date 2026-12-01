import { http, unwrap } from './http'

/** Solo fullname, email y password son editables por el propio usuario. */
export function updateProfile(payload) {
  const body = {}
  for (const [key, value] of Object.entries(payload)) {
    if (value !== undefined) body[key] = value
  }
  return http.put('/users/profile', body).then(unwrap)
}
