<script setup lang="ts">
const props = withDefaults(defineProps<{ uid?: string }>(), { uid: 'ambient' })
const id = (name: string) => `${props.uid}-${name}`
</script>

<template>
  <svg
    viewBox="0 0 1200 420"
    preserveAspectRatio="xMidYMax slice"
    class="h-full w-full"
    aria-hidden="true"
  >
    <defs>
      <linearGradient
        :id="id('sky')"
        x1="0"
        y1="0"
        x2="0"
        y2="1"
      >
        <stop
          offset="0%"
          stop-color="#08121a"
        />
        <stop
          offset="45%"
          stop-color="#0d1a1a"
        />
        <stop
          offset="100%"
          stop-color="#0a0d09"
        />
      </linearGradient>
      <radialGradient :id="id('moon')">
        <stop
          offset="0%"
          stop-color="#f5e7c6"
          stop-opacity="0.32"
        />
        <stop
          offset="55%"
          stop-color="#e6b276"
          stop-opacity="0.1"
        />
        <stop
          offset="100%"
          stop-color="#e6b276"
          stop-opacity="0"
        />
      </radialGradient>
      <linearGradient
        :id="id('far')"
        x1="0"
        y1="0"
        x2="0"
        y2="1"
      >
        <stop
          offset="0%"
          stop-color="#1e3b3c"
        />
        <stop
          offset="100%"
          stop-color="#0f2020"
        />
      </linearGradient>
      <linearGradient
        :id="id('mid')"
        x1="0"
        y1="0"
        x2="0"
        y2="1"
      >
        <stop
          offset="0%"
          stop-color="#17402f"
        />
        <stop
          offset="100%"
          stop-color="#0c2018"
        />
      </linearGradient>
      <linearGradient
        :id="id('near')"
        x1="0"
        y1="0"
        x2="0"
        y2="1"
      >
        <stop
          offset="0%"
          stop-color="#102b1d"
        />
        <stop
          offset="100%"
          stop-color="#08120c"
        />
      </linearGradient>
      <radialGradient :id="id('fire')">
        <stop
          offset="0%"
          stop-color="#f3b967"
          stop-opacity="0.75"
        />
        <stop
          offset="45%"
          stop-color="#e07a45"
          stop-opacity="0.25"
        />
        <stop
          offset="100%"
          stop-color="#e07a45"
          stop-opacity="0"
        />
      </radialGradient>
      <linearGradient
        :id="id('fog')"
        x1="0"
        y1="0"
        x2="1"
        y2="0"
      >
        <stop
          offset="0%"
          stop-color="#7fb07a"
          stop-opacity="0"
        />
        <stop
          offset="45%"
          stop-color="#9ec7b8"
          stop-opacity="0.06"
        />
        <stop
          offset="100%"
          stop-color="#7fb07a"
          stop-opacity="0"
        />
      </linearGradient>
      <g :id="id('pine')">
        <path d="M0 0 L-9 22 L-4 22 L-13 44 L-6 44 L-17 68 L17 68 L6 44 L13 44 L4 22 L9 22 Z" />
      </g>
    </defs>

    <rect
      width="1200"
      height="420"
      :fill="`url(#${id('sky')})`"
    />

    <!-- moon + stars -->
    <circle
      cx="1005"
      cy="86"
      r="96"
      :fill="`url(#${id('moon')})`"
    />
    <circle
      cx="1005"
      cy="86"
      r="31"
      fill="#efe1bd"
      opacity="0.9"
    />
    <circle
      cx="1017"
      cy="78"
      r="28"
      fill="#0d1a1a"
      opacity="0.55"
    />
    <g
      fill="#dce8df"
      opacity="0.7"
    >
      <circle
        cx="120"
        cy="58"
        r="1.4"
      />
      <circle
        cx="228"
        cy="102"
        r="1"
      />
      <circle
        cx="340"
        cy="42"
        r="1.6"
      />
      <circle
        cx="470"
        cy="88"
        r="1"
      />
      <circle
        cx="602"
        cy="36"
        r="1.3"
      />
      <circle
        cx="710"
        cy="112"
        r="1"
      />
      <circle
        cx="812"
        cy="52"
        r="1.5"
      />
      <circle
        cx="890"
        cy="128"
        r="1"
      />
      <circle
        cx="1108"
        cy="62"
        r="1.2"
      />
      <circle
        cx="1140"
        cy="150"
        r="1"
      />
      <circle
        cx="520"
        cy="140"
        r="0.9"
      />
      <circle
        cx="990"
        cy="178"
        r="0.9"
      />
    </g>

    <!-- mountain layers -->
    <path
      d="M0 262 L92 206 L152 242 L242 168 L332 230 L414 194 L520 252 L642 198 L762 246 L882 188 L1002 240 L1104 204 L1200 246 L1200 420 L0 420 Z"
      :fill="`url(#${id('far')})`"
      opacity="0.85"
    />
    <path
      d="M0 304 L118 250 L212 288 L322 224 L432 286 L526 256 L652 312 L764 260 L882 302 L986 248 L1104 302 L1200 266 L1200 420 L0 420 Z"
      :fill="`url(#${id('mid')})`"
    />

    <!-- treeline -->
    <g
      fill="#07110c"
      opacity="0.92"
    >
      <g transform="translate(80 268) scale(0.8)"><use :href="`#${id('pine')}`" /></g>
      <g transform="translate(132 258) scale(1.05)"><use :href="`#${id('pine')}`" /></g>
      <g transform="translate(192 276) scale(0.7)"><use :href="`#${id('pine')}`" /></g>
      <g transform="translate(388 270) scale(0.9)"><use :href="`#${id('pine')}`" /></g>
      <g transform="translate(442 256) scale(1.15)"><use :href="`#${id('pine')}`" /></g>
      <g transform="translate(506 278) scale(0.75)"><use :href="`#${id('pine')}`" /></g>
      <g transform="translate(700 268) scale(0.95)"><use :href="`#${id('pine')}`" /></g>
      <g transform="translate(748 254) scale(1.1)"><use :href="`#${id('pine')}`" /></g>
      <g transform="translate(1080 272) scale(0.85)"><use :href="`#${id('pine')}`" /></g>
      <g transform="translate(1132 260) scale(1.05)"><use :href="`#${id('pine')}`" /></g>
      <g transform="translate(1182 278) scale(0.7)"><use :href="`#${id('pine')}`" /></g>
    </g>

    <!-- foreground ridge -->
    <path
      d="M0 352 L164 316 L306 352 L448 320 L590 362 L732 330 L884 368 L1042 336 L1200 362 L1200 420 L0 420 Z"
      :fill="`url(#${id('near')})`"
    />
    <rect
      x="0"
      y="300"
      width="1200"
      height="48"
      :fill="`url(#${id('fog')})`"
    />

    <!-- camp -->
    <g transform="translate(936 332)">
      <ellipse
        cx="0"
        cy="4"
        rx="118"
        ry="34"
        :fill="`url(#${id('fire')})`"
      />
      <!-- tent -->
      <path
        d="M-138 8 L-100 -46 L-62 8 Z"
        fill="#0a120d"
        stroke="#22342a"
        stroke-width="1.5"
      />
      <path
        d="M-118 8 L-100 -22 L-82 8 Z"
        fill="#050806"
      />
      <!-- logs -->
      <g fill="#3b2a1b">
        <rect
          x="-26"
          y="2"
          width="52"
          height="6"
          rx="3"
          transform="rotate(-12)"
        />
        <rect
          x="-24"
          y="2"
          width="48"
          height="6"
          rx="3"
          transform="rotate(14)"
        />
      </g>
      <!-- flames -->
      <path
        class="flame-slow"
        d="M0 2 C-16 -6 -20 -24 -8 -36 C-6 -24 2 -22 4 -32 C14 -20 20 -8 14 0 C10 5 4 5 0 2 Z"
        fill="#e07a45"
        opacity="0.9"
      />
      <path
        class="flame"
        d="M1 2 C-8 -4 -10 -16 -3 -24 C-1 -16 4 -15 5 -22 C11 -13 14 -5 9 0 C6 3 3 3 1 2 Z"
        fill="#f2c47c"
      />
      <circle
        cx="0"
        cy="-8"
        r="2"
        fill="#fff3d0"
        opacity="0.85"
      />
    </g>

    <!-- floating embers -->
    <g fill="#e6b276">
      <circle
        class="ember-particle"
        cx="918"
        cy="300"
        r="1.8"
        style="--ember-delay: 0s; --ember-duration: 6s"
      />
      <circle
        class="ember-particle"
        cx="948"
        cy="296"
        r="1.3"
        style="--ember-delay: 1.2s; --ember-duration: 7s"
      />
      <circle
        class="ember-particle"
        cx="932"
        cy="292"
        r="2.1"
        style="--ember-delay: 2.1s; --ember-duration: 5.5s"
      />
      <circle
        class="ember-particle"
        cx="904"
        cy="304"
        r="1.2"
        style="--ember-delay: 3.4s; --ember-duration: 8s"
      />
      <circle
        class="ember-particle"
        cx="962"
        cy="298"
        r="1.6"
        style="--ember-delay: 0.8s; --ember-duration: 6.8s"
      />
      <circle
        class="ember-particle"
        cx="880"
        cy="310"
        r="1.1"
        style="--ember-delay: 2.8s; --ember-duration: 7.6s"
      />
      <circle
        class="ember-particle"
        cx="744"
        cy="318"
        r="1"
        style="--ember-delay: 1.6s; --ember-duration: 9s"
      />
      <circle
        class="ember-particle"
        cx="620"
        cy="330"
        r="1.3"
        style="--ember-delay: 4s; --ember-duration: 8.5s"
      />
    </g>
  </svg>
</template>
