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
        Documents are sent only to the academy admission API. Profile photo and identity or education document are optional unless academy policy later requires them.
      </p>
      <FileField
        label="Profile photograph"
        hint="JPG, PNG, WEBP, or GIF. Maximum 2 MB."
        file={files.profilePhoto}
        error={errors.profilePhoto}
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={(profilePhoto) => onChange({ profilePhoto })}
      />
      <FileField
        label="Identity or education document"
        hint="PDF or image. Maximum 5 MB."
        file={files.identityOrEducationDocument}
        error={errors.identityOrEducationDocument}
        accept="application/pdf,image/jpeg,image/png,image/webp,image/gif"
        onChange={(identityOrEducationDocument) => onChange({ identityOrEducationDocument })}
      />
    </div>
  );
}
