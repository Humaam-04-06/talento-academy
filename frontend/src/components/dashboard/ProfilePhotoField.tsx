import { useState } from 'react';
import { validateImageFile } from '@/utils/validation';

interface ProfilePhotoFieldProps {
  photo?: string;
  name: string;
  onChange: (dataUrl: string) => void;
}

export function ProfilePhotoField({ photo, name, onChange }: ProfilePhotoFieldProps) {
  const [error, setError] = useState<string>();

  return (
    <div className="flex flex-wrap items-center gap-4">
      {photo ? (
        <img src={photo} alt={`${name} profile`} className="h-20 w-20 rounded-full object-cover border border-line" />
      ) : (
        <span className="grid h-20 w-20 place-items-center rounded-full bg-lime text-2xl font-semibold text-matte">
          {name.slice(0, 1).toUpperCase()}
        </span>
      )}
      <div className="grid gap-2">
        <label className="text-sm font-medium text-warm" htmlFor="profile-photo">
          Profile photo
        </label>
        <input
          id="profile-photo"
          type="file"
          accept="image/*"
          className="text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-lime file:px-4 file:py-2 file:text-sm file:font-semibold file:text-matte"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const imageError = validateImageFile(file, 2_000_000, 'Profile photo');
            if (imageError) {
              setError(imageError);
              event.target.value = '';
              return;
            }
            const reader = new FileReader();
            reader.onload = () => {
              setError(undefined);
              onChange(String(reader.result ?? ''));
            };
            reader.readAsDataURL(file);
          }}
        />
        {error ? <p className="text-sm text-red-300">{error}</p> : null}
      </div>
    </div>
  );
}
