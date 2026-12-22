export { TeacherCoursesPage } from '@/features/teacher/pages/MyCoursesPage';
export { TeacherBatchesPage } from '@/features/teacher/pages/MyBatchesPage';
export { TeacherStudentsPage } from '@/features/teacher/pages/MyStudentsPage';
export { TeacherAssignmentsPage } from '@/features/teacher/pages/AssignmentsPage';
export { TeacherSubmissionsPage } from '@/features/teacher/pages/SubmissionsPage';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { ProfilePhotoField } from '@/components/dashboard/ProfilePhotoField';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { FormError } from '@/components/ui/FormError';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { PasswordField } from '@/components/ui/PasswordField';
import { useAuth } from '@/features/authentication/AuthProvider';
import { useToast } from '@/features/feedback/ToastProvider';
import { errorMessage } from '@/utils/errors';
import { changePasswordRequest } from '@/services/authApi';
import { fetchMyTeacherCourses, fetchMyTeacherProfile, updateMyTeacherProfile } from '@/services/teacherApi';
import { formatDate } from '@/utils/datetime';
import { PasswordChecklist } from '@/features/authentication/PasswordChecklist';
import {
  compactErrors,
  hasErrors,
  PASSWORD_HINT,
  validateConfirmPassword,
  validateLength,
  validateName,
  validatePassword,
  validatePhone,
} from '@/utils/validation';

export function TeacherProfilePage() {
  const { token } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const profileQuery = useQuery({
    queryKey: ['teacher-profile'],
    queryFn: () => fetchMyTeacherProfile(token),
  });
  const coursesQuery = useQuery({ queryKey: ['teacher-courses'], queryFn: () => fetchMyTeacherCourses(token) });
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [expertise, setExpertise] = useState('');
  const [availability, setAvailability] = useState('available');
  const [profilePhoto, setProfilePhoto] = useState('');
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!profileQuery.data) return;
    setName(profileQuery.data.name);
    setBio(profileQuery.data.profile?.bio ?? '');
    setPhone(profileQuery.data.profile?.phone ?? '');
    setExpertise((profileQuery.data.profile?.expertise ?? []).join(', '));
    setAvailability(profileQuery.data.profile?.availability ?? 'available');
    setProfilePhoto(profileQuery.data.profile?.profilePhoto ?? '');
  }, [profileQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      updateMyTeacherProfile(
        {
          name,
          bio,
          phone,
          expertise,
          availability,
          profilePhoto: profilePhoto.startsWith('data:') ? profilePhoto : undefined,
        },
        token
      ),
    onSuccess: async () => {
      setSaved(true);
      setFormError(undefined);
      toast.success('Profile saved', 'Your teacher profile was updated.');
      await queryClient.invalidateQueries({ queryKey: ['teacher-profile'] });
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
        description="The teacher profile API did not return this account."
        onRetry={() => {
          void profileQuery.refetch();
        }}
      />
    );
  }

  return (
    <div>
      <PageHeader eyebrow="Teacher" title="My Profile" description="Update your teaching profile, contact details, and profile photo." />
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="rounded-[28px] border border-line bg-charcoal p-6">
          <ProfilePhotoField photo={profilePhoto} name={name || 'Teacher'} onChange={setProfilePhoto} />
          <dl className="mt-6 grid gap-3 text-sm text-muted">
            <div>Email: {profileQuery.data?.email}</div>
            <div>Account status: {profileQuery.data?.status ?? 'active'}</div>
            <div>Joined: {formatDate(profileQuery.data?.createdAt)}</div>
            <div>Assigned courses: {coursesQuery.data?.length ?? 0}</div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            {(coursesQuery.data ?? []).map((course) => (
              <span key={course.id ?? course._id ?? course.title} className="rounded-full border border-line px-3 py-1 text-xs text-mint">
                {course.title}
              </span>
            ))}
          </div>
        </section>
        <form
          className="grid gap-4 rounded-[28px] border border-line bg-charcoal p-6"
          onSubmit={(event) => {
            event.preventDefault();
            const errors = compactErrors({
              name: validateName(name),
              phone: validatePhone(phone),
              expertise: expertise.trim()
                ? validateLength(expertise, 2, 200, 'Enter at least one expertise skill.', 'Expertise cannot exceed 200 characters.')
                : undefined,
              bio: bio.trim() ? validateLength(bio, 10, 1000, 'Biography must be at least 10 characters.', 'Biography cannot exceed 1000 characters.') : undefined,
            });
            setFieldErrors(errors as Record<string, string>);
            if (hasErrors(errors)) return;
            saveMutation.mutate();
          }}
        >
          <Input label="Full name" value={name} error={fieldErrors.name} onChange={(event) => setName(event.target.value)} />
          <Input label="Phone" value={phone} error={fieldErrors.phone} onChange={(event) => setPhone(event.target.value)} />
          <Input label="Expertise" value={expertise} error={fieldErrors.expertise} onChange={(event) => setExpertise(event.target.value)} hint="Comma separated skills" />
          <Select
            label="Availability"
            value={availability}
            onChange={(event) => setAvailability(event.target.value)}
            options={[
              { label: 'Available', value: 'available' },
              { label: 'Limited', value: 'limited' },
              { label: 'Unavailable', value: 'unavailable' },
            ]}
          />
          <Textarea label="Biography" value={bio} error={fieldErrors.bio} onChange={(event) => setBio(event.target.value)} />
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

export function TeacherSettingsPage() {
  const { token } = useAuth();
  const toast = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const saveMutation = useMutation({
    mutationFn: () => changePasswordRequest({ currentPassword, newPassword }, token),
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFormError(undefined);
      setSaved(true);
      toast.success('Password updated', 'Use the new password the next time you sign in.');
    },
    onError: (error) => {
      setSaved(false);
      const message = errorMessage(error, 'Password could not be changed.');
      setFormError(message);
      toast.error('Password could not be changed', message);
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Teacher"
        title="Settings"
        description="Change your teacher account password. Course assignments stay managed by Admin."
      />
      <form
        className="grid max-w-xl gap-4 rounded-[28px] border border-line bg-charcoal p-6"
        onSubmit={(event) => {
          event.preventDefault();
          setSaved(false);
          const errors = compactErrors({
            currentPassword: currentPassword ? undefined : 'Enter your current password.',
            newPassword: validatePassword(newPassword),
            confirmPassword: validateConfirmPassword(newPassword, confirmPassword),
          });
          setFieldErrors(errors as Record<string, string>);
          if (hasErrors(errors)) return;
          saveMutation.mutate();
        }}
      >
        <PasswordField label="Current password" value={currentPassword} error={fieldErrors.currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
        <PasswordField label="New password" value={newPassword} error={fieldErrors.newPassword} hint={PASSWORD_HINT} onChange={(event) => setNewPassword(event.target.value)} />
        <PasswordChecklist password={newPassword} />
        <PasswordField label="Confirm new password" value={confirmPassword} error={fieldErrors.confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
        <FormError message={formError} />
        {saved ? <p className="text-sm text-mint">Password updated.</p> : null}
        <Button type="submit" loading={saveMutation.isPending}>
          Change password
        </Button>
      </form>
    </div>
  );
}
