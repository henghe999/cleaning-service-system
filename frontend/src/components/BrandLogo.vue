<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: number
  }>(),
  {
    size: 38
  }
)
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    class="brand-logo-svg"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="jjPineDeep" x1="12" y1="8" x2="36" y2="40" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#22705E" />
        <stop offset="100%" stop-color="#113C33" />
      </linearGradient>
      <linearGradient id="jjPineSoft" x1="16" y1="12" x2="34" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#2E8672" stop-opacity="0.28" />
        <stop offset="100%" stop-color="#164B40" stop-opacity="0.1" />
      </linearGradient>
      <linearGradient id="jjGoldArc" x1="9" y1="35" x2="39" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#B8622E" />
        <stop offset="52%" stop-color="#DC985D" />
        <stop offset="100%" stop-color="#F2D4AA" />
      </linearGradient>
    </defs>

    <path
      d="M14.2 35.6V22C14.2 15.6 18.9 10.6 25 10.6C31.1 10.6 35.8 15.6 35.8 22V35.6H14.2Z"
      fill="url(#jjPineSoft)"
    />

    <circle
      cx="24"
      cy="24"
      r="19.5"
      stroke="#164B40"
      stroke-opacity="0.2"
      stroke-width="1"
      stroke-dasharray="94 28"
      stroke-dashoffset="18"
      stroke-linecap="round"
    />

    <path
      d="M14.2 35.6V22.2C14.2 15.6 19.1 10.6 25.4 10.6C29.4 10.6 32.8 12.6 34.8 15.8C32.3 13.7 29.2 12.8 25.8 13.1C20.8 13.6 17.4 17.5 17.4 22.8V35.6H14.2Z"
      fill="url(#jjPineDeep)"
    />

    <path
      d="M11.6 35.6H36.4"
      stroke="#164B40"
      stroke-width="1.35"
      stroke-linecap="round"
      stroke-opacity="0.62"
    />

    <path
      class="ribbon-arc"
      d="M9.4 34.4C15.6 26.6 25.8 23.0 38.8 24.4C27.2 26.2 18.4 30.2 9.4 34.4Z"
      fill="url(#jjGoldArc)"
    />

    <circle class="sun-pearl" cx="28.8" cy="18.8" r="2.6" fill="url(#jjGoldArc)" />
  </svg>
</template>

<style scoped>
.brand-logo-svg {
  display: block;
  flex-shrink: 0;
  overflow: visible;
}

.ribbon-arc,
.sun-pearl {
  transform-box: fill-box;
  transform-origin: center;
  transition: transform 420ms var(--ease-out-expo);
}
</style>
