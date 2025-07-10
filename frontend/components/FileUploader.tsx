'use client'
import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'

export function FileUploader({ onFile }: { onFile: (file: File) => void }) {
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length) {
      onFile(acceptedFiles[0])
    }
  }, [onFile])

  const { getRootProps, getInputProps } = useDropzone({
      onDrop,
      multiple: undefined,
      onDragEnter: undefined,
      onDragOver: undefined,
      onDragLeave: undefined
  })

  return (
    <div {...getRootProps()} className="border-dashed border-2 p-6 rounded text-center cursor-pointer">
      <input {...getInputProps()} />
      <p>📁 Drag and drop a file here, or click to select</p>
    </div>
  )
}
