import type { RolAdmin } from '@/types/admin'

export const PERMISOS_CATALOGO = [
  { id: 'ver_propiedades', label: 'Ver propiedades', grupo: 'Propiedades' },
  { id: 'editar_propiedades', label: 'Editar propiedades', grupo: 'Propiedades' },
  { id: 'publicar_propiedades', label: 'Publicar propiedades', grupo: 'Propiedades' },
  { id: 'eliminar_propiedades', label: 'Eliminar propiedades', grupo: 'Propiedades' },
  { id: 'ver_solicitudes', label: 'Ver solicitudes', grupo: 'Solicitudes' },
  { id: 'gestionar_solicitudes', label: 'Gestionar solicitudes', grupo: 'Solicitudes' },
  { id: 'asignar_solicitudes', label: 'Asignar solicitudes', grupo: 'Solicitudes' },
  { id: 'ver_usuarios', label: 'Ver usuarios', grupo: 'Usuarios' },
  { id: 'gestionar_usuarios', label: 'Gestionar usuarios', grupo: 'Usuarios' },
  { id: 'gestionar_roles', label: 'Gestionar roles', grupo: 'Usuarios' },
  { id: 'ver_reportes', label: 'Ver reportes', grupo: 'Reportes' },
  { id: 'exportar_datos', label: 'Exportar datos', grupo: 'Reportes' },
]

export const PERMISOS_POR_ROL: Record<RolAdmin, string[]> = {
  super_admin: PERMISOS_CATALOGO.map((p) => p.id),
  admin: [
    'ver_propiedades',
    'editar_propiedades',
    'publicar_propiedades',
    'ver_solicitudes',
    'gestionar_solicitudes',
    'asignar_solicitudes',
    'ver_usuarios',
    'ver_reportes',
  ],
  agente: ['ver_propiedades', 'editar_propiedades', 'ver_solicitudes', 'gestionar_solicitudes'],
  visor: ['ver_propiedades', 'ver_solicitudes', 'ver_reportes'],
}

/**
 * Permisos reales de la API (GET /usuarios/roles). Cada rol trae sus claves; aquí se
 * agrupan y se les pone nombre para mostrarlos en «Roles & Permisos».
 */
export const PERMISOS_API: Record<string, { label: string; grupo: string }> = {
  'propiedades:ver': { label: 'Ver propiedades', grupo: 'Propiedades' },
  'propiedades:editar': { label: 'Editar propiedades', grupo: 'Propiedades' },
  'propiedades:ver_interno': { label: 'Ver datos internos', grupo: 'Propiedades' },
  'propiedades:editar_interno': { label: 'Editar datos internos', grupo: 'Propiedades' },
  'propiedades:publicar': { label: 'Publicar y moderar', grupo: 'Propiedades' },
  'catalogos:gestionar': { label: 'Catálogos', grupo: 'Propiedades' },
  'solicitudes:gestionar': { label: 'Atender solicitudes', grupo: 'Solicitudes y CRM' },
  'avisos:enviar': { label: 'Enviar avisos', grupo: 'Solicitudes y CRM' },
  'prospectos:gestionar': { label: 'Prospectos (CRM)', grupo: 'Solicitudes y CRM' },
  'citas:gestionar': { label: 'Agenda de visitas', grupo: 'Solicitudes y CRM' },
  'usuarios:gestionar': { label: 'Usuarios y roles', grupo: 'Administración' },
  'auditoria:ver': { label: 'Bitácora de auditoría', grupo: 'Administración' },
  'dashboard:ver': { label: 'Dashboard y reportes', grupo: 'Administración' },
  'expedientes:ver': { label: 'Ver expedientes', grupo: 'Módulos del equipo' },
  'expedientes:validar': { label: 'Validar documentos', grupo: 'Módulos del equipo' },
  'resenas:moderar': { label: 'Moderar reseñas', grupo: 'Módulos del equipo' },
  'contratos:gestionar': { label: 'Contratos', grupo: 'Módulos del equipo' },
  'entregas:gestionar': { label: 'Actas de entrega', grupo: 'Módulos del equipo' },
  'cuenta:usar': { label: 'Cuenta del sitio', grupo: 'Sitio público' },
}

export const GRUPOS_PERMISOS_API = [...new Set(Object.values(PERMISOS_API).map((p) => p.grupo))]
