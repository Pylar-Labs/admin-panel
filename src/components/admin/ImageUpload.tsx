'use client'

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Loader2, Upload, X } from 'lucide-react'
import { cn, saveErrorMessage } from '@/lib/utils'
import { uniquePath } from '@/lib/storage'
import Image from 'next/image'

interface ImageUploadProps {
  bucket: string
  path: string // base `<site_id>/…`: cada subida le agrega un sufijo único
  currentUrl: string | null
  label: string
  onUpload: (url: string) => void
  onBusy: Dispatch<SetStateAction<number>> // cuenta las subidas en curso, para no guardar sin la foto
}

export function ImageUpload({ bucket, path, currentUrl, label, onUpload, onBusy }: ImageUploadProps) {
  // Muestra siempre lo que le pasa el padre: una imagen guardada que llega después de montarse también se ve.
  const [uploading, setUploading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const mounted = useRef(true)

  // Si el formulario se cerró (diálogo, sección o sitio), su subida ya no se aplica a ningún otro.
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    if (!uploading) return
    onBusy((n) => n + 1)
    return () => onBusy((n) => n - 1)
  }, [uploading, onBusy])

  async function uploadFile(file: File) {
    if (!file.type.startsWith('image/')) {
      toast.error('El archivo tiene que ser una imagen.')
      return
    }
    setUploading(true)

    try {
      const supabase = createClient()
      const target = uniquePath(path, file.name)
      const { error } = await supabase.storage.from(bucket).upload(target, file, { upsert: false })
      if (error) throw error

      const { data } = supabase.storage.from(bucket).getPublicUrl(target)
      if (mounted.current) onUpload(data.publicUrl)
    } catch (e) {
      toast.error(saveErrorMessage((e as { message?: string }).message))
    } finally {
      setUploading(false)
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) uploadFile(file)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) uploadFile(file)
  }

  function handleClear() {
    onUpload('')
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-foreground">{label}</p>

      <div
        className={cn(
          'relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed transition-colors cursor-pointer',
          'min-h-[140px]',
          isDragging ? 'border-foreground bg-muted' : 'border-input hover:border-foreground',
          uploading && 'pointer-events-none opacity-60'
        )}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        {uploading && (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <Loader2 size={24} className="animate-spin" />
            <span className="text-xs">Subiendo...</span>
          </div>
        )}

        {!uploading && currentUrl && (
          <>
            <div className="relative w-full h-36 overflow-hidden rounded-lg">
              <Image src={currentUrl} alt={label} fill className="object-contain p-2" unoptimized />
            </div>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleClear() }}
              className="absolute top-2 right-2 rounded-full bg-card p-1 shadow hover:bg-destructive-surface"
              aria-label="Eliminar imagen"
            >
              <X size={14} className="text-muted-foreground" />
            </button>
          </>
        )}

        {!uploading && !currentUrl && (
          <div className="flex flex-col items-center gap-2 text-muted-foreground px-4 py-6">
            <Upload size={22} />
            <span className="text-xs text-center">Hacé clic o arrastrá una imagen aquí</span>
          </div>
        )}
      </div>

      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
    </div>
  )
}
