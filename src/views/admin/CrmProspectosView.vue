<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowRight,
  CalendarPlus,
  Contact,
  Edit3,
  Mail,
  MessageSquarePlus,
  Phone,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-vue-next'
import AdminTopBar from '@/components/admin/AdminTopBar.vue'
import AdminLogoutActions from '@/components/admin/AdminLogoutActions.vue'
import ProspectoModal from '@/components/admin/crm/ProspectoModal.vue'
import { ETAPA, ETAPAS, TIPO_SEGUIMIENTO, dinero, fechaHora } from '@/components/admin/crm/crm'
import { iniciales } from '@/components/admin/estadoPropiedad'
import { adminPersonalService, adminPropiedadesService } from '@/services/admin.service'
import { crmService, TRANSICIONES_ETAPA, type CitaDeProspecto } from '@/services/crm.service'
import { ApiError } from '@/services/http'
import type {
  EtapaProspecto,
  Prospecto,
  ProspectoForm,
  Seguimiento,
  TipoSeguimiento,
} from '@/types/crm'
import type { PropiedadAdmin } from '@/types/propiedad'
import { SERIF } from '@/config'

const router = useRouter()

const prospectos = ref<Prospecto[]>([])
const asesores = ref<{ id: number; nombre: string }[]>([])
const propiedades = ref<PropiedadAdmin[]>([])
const cargando = ref(true)

const search = ref('')
const filtroEtapa = ref<EtapaProspecto | 'activos' | 'todas'>('activos')
const filtroAsesor = ref<number | 0>(0)
const seleccionadoId = ref<number | null>(null)

const seguimientos = ref<Seguimiento[]>([])
const visitas = ref<CitaDeProspecto[]>([])
const nuevoTipo = ref<TipoSeguimiento>('llamada')
const nuevaDescripcion = ref('')
const comentarioEtapa = ref('')
const confirmarEliminar = ref(false)
const errorDetalle = ref('')

const modalAbierto = ref(false)
const editando = ref<Prospecto | undefined>()
const modal = ref<InstanceType<typeof ProspectoModal> | null>(null)

onMounted(async () => {
  try {
    const [pros, personal, props] = await Promise.all([
      crmService.listar(),
      adminPersonalService.listar(),
      adminPropiedadesService.listar(),
    ])
    prospectos.value = pros
    asesores.value = personal
    propiedades.value = props
    seleccionadoId.value = filtrados.value[0]?.id ?? null
  } finally {
    cargando.value = false
  }
})

const nombreAsesor = (id: number | null) =>
  (id && asesores.value.find((a) => a.id === id)?.nombre) || 'Sin asignar'
const propiedad = (id: number) => propiedades.value.find((p) => p.id === id)

const filtrados = computed(() => {
  const q = search.value.toLowerCase()
  return prospectos.value.filter(
    (p) =>
      (!q ||
        [p.nombre, p.telefono ?? '', p.email ?? ''].some((s) => s.toLowerCase().includes(q))) &&
      (filtroEtapa.value === 'todas' ||
        (filtroEtapa.value === 'activos'
          ? !['cerrado', 'perdido'].includes(p.etapa)
          : p.etapa === filtroEtapa.value)) &&
      (!filtroAsesor.value || p.asesor_id === filtroAsesor.value),
  )
})

const seleccionado = computed(
  () => prospectos.value.find((p) => p.id === seleccionadoId.value) ?? null,
)

watch(seleccionadoId, async (id) => {
  seguimientos.value = []
  visitas.value = []
  comentarioEtapa.value = ''
  confirmarEliminar.value = false
  errorDetalle.value = ''
  if (!id) return
  const [s, v] = await Promise.all([crmService.seguimientos(id), crmService.visitas(id)])
  if (seleccionadoId.value !== id) return
  seguimientos.value = s
  visitas.value = v
})

const contar = (e: EtapaProspecto) => prospectos.value.filter((p) => p.etapa === e).length
const activos = computed(
  () => prospectos.value.filter((p) => !['cerrado', 'perdido'].includes(p.etapa)).length,
)
const stats = computed(() => {
  const cerrados = contar('cerrado')
  const finales = cerrados + contar('perdido')
  return [
    { label: 'Prospectos activos', value: activos.value, icon: Users, color: 'text-white/60' },
    { label: 'Nuevos sin contactar', value: contar('nuevo'), icon: Contact, color: 'text-sky-400' },
    {
      label: 'En visita u oferta',
      value: contar('en_visita') + contar('en_oferta'),
      icon: UserCheck,
      color: 'text-amber-400',
    },
    {
      label: 'Cierres (de finalizados)',
      value: finales ? `${cerrados} de ${finales}` : cerrados,
      icon: TrendingUp,
      color: 'text-emerald-400',
    },
  ]
})

