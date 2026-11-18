// ── CRM: prospectos y su historial de seguimiento ──

export type EtapaProspecto =
  'nuevo' | 'contactado' | 'en_visita' | 'en_oferta' | 'cerrado' | 'perdido'

export type TipoSeguimiento = 'llamada' | 'whatsapp' | 'correo' | 'visita' | 'nota'

export interface Prospecto {
  id: number
  nombre: string
  telefono: string | null
  email: string | null
  origen: string | null
  etapa: EtapaProspecto
  asesor_id: number | null
  presupuesto_min: string | null
  presupuesto_max: string | null
  propiedad_ids: number[]
  creado_en: string
  actualizado_en: string
}

export interface ProspectoForm {
  nombre: string
  telefono: string | null
  email: string | null
  origen: string | null
  asesor_id: number | null
  presupuesto_min: number | null
  presupuesto_max: number | null
  propiedad_ids: number[]
}

export interface Seguimiento {
  id: number
  tipo: TipoSeguimiento
  descripcion: string
  usuario_id: number | null
  fecha: string
}
