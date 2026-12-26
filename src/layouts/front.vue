<script setup>
import Footer from '@/views/front-pages/front-page-footer.vue'
import Navbar from '@/views/front-pages/front-page-navbar.vue'
import CompareModeArena from '@/components/compare/CompareModeArena.vue'
import CompareModeDock from '@/components/compare/CompareModeDock.vue'
import { useCompareStore } from '@/stores/compare'
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'

const activeSectionId = ref() // هنمرره للـ Navbar لو محتاج
const compareStore = useCompareStore()
const route = useRoute()

const isCompareModeLayout = computed(() => compareStore.isCompareMode && route.path !== '/user/compare')
</script>

<template>
  <div class="landing-page-wrapper" :class="{ 'is-compare-mode': isCompareModeLayout }">
    <div class="bg-pattern" aria-hidden="true"></div>
    <div class="bg-glow"></div>
    <Navbar :active-id="activeSectionId" />

    <main class="front-main">
      <CompareModeArena />
      <RouterView v-slot="{ Component }">
        <!-- نخلي الصفحة تبعت للـ Layout الـ activeSectionId -->
        <Component :is="Component" v-if="Component" v-model:activeSectionId="activeSectionId" />
      </RouterView>
    </main>

    <CompareModeDock />
    <Footer />
  </div>
</template>

<style lang="scss">
.front-main {
  padding-top: 84px;
  @media (max-width: 600px) {
    padding-top: 66px !important;
  }
}

