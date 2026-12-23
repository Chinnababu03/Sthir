declare module 'three' {
  const THREE: Record<string, unknown>
  export = THREE
}

declare module 'vanta/dist/vanta.fog.min' {
  interface VantaFogOptions {
    el: HTMLElement
    THREE: Record<string, unknown>
    mouseControls?: boolean
    touchControls?: boolean
    gyroControls?: boolean
    minHeight?: number
    minWidth?: number
    scale?: number
    scaleMobile?: number
    speed?: number
    zoom?: number
    highlightColor?: number
    midtoneColor?: number
    lowlightColor?: number
    baseColor?: number
    blurFactor?: number
  }
  interface VantaInstance {
    destroy: () => void
    resize?: () => void
    renderer?: {
      forceContextLoss?: () => void
      dispose?: () => void
    }
  }
  const FOG: (options: VantaFogOptions) => VantaInstance
  export default FOG
}

declare module 'vanta/dist/vanta.clouds.min' {
  interface VantaCloudsOptions {
    el: HTMLElement
    THREE: Record<string, unknown>
    mouseControls?: boolean
    touchControls?: boolean
    gyroControls?: boolean
    minHeight?: number
    minWidth?: number
    scale?: number
    scaleMobile?: number
    speed?: number
    backgroundColor?: number
    skyColor?: number
    cloudColor?: number
    cloudShadowColor?: number
    sunColor?: number
    sunGlareColor?: number
    sunlightColor?: number
  }
  interface VantaInstance {
    destroy: () => void
    resize?: () => void
    renderer?: {
      forceContextLoss?: () => void
      dispose?: () => void
    }
  }
  const CLOUDS: (options: VantaCloudsOptions) => VantaInstance
  export default CLOUDS
}

declare module 'vanta/dist/vanta.waves.min' {
  interface VantaWavesOptions {
    el: HTMLElement
    THREE: Record<string, unknown>
    mouseControls?: boolean
    touchControls?: boolean
    gyroControls?: boolean
    minHeight?: number
    minWidth?: number
    scale?: number
    scaleMobile?: number
    color?: number
    shininess?: number
    waveHeight?: number
    waveSpeed?: number
    zoom?: number
  }
  interface VantaInstance {
    destroy: () => void
    resize?: () => void
    renderer?: {
      forceContextLoss?: () => void
      dispose?: () => void
    }
  }
  const WAVES: (options: VantaWavesOptions) => VantaInstance
  export default WAVES
}