function reemplazar(p: Prospecto) {
  prospectos.value = prospectos.value.some((x) => x.id === p.id)
    ? prospectos.value.map((x) => (x.id === p.id ? p : x))
    : [p, ...prospectos.value]
}

/** Los rechazos de la API (409/422) se muestran en el panel, no como error global. */
async function intentar(fn: () => Promise<void>) {
  errorDetalle.value = ''
  try {
    await fn()
  } catch (e) {
    if (e instanceof ApiError && e.status < 500) errorDetalle.value = e.message
    else throw e
  }
}

async function guardar(datos: ProspectoForm) {
  try {
    const p = editando.value
      ? await crmService.editar(editando.value.id, datos)
      : await crmService.registrar(datos)
    reemplazar(p)
    seleccionadoId.value = p.id
    if (!filtrados.value.some((x) => x.id === p.id)) filtroEtapa.value = 'todas'
    modalAbierto.value = false
    editando.value = undefined
  } catch (e) {
    if (e instanceof ApiError && e.status < 500 && modal.value) modal.value.mostrarError(e.message)
    else throw e
  }
}

function moverA(etapa: EtapaProspecto) {
  const p = seleccionado.value
  if (!p) return
  return intentar(async () => {
    reemplazar(await crmService.cambiarEtapa(p.id, etapa, comentarioEtapa.value.trim()))
    comentarioEtapa.value = ''
    seguimientos.value = await crmService.seguimientos(p.id)
  })
}

function registrarSeguimiento() {
  const p = seleccionado.value
  const texto = nuevaDescripcion.value.trim()
  if (!p || texto.length < 3) return
  return intentar(async () => {
    const s = await crmService.registrarSeguimiento(p.id, nuevoTipo.value, texto)
    seguimientos.value = [s, ...seguimientos.value]
    nuevaDescripcion.value = ''
    // El primer contacto (todo menos «nota») pasa al prospecto de «nuevo» a «contactado».
    if (p.etapa === 'nuevo' && s.tipo !== 'nota') reemplazar(await crmService.obtener(p.id))
  })
}

function eliminar() {
  const p = seleccionado.value
  if (!p) return
  return intentar(async () => {
    await crmService.eliminar(p.id)
    prospectos.value = prospectos.value.filter((x) => x.id !== p.id)
    seleccionadoId.value = filtrados.value[0]?.id ?? null
  })
}

function abrirNuevo() {
  editando.value = undefined
  modalAbierto.value = true
}
function abrirEditar() {
  editando.value = seleccionado.value ?? undefined
  modalAbierto.value = true
}
function agendar() {
  if (seleccionado.value)
    router.push({ name: 'admin-agenda', query: { prospecto: seleccionado.value.id } })
}

const filtrosEtapa = computed(() => [
  { val: 'activos' as const, label: 'Activos', n: activos.value },
  ...ETAPAS.map((e) => ({ val: e, label: ETAPA[e].label, n: contar(e) })),
  { val: 'todas' as const, label: 'Todos', n: prospectos.value.length },
])
const chipCls = (activo: boolean) => [
  'px-3 py-1.5 rounded-lg text-xs transition-all border flex items-center gap-1.5',
  activo
    ? 'bg-white/10 border-white/20 text-white/80'
    : 'bg-transparent border-white/6 text-white/30 hover:border-white/12 hover:text-white/50',
]
const inputCls =
  'w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white/80 placeholder-white/20 outline-none focus:border-[#b8935a]/40 transition-colors'
/** La API escribe las etapas con su clave («en_visita»); aquí se muestran con su nombre. */
const legible = (texto: string) =>
  texto.replace(/\b(nuevo|contactado|en_visita|en_oferta|cerrado|perdido)\b/g, (e) =>
    ETAPA[e as EtapaProspecto].label.toLowerCase(),
  )
const ESTADO_CITA: Record<string, string> = {
  programada: 'Programada',
  confirmada: 'Confirmada',
  reprogramada: 'Reprogramada',
  cancelada: 'Cancelada',
  realizada: 'Realizada',
}
</script>

