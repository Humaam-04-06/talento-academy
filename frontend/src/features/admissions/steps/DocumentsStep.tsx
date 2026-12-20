import type { AdmissionFiles } from '@/features/admissions/types';

interface DocumentsStepProps {
  files: AdmissionFiles;
  errors: Record<string, string>;
  onChange: (patch: Partial<AdmissionFiles>) => void;
}

function FileField({
  label,
  hint,
  file,
  error,
  accept,
  onChange,
}: {
  label: string;
  hint: string;
  file: File | null;
  error?: string;
  accept: string;
  onChange: (file: File | null) => void;
}) {
  return (
    <div className="grid gap-2 rounded-[24px] border border-line bg-olive/40 p-4">
      <label className="text-sm font-medium text-warm">{label}</label>
      <p className="text-sm text-muted">{hint}</p>
      <input
        type="file"
        accept={accept}
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
        className="text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-lime file:px-4 file:py-2 file:font-semibold file:text-matte"
      />
      {file ? (
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="truncate text-warm">{file.name}</span>
          <button type="button" className="text-lime" onClick={() => onChange(null)}>
            Remove
          </button>
        </div>
      ) : (
        <p className="text-sm text-muted">No file selected</p>
      )}
      {error ? <p className="text-sm text-red-300">{error}</p> : null}
    </div>
  );
}

export function DocumentsStep({ files, errors, onChange }: DocumentsStepProps) {
  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted">
        File type and size limits below are interface defaults until Admin admission settings are published. Documents are sent only to the academy admission API and are not shown publicly.
      </p>
      <FileField
        label="Profile photograph"
        hint="JPG, PNG, or WEBP. Maximum 2 MB."
        file={files.photograph}
        error={errors.photograph}
        accept="image/jpeg,image/png,image/webp"
        onChange={(photograph) => onChange({ photograph })}
      />
      <FileField
        label="Identity document"
        hint="CNIC, B-Form, or approved alternative. PDF or image. Maximum 5 MB."
        file={files.identityDocument}
        error={errors.identityDocument}
        accept="application/pdf,image/jpeg,image/png,image/webp"
        onChange={(identityDocument) => onChange({ identityDocument })}
      />
      <FileField
        label="Latest educational transcript / result card"
        hint="PDF or image. Maximum 5 MB."
        file={files.transcript}
        error={errors.transcript}
        accept="application/pdf,image/jpeg,image/png,image/webp"
        onChange={(transcript) => onChange({ transcript })}
      />
      <FileField
        label="Previous certificate / diploma"
        hint="Optional unless the selected course later requires it."
        file={files.previousCertificate}
        error={errors.previousCertificate}
        accept="application/pdf,image/jpeg,image/png,image/webp"
        onChange={(previousCertificate) => onChange({ previousCertificate })}
      />
      <FileField
        label="Additional supporting document"
        hint="Optional."
        file={files.supportingDocument}
        error={errors.supportingDocument}
        accept="application/pdf,image/jpeg,image/png,image/webp"
        onChange={(supportingDocument) => onChange({ supportingDocument })}
      />
    </div>
  );
}
