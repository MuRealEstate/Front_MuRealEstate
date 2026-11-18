<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { AlertCircle, Edit3, Lock, ShieldCheck } from 'lucide-vue-next'
import {
  adminInternosService,
  type DatosInternos,
  type DatosInternosForm,
} from '@/services/admin.service'
import { ApiError } from '@/services/http'
import { useAuthStore } from '@/stores/auth'

/** Datos confidenciales de la propiedad: solo el personal con permiso los ve o edita. */
const props = defineProps<{ propiedadId: number }>()

const auth = useAuthStore()
const puedeVer = computed(() => auth.puede('propiedades:ver_interno'))
const puedeEditar = computed(() => auth.puede('propiedades:editar_interno'))

const datos = ref<DatosInternos | null>(null)
const cargando = ref(true)
const editando = ref(false)
const guardando = ref(false)
const error = ref('')
const form = reactive({
  precio_real: '',
  valor_minimo: '',
  comision_pct: '',
  direccion_exacta: '',
  notas: '',
  prop_nombre: '',
  prop_telefono: '',
  prop_email: '',
})

watch(
  () => props.propiedadId,
  async (id) => {
    editando.value = false
    if (!puedeVer.value) return void (cargando.value = false)
    cargando.value = true
    try {
      datos.value = await adminInternosService.obtener(id)
    } finally {
      cargando.value = false
    }
  },
  { immediate: true },
)

const dinero = (v: string | null) =>
  v === null
    ? '—'
    : Number(v).toLocaleString('es-MX', {
        style: 'currency',
        currency: 'MXN',
        maximumFractionDigits: 0,
      })

const filas = computed(() => {
  const d = datos.value
  return [
    ['Precio real', d ? dinero(d.precio_real) : '—'],
    ['Valor mínimo', d ? dinero(d.valor_minimo) : '—'],
    ['Comisión', d?.comision_pct ? `${Number(d.comision_pct)} %` : '—'],
    ['Dirección exacta', d?.direccion_exacta || '—'],
  ]
})

function abrir() {
  const d = datos.value
  Object.assign(form, {
    precio_real: d?.precio_real ? String(Number(d.precio_real)) : '',
    valor_minimo: d?.valor_minimo ? String(Number(d.valor_minimo)) : '',
    comision_pct: d?.comision_pct ? String(Number(d.comision_pct)) : '',
    direccion_exacta: d?.direccion_exacta ?? '',
    notas: d?.notas ?? '',
    prop_nombre: d?.propietario?.nombre ?? '',
    prop_telefono: d?.propietario?.telefono ?? '',
    prop_email: d?.propietario?.email ?? '',
  })
  error.value = ''
  editando.value = true
}

// v-model en un input numérico entrega número; vacío entrega cadena.
const numero = (v: string | number) => (String(v ?? '').trim() === '' ? null : String(v).trim())

async function guardar() {
  error.value = ''
  const real = numero(form.precio_real)
  const minimo = numero(form.valor_minimo)
  if (real && minimo && Number(minimo) > Number(real))
    return (error.value = 'El valor mínimo no puede ser mayor que el precio real.')
  if (form.prop_nombre.trim() && form.prop_nombre.trim().length < 3)
    return (error.value = 'El nombre del propietario debe tener al menos 3 letras.')
  const cuerpo: DatosInternosForm = {
    precio_real: real,
    valor_minimo: minimo,
    comision_pct: numero(form.comision_pct),
    direccion_exacta: form.direccion_exacta.trim() || null,
    notas: form.notas.trim() || null,
    // Sin nombre no se envía propietario: la API conserva el que ya tenía.
    propietario: form.prop_nombre.trim()
      ? {
          nombre: form.prop_nombre.trim(),
          telefono: form.prop_telefono.trim() || null,
          email: form.prop_email.trim() || null,
        }
      : undefined,
  }
  guardando.value = true
  try {
    datos.value = await adminInternosService.guardar(props.propiedadId, cuerpo)
    editando.value = false
  } catch (e) {
    if (e instanceof ApiError && e.status < 500) error.value = e.message
    else throw e
  } finally {
    guardando.value = false
  }
}

const inputCls =
  'w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white/80 placeholder-white/20 outline-none focus:border-[#b8935a]/40 transition-colors'
const labelCls = 'block text-white/35 text-[11px] mb-1'
</script>

