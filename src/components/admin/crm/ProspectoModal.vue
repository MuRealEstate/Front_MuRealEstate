<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { AlertCircle, X } from 'lucide-vue-next'
import type { Prospecto, ProspectoForm } from '@/types/crm'
import type { PropiedadAdmin } from '@/types/propiedad'
import { SERIF } from '@/config'

/** Alta y edición de un prospecto del CRM. */
const props = defineProps<{
  initial?: Prospecto
  asesores: { id: number; nombre: string }[]
  propiedades: PropiedadAdmin[]
}>()
const emit = defineEmits<{ close: []; save: [ProspectoForm] }>()

const num = (v: string | null | undefined) => (v ? Number(v) : null)
const form = reactive({
  nombre: props.initial?.nombre ?? '',
  telefono: props.initial?.telefono ?? '',
  email: props.initial?.email ?? '',
  origen: props.initial?.origen ?? 'sitio web',
  asesor_id: props.initial ? props.initial.asesor_id : (props.asesores[0]?.id ?? null),
  presupuesto_min: num(props.initial?.presupuesto_min),
  presupuesto_max: num(props.initial?.presupuesto_max),
  propiedad_ids: [...(props.initial?.propiedad_ids ?? [])],
})
const error = ref('')
const buscarProp = ref('')

const ORIGENES = ['sitio web', 'whatsapp', 'llamada', 'redes sociales', 'recomendación', 'oficina']

const propsFiltradas = computed(() => {
  const q = buscarProp.value.toLowerCase()
  return props.propiedades.filter(
    (p) => !q || `${p.clave ?? ''} ${p.titulo} ${p.colonia}`.toLowerCase().includes(q),
  )
})

function alternar(id: number) {
  const i = form.propiedad_ids.indexOf(id)
  if (i >= 0) form.propiedad_ids.splice(i, 1)
  else form.propiedad_ids.push(id)
}

function guardar() {
  error.value = ''
  if (form.nombre.trim().length < 3)
    return (error.value = 'El nombre debe tener al menos 3 letras.')
  if (!form.telefono.trim() && !form.email.trim())
    return (error.value = 'Captura al menos un teléfono o un correo para darle seguimiento.')
  if (
    form.presupuesto_min !== null &&
    form.presupuesto_max !== null &&
    form.presupuesto_min > form.presupuesto_max
  )
    return (error.value = 'El presupuesto mínimo no puede ser mayor que el máximo.')
  emit('save', {
    nombre: form.nombre.trim(),
    telefono: form.telefono.trim() || null,
    email: form.email.trim() || null,
    origen: form.origen || null,
    asesor_id: form.asesor_id,
    presupuesto_min: form.presupuesto_min || null,
    presupuesto_max: form.presupuesto_max || null,
    propiedad_ids: form.propiedad_ids,
  })
}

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
          {{ initial ? 'Editar prospecto' : 'Nuevo prospecto' }}
        </h2>
        <button
          class="p-1.5 rounded-lg text-white/30 hover:text-white/60 hover:bg-white/5 transition-all"
          @click="emit('close')"
        >
          <X :size="16" />
        </button>
      </div>

      <div class="p-6 space-y-5">
        <div>
          <p :class="sectionCls">Datos del interesado</p>
          <div class="grid grid-cols-2 gap-3">
            <div class="col-span-2">
              <label :class="labelCls">Nombre completo *</label>
              <input v-model="form.nombre" :class="inputCls" placeholder="Nombre y apellidos" />
            </div>
            <div>
              <label :class="labelCls">Teléfono</label>
              <input v-model="form.telefono" :class="inputCls" placeholder="998 000 0000" />
            </div>
            <div>
              <label :class="labelCls">Correo</label>
              <input
                v-model="form.email"
                :class="inputCls"
                type="email"
                placeholder="correo@ejemplo.com"
              />
            </div>
            <div>
              <label :class="labelCls">Origen</label>
              <select v-model="form.origen" :class="inputCls">
                <option v-for="o in ORIGENES" :key="o" :value="o" class="bg-[#1a1a19]">
                  {{ o.charAt(0).toUpperCase() + o.slice(1) }}
                </option>
              </select>
            </div>
            <div>
              <label :class="labelCls">Asesor responsable</label>
              <select v-model="form.asesor_id" :class="inputCls">
                <option :value="null" class="bg-[#1a1a19]">Sin asignar</option>
                <option v-for="a in asesores" :key="a.id" :value="a.id" class="bg-[#1a1a19]">
                  {{ a.nombre }}
                </option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <p :class="sectionCls">Presupuesto (MXN)</p>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label :class="labelCls">Mínimo</label>
              <input
                v-model.number="form.presupuesto_min"
                :class="inputCls"
                type="number"
                min="0"
                step="50000"
                placeholder="0"
              />
            </div>
            <div>
              <label :class="labelCls">Máximo</label>
              <input
                v-model.number="form.presupuesto_max"
                :class="inputCls"
                type="number"
                min="0"
                step="50000"
                placeholder="0"
              />
            </div>
          </div>
        </div>

        <div>
          <p :class="sectionCls">
            Propiedades de interés
            <span class="normal-case tracking-normal text-white/30"
              >({{ form.propiedad_ids.length }} seleccionadas)</span
            >
          </p>
          <input
            v-model="buscarProp"
            :class="[inputCls, 'mb-2']"
            placeholder="Buscar por clave, nombre o zona…"
          />
          <div class="max-h-44 overflow-y-auto space-y-1 pr-1">
            <label
              v-for="p in propsFiltradas"
              :key="p.id"
              class="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/4 cursor-pointer"
            >
              <input
                type="checkbox"
                :checked="form.propiedad_ids.includes(p.id)"
                class="accent-[#b8935a]"
                @change="alternar(p.id)"
              />
              <span class="text-white/65 text-xs flex-1 truncate">
                <span v-if="p.clave" class="text-white/30">{{ p.clave }} · </span>{{ p.titulo }}
              </span>
              <span class="text-white/30 text-[11px] shrink-0">{{ p.precio }}</span>
            </label>
            <p v-if="!propsFiltradas.length" class="text-white/25 text-xs px-3 py-2">
              Sin propiedades que coincidan.
            </p>
          </div>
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
          class="px-5 py-2 rounded-lg bg-[#b8935a] text-[#0d0d0c] text-sm font-semibold hover:bg-[#c9a46b] transition-all"
          @click="guardar"
        >
          {{ initial ? 'Guardar cambios' : 'Registrar prospecto' }}
        </button>
      </div>
    </div>
  </div>
</template>