.v-theme--light .landing-page-wrapper {
  background: linear-gradient(180deg, #F1F3F7 0%, #E8ECF2 100%) !important;
  min-height: 100vh;
  position: relative;
  overflow-x: clip;
}
.v-theme--light .bg-glow {
  opacity: 0.18 !important;
  background:
    radial-gradient(circle at 85% 15%, rgba(255, 107, 0, 0.15) 0%, transparent 45%),
    radial-gradient(circle at 15% 85%, rgba(148, 163, 184, 0.3) 0%, transparent 45%),
    radial-gradient(circle at 50% 50%, rgba(203, 213, 225, 0.25) 0%, transparent 70%);
}

.v-theme--dark .landing-page-wrapper {
  background: #0b0d14 !important;
  min-height: 100vh;
  position: relative;
  overflow-x: clip;
}
.v-theme--dark .bg-glow {
  opacity: 0.2 !important;
  background:
    radial-gradient(circle at 50% 0%, rgba(255, 107, 0, 0.06) 0%, transparent 60%),
    radial-gradient(circle at 85% 20%, rgba(255, 255, 255, 0.02) 0%, transparent 50%);
}

/* ✅ Brand-derived Theme #1: Sunset Ivory (Warm Orange-tinted Light) */
.v-theme--amberLight .landing-page-wrapper {
  background-color: #fbf3eb !important;
  background-image: linear-gradient(180deg, #fef8f3 0%, #f6eae0 55%, #fbf3eb 100%) !important;
}
.v-theme--amberLight .bg-glow {
  opacity: 0.36 !important;
  background:
    radial-gradient(circle at 85% 12%, rgba(255, 107, 0, 0.2) 0%, transparent 45%),
    radial-gradient(circle at 15% 80%, rgba(255, 168, 0, 0.16) 0%, transparent 48%),
    radial-gradient(circle at 50% 45%, rgba(255, 214, 179, 0.24) 0%, transparent 65%) !important;
}

/* ✅ Brand-derived Theme #2: Ember Dark (Deepest Obsidian-Crimson) */
.v-theme--emberDark .landing-page-wrapper {
  background-color: #090504 !important;
  background-image:
    repeating-linear-gradient(-45deg, rgba(255, 107, 0, 0.018) 0px, rgba(255, 107, 0, 0.018) 1px, transparent 1px, transparent 14px),
    linear-gradient(180deg, #090504 0%, #0E0706 50%, #070403 100%) !important;
  background-attachment: fixed, fixed !important;
}
.v-theme--emberDark .bg-glow {
  opacity: 0.28 !important;
  background:
    radial-gradient(circle at 20% 10%, rgba(255, 107, 0, 0.14) 0%, transparent 48%),
    radial-gradient(circle at 82% 22%, rgba(255, 62, 29, 0.1) 0%, transparent 46%),
    radial-gradient(circle at 50% 85%, rgba(255, 130, 40, 0.07) 0%, transparent 52%) !important;
}

.landing-page-wrapper {
  min-height: 100vh;
  position: relative;
  overflow-x: clip;

  .v-container {
    max-width: 1340px !important;
  }
}

/* ✅ Subtle Static Car Brand Logos Background Pattern */
.bg-pattern {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  opacity: 0.02;
  background-color: #94a3b8;
  -webkit-mask-image: url('@/assets/images/car-brands-pattern.webp');
  mask-image: url('@/assets/images/car-brands-pattern.webp');
  -webkit-mask-size: 480px 240px;
  mask-size: 480px 240px;
  -webkit-mask-repeat: repeat;
  mask-repeat: repeat;
}

.v-theme--light .bg-pattern {
  background-color: #475569;
  opacity: 0.022;
}

.v-theme--dark .bg-pattern {
  background-color: #cbd5e1;
  opacity: 0.02;
}

.v-theme--amberLight .bg-pattern {
  background-color: #e05500;
  opacity: 0.028;
}

.v-theme--emberDark .bg-pattern {
  background-color: #ff8a4c;
  opacity: 0.025;
}

.landing-page-wrapper.is-compare-mode .bg-pattern {
  background-color: #38bdf8 !important;
  opacity: 0.016 !important;
}

.bg-glow {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
  animation: bgPulse 12s ease-in-out infinite alternate;
}

@keyframes bgPulse {
  0% { transform: scale(1) rotate(0deg); }
  100% { transform: scale(1.08) rotate(2deg); }
}

@media (max-width: 960px) and (min-width: 600px) {
  .landing-page-wrapper {
    .v-container {
      padding-inline: 2rem !important;
    }
  }
}

@media (max-width: 600px) {
  .landing-page-wrapper {
    .v-container {
      padding-inline: 12px !important;
    }
  }
}

/* ✅ Distinct visual ambiance when Compare Selection Mode is active (respecting Dark & Light themes) */
.v-theme--dark .landing-page-wrapper.is-compare-mode {
  padding-bottom: 165px;
  background-color: #070c13 !important;
  background-image:
    linear-gradient(rgba(56, 189, 248, 0.015) 1px, transparent 1px),
    linear-gradient(90deg, rgba(56, 189, 248, 0.015) 1px, transparent 1px),
    linear-gradient(180deg, #070c13 0%, #0a121d 55%, #070a10 100%) !important;
  background-size: 40px 40px, 40px 40px, 100% 100% !important;
  box-shadow: inset 0 0 0 1.5px rgba(56, 189, 248, 0.18);
}

.v-theme--dark .landing-page-wrapper.is-compare-mode .bg-glow {
  opacity: 0.22 !important;
  background:
    radial-gradient(circle at 18% 12%, rgba(14, 165, 233, 0.16) 0%, transparent 48%),
    radial-gradient(circle at 82% 25%, rgba(6, 182, 212, 0.11) 0%, transparent 45%),
    radial-gradient(circle at 50% 88%, rgba(255, 107, 0, 0.05) 0%, transparent 52%) !important;
}

.v-theme--light .landing-page-wrapper.is-compare-mode {
  padding-bottom: 165px;
  background-color: #f5f9fe !important;
  background-image:
    linear-gradient(rgba(14, 165, 233, 0.02) 1px, transparent 1px),
    linear-gradient(90deg, rgba(14, 165, 233, 0.02) 1px, transparent 1px),
    linear-gradient(180deg, #f5f9fe 0%, #eff6fd 55%, #f7fbff 100%) !important;
  background-size: 40px 40px, 40px 40px, 100% 100% !important;
  box-shadow: inset 0 0 0 1.5px rgba(14, 165, 233, 0.16);
}

.v-theme--light .landing-page-wrapper.is-compare-mode .bg-glow {
  opacity: 0.18 !important;
  background:
    radial-gradient(circle at 18% 12%, rgba(14, 165, 233, 0.13) 0%, transparent 48%),
    radial-gradient(circle at 82% 75%, rgba(6, 182, 212, 0.09) 0%, transparent 45%) !important;
}
</style>
