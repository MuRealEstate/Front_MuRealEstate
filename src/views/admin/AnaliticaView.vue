<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { BarChart3, Building2, CalendarClock, Download, Inbox, TrendingUp } from 'lucide-vue-next'
import AdminTopBar from '@/components/admin/AdminTopBar.vue'
import AdminLogoutActions from '@/components/admin/AdminLogoutActions.vue'
import { dashboardService, type FilaReporte, type Indicadores } from '@/services/dashboard.service'
import { SERIF } from '@/config'

type Periodo = 30 | 90 | 365

const periodo = ref<Periodo>(30)
const data = ref<Indicadores | null>(null)
const reporte = ref<FilaReporte[]>([])
const cargando = ref(true)
const descargando = ref(false)

onMounted(async () => {
  try {
    data.value = await dashboardService.indicadores()
  } finally {
    cargando.value = false
  }
})

watch(
  periodo,
  async (p) => {
    reporte.value = await dashboardService.reporte(p)
  },
  { immediate: true },
)

async function exportarCsv() {
  descargando.value = true
  try {
    await dashboardService.descargarCsv(periodo.value)
  } finally {
    descargando.value = false
  }
}

const suma = (r: Record<string, number> | undefined) =>
  Object.values(r ?? {}).reduce((s, n) => s + n, 0)

const kpis = computed(() => {
  const d = data.value
  if (!d) return []
  return [
    {
      label: 'Propiedades activas',
      value: d.propiedades.total_activas,
      nota: `${d.propiedades.por_estado_publicacion.publicada ?? 0} publicadas`,
      icon: Building2,
      color: 'text-sky-400',
    },
    {
      label: 'Solicitudes sin atender',
      value: (d.solicitudes.nueva ?? 0) + (d.solicitudes.asignada ?? 0),
      nota: `${d.solicitudes.nueva ?? 0} nuevas sin asignar`,
      icon: Inbox,
      color: 'text-amber-400',
    },
    {
      label: 'Visitas en los próximos 7 días',
      value: d.visitas.proximos_7_dias,
      nota: `${d.visitas.por_estado.realizada ?? 0} realizadas en total`,
      icon: CalendarClock,
      color: 'text-emerald-400',
    },
    {
      label: 'Tasa de cierre del CRM',
      value: `${d.prospectos.tasa_cierre_pct} %`,
      nota: `${suma(d.prospectos.por_etapa)} prospectos registrados`,
      icon: TrendingUp,
      color: 'text-[#b8935a]',
    },
  ]
})

/** Barras horizontales: etiqueta, valor y color por grupo. */
interface Barra {
  label: string
  valor: number
  color: string
}

function barras(r: Record<string, number> | undefined, def: [string, string, string][]): Barra[] {
  return def.map(([clave, label, color]) => ({ label, valor: r?.[clave] ?? 0, color }))
}

const embudo = computed(() =>
  barras(data.value?.prospectos.por_etapa, [
    ['nuevo', 'Nuevo', 'bg-sky-400/80'],
    ['contactado', 'Contactado', 'bg-sky-400/60'],
    ['en_visita', 'En visita', 'bg-amber-400/70'],
    ['en_oferta', 'En oferta', 'bg-[#b8935a]/80'],
    ['cerrado', 'Cerrado', 'bg-emerald-400/80'],
    ['perdido', 'Perdido', 'bg-red-400/60'],
  ]),
)
const publicacion = computed(() =>
  barras(data.value?.propiedades.por_estado_publicacion, [
    ['publicada', 'Publicada', 'bg-emerald-400/80'],
    ['borrador', 'Borrador', 'bg-white/30'],
    ['en_revision', 'En revisión', 'bg-amber-400/70'],
    ['oculta', 'Oculta', 'bg-sky-400/60'],
    ['rechazada', 'Rechazada', 'bg-red-400/60'],
  ]),
)
const disponibilidad = computed(() =>
  barras(data.value?.propiedades.por_disponibilidad, [
    ['disponible', 'Disponible', 'bg-emerald-400/80'],
    ['apartada', 'Apartada', 'bg-amber-400/70'],
    ['vendida', 'Vendida', 'bg-[#b8935a]/80'],
    ['rentada', 'Rentada', 'bg-sky-400/70'],
  ]),
)
const visitas = computed(() =>
  barras(data.value?.visitas.por_estado, [
    ['programada', 'Programada', 'bg-sky-400/80'],
    ['confirmada', 'Confirmada', 'bg-emerald-400/80'],
    ['reprogramada', 'Reprogramada', 'bg-amber-400/70'],
    ['realizada', 'Realizada', 'bg-white/40'],
    ['cancelada', 'Cancelada', 'bg-red-400/60'],
  ]),
)
const solicitudes = computed(() =>
  barras(data.value?.solicitudes, [
    ['nueva', 'Nueva', 'bg-amber-400/70'],
    ['asignada', 'Asignada', 'bg-sky-400/80'],
    ['atendida', 'Atendida', 'bg-emerald-400/80'],
    ['descartada', 'Descartada', 'bg-white/30'],
  ]),
)

