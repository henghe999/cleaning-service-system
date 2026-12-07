<script setup lang="ts">
defineProps<{
  code: string
  compact?: boolean
}>()
</script>

<template>
  <div class="artwork-frame" :class="[`artwork-${code.toLowerCase()}`, { compact }]" aria-hidden="true">
    <!-- DAILY: Sunlit serene rhythm & time arcs -->
    <svg
      v-if="code === 'DAILY'"
      viewBox="0 0 360 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      class="artwork-svg"
    >
      <defs>
        <linearGradient id="dailyBg" x1="0" y1="0" x2="360" y2="190" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#EBF5F1" />
          <stop offset="100%" stop-color="#F7F4EC" />
        </linearGradient>
        <linearGradient id="dailySun" x1="210" y1="24" x2="310" y2="124" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#287B69" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#287B69" stop-opacity="0.03" />
        </linearGradient>
      </defs>
      <rect width="360" height="190" fill="url(#dailyBg)" />
      <!-- Architectural window light grid -->
      <path d="M36 32H154V156H36V32Z" stroke="#1B5E50" stroke-opacity="0.18" stroke-width="1.2" />
      <path d="M95 32V156M36 94H154" stroke="#1B5E50" stroke-opacity="0.14" stroke-width="1" />
      <!-- Sunlit diagonal beam -->
      <path d="M95 32L198 190H122L36 62V32H95Z" fill="#1B5E50" fill-opacity="0.045" />
      <!-- Clock / Time-Package orbital dial -->
      <circle cx="256" cy="95" r="54" fill="url(#dailySun)" />
      <circle cx="256" cy="95" r="44" stroke="#1B5E50" stroke-opacity="0.28" stroke-width="1.25" stroke-dasharray="4 5" />
      <circle cx="256" cy="95" r="30" stroke="#1B5E50" stroke-width="1.5" stroke-opacity="0.6" />
      <!-- Highlighted time arc -->
      <path d="M256 65 A30 30 0 0 1 286 95" stroke="#1B5E50" stroke-width="3.2" stroke-linecap="round" />
      <line x1="256" y1="95" x2="256" y2="75" stroke="#1B5E50" stroke-width="2" stroke-linecap="round" />
      <line x1="256" y1="95" x2="274" y2="103" stroke="#1B5E50" stroke-width="1.6" stroke-linecap="round" />
      <circle cx="256" cy="95" r="3.5" fill="#1B5E50" />
      <!-- Clean surface line & botanical leaf hint -->
      <line x1="24" y1="162" x2="336" y2="162" stroke="#1B5E50" stroke-opacity="0.18" stroke-width="1.2" />
      <circle cx="62" cy="134" r="10" fill="#1B5E50" fill-opacity="0.12" />
      <path d="M56 138C60 130 68 128 73 128C72 135 67 141 59 142" stroke="#1B5E50" stroke-width="1.4" stroke-linecap="round" />
      <!-- Sparkle accents -->
      <path d="M188 52L190.5 58.5L197 61L190.5 63.5L188 70L185.5 63.5L179 61L185.5 58.5L188 52Z" fill="#1B5E50" fill-opacity="0.45" />
    </svg>

    <!-- DEEP: Architectural area grid & precision layering -->
    <svg
      v-else-if="code === 'DEEP'"
      viewBox="0 0 360 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      class="artwork-svg"
    >
      <defs>
        <linearGradient id="deepBg" x1="0" y1="0" x2="360" y2="190" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FBF1E9" />
          <stop offset="100%" stop-color="#F7F4EC" />
        </linearGradient>
      </defs>
      <rect width="360" height="190" fill="url(#deepBg)" />
      <!-- Fine spatial measurement grid -->
      <g stroke="#AD5C2E" stroke-opacity="0.12" stroke-width="1">
        <path d="M40 28V164M80 28V164M120 28V164M160 28V164M200 28V164M240 28V164M280 28V164M320 28V164" />
        <path d="M32 48H328M32 88H328M32 128H328" />
      </g>
      <!-- Isometric floor plan zones -->
      <rect x="64" y="48" width="116" height="80" rx="6" fill="#AD5C2E" fill-opacity="0.08" stroke="#AD5C2E" stroke-width="1.5" />
      <rect x="180" y="48" width="96" height="44" rx="6" fill="#AD5C2E" fill-opacity="0.14" stroke="#AD5C2E" stroke-width="1.5" />
      <rect x="180" y="92" width="96" height="58" rx="6" fill="#FFFFFF" fill-opacity="0.72" stroke="#AD5C2E" stroke-width="1.3" stroke-dasharray="4 3" />
      <!-- Dimension arrows (Area billing visual) -->
      <path d="M64 36H276" stroke="#AD5C2E" stroke-width="1.2" />
      <path d="M64 32V40M276 32V40" stroke="#AD5C2E" stroke-width="1.4" />
      <rect x="148" y="27" width="44" height="17" rx="8.5" fill="#FBF1E9" stroke="#AD5C2E" stroke-opacity="0.45" />
      <text x="170" y="39" text-anchor="middle" fill="#AD5C2E" font-size="9.5" font-family="JetBrains Mono, monospace" font-weight="600">AREA</text>
      <!-- Deep focus concentric pulse -->
      <circle cx="122" cy="88" r="24" stroke="#AD5C2E" stroke-opacity="0.28" stroke-width="1.2" />
      <circle cx="122" cy="88" r="12" fill="#AD5C2E" fill-opacity="0.18" stroke="#AD5C2E" stroke-width="1.5" />
      <circle cx="122" cy="88" r="3.5" fill="#AD5C2E" />
      <!-- Corner precision marks -->
      <path d="M228 111L230.5 117.5L237 120L230.5 122.5L228 129L225.5 122.5L219 120L225.5 117.5L228 111Z" fill="#AD5C2E" fill-opacity="0.65" />
    </svg>

    <!-- MOVE_IN: Architectural blueprint & multi-cleaner team coordination -->
    <svg
      v-else-if="code === 'MOVE_IN'"
      viewBox="0 0 360 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      class="artwork-svg"
    >
      <defs>
        <linearGradient id="moveBg" x1="0" y1="0" x2="360" y2="190" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ECF1F8" />
          <stop offset="100%" stop-color="#F7F5F0" />
        </linearGradient>
      </defs>
      <rect width="360" height="190" fill="url(#moveBg)" />
      <!-- Architectural house elevation lines -->
      <path d="M46 146V74L114 34L182 74V146H46Z" fill="#304B73" fill-opacity="0.06" stroke="#304B73" stroke-width="1.5" stroke-linejoin="round" />
      <path d="M46 146H196" stroke="#304B73" stroke-opacity="0.3" stroke-width="1.2" />
      <rect x="74" y="88" width="32" height="32" rx="3" stroke="#304B73" stroke-opacity="0.45" stroke-width="1.2" />
      <rect x="122" y="88" width="34" height="58" rx="3" fill="#FFFFFF" fill-opacity="0.65" stroke="#304B73" stroke-opacity="0.55" stroke-width="1.2" />
      <!-- Coordinated team graph (Leader + Team Members) -->
      <line x1="258" y1="68" x2="218" y2="122" stroke="#304B73" stroke-width="1.4" stroke-dasharray="3 3" />
      <line x1="258" y1="68" x2="298" y2="122" stroke="#304B73" stroke-width="1.4" stroke-dasharray="3 3" />
      <line x1="218" y1="122" x2="298" y2="122" stroke="#304B73" stroke-opacity="0.35" stroke-width="1.2" />
      <!-- Shared time-lock halo -->
      <circle cx="258" cy="102" r="54" stroke="#304B73" stroke-opacity="0.16" stroke-width="1.2" stroke-dasharray="6 4" />
      <!-- Leader Node -->
      <circle cx="258" cy="68" r="16" fill="#304B73" />
      <circle cx="258" cy="68" r="22" stroke="#304B73" stroke-opacity="0.28" stroke-width="1.2" />
      <text x="258" y="72" text-anchor="middle" fill="#FFFFFF" font-size="9.5" font-weight="600">主</text>
      <!-- Member Nodes -->
      <circle cx="218" cy="122" r="12" fill="#FFFFFF" stroke="#304B73" stroke-width="1.6" />
      <circle cx="218" cy="122" r="4" fill="#304B73" fill-opacity="0.5" />
      <circle cx="298" cy="122" r="12" fill="#FFFFFF" stroke="#304B73" stroke-width="1.6" />
      <circle cx="298" cy="122" r="4" fill="#304B73" fill-opacity="0.5" />
    </svg>

    <!-- Generic architectural fallback -->
    <svg
      v-else
      viewBox="0 0 360 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      class="artwork-svg"
    >
      <rect width="360" height="190" fill="#EEF3F0" />
      <circle cx="180" cy="95" r="48" stroke="#1B5E50" stroke-opacity="0.3" stroke-width="1.5" stroke-dasharray="5 4" />
      <rect x="148" y="63" width="64" height="64" rx="14" fill="#1B5E50" fill-opacity="0.12" stroke="#1B5E50" stroke-width="1.5" />
    </svg>
  </div>
</template>

<style scoped>
.artwork-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 360 / 190;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface-subtle);
}

.artwork-frame.compact {
  aspect-ratio: 16 / 9;
}

.artwork-svg {
  width: 100%;
  height: 100%;
  display: block;
  transition: transform 600ms var(--ease-out-expo);
}
</style>