<template>
  <div class="bg-[#b8935a]/5 border border-[#b8935a]/20 rounded-xl p-5">
    <div class="flex items-center justify-between mb-4">
      <p class="text-[#b8935a]/80 text-xs tracking-widest uppercase flex items-center gap-2">
        <ShieldCheck :size="13" /> Datos internos
      </p>
      <button
        v-if="puedeVer && puedeEditar && !editando && !cargando"
        class="flex items-center gap-1.5 text-[11px] text-white/40 hover:text-white/80"
        @click="abrir"
      >
        <Edit3 :size="11" /> {{ datos ? 'Editar' : 'Registrar' }}
      </button>
    </div>

    <p v-if="!puedeVer" class="flex items-start gap-2 text-white/35 text-xs leading-relaxed">
      <Lock :size="13" class="shrink-0 mt-px" />
      Solo el personal autorizado puede consultar el precio real, el valor mínimo, el propietario y
      la comisión de esta propiedad.
    </p>

    <p v-else-if="cargando" class="text-white/30 text-xs">Cargando…</p>

    <!-- Consulta -->
    <template v-else-if="!editando">
      <div class="flex flex-col gap-2.5">
        <div v-for="[label, valor] in filas" :key="label" class="flex justify-between gap-3">
          <span class="text-white/30 text-xs shrink-0">{{ label }}</span>
          <span class="text-white/70 text-xs font-medium text-right">{{ valor }}</span>
        </div>
        <div class="flex justify-between gap-3">
          <span class="text-white/30 text-xs shrink-0">Propietario</span>
          <span class="text-white/70 text-xs font-medium text-right">
            <template v-if="datos?.propietario">
              {{ datos.propietario.nombre }}
              <span class="block text-white/35 font-normal">
                {{
                  [datos.propietario.telefono, datos.propietario.email].filter(Boolean).join(' · ')
                }}
              </span>
            </template>
            <template v-else>—</template>
          </span>
        </div>
      </div>
      <p
        v-if="datos?.notas"
        class="mt-3 text-white/45 text-xs italic bg-white/3 rounded-lg px-3 py-2 whitespace-pre-line"
      >
        {{ datos.notas }}
      </p>
      <p v-if="!datos" class="mt-3 text-white/30 text-[11px]">
        Aún no se registran datos internos para esta propiedad.
      </p>
      <p class="mt-3 text-white/20 text-[10px]">
        No se muestran en el sitio público. Cada cambio queda en el historial.
      </p>
    </template>

    <!-- Edición -->
    <div v-else class="flex flex-col gap-3">
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label :class="labelCls">Precio real</label>
          <input v-model="form.precio_real" type="number" min="0" :class="inputCls" />
        </div>
        <div>
          <label :class="labelCls">Valor mínimo</label>
          <input v-model="form.valor_minimo" type="number" min="0" :class="inputCls" />
        </div>
        <div>
          <label :class="labelCls">Comisión (%)</label>
          <input
            v-model="form.comision_pct"
            type="number"
            min="0"
            max="100"
            step="0.5"
            :class="inputCls"
          />
        </div>
      </div>
      <div>
        <label :class="labelCls">Dirección exacta</label>
        <input
          v-model="form.direccion_exacta"
          :class="inputCls"
          placeholder="Calle, número, lote"
        />
      </div>
      <div>
        <label :class="labelCls">Propietario</label>
        <input v-model="form.prop_nombre" :class="[inputCls, 'mb-2']" placeholder="Nombre" />
        <div class="grid grid-cols-2 gap-2">
          <input v-model="form.prop_telefono" :class="inputCls" placeholder="Teléfono" />
          <input v-model="form.prop_email" type="email" :class="inputCls" placeholder="Correo" />
        </div>
      </div>
      <div>
        <label :class="labelCls">Notas internas</label>
        <textarea v-model="form.notas" rows="3" :class="[inputCls, 'resize-none']" />
      </div>
      <p
        v-if="error"
        class="flex items-start gap-2 text-red-400 text-xs bg-red-400/5 border border-red-400/15 rounded-lg px-3 py-2"
      >
        <AlertCircle :size="13" class="shrink-0 mt-px" /> {{ error }}
      </p>
      <div class="flex justify-end gap-2">
        <button
          class="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/40 text-xs"
          @click="editando = false"
        >
          Cancelar
        </button>
        <button
          :disabled="guardando"
          class="px-4 py-1.5 rounded-lg bg-[#b8935a] text-[#0d0d0c] text-xs font-semibold disabled:opacity-50"
          @click="guardar"
        >
          Guardar
        </button>
      </div>
    </div>
  </div>
</template>