const secciones = computed(() => [
  { titulo: 'Embudo del CRM', nota: 'Prospectos por etapa de seguimiento.', filas: embudo.value },
  {
    titulo: 'Visitas por estado',
    nota: 'Todas las citas registradas en la agenda.',
    filas: visitas.value,
  },
  {
    titulo: 'Propiedades por estado de publicación',
    nota: 'Solo propiedades activas.',
    filas: publicacion.value,
  },
  {
    titulo: 'Propiedades por disponibilidad',
    nota: 'Solo propiedades activas.',
    filas: disponibilidad.value,
  },
  {
    titulo: 'Solicitudes por estado',
    nota: 'Contacto y visita desde el sitio.',
    filas: solicitudes.value,
  },
])

const maxDe = (filas: Barra[]) => Math.max(1, ...filas.map((f) => f.valor))
const etiquetaPeriodo = (p: Periodo) => (p === 365 ? '12 meses' : `${p} días`)
</script>

<template>
  <div class="min-h-screen bg-[#0d0d0c] font-['DM_Sans',sans-serif]">
    <AdminTopBar section="Dashboard y reportes" wide>
      <template #actions><AdminLogoutActions /></template>
    </AdminTopBar>

    <div class="max-w-screen-2xl mx-auto px-5 py-7">
      <div class="flex items-start justify-between gap-4 flex-wrap mb-6">
        <div>
          <div class="flex items-center gap-3 mb-1">
            <BarChart3 :size="20" class="text-[#b8935a]" />
            <h1 class="text-white text-2xl" :style="SERIF">Dashboard administrativo</h1>
          </div>
          <p class="text-white/30 text-sm ml-8">
            Indicadores de propiedades, solicitudes, prospectos y visitas.
          </p>
        </div>
      </div>

      <div :class="['transition-opacity', cargando && 'opacity-50']">
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          <div
            v-for="k in kpis"
            :key="k.label"
            class="bg-white/3 border border-white/6 rounded-xl px-4 py-4"
          >
            <div :class="['flex items-center gap-2 mb-2', k.color]">
              <component :is="k.icon" :size="14" />
              <span class="text-xs tracking-wide opacity-80">{{ k.label }}</span>
            </div>
            <p class="text-white text-2xl font-medium" :style="SERIF">{{ k.value }}</p>
            <p class="text-white/25 text-[11px] mt-1">{{ k.nota }}</p>
          </div>
        </div>

        <div v-if="data" class="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <section
            v-for="s in secciones"
            :key="s.titulo"
            class="bg-white/3 border border-white/6 rounded-xl p-5"
          >
            <h2 class="text-white/70 text-sm font-medium mb-1">{{ s.titulo }}</h2>
            <p class="text-white/25 text-xs mb-5">{{ s.nota }}</p>
            <div class="flex flex-col gap-3.5">
              <div v-for="f in s.filas" :key="f.label">
                <div class="flex justify-between text-xs mb-1.5">
                  <span class="text-white/60">{{ f.label }}</span>
                  <span class="text-white/40 tabular-nums">{{ f.valor }}</span>
                </div>
                <div class="h-2 rounded-full bg-white/6 overflow-hidden">
                  <div
                    :class="['h-full rounded-full transition-all duration-500', f.color]"
                    :style="{ width: `${(f.valor / maxDe(s.filas)) * 100}%` }"
                  />
                </div>
              </div>
            </div>
          </section>

          <!-- Reporte por periodo -->
          <section class="bg-white/3 border border-white/6 rounded-xl p-5">
            <div class="flex items-start justify-between gap-3 flex-wrap mb-4">
              <div>
                <h2 class="text-white/70 text-sm font-medium mb-1">Reporte del periodo</h2>
                <p class="text-white/25 text-xs">
                  Movimiento de los últimos {{ etiquetaPeriodo(periodo) }}.
                </p>
              </div>
              <div class="flex items-center gap-2">
                <div class="flex bg-white/4 border border-white/8 rounded-lg p-1">
                  <button
                    v-for="p in [30, 90, 365] as const"
                    :key="p"
                    :class="[
                      'px-3 py-1.5 rounded-md text-xs font-medium transition-all',
                      periodo === p
                        ? 'bg-white/12 text-white/90'
                        : 'text-white/35 hover:text-white/60',
                    ]"
                    @click="periodo = p"
                  >
                    {{ etiquetaPeriodo(p) }}
                  </button>
                </div>
                <button
                  :disabled="descargando"
                  class="flex items-center gap-2 bg-white text-[#0d0d0c] text-xs font-medium px-3 py-2 rounded-lg hover:bg-white/90 transition-all disabled:opacity-50"
                  @click="exportarCsv"
                >
                  <Download :size="13" /> CSV
                </button>
              </div>
            </div>
            <table class="w-full">
              <tbody>
                <tr
                  v-for="f in reporte"
                  :key="f.indicador"
                  class="border-b border-white/4 last:border-b-0"
                >
                  <td class="py-2.5 text-white/60 text-sm">{{ f.indicador }}</td>
                  <td class="py-2.5 text-right text-white/80 text-sm tabular-nums font-medium">
                    {{ f.valor }}
                  </td>
                </tr>
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>
