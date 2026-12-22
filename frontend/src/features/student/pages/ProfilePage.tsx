import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { ProfilePhotoField } from '@/components/dashboard/ProfilePhotoField';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import { errorMessage } from '@/utils/errors';
import { fetchMyStudentProfile, updateMyStudentProfile } from '@/services/enrollmentApi';
import { formatDate } from '@/utils/datetime';
import { compactErrors, hasErrors, validateLength, validateName, validatePhone } from '@/utils/validation';

export function StudentProfilePage() {
  const { token } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const profileQuery = useQuery({
    queryKey: ['student-profile'],
    queryFn: () => fetchMyStudentProfile(token),
  });
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [city, setCity] = useState('');
  const [mobile, setMobile] = useState('');
  const [profilePhoto, setProfilePhoto] = useState('');
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!profileQuery.data) return;
    setName(profileQuery.data.name);
    setBio(profileQuery.data.profile?.bio ?? '');
    setCity(profileQuery.data.profile?.city ?? '');
    setMobile(profileQuery.data.profile?.mobile ?? '');
    setProfilePhoto(profileQuery.data.profile?.profilePhoto ?? '');
  }, [profileQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      updateMyStudentProfile(
        {
          name,
          bio,
          city,
          mobile,
          profilePhoto: profilePhoto.startsWith('data:') ? profilePhoto : undefined,
        },
        token
      ),
    onSuccess: async () => {
      setSaved(true);
      setFormError(undefined);
      toast.success('Profile saved', 'Your student profile was updated.');
      await queryClient.invalidateQueries({ queryKey: ['student-profile'] });
    },
    onError: (error) => {
      const message = errorMessage(error, 'Profile could not be saved.');
      setFormError(message);
      toast.error('Profile could not be saved', message);
    },
  });

  if (profileQuery.isLoading) return <Skeleton className="h-40" />;
  if (profileQuery.isError) {
    return (
      <ErrorState
        title="Profile unavailable"
        description="The student profile API did not return this account."
        onRetry={() => {
          void profileQuery.refetch();
        }}
      />
    );
  }

  const profile = profileQuery.data?.profile;
  return (
    <div>
      <PageHeader eyebrow="Student" title="My Profile" description="Your academy identity, education details, and profile photo." />
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="rounded-[28px] border border-line bg-charcoal p-6">
          <ProfilePhotoField photo={profilePhoto} name={name || 'Student'} onChange={setProfilePhoto} />
          <dl className="mt-6 grid gap-3 text-sm text-muted">
            <div>Email: {profileQuery.data?.email}</div>
            <div>Account status: {profileQuery.data?.status ?? 'active'}</div>
            <div>Enrollment: {profile?.enrollmentStatus ?? 'Applicant'}</div>
            <div>Joined: {formatDate(profileQuery.data?.createdAt)}</div>
            <div>Education: {profile?.educationLevel ?? 'Not provided'}</div>
            <div>Institution: {profile?.institutionName ?? 'Not provided'}</div>
            <div>Passing year: {profile?.passingYear ?? 'Not provided'}</div>
            <div>Learning goal: {profile?.learningGoal ?? 'Not provided'}</div>
          </dl>
        </section>
        <form
          className="grid gap-4 rounded-[28px] border border-line bg-charcoal p-6"
          onSubmit={(event) => {
            event.preventDefault();
            const errors = compactErrors({
              name: validateName(name),
              mobile: validatePhone(mobile),
              city: city.trim() ? validateLength(city, 2, 80, 'Enter a valid city.', 'City cannot exceed 80 characters.') : undefined,
              bio: bio.trim() ? validateLength(bio, 10, 1000, 'Bio must be at least 10 characters.', 'Bio cannot exceed 1000 characters.') : undefined,
            });
            setFieldErrors(errors as Record<string, string>);
            if (hasErrors(errors)) return;
            saveMutation.mutate();
          }}
        >
          <Input label="Full name" value={name} error={fieldErrors.name} onChange={(event) => setName(event.target.value)} />
          <Input label="Mobile" value={mobile} error={fieldErrors.mobile} onChange={(event) => setMobile(event.target.value)} />
          <Input label="City" value={city} error={fieldErrors.city} onChange={(event) => setCity(event.target.value)} />
          <Textarea label="Bio" value={bio} error={fieldErrors.bio} onChange={(event) => setBio(event.target.value)} />
          <FormError message={formError} />
          {saved ? <p className="text-sm text-mint">Profile saved.</p> : null}
          <Button type="submit" loading={saveMutation.isPending}>
            Save profile
          </Button>
        </form>
      </div>
    </div>
  );
}
