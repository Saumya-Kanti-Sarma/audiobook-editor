import React, { useRef } from "react";
import "./FileUploader.css";

interface Props {
  label: string;
  accept: string;
  onFile: (file: File) => void;
  fileName?: string;
}

export const FileUploader: React.FC<Props> = ({ label, accept, onFile, fileName }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) onFile(file);
  };

  return (
    <div
      className={`file-uploader ${fileName ? "has-file" : ""}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        style={{ display: "none" }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
        }}
      />
      <div className="file-uploader-icon">{fileName ? "✓" : "↑"}</div>
      <div className="file-uploader-label">{label}</div>
      {fileName && <div className="file-uploader-name">{fileName}</div>}
      {!fileName && <div className="file-uploader-hint">Click or drag & drop</div>}
    </div>
  );
};