<template>
  <div class="min-h-screen bg-[#0d0d0c] font-['DM_Sans',sans-serif]">
    <AdminTopBar section="CRM de prospectos" wide>
      <template #actions><AdminLogoutActions /></template>
    </AdminTopBar>

    <div class="max-w-screen-2xl mx-auto px-5 py-7">
      <div class="flex items-start justify-between mb-7 gap-4 flex-wrap">
        <div>
          <div class="flex items-center gap-3 mb-1">
            <Contact :size="20" class="text-[#b8935a]" />
            <h1 class="text-white text-2xl" :style="SERIF">CRM de prospectos</h1>
          </div>
          <p class="text-white/30 text-sm ml-8">
            Interesados, asesor responsable, etapas e historial de seguimiento.
          </p>
        </div>
        <button
          class="flex items-center gap-2 bg-[#b8935a] text-[#0d0d0c] text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-[#c9a46b] transition-all"
          @click="abrirNuevo"
        >
          <Plus :size="15" /> Nuevo prospecto
        </button>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-7">
        <div
          v-for="s in stats"
          :key="s.label"
          class="bg-white/3 border border-white/6 rounded-xl px-4 py-4"
        >
          <div :class="['flex items-center gap-2 mb-2', s.color]">
            <component :is="s.icon" :size="14" />
            <span class="text-xs tracking-wide opacity-80">{{ s.label }}</span>
          </div>
          <p class="text-white text-2xl font-medium" :style="SERIF">{{ s.value }}</p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-3 mb-5">
        <div
          class="flex items-center bg-white/5 border border-white/8 rounded-lg px-3 py-2 gap-2 w-64"
        >
          <Search :size="13" class="text-white/20 shrink-0" />
          <input
            v-model="search"
            type="text"
            placeholder="Nombre, teléfono o correo..."
            class="flex-1 bg-transparent text-xs text-white placeholder-white/20 outline-none"
          />
          <button v-if="search" class="text-white/20 hover:text-white/50" @click="search = ''">
            <X :size="12" />
          </button>
        </div>
        <select
          v-model.number="filtroAsesor"
          class="bg-white/5 border border-white/8 rounded-lg px-3 py-2 text-xs text-white/60 outline-none"
        >
          <option :value="0" class="bg-[#1a1a19]">Todos los asesores</option>
          <option v-for="a in asesores" :key="a.id" :value="a.id" class="bg-[#1a1a19]">
            {{ a.nombre }}
          </option>
        </select>
        <div class="flex items-center gap-1.5 flex-wrap">
          <button
            v-for="f in filtrosEtapa"
            :key="f.val"
            :class="chipCls(filtroEtapa === f.val)"
            @click="filtroEtapa = f.val"
          >
            <span
              v-if="f.val !== 'activos' && f.val !== 'todas'"
              :class="['w-1.5 h-1.5 rounded-full', ETAPA[f.val].dot]"
            />
            {{ f.label }}
            <span class="text-white/25">{{ f.n }}</span>
          </button>
        </div>
      </div>

      <div class="flex flex-col lg:flex-row gap-6 items-stretch lg:items-start">
        <!-- Lista -->
        <div class="w-full lg:w-[420px] shrink-0 space-y-2">
          <p v-if="cargando" class="text-white/30 text-sm py-10 text-center">Cargando…</p>
          <div
            v-else-if="!filtrados.length"
            class="border border-dashed border-white/8 rounded-xl py-14 text-center"
          >
            <Users :size="30" class="text-white/10 mx-auto mb-3" />
            <p class="text-white/30 text-sm">No hay prospectos con estos filtros.</p>
            <button class="mt-3 text-[#b8935a]/70 text-xs hover:text-[#b8935a]" @click="abrirNuevo">
              Registrar prospecto
            </button>
          </div>
          <button
            v-for="p in filtrados"
            :key="p.id"
            :class="[
              'w-full text-left bg-white/3 border rounded-xl px-4 py-3.5 transition-all',
              p.id === seleccionadoId
                ? 'border-[#b8935a]/40 bg-white/5'
                : 'border-white/6 hover:border-white/14',
            ]"
            @click="seleccionadoId = p.id"
          >
            <div class="flex items-center gap-3">
              <div
                class="w-9 h-9 rounded-full bg-white/8 flex items-center justify-center text-xs text-white/50 font-medium shrink-0"
              >
                {{ iniciales(p.nombre) }}
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between gap-2">
                  <p class="text-white/80 text-sm font-medium truncate">{{ p.nombre }}</p>
                  <span
                    :class="[
                      'inline-flex items-center gap-1 border text-[9px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full shrink-0',
                      ETAPA[p.etapa].bg,
                      ETAPA[p.etapa].color,
                    ]"
                  >
                    {{ ETAPA[p.etapa].label }}
                  </span>
                </div>
                <p class="text-white/30 text-[11px] truncate mt-0.5">
                  {{ nombreAsesor(p.asesor_id) }} · {{ p.telefono || p.email || 'Sin contacto' }}
                </p>
              </div>
            </div>
          </button>
        </div>

        <!-- Detalle -->
        <div v-if="seleccionado" class="flex-1 min-w-0">
          <div class="bg-white/3 border border-white/6 rounded-2xl p-6 lg:sticky lg:top-20">
            <div class="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 class="text-white text-xl" :style="SERIF">{{ seleccionado.nombre }}</h2>
                <p class="text-white/30 text-xs mt-1">
                  Registrado el {{ fechaHora(seleccionado.creado_en) }}
                  <template v-if="seleccionado.origen"> · vía {{ seleccionado.origen }}</template>
                </p>
              </div>
              <span
                :class="[
                  'inline-flex items-center gap-1.5 border text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-full',
                  ETAPA[seleccionado.etapa].bg,
                  ETAPA[seleccionado.etapa].color,
                ]"
              >
                <span :class="['w-1.5 h-1.5 rounded-full', ETAPA[seleccionado.etapa].dot]" />
                {{ ETAPA[seleccionado.etapa].label }}
              </span>
            </div>

            <div class="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-5 text-xs">
              <div>
                <p class="text-white/25 mb-1">Teléfono</p>
                <a
                  v-if="seleccionado.telefono"
                  :href="`tel:${seleccionado.telefono}`"
                  class="text-white/70 flex items-center gap-1.5 hover:text-[#b8935a]"
                  ><Phone :size="11" /> {{ seleccionado.telefono }}</a
                >
                <span v-else class="text-white/30">—</span>
              </div>
              <div class="min-w-0">
                <p class="text-white/25 mb-1">Correo</p>
                <a
                  v-if="seleccionado.email"
                  :href="`mailto:${seleccionado.email}`"
                  class="text-white/70 flex items-center gap-1.5 hover:text-[#b8935a] truncate"
                  ><Mail :size="11" class="shrink-0" /> {{ seleccionado.email }}</a
                >
                <span v-else class="text-white/30">—</span>
              </div>
              <div>
                <p class="text-white/25 mb-1">Asesor</p>
                <p class="text-[#b8935a]/80">{{ nombreAsesor(seleccionado.asesor_id) }}</p>
              </div>
              <div>
                <p class="text-white/25 mb-1">Presupuesto</p>
                <p class="text-white/70">
                  <template v-if="seleccionado.presupuesto_min || seleccionado.presupuesto_max">
                    {{ dinero(seleccionado.presupuesto_min) ?? '—' }} a
                    {{ dinero(seleccionado.presupuesto_max) ?? '—' }}
                  </template>
                  <template v-else>Sin definir</template>
                </p>
              </div>
            </div>

            <div v-if="seleccionado.propiedad_ids.length" class="mb-5">
              <p class="text-white/25 text-xs mb-2">Propiedades de interés</p>
              <div class="flex flex-wrap gap-2">
                <RouterLink
                  v-for="id in seleccionado.propiedad_ids"
                  :key="id"
                  :to="`/admin/property/${id}`"
                  class="text-xs bg-white/5 border border-white/8 rounded-lg px-2.5 py-1.5 text-white/60 hover:border-[#b8935a]/40"
                >
                  {{ propiedad(id)?.titulo ?? `Propiedad ${id}` }}
                </RouterLink>
              </div>
            </div>

            <!-- Acciones -->
            <div class="flex flex-wrap items-center gap-2 pb-5 mb-5 border-b border-white/6">
              <template v-if="TRANSICIONES_ETAPA[seleccionado.etapa].length">
                <input
                  v-model="comentarioEtapa"
                  class="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white/70 placeholder-white/20 outline-none w-56"
                  placeholder="Comentario del cambio (opcional)"
                />
                <button
                  v-for="e in TRANSICIONES_ETAPA[seleccionado.etapa]"
                  :key="e"
                  :class="[
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition-all hover:bg-white/5',
                    ETAPA[e].bg,
                    ETAPA[e].color,
                  ]"
                  @click="moverA(e)"
                >
                  <ArrowRight :size="11" /> {{ ETAPA[e].label }}
                </button>
              </template>
              <span v-else class="text-white/30 text-xs">
                Seguimiento concluido: la etapa «{{ ETAPA[seleccionado.etapa].label }}» es final.
              </span>
              <div class="flex-1" />
              <button
                v-if="TRANSICIONES_ETAPA[seleccionado.etapa].length"
                class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-[#b8935a] text-[#0d0d0c] font-semibold hover:bg-[#c9a46b]"
                @click="agendar"
              >
                <CalendarPlus :size="12" /> Agendar visita
              </button>
              <button
                class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-white/5 border border-white/10 text-white/50 hover:text-white/80"
                @click="abrirEditar"
              >
                <Edit3 :size="12" /> Editar
              </button>
              <button
                v-if="!confirmarEliminar"
                class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-red-400/60 hover:text-red-400 hover:bg-red-400/5"
                @click="confirmarEliminar = true"
              >
                <Trash2 :size="12" />
              </button>
              <span v-else class="flex items-center gap-2 text-xs">
                <span class="text-white/40">¿Eliminar?</span>
                <button class="text-red-400 hover:underline" @click="eliminar">Sí</button>
                <button class="text-white/40 hover:underline" @click="confirmarEliminar = false">
                  No
                </button>
              </span>
            </div>

            <p
              v-if="errorDetalle"
              class="text-red-400 text-xs bg-red-400/5 border border-red-400/15 rounded-lg px-3 py-2 mb-5"
            >
              {{ errorDetalle }}
            </p>

            <div class="grid grid-cols-1 xl:grid-cols-[1fr_260px] gap-6">
              <!-- Seguimiento -->
              <div>
                <p class="text-white/25 text-[10px] font-semibold tracking-widest uppercase mb-3">
                  Historial de seguimiento
                </p>
                <div v-if="TRANSICIONES_ETAPA[seleccionado.etapa].length" class="flex gap-2 mb-4">
                  <select
                    v-model="nuevoTipo"
                    class="bg-white/5 border border-white/10 rounded-lg px-2 py-2 text-xs text-white/70 outline-none"
                  >
                    <option
                      v-for="(label, t) in TIPO_SEGUIMIENTO"
                      :key="t"
                      :value="t"
                      class="bg-[#1a1a19]"
                    >
                      {{ label }}
                    </option>
                  </select>
                  <input
                    v-model="nuevaDescripcion"
                    :class="inputCls"
                    placeholder="¿Qué se habló o qué sigue?"
                    @keyup.enter="registrarSeguimiento"
                  />
                  <button
                    :disabled="nuevaDescripcion.trim().length < 3"
                    class="flex items-center gap-1.5 px-3 rounded-lg text-xs bg-white text-[#0d0d0c] font-medium disabled:opacity-30 shrink-0"
                    @click="registrarSeguimiento"
                  >
                    <MessageSquarePlus :size="12" /> Registrar
                  </button>
                </div>
                <p v-if="!seguimientos.length" class="text-white/25 text-xs">
                  Aún no hay seguimiento registrado.
                </p>
                <ol class="space-y-3 border-l border-white/8 ml-1.5">
                  <li v-for="s in seguimientos" :key="s.id" class="pl-4 relative">
                    <span class="absolute -left-[4px] top-1.5 w-2 h-2 rounded-full bg-white/25" />
                    <p class="text-white/30 text-[11px]">
                      <span class="text-white/55 font-medium">{{ TIPO_SEGUIMIENTO[s.tipo] }}</span>
                      · {{ fechaHora(s.fecha) }}
                      <template v-if="s.usuario_id"> · {{ nombreAsesor(s.usuario_id) }}</template>
                    </p>
                    <p class="text-white/65 text-sm mt-0.5 whitespace-pre-line">
                      {{ legible(s.descripcion) }}
                    </p>
                  </li>
                </ol>
              </div>

              <!-- Visitas -->
              <div>
                <p class="text-white/25 text-[10px] font-semibold tracking-widest uppercase mb-3">
                  Visitas en la agenda
                </p>
                <p v-if="!visitas.length" class="text-white/25 text-xs">Sin visitas agendadas.</p>
                <RouterLink
                  v-for="v in visitas"
                  :key="v.id"
                  to="/admin/agenda"
                  class="block bg-white/3 border border-white/6 rounded-lg px-3 py-2 mb-2 hover:border-white/14"
                >
                  <p class="text-white/65 text-xs truncate">
                    {{ propiedad(v.propiedad_id)?.titulo ?? `Propiedad ${v.propiedad_id}` }}
                  </p>
                  <p class="text-white/30 text-[11px]">
                    {{ fechaHora(v.fecha_hora) }} · {{ ESTADO_CITA[v.estado] ?? v.estado }}
                  </p>
                </RouterLink>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <ProspectoModal
      v-if="modalAbierto"
      ref="modal"
      :initial="editando"
      :asesores="asesores"
      :propiedades="propiedades"
      @close="modalAbierto = false"
      @save="guardar"
    />
  </div>
</template>
