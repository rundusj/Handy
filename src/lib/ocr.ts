import { createWorker } from 'tesseract.js'

export async function recognizeImage(
  image: Blob,
  onProgress?: (progress: number, status: string) => void,
): Promise<string> {
  const worker = await createWorker('eng', 1, {
    workerPath: '/tesseract/worker.min.js',
    corePath: '/tesseract/core',
    langPath: '/tesseract/lang',
    gzip: true,
    logger: (message) => {
      onProgress?.(message.progress ?? 0, message.status ?? '')
    },
  })
  try {
    const result = await worker.recognize(image)
    return result.data.text.trim()
  } finally {
    await worker.terminate()
  }
}
