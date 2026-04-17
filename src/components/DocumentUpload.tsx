import { useState, useRef, useCallback } from "react";
import { Upload, FileText, CheckCircle, X } from "lucide-react";

const ACCEPTED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
];
const ACCEPTED_EXTENSIONS = [".pdf", ".docx", ".txt"];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

interface DocumentUploadProps {
  file: File | null;
  onFileChange: (file: File | null) => void;
}

export default function DocumentUpload({ file, onFileChange }: DocumentUploadProps) {
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const validate = useCallback((f: File): string | null => {
    const ext = f.name.toLowerCase().slice(f.name.lastIndexOf("."));
    if (!ACCEPTED_EXTENSIONS.includes(ext)) {
      return "Unsupported format. Please upload PDF, DOCX, or TXT.";
    }
    if (f.size > MAX_SIZE) {
      return "File exceeds the 10 MB limit.";
    }
    return null;
  }, []);

  const handleFile = useCallback(
    (f: File) => {
      const err = validate(f);
      if (err) {
        setError(err);
        return;
      }
      setError(null);
      onFileChange(f);
    },
    [validate, onFileChange]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const f = e.dataTransfer.files[0];
      if (f) handleFile(f);
    },
    [handleFile]
  );

  const remove = () => {
    onFileChange(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  if (file) {
    return (
      <div className="flex items-center gap-3 px-4 py-3 rounded-md bg-muted border border-border">
        <FileText className="w-5 h-5 text-primary shrink-0" />
        <span className="text-sm font-sans text-foreground truncate flex-1">{file.name}</span>
        <CheckCircle className="w-4 h-4 text-primary shrink-0" />
        <button
          type="button"
          onClick={remove}
          className="text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Remove file"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`flex flex-col items-center justify-center gap-2 py-10 border-2 border-dashed rounded-md cursor-pointer transition-colors duration-150 ${
          dragOver
            ? "border-primary bg-primary/5"
            : "border-primary/40 hover:border-primary hover:bg-primary/5"
        }`}
      >
        <Upload className="w-6 h-6 text-primary" />
        <p className="text-sm font-sans text-foreground">
          Drop a document or{" "}
          <span className="text-primary font-medium">click to upload</span>
        </p>
        <p className="text-[11px] font-mono text-muted-foreground">
          PDF, Word, or text files supported · Max 10 MB
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,.txt"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />
      {error && (
        <p className="mt-2 text-xs font-sans text-destructive">{error}</p>
      )}
    </div>
  );
}
