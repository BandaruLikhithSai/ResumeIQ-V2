import { useDropzone } from 'react-dropzone'
import { Upload, FileText, X } from 'lucide-react'
import toast from 'react-hot-toast'

const ACCEPT = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'text/plain': ['.txt'],
}

export default function FileDrop({ onFiles, multiple, title }) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: ACCEPT,
    multiple,
    maxSize: 16 * 1024 * 1024,
    onDropAccepted: onFiles,
    onDropRejected: rejected => toast.error(
      `Not added: ${rejected.map(r => r.file.name).join(', ')}. Use PDF, DOCX or TXT up to 16 MB.`
    ),
  })
  return (
    <div
      {...getRootProps()}
      className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
        isDragActive ? 'border-[var(--accent)] bg-[var(--accent-subtle)]'
          : 'border-[var(--border-hover)] hover:border-[var(--accent)] hover:bg-[var(--surface-secondary)]'
      }`}
    >
      <input {...getInputProps()} />
      <Upload size={30} className="mx-auto text-[var(--accent)] mb-3" />
      <p className="font-medium">{title}</p>
      <p className="text-xs text-[var(--text-muted)] mt-1">or click to browse · PDF, DOCX, TXT · max 16 MB</p>
    </div>
  )
}

export function FileRow({ file, onRemove }) {
  return (
    <div className="panel flex items-center gap-3 p-2.5">
      <FileText size={18} className="text-[var(--accent)] shrink-0" />
      <span className="text-sm flex-1 min-w-0 truncate">{file.name}</span>
      <span className="text-xs text-[var(--text-muted)] shrink-0">{(file.size / 1024).toFixed(0)} KB</span>
      <button type="button" onClick={onRemove} aria-label={`Remove ${file.name}`} className="btn-ghost btn-icon btn-sm">
        <X size={15} />
      </button>
    </div>
  )
}
