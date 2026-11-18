/**
 * Dashboard administrativo: `/dashboard/indicadores` (foto actual de la operación)
 * y `/dashboard/reporte` (resumen de un periodo, en JSON o CSV).
 */
import { http, mockDelay, USE_MOCKS } from './http'

export interface Indicadores {
  propiedades: {
    total_activas: number
    por_estado_publicacion: Record<string, number>
    por_disponibilidad: Record<string, number>
    ofrecidas_por_particulares_en_revision: number
  }
  solicitudes: Record<string, number>
  prospectos: { por_etapa: Record<string, number>; tasa_cierre_pct: number }
  visitas: { proximos_7_dias: number; por_estado: Record<string, number> }
  avisos_sin_leer: number
}

export interface FilaReporte {
  indicador: string
  valor: number
}

/** Rango [hoy − días, ahora) en ISO con zona, como lo pide la API. */
export function rangoDeDias(dias: number) {
  const hasta = new Date()
  const desde = new Date(hasta.getTime() - dias * 86_400_000)
  return { desde: desde.toISOString(), hasta: hasta.toISOString() }
}

const MOCK: Indicadores = {
  propiedades: {
    total_activas: 5,
    por_estado_publicacion: { borrador: 0, en_revision: 0, publicada: 4, oculta: 1, rechazada: 0 },
    por_disponibilidad: { disponible: 4, apartada: 1, vendida: 0, rentada: 0 },
    ofrecidas_por_particulares_en_revision: 0,
  },
  solicitudes: { nueva: 1, asignada: 1, atendida: 2, descartada: 0 },
  prospectos: {
    por_etapa: { nuevo: 1, contactado: 1, en_visita: 1, en_oferta: 0, cerrado: 1, perdido: 0 },
    tasa_cierre_pct: 25,
  },
  visitas: {
    proximos_7_dias: 2,
    por_estado: { programada: 1, confirmada: 1, reprogramada: 0, cancelada: 0, realizada: 1 },
  },
  avisos_sin_leer: 2,
}

export const dashboardService = {
  indicadores(): Promise<Indicadores> {
    if (USE_MOCKS) return mockDelay(MOCK, 250)
    return http<Indicadores>('/dashboard/indicadores')
  },

  reporte(dias: number): Promise<FilaReporte[]> {
    if (USE_MOCKS)
      return mockDelay(
        [
          { indicador: 'Propiedades registradas por la empresa', valor: 3 },
          { indicador: 'Solicitudes de contacto recibidas', valor: 2 },
          { indicador: 'Prospectos registrados', valor: 4 },
          { indicador: 'Visitas realizadas en el periodo', valor: 1 },
        ],
        250,
      )
    return http<FilaReporte[]>('/dashboard/reporte', { query: rangoDeDias(dias) })
  },

  /** Descarga el CSV que genera la API para el periodo elegido. */
  async descargarCsv(dias: number) {
    const csv = USE_MOCKS
      ? 'indicador,valor\n' +
        (await this.reporte(dias)).map((f) => `"${f.indicador}",${f.valor}`).join('\n')
      : await http<string>('/dashboard/reporte', {
          query: { ...rangoDeDias(dias), formato: 'csv' },
          headers: { Accept: 'text/csv' },
        })
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `reporte-mu-real-estate-${dias}d.csv`
    a.click()
    URL.revokeObjectURL(url)
  },
}
