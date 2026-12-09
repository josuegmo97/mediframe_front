import { Activity, Blocks, Contact, FileCheck2, KeyRound, LayoutDashboard, LifeBuoy, Mic, MonitorSmartphone, PauseCircle, UserCircle, Users } from 'lucide-react'

/**
 * Única fuente de verdad de la navegación, agrupada por secciones (`label: null` = sin título).
 * `adminOnly` oculta el item a espectadores; los grupos que quedan vacíos no se muestran.
 */
export const NAV_GROUPS = [
  {
    label: null,
    items: [{ to: '/', label: 'Inicio', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Uso de la app',
    items: [
      { to: '/instalaciones', label: 'Instalaciones', icon: MonitorSmartphone, adminOnly: true },
      { to: '/actividad', label: 'Actividad', icon: Activity, adminOnly: true },
      { to: '/dictado', label: 'Dictado por voz', icon: Mic, adminOnly: true },
    ],
  },
  {
    label: 'Licencias',
    items: [
      { to: '/licencias', label: 'Licencias', icon: KeyRound, adminOnly: true },
      { to: '/licencias-en-pausa', label: 'Licencias en pausa', icon: PauseCircle, adminOnly: true },
      { to: '/terminos', label: 'Términos y condiciones', icon: FileCheck2, adminOnly: true },
      { to: '/modulos', label: 'Módulos', icon: Blocks, adminOnly: true },
    ],
  },
  {
    label: 'Atención',
    items: [
      { to: '/soporte', label: 'Soporte', icon: LifeBuoy, adminOnly: true },
      { to: '/contactos', label: 'Contactos', icon: Contact, adminOnly: true },
    ],
  },
  {
    label: 'Panel',
    items: [
      { to: '/usuarios', label: 'Usuarios del panel', icon: Users, adminOnly: true },
      { to: '/perfil', label: 'Mi perfil', icon: UserCircle },
    ],
  },
]

export function getNavGroups(isAdmin) {
  return NAV_GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => !item.adminOnly || isAdmin) })).filter((group) => group.items.length > 0)
}
