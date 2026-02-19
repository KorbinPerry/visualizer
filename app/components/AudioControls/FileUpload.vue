<script setup lang="ts">
import { ref } from 'vue'

const emit = defineEmits<{
  fileSelected: [file: File]
}>()

const inputRef = ref<HTMLInputElement | null>(null)
const isDragging = ref(false)
const errorMessage = ref('')

const ACCEPTED_TYPES = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp3', 'audio/x-wav', 'audio/mp4']

function isValidFile(file: File): boolean {
  return ACCEPTED_TYPES.includes(file.type) ||
    file.type.startsWith('audio/') ||
    /\.(mp3|wav|ogg|m4a)$/i.test(file.name)
}

function handleFile(file: File) {
  errorMessage.value = ''
  if (!isValidFile(file)) {
    errorMessage.value = 'MP3, WAV, or OGG only'
    return
  }
  emit('fileSelected', file)
}

function onInputChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) handleFile(file)
  input.value = ''
}

function onDrop(e: DragEvent) {
  isDragging.value = false
  e.preventDefault()
  const file = e.dataTransfer?.files?.[0]
  if (file) handleFile(file)
}

function onDragOver(e: DragEvent) {
  e.preventDefault()
  isDragging.value = true
}

function onDragLeave() {
  isDragging.value = false
}

function triggerInput() {
  inputRef.value?.click()
}
</script>

<template>
  <div
    class="upload"
    :class="{ dragging: isDragging }"
    @drop.prevent="onDrop"
    @dragover.prevent="onDragOver"
    @dragleave="onDragLeave"
    @click="triggerInput"
  >
    <input
      ref="inputRef"
      type="file"
      accept=".mp3,.wav,.ogg,.m4a,audio/*"
      class="upload-input"
      @change="onInputChange"
    >
    <span class="upload-label">Choose file</span>
    <span v-if="errorMessage" class="upload-error">{{ errorMessage }}</span>
  </div>
</template>

<style scoped>
.upload {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px dashed rgba(255, 255, 255, 0.25);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;
}

.upload:hover,
.upload.dragging {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.4);
}

.upload-input {
  position: absolute;
  width: 0;
  height: 0;
  opacity: 0;
  pointer-events: none;
}

.upload-label {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.85);
}

.upload-error {
  font-size: 12px;
  color: #f55;
}
</style>
