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
import { DashboardSectionPage } from '@/components/layout/DashboardSectionPage';
import { useAuth } from '@/features/authentication/AuthProvider';
import { ApiError } from '@/services/api';
import { fetchMyTeacherCourses, fetchMyTeacherProfile, updateMyTeacherProfile } from '@/services/teacherApi';
import { formatDate } from '@/utils/datetime';

export function TeacherProfilePage() {
  const { token } = useAuth();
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
      await queryClient.invalidateQueries({ queryKey: ['teacher-profile'] });
    },
    onError: (error) => setFormError(error instanceof ApiError ? error.message : 'Profile could not be saved.'),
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
            saveMutation.mutate();
          }}
        >
          <Input label="Full name" value={name} onChange={(event) => setName(event.target.value)} />
          <Input label="Phone" value={phone} onChange={(event) => setPhone(event.target.value)} />
          <Input label="Expertise" value={expertise} onChange={(event) => setExpertise(event.target.value)} hint="Comma separated skills" />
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
          <Textarea label="Biography" value={bio} onChange={(event) => setBio(event.target.value)} />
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
  return (
    <DashboardSectionPage
      eyebrow="Teacher"
      title="Settings"
      description="Account settings stay limited to the signed-in teacher. Role and assignment privileges remain read-only."
    />
  );
}
