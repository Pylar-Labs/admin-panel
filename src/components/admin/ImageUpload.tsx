'use client'

import { useEffect, useId, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Loader2, Upload } from 'lucide-react'
import { cn, saveErrorMessage } from '@/lib/utils'
import { uniquePath } from '@/lib/storage'
import Image from 'next/image'
import { Button, buttonVariants } from '@/components/ui/button'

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
  const inputId = useId()
  // Distingue los botones cuando hay varias subidas en la misma pantalla.
  const element = label.replace(/^Subir /, '')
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
    e.target.value = ''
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
    if (!inputRef.current) return
    inputRef.current.value = ''
    inputRef.current.focus() // «Quitar» desaparece: el foco no se pierde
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
          <div className="relative w-full h-36 overflow-hidden rounded-lg">
            <Image src={currentUrl} alt={label} fill className="object-contain p-2" unoptimized />
          </div>
        )}

        {!uploading && !currentUrl && (
          <div className="flex flex-col items-center gap-2 text-muted-foreground px-4 py-6">
            <Upload size={22} />
            <span className="text-xs text-center">Hacé clic o arrastrá una imagen aquí</span>
          </div>
        )}
      </div>

      <div className="relative flex flex-wrap items-center gap-2">
        {/* `aria-disabled` y no `disabled`: deshabilitarlo en plena subida le quitaría el foco. */}
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="image/*"
          className="peer sr-only"
          aria-disabled={uploading || undefined}
          onClick={(e) => { if (uploading) e.preventDefault() }}
          onChange={handleFileChange}
        />
        <label
          htmlFor={inputId}
          className={cn(buttonVariants({ variant: 'outline' }), 'cursor-pointer peer-focus-visible:border-ring peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50')}
        >
          Elegir foto<span className="sr-only">: {element}</span>
        </label>
        {!uploading && currentUrl && (
          <Button type="button" variant="destructive" onClick={handleClear}>
            Quitar<span className="sr-only">: {element}</span>
          </Button>
        )}
      </div>
    </div>
  )
}
