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
  <div class="upload-wrapper">
    <div
      class="upload-zone"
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
      <UButton
        icon="i-lucide-upload"
        label="Choose file"
        color="neutral"
        variant="outline"
        as="span"
      />
    </div>
    <span v-if="errorMessage" class="upload-error">{{ errorMessage }}</span>
  </div>
</template>

<style scoped>
.upload-wrapper {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.upload-zone {
  display: inline-flex;
  align-items: center;
  cursor: pointer;
}

.upload-input {
  position: absolute;
  width: 0;
  height: 0;
  opacity: 0;
  pointer-events: none;
}

.upload-error {
  font-size: 12px;
  color: var(--ui-error);
}
</style>
