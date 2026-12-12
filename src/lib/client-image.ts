/** Reduce la foto en el navegador (lado mayor 1600 px, JPEG 85 %) para no chocar con el límite de 4,5 MB de Vercel. */
export async function downscaleImage(file: File, maxSide = 1600): Promise<File> {
  if (!file.type.startsWith('image/')) throw new Error('El archivo no es una imagen')
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  if (scale === 1 && file.size < 2_000_000) return file
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.85))
  if (!blob) throw new Error('No se pudo procesar la imagen')
  return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
}

export async function uploadToBlob(file: File, name: string, folder: 'productos' | 'promociones' = 'productos') {
  const small = await downscaleImage(file)
  const form = new FormData()
  form.set('file', small)
  form.set('name', name)
  form.set('folder', folder)
  const res = await fetch('/api/uploads', { method: 'POST', body: form })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error?.message ?? 'No se pudo subir la imagen')
  return data as { url: string; pathname: string }
}
