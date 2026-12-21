import { useEffect, useState } from 'react'
import type { PhotoRecord } from '../types'

export function PhotoThumb({
  photo,
  alt,
  className,
}: {
  photo: PhotoRecord
  alt: string
  className?: string
}) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    const next = URL.createObjectURL(photo.blob)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [photo])

  if (!url) return <div className={className ?? 'photo-thumb'} />
  return <img className={className ?? 'photo-thumb'} src={url} alt={alt} />
}
