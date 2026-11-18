import type { EtapaProspecto, TipoSeguimiento } from '@/types/crm'

export const ETAPA: Record<
  EtapaProspecto,
  { label: string; color: string; bg: string; dot: string }
> = {
  nuevo: {
    label: 'Nuevo',
    color: 'text-sky-400',
    bg: 'bg-sky-400/10 border-sky-400/20',
    dot: 'bg-sky-400',
  },
  contactado: {
    label: 'Contactado',
    color: 'text-indigo-300',
    bg: 'bg-indigo-300/10 border-indigo-300/20',
    dot: 'bg-indigo-300',
  },
  en_visita: {
    label: 'En visita',
    color: 'text-amber-400',
    bg: 'bg-amber-400/10 border-amber-400/20',
    dot: 'bg-amber-400',
  },
  en_oferta: {
    label: 'En oferta',
    color: 'text-[#b8935a]',
    bg: 'bg-[#b8935a]/10 border-[#b8935a]/25',
    dot: 'bg-[#b8935a]',
  },
  cerrado: {
    label: 'Cerrado',
    color: 'text-emerald-400',
    bg: 'bg-emerald-400/10 border-emerald-400/20',
    dot: 'bg-emerald-400',
  },
  perdido: {
    label: 'Perdido',
    color: 'text-red-400',
    bg: 'bg-red-400/10 border-red-400/20',
    dot: 'bg-red-400',
  },
}

export const ETAPAS = Object.keys(ETAPA) as EtapaProspecto[]

export const TIPO_SEGUIMIENTO: Record<TipoSeguimiento, string> = {
  llamada: 'Llamada',
  whatsapp: 'WhatsApp',
  correo: 'Correo',
  visita: 'Visita',
  nota: 'Nota',
}

export function dinero(v: string | number | null) {
  if (v === null || v === '') return null
  return Number(v).toLocaleString('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  })
}

export function fechaHora(iso: string) {
  return new Date(iso).toLocaleString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
