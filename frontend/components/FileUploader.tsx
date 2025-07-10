'use client'
import { useCallback, useState } from 'react'
import { useDropzone, FileRejection, DropEvent } from 'react-dropzone'

interface FileUploaderProps {
  onFile: (file: File) => void
  label?: string
  acceptedFileTypes?: { [key: string]: string[] } // e.g. { 'image/*': ['.jpeg', '.png'] }
  maxSize?: number // in bytes
}

export function FileUploader({
  onFile,
  label = "Drag 'n' drop some files here, or click to select files",
  acceptedFileTypes,
  maxSize = 5 * 1024 * 1024, // Default 5MB
}: FileUploaderProps) {
  const [fileName, setFileName] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const onDrop = useCallback(
    (acceptedFiles: File[], fileRejections: FileRejection[], event: DropEvent) => {
      setError(null)
      setFileName(null)

      if (fileRejections.length > 0) {
        const firstRejection = fileRejections[0]
        if (firstRejection.errors.some(e => e.code === 'file-too-large')) {
          setError(`File is too large. Max size is ${maxSize / (1024 * 1024)}MB.`)
        } else if (firstRejection.errors.some(e => e.code === 'file-invalid-type')) {
          setError('Invalid file type.')
        } else {
          setError(firstRejection.errors.map(e => e.message).join(', '))
        }
        return
      }

      if (acceptedFiles.length) {
        const file = acceptedFiles[0]
        setFileName(file.name)
        onFile(file)
      }
    },
    [onFile, maxSize]
  )

  const { getRootProps, getInputProps, isDragActive, isDragAccept, isDragReject } = useDropzone({
    onDrop,
    multiple: false,
    accept: acceptedFileTypes,
    maxSize,
  })

  const baseStyle = "p-6 border-2 border-dashed rounded-md text-center cursor-pointer transition-colors ease-in-out"
  const activeStyle = "border-primary bg-blue-50"
  const acceptStyle = "border-green-500 bg-green-50"
  const rejectStyle = "border-error bg-red-50"

  let dzClassName = `${baseStyle} border-border-color hover:border-primary`;
  if (isDragActive) {
    dzClassName = `${dzClassName} ${activeStyle}`;
  }
  if (isDragAccept) {
    dzClassName = `${dzClassName} ${acceptStyle}`;
  }
  if (isDragReject) {
    dzClassName = `${dzClassName} ${rejectStyle}`;
  }


  return (
    <div className="w-full">
      <div
        {...getRootProps()}
        className={dzClassName}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center justify-center space-y-2">
            <svg xmlns="http://www.w3.org/2000/svg" className={`h-12 w-12 ${isDragReject ? 'text-error': 'text-text-secondary'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            {isDragActive ? (
                <p className={`text-lg ${isDragReject ? 'text-error font-semibold' : 'text-primary font-semibold'}`}>
                    {isDragReject ? "Unsupported file type or size" : "Drop the files here ..."}
                </p>
            ) : (
                <p className="text-text-secondary">{label}</p>
            )}
            {fileName && !error && <p className="text-sm text-green-600 mt-2">Selected: {fileName}</p>}
        </div>
      </div>
      {error && <p className="text-sm text-error mt-2">{error}</p>}
    </div>
  )
}
