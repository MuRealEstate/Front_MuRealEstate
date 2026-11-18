/**
 * CRM de prospectos: `/prospectos` y su historial `/prospectos/{id}/seguimientos`.
 *
 * Sin `VITE_API_URL` trabaja en memoria con unos prospectos de ejemplo, igual que
 * el resto de los servicios del panel.
 */
import { ApiError, http, mockDelay, USE_MOCKS } from './http'
import type {
  EtapaProspecto,
  Prospecto,
  ProspectoForm,
  Seguimiento,
  TipoSeguimiento,
} from '@/types/crm'

export interface CitaDeProspecto {
  id: number
  propiedad_id: number
  fecha_hora: string
  estado: string
}

/** Etapas a las que puede pasar un prospecto (mismas reglas que la API). */
export const TRANSICIONES_ETAPA: Record<EtapaProspecto, EtapaProspecto[]> = {
  nuevo: ['contactado', 'perdido'],
  contactado: ['en_visita', 'perdido'],
  en_visita: ['en_oferta', 'contactado', 'perdido'],
  en_oferta: ['cerrado', 'perdido'],
  cerrado: [],
  perdido: [],
}

// ── Modo mock ────────────────────────────────────────────────────────────────

const ahora = () => new Date().toISOString()
const mockProspectos: Prospecto[] = [
  {
    id: 1,
    nombre: 'Interesado de ejemplo',
    telefono: '9980000000',
    email: 'interesado@ejemplo.com',
    origen: 'sitio web',
    etapa: 'nuevo',
    asesor_id: 2,
    presupuesto_min: '3000000',
    presupuesto_max: '5000000',
    propiedad_ids: [],
    creado_en: ahora(),
    actualizado_en: ahora(),
  },
]
const mockSeguimientos: Record<number, Seguimiento[]> = {}

function mockBuscar(id: number) {
  const p = mockProspectos.find((x) => x.id === id)
  if (!p) throw new ApiError(404, 'Prospecto no encontrado')
  return p
}

const aTexto = (n: number | null) => (n === null ? null : String(n))

// ── Servicio ─────────────────────────────────────────────────────────────────

export const crmService = {
  listar(filtros: { q?: string; etapa?: EtapaProspecto; asesor_id?: number } = {}) {
    if (USE_MOCKS) return mockDelay(mockProspectos, 200)
    return http<Prospecto[]>('/prospectos', { query: { ...filtros, limite: 200 } })
  },

  obtener(id: number) {
    if (USE_MOCKS) return mockDelay(mockBuscar(id), 150)
    return http<Prospecto>(`/prospectos/${id}`)
  },

  registrar(datos: ProspectoForm) {
    if (USE_MOCKS) {
      const p: Prospecto = {
        ...datos,
        id: Math.max(0, ...mockProspectos.map((x) => x.id)) + 1,
        etapa: 'nuevo',
        presupuesto_min: aTexto(datos.presupuesto_min),
        presupuesto_max: aTexto(datos.presupuesto_max),
        creado_en: ahora(),
        actualizado_en: ahora(),
      }
      mockProspectos.unshift(p)
      return mockDelay(p, 250)
    }
    return http<Prospecto>('/prospectos', { method: 'POST', body: datos })
  },

  editar(id: number, datos: Partial<ProspectoForm>) {
    if (USE_MOCKS) {
      const p = mockBuscar(id)
      Object.assign(p, {
        ...datos,
        presupuesto_min:
          datos.presupuesto_min !== undefined ? aTexto(datos.presupuesto_min) : p.presupuesto_min,
        presupuesto_max:
          datos.presupuesto_max !== undefined ? aTexto(datos.presupuesto_max) : p.presupuesto_max,
        actualizado_en: ahora(),
      })
      return mockDelay(p, 200)
    }
    return http<Prospecto>(`/prospectos/${id}`, { method: 'PATCH', body: datos })
  },

  eliminar(id: number) {
    if (USE_MOCKS) {
      mockProspectos.splice(mockProspectos.indexOf(mockBuscar(id)), 1)
      return mockDelay(undefined, 150)
    }
    return http<void>(`/prospectos/${id}`, { method: 'DELETE' })
  },

  cambiarEtapa(id: number, etapa: EtapaProspecto, comentario?: string) {
    if (USE_MOCKS) {
      const p = mockBuscar(id)
      if (!TRANSICIONES_ETAPA[p.etapa].includes(etapa))
        throw new ApiError(409, `Un prospecto en etapa '${p.etapa}' no puede pasar a '${etapa}'`)
      p.etapa = etapa
      ;(mockSeguimientos[id] ??= []).unshift({
        id: Date.now(),
        tipo: 'nota',
        descripcion: `Cambio de etapa a ${etapa}${comentario ? `: ${comentario}` : ''}`,
        usuario_id: null,
        fecha: ahora(),
      })
      return mockDelay(p, 200)
    }
    return http<Prospecto>(`/prospectos/${id}/etapa`, {
      method: 'PATCH',
      body: { etapa, comentario: comentario || null },
    })
  },

  /** Visitas de la agenda ligadas al prospecto (GET /citas?prospecto_id=). */
  visitas(id: number) {
    if (USE_MOCKS) return mockDelay([] as CitaDeProspecto[], 100)
    return http<CitaDeProspecto[]>('/citas', { query: { prospecto_id: id } })
  },

  seguimientos(id: number) {
    if (USE_MOCKS) return mockDelay(mockSeguimientos[id] ?? [], 150)
    return http<Seguimiento[]>(`/prospectos/${id}/seguimientos`)
  },

  registrarSeguimiento(id: number, tipo: TipoSeguimiento, descripcion: string) {
    if (USE_MOCKS) {
      const s: Seguimiento = { id: Date.now(), tipo, descripcion, usuario_id: null, fecha: ahora() }
      const p = mockBuscar(id)
      if (p.etapa === 'nuevo' && tipo !== 'nota') p.etapa = 'contactado'
      ;(mockSeguimientos[id] ??= []).unshift(s)
      return mockDelay(s, 200)
    }
    return http<Seguimiento>(`/prospectos/${id}/seguimientos`, {
      method: 'POST',
      body: { tipo, descripcion },
    })
  },
}
