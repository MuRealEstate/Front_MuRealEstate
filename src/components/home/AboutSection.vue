<script setup lang="ts">
import { SERIF } from '@/config'

const values = [
  { title: 'Transparencia', desc: 'Información clara y honesta en cada operación.' },
  { title: 'Servicios', desc: 'Compra, venta, renta, condominios, construcción y remodelación.' },
  { title: 'Zonas', desc: 'Cancún, Puerto Morelos y Playa del Carmen.' },
  { title: 'Desde 2024', desc: 'Atención directa para propietarios, compradores e inquilinos.' },
]
</script>

<template>
  <section id="nosotros" class="py-20 bg-white overflow-hidden">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="max-w-3xl mx-auto">
        <div>
          <p class="text-[#a89f95] text-xs tracking-widest uppercase mb-3">Quiénes somos</p>
          <h2 class="text-[#1a1714] text-3xl lg:text-4xl leading-snug mb-6" :style="SERIF">
            Somos el puente entre tus sueños y tu próximo hogar.
          </h2>
          <p class="text-[#7a7067] text-sm leading-relaxed mb-8">
            <strong class="text-[#1a1714] font-medium">MU Real Estate</strong> opera desde 2024 en
            Cancún, Puerto Morelos y Playa del Carmen. Te ayudamos a comprar, vender, rentar,
            administrar, construir y remodelar.
          </p>
          <div class="grid grid-cols-2 gap-3">
            <div v-for="v in values" :key="v.title" class="bg-[#f5f2ee] rounded-md p-4">
              <p class="text-[#1a1714] text-sm font-medium mb-1" :style="SERIF">{{ v.title }}</p>
              <p class="text-[#a89f95] text-xs leading-relaxed">{{ v.desc }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
