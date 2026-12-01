/**
 * Tipos de dominio (JSDoc) que devuelve la API. Solo para autocompletado del editor.
 *
 * @typedef {Object} User
 * @property {string} _id
 * @property {string} username
 * @property {string} fullname
 * @property {string} [email]
 * @property {1|2} role        1 = administrador, 2 = espectador
 * @property {0|1} status      0 = inactivo, 1 = activo
 * @property {string} created_at
 * @property {string} updated_at
 *
 * @typedef {Object} License
 * @property {string} _id
 * @property {string} code                16 caracteres (nuevos: 16 dígitos)
 * @property {string|null} device         UUID de la máquina o null si está disponible
 * @property {string|null} description
 * @property {string} owner_name
 * @property {string} owner_phone
 * @property {string} owner_identification
 * @property {string} owner_email
 * @property {string} device_description  "Mac=Model:MacBookPro18,3|ComputerName:X|Arch:arm64"
 * @property {string} version             versión de la app cliente
 * @property {1|2|3} status               1 disponible, 2 en uso, 3 expirada
 * @property {number} days_permission
 * @property {string|null} expired_at
 * @property {number|null} days_remaining
 * @property {{_id: string, username: string, fullname: string}|string} created_by
 * @property {string} created_at
 * @property {string} updated_at
 *
 * @typedef {Object} SupportMessage
 * @property {string} _id
 * @property {string} device
 * @property {string} message
 * @property {string} version
 * @property {0|1} status                 0 pendiente, 1 atendido
 * @property {string|null} install_id     cuenta del Mac que escribió (apps ≥ 3.4)
 * @property {string|null} license_code   licencia del usuario que escribió (apps ≥ 3.4)
 * @property {string} created_at
 *
 * @typedef {Object} InstallationLicense
 * @property {string} code
 * @property {string} owner_name
 * @property {string} owner_email
 * @property {string} owner_phone
 * @property {string} owner_identification
 * @property {string} device_description
 * @property {1|2|3} status
 * @property {string} status_text
 * @property {number} days_permission
 * @property {string|null} expired_at
 * @property {number|null} days_remaining
 * @property {string} version
 *
 * @typedef {Object} Installation      una cuenta del SO con MediFrame (GET /usage); un Mac puede tener varias
 * @property {string} device_id           hardware (compartido entre cuentas del mismo Mac)
 * @property {string|null} install_id     cuenta; null en apps < 3.4
 * @property {string} installation_key    `device_id` o `device_id~install_id` (URLs y filtros)
 * @property {number} device_installations  cuentas con MediFrame en el mismo equipo
 * @property {{id:string|null, code:string, owner_name:string, device_description:string, status:number}[]} licenses  candidatas
 * @property {boolean} license_ambiguous  varias licencias en uso en el equipo y la cuenta no informa cuál: `license` es null
 * @property {string} version
 * @property {'patients'|'histories'|'users'|'pdf'|'flush'|'study'|'export'|'live'|'session'} trigger
 * @property {number} patients
 * @property {number} histories
 * @property {number} users
 * @property {number} pdf
 * @property {Object|null} meta          detalles del equipo (null en apps viejas): os, os_version, machine_model, arch,
 *                                        cpu_cores, ram_gb, language, account_type, license_state, counts, live, features, storage, users
 * @property {{events:number, last_event_at:string|null, last_event_type:string|null, active_users:number}} activity  últimos 30 días
 * @property {string} received_at
 * @property {string} created_at
 * @property {string} updated_at
 * @property {InstallationLicense|null} license   resuelta por el backend (sin `id`; buscarlo en `licenses`)
 *
 * @typedef {Object} InstallationUser     desglose por usuario de la app (GET /usage/:deviceId → users)
 * @property {string} ref                 hash anónimo
 * @property {{id:string|null, code:string, owner_name:string}|null} license  licencia del titular (solo titulares)
 * @property {'owner'|'sub'|null} kind
 * @property {string|null} parent_ref
 * @property {boolean} disabled
 * @property {number|null} patients
 * @property {number|null} histories
 * @property {number|null} photos
 * @property {number|null} videos
 * @property {boolean} in_snapshot
 * @property {number} events              últimos 90 días
 * @property {string|null} last_seen_at
 * @property {Record<string, number>} by_type
 *
 * @typedef {Object} ActivityEvent        GET /usage/events
 * @property {string} id
 * @property {string} event_id
 * @property {string} device_id
 * @property {string} type
 * @property {string} occurred_at
 * @property {string} received_at
 * @property {string|null} user_ref
 * @property {'owner'|'sub'|null} user_kind
 * @property {string} version
 * @property {Record<string, number|boolean|string>} props
 * @property {{code:string, owner_name:string, device_description:string, status:number}|null} license
 *
 * @typedef {Object} Contact
 * @property {string} _id
 * @property {string} name
 * @property {string} specialty
 * @property {string} institution
 * @property {string} email
 * @property {string} phone
 * @property {string} interest
 * @property {0|1} status                 0 pendiente, 1 contactado
 * @property {string} created_at
 */

export {}
