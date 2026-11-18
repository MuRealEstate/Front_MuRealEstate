<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { AlertCircle, X } from 'lucide-vue-next'
import type { CitaNueva, Visita } from '@/types/admin'
import type { PropiedadAdmin } from '@/types/propiedad'
import type { Prospecto } from '@/types/crm'
import { adminPersonalService, adminPropiedadesService } from '@/services/admin.service'
import { crmService } from '@/services/crm.service'
import { ApiError } from '@/services/http'
import { toYMD } from './agenda'
import { SERIF } from '@/config'

/**
 * Alta y reprogramación de visitas contra la API (/citas).
 * - Nueva: propiedad, prospecto del CRM, asesor, modalidad, fecha y hora.
 * - Con `initial`: solo cambia fecha y hora (reprogramación con motivo opcional).
 */
const props = defineProps<{ initial?: Visita; prospectoId?: number }>()
const emit = defineEmits<{
  close: []
  agendar: [CitaNueva]
  reprogramar: [{ fecha: string; hora: string; motivo: string }]
}>()

const reprogramando = computed(() => !!props.initial)
const propiedades = ref<PropiedadAdmin[]>([])
const prospectos = ref<Prospecto[]>([])
const asesores = ref<{ id: number; nombre: string }[]>([])
const cargando = ref(true)
const error = ref('')

const manana = new Date(Date.now() + 86_400_000)
const form = reactive({
  propiedadId: 0,
  prospectoId: props.prospectoId ?? 0,
  asesorId: 0,
  modalidad: 'presencial' as 'presencial' | 'virtual',
  fecha: props.initial?.fecha ?? toYMD(manana),
  hora: props.initial?.hora ?? '10:00',
  notas: '',
  motivo: '',
})

onMounted(async () => {
  if (reprogramando.value) {
    cargando.value = false
    return
  }
  try {
    const [props_, pros, personal] = await Promise.all([
      adminPropiedadesService.listar(),
      crmService.listar(),
      adminPersonalService.listar(),
    ])
    propiedades.value = props_.filter((p) => p.estadoApi !== 'rechazada')
    // Un prospecto cerrado o perdido ya no recibe visitas.
    prospectos.value = pros.filter((p) => !['cerrado', 'perdido'].includes(p.etapa))
    asesores.value = personal
    const elegido = pros.find((p) => p.id === form.prospectoId)
    form.asesorId = elegido?.asesor_id ?? personal[0]?.id ?? 0
    form.propiedadId = elegido?.propiedad_ids[0] ?? propiedades.value[0]?.id ?? 0
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'No se pudieron cargar los catálogos.'
  } finally {
    cargando.value = false
  }
})

function guardar() {
  error.value = ''
  if (!form.fecha || !form.hora) return (error.value = 'Indica fecha y hora.')
  if (new Date(`${form.fecha}T${form.hora}:00`) <= new Date())
    return (error.value = 'La visita debe ser en una fecha y hora futuras.')
  if (reprogramando.value) {
    emit('reprogramar', { fecha: form.fecha, hora: form.hora, motivo: form.motivo })
    return
  }
  if (!form.propiedadId || !form.prospectoId || !form.asesorId)
    return (error.value = 'Elige propiedad, prospecto y asesor.')
  emit('agendar', {
    propiedadId: form.propiedadId,
    prospectoId: form.prospectoId,
    asesorId: form.asesorId,
    modalidad: form.modalidad,
    fecha: form.fecha,
    hora: form.hora,
    notas: form.notas,
  })
}

/** La vista muestra aquí los errores de la API (p. ej. un empalme de horario). */
defineExpose({ mostrarError: (m: string) => (error.value = m) })

const inputCls =
  'w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white/80 placeholder-white/20 outline-none focus:border-[#b8935a]/40 transition-colors'
