import * as THREE from 'three'
import { ref, shallowRef, type Ref } from 'vue'

const FFT_SIZE = 2048
const SMOOTHING_FACTOR = 0.8

export interface AudioAnalyserState {
  isReady: boolean
  isPlaying: boolean
  frequencyData: Uint8Array
  averageFrequency: number
  smoothedAverage: number
}

export function useAudioAnalyser() {
  const audioElementRef = shallowRef<HTMLAudioElement | null>(null)
  const listenerRef = shallowRef<THREE.AudioListener | null>(null)
  const audioRef = shallowRef<THREE.Audio | null>(null)
  const analyserRef = shallowRef<THREE.AudioAnalyser | null>(null)
  const pendingMediaElement = shallowRef<HTMLAudioElement | null>(null)

  const isReady = ref(false)
  const isPlaying = ref(false)
  const fileName = ref<string>('')
  const isLoading = ref(false)
  const loadError = ref<string>('')
  const frequencyData = ref<Uint8Array>(new Uint8Array(FFT_SIZE / 2))
  const averageFrequency = ref(0)
  const smoothedAverage = ref(0)

  let lastSmoothed = 0

  function setupWithCamera(camera: THREE.Camera): void {
    if (listenerRef.value) return

    const listener = new THREE.AudioListener()
    camera.add(listener)
    listenerRef.value = listener

    const audio = new THREE.Audio(listener)
    audioRef.value = audio

    const analyser = new THREE.AudioAnalyser(audio, FFT_SIZE)
    analyserRef.value = analyser

    frequencyData.value = new Uint8Array(analyser.analyser.frequencyBinCount)
    isReady.value = true

    if (pendingMediaElement.value) {
      const el = pendingMediaElement.value
      audio.setMediaElementSource(el)
      audioElementRef.value = el
      pendingMediaElement.value = null
      el.addEventListener('play', () => { isPlaying.value = true })
      el.addEventListener('pause', () => { isPlaying.value = false })
      el.addEventListener('ended', () => { isPlaying.value = false })
    }
  }

  function connectMediaElement(element: HTMLAudioElement): void {
    if (!audioRef.value || !listenerRef.value) {
      console.warn('Audio analyser not initialized. Call setupWithCamera first.')
      return
    }

    audioElementRef.value = element
    audioRef.value.setMediaElementSource(element)

    element.addEventListener('play', () => {
      isPlaying.value = true
    })
    element.addEventListener('pause', () => {
      isPlaying.value = false
    })
    element.addEventListener('ended', () => {
      isPlaying.value = false
    })
  }

  function loadFromFile(file: File): Promise<void> {
    isLoading.value = true
    loadError.value = ''
    fileName.value = ''
    isPlaying.value = false

    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file)
      const audio = new Audio(url)

      audio.addEventListener('canplaythrough', () => {
        if (audioElementRef.value?.src?.startsWith('blob:')) {
          URL.revokeObjectURL(audioElementRef.value.src)
        }
        audioElementRef.value = audio
        fileName.value = file.name
        if (audioRef.value) {
          audioRef.value.setMediaElementSource(audio)
        } else {
          pendingMediaElement.value = audio
        }
        audio.addEventListener('play', () => {
          isPlaying.value = true
        })
        audio.addEventListener('pause', () => {
          isPlaying.value = false
        })
        audio.addEventListener('ended', () => {
          isPlaying.value = false
        })
        isReady.value = true
        isLoading.value = false
        resolve()
      })

      audio.addEventListener('error', () => {
        URL.revokeObjectURL(url)
        loadError.value = 'Failed to load audio'
        isLoading.value = false
        reject(new Error('Failed to load audio file'))
      })
    })
  }

  function getFrequencyData(): Uint8Array {
    if (!analyserRef.value) return frequencyData.value

    analyserRef.value.getFrequencyData()
    const data = analyserRef.value.data
    frequencyData.value = new Uint8Array(data)
    averageFrequency.value = analyserRef.value.getAverageFrequency()

    const avg = averageFrequency.value / 255
    lastSmoothed = lastSmoothed * SMOOTHING_FACTOR + avg * (1 - SMOOTHING_FACTOR)
    smoothedAverage.value = lastSmoothed

    return frequencyData.value
  }

  function getAverageFrequency(): number {
    if (!analyserRef.value) return 0
    return analyserRef.value.getAverageFrequency()
  }

  function getBassLevel(): number {
    const data = frequencyData.value
    if (!data.length) return 0
    const bassBins = Math.min(8, Math.floor(data.length * 0.1))
    let sum = 0
    for (let i = 0; i < bassBins; i++) {
      sum += data[i] ?? 0
    }
    return sum / bassBins / 255
  }

  function getMidLevel(): number {
    const data = frequencyData.value
    if (!data.length) return 0
    const start = Math.floor(data.length * 0.1)
    const end = Math.floor(data.length * 0.5)
    let sum = 0
    for (let i = start; i < end; i++) {
      sum += data[i] ?? 0
    }
    return sum / (end - start) / 255
  }

  function getHighLevel(): number {
    const data = frequencyData.value
    if (!data.length) return 0
    const start = Math.floor(data.length * 0.5)
    let sum = 0
    for (let i = start; i < data.length; i++) {
      sum += data[i] ?? 0
    }
    return sum / (data.length - start) / 255
  }

  async function play(): Promise<void> {
    const el = audioElementRef.value
    if (!el) return
    try {
      if (listenerRef.value?.context?.state === 'suspended') {
        await listenerRef.value.context.resume()
      }
      await el.play()
      isPlaying.value = true
    } catch (err) {
      console.warn('Audio play failed:', err)
    }
  }

  function pause(): void {
    const el = audioElementRef.value
    if (el) {
      el.pause()
      isPlaying.value = false
    }
  }

  function dispose(): void {
    if (audioElementRef.value?.src?.startsWith('blob:')) {
      URL.revokeObjectURL(audioElementRef.value.src)
    }
    audioElementRef.value = null
    listenerRef.value = null
    audioRef.value = null
    analyserRef.value = null
    isReady.value = false
    isPlaying.value = false
    fileName.value = ''
    loadError.value = ''
    lastSmoothed = 0
  }

  return {
    audioElement: audioElementRef,
    isReady,
    isPlaying,
    fileName,
    isLoading,
    loadError,
    frequencyData,
    averageFrequency,
    smoothedAverage,
    setupWithCamera,
    connectMediaElement,
    loadFromFile,
    getFrequencyData,
    getAverageFrequency,
    getBassLevel,
    getMidLevel,
    getHighLevel,
    play,
    pause,
    dispose
  }
}
