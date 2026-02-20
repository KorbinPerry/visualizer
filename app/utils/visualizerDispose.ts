import type * as THREE from 'three'

export function disposeMesh(m: THREE.Object3D | null): void {
  if (!m) return
  const mesh = m as THREE.Mesh
  mesh.geometry?.dispose()
  if (Array.isArray(mesh.material)) {
    mesh.material.forEach((x: THREE.Material) => x.dispose())
  } else {
    (mesh.material as THREE.Material)?.dispose()
  }
  mesh.parent?.remove(mesh)
}