const labelCls = 'block text-white/40 text-xs mb-1.5'
const sectionCls = 'text-white/25 text-[10px] font-semibold tracking-widest uppercase mb-3'
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
    <div class="absolute inset-0 bg-black/70 backdrop-blur-sm" @click="emit('close')" />
    <div
      class="relative bg-[#141413] border border-white/10 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
    >
      <div
        class="sticky top-0 bg-[#141413] border-b border-white/6 px-6 py-4 flex items-center justify-between z-10"
      >
        <h2 class="text-white text-lg" :style="SERIF">
          {{ reprogramando ? 'Reprogramar visita' : 'Nueva visita' }}
        </h2>
        <button
          class="p-1.5 rounded-lg text-white/30 hover:text-white/60 hover:bg-white/5 transition-all"
          @click="emit('close')"
        >
          <X :size="16" />
        </button>
      </div>

      <div class="p-6 space-y-5">
        <p v-if="cargando" class="text-white/30 text-sm">Cargando…</p>

        <template v-else-if="reprogramando && initial">
          <div class="bg-white/3 border border-white/6 rounded-xl px-4 py-3 text-sm">
            <p class="text-white/70" :style="SERIF">{{ initial.propiedad }}</p>
            <p class="text-white/35 text-xs mt-1">
              {{ initial.interesado }} · {{ initial.asesor }}
            </p>
          </div>
        </template>

        <template v-else>
          <div>
            <p :class="sectionCls">Visita</p>
            <div class="grid grid-cols-2 gap-3">
              <div class="col-span-2">
                <label :class="labelCls">Propiedad *</label>
                <select v-model.number="form.propiedadId" :class="inputCls">
                  <option v-for="p in propiedades" :key="p.id" :value="p.id" class="bg-[#1a1a19]">
                    {{ p.clave ? `${p.clave} · ` : '' }}{{ p.titulo }}
                  </option>
                </select>
              </div>
              <div class="col-span-2">
                <label :class="labelCls">Interesado (prospecto del CRM) *</label>
                <select v-model.number="form.prospectoId" :class="inputCls">
                  <option :value="0" disabled class="bg-[#1a1a19]">Elige un prospecto</option>
                  <option v-for="p in prospectos" :key="p.id" :value="p.id" class="bg-[#1a1a19]">
                    {{ p.nombre }}{{ p.telefono ? ` · ${p.telefono}` : '' }}
                  </option>
                </select>
                <p v-if="!prospectos.length" class="text-white/30 text-[11px] mt-1.5">
                  No hay prospectos activos. Regístralo primero en el CRM.
                </p>
              </div>
              <div>
                <label :class="labelCls">Asesor *</label>
                <select v-model.number="form.asesorId" :class="inputCls">
                  <option v-for="a in asesores" :key="a.id" :value="a.id" class="bg-[#1a1a19]">
                    {{ a.nombre }}
                  </option>
                </select>
              </div>
              <div>
                <label :class="labelCls">Modalidad</label>
                <select v-model="form.modalidad" :class="inputCls">
                  <option value="presencial" class="bg-[#1a1a19]">Presencial</option>
                  <option value="virtual" class="bg-[#1a1a19]">Virtual</option>
                </select>
              </div>
            </div>
          </div>
        </template>

        <div v-if="!cargando">
          <p :class="sectionCls">Fecha y hora</p>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label :class="labelCls">Fecha *</label>
              <input v-model="form.fecha" :class="inputCls" type="date" />
            </div>
            <div>
              <label :class="labelCls">Hora *</label>
              <input v-model="form.hora" :class="inputCls" type="time" />
            </div>
          </div>
          <p class="text-white/25 text-[11px] mt-2">
            Cada visita aparta una hora; el sistema avisa si el asesor ya tiene otra a esa hora.
          </p>
        </div>

        <div v-if="!cargando">
          <label :class="labelCls">{{ reprogramando ? 'Motivo del cambio' : 'Notas' }}</label>
          <textarea
            v-if="reprogramando"
            v-model="form.motivo"
            :class="[inputCls, 'resize-none']"
            rows="2"
            placeholder="Ej.: el cliente pidió moverla por la tarde"
          />
          <textarea
            v-else
            v-model="form.notas"
            :class="[inputCls, 'resize-none']"
            rows="3"
            placeholder="Indicaciones para el asesor, punto de encuentro…"
          />
        </div>

        <p
          v-if="error"
          class="flex items-start gap-2 text-red-400 text-xs bg-red-400/5 border border-red-400/15 rounded-lg px-3 py-2"
        >
          <AlertCircle :size="13" class="shrink-0 mt-px" /> {{ error }}
        </p>
      </div>

      <div
        class="sticky bottom-0 bg-[#141413] border-t border-white/6 px-6 py-4 flex justify-end gap-3"
      >
        <button
          class="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white/40 text-sm hover:bg-white/10 transition-all"
          @click="emit('close')"
        >
          Cancelar
        </button>
        <button
          :disabled="cargando"
          class="px-5 py-2 rounded-lg bg-[#b8935a] text-[#0d0d0c] text-sm font-semibold hover:bg-[#c9a46b] transition-all disabled:opacity-40"
          @click="guardar"
        >
          {{ reprogramando ? 'Reprogramar' : 'Agendar visita' }}
        </button>
      </div>
    </div>
  </div>
</template>
