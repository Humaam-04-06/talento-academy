import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import { TeacherInvitation } from '../../models/TeacherInvitation.model';
import { TeacherProfile } from '../../models/TeacherProfile.model';
import { User, UserRole } from '../../models/User.model';
import { AppError } from '../../utils/apiResponse';

const SALT_ROUNDS = 10;
const INVITATION_EXPIRY_HOURS = 48;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface InviteTeacherInput {
  name: string;
  email: string;
  bio?: string;
  expertise?: string[];
  invitedByUserId: string;
}

export interface AcceptTeacherInviteInput {
  token: string;
  password: string;
  name?: string;
  email?: string;
}

export interface AuthUserDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: string;
  createdAt: Date;
}

export interface AuthResult {
  user: AuthUserDTO;
  token: string;
}

function signToken(userId: string, role: UserRole): string {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign({ sub: userId, role }, env.jwtSecret, options);
}

function hashInvitationToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function toAuthUserDTO(user: {
  _id: { toString(): string };
  name: string;
  email: string;
  role: UserRole;
  status: string;
  createdAt: Date;
}): AuthUserDTO {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
  };
}

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const normalizedEmail = input.email.trim().toLowerCase();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError('Email is already registered', 409, 'AUTH_EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  // Public registration always creates a student account
  const user = await User.create({
    name: input.name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'student',
    status: 'active',
  });

  const token = signToken(user._id.toString(), user.role);
  return { user: toAuthUserDTO(user), token };
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const normalizedEmail = input.email.trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password', 401, 'AUTH_INVALID_CREDENTIALS');
  }

  if (user.status === 'pending_invite') {
    throw new AppError(
      'Please accept your invitation link and set your password before logging in',
      403,
      'AUTH_INVITE_PENDING'
    );
  }

  if (user.status !== 'active' || !user.passwordHash) {
    throw new AppError('Your account is not active', 403, 'AUTH_ACCOUNT_INACTIVE');
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401, 'AUTH_INVALID_CREDENTIALS');
  }

  const token = signToken(user._id.toString(), user.role);
  return { user: toAuthUserDTO(user), token };
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw new AppError('Your account is not active', 403, 'AUTH_ACCOUNT_INACTIVE');
  }

  const isPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Current password is incorrect', 401, 'AUTH_INVALID_CREDENTIALS');
  }

  user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await user.save();
  return { updated: true };
}

/**
 * Admin-only: invites a teacher by creating a pending TEACHER user (no password yet),
 * a TeacherProfile, and a single-use expiring TeacherInvitation record.
 * The raw token is returned here so the caller/email service can deliver the one-time link.
 */
export async function inviteTeacher(input: InviteTeacherInput) {
  const normalizedEmail = input.email.trim().toLowerCase();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError('A user with this email already exists', 409, 'AUTH_EMAIL_EXISTS');
  }

  const teacherUser = await User.create({
    name: input.name.trim(),
    email: normalizedEmail,
    role: 'teacher',
    status: 'pending_invite',
  });

  await TeacherProfile.create({
    user: teacherUser._id,
    bio: input.bio?.trim() ?? '',
    expertise: Array.isArray(input.expertise) ? input.expertise : [],
    assignedCourses: [],
    availability: 'available',
  });

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashInvitationToken(rawToken);
  const expiresAt = new Date(Date.now() + INVITATION_EXPIRY_HOURS * 60 * 60 * 1000);

  const invitation = await TeacherInvitation.create({
    user: teacherUser._id,
    email: normalizedEmail,
    invitedBy: input.invitedByUserId,
    tokenHash,
    expiresAt,
    status: 'PENDING',
  });

  return {
    invitationId: invitation._id.toString(),
    teacher: toAuthUserDTO(teacherUser),
    invitationToken: rawToken,
    expiresAt,
  };
}

async function loadPendingInvitation(token: string) {
  const tokenHash = hashInvitationToken(token.trim());
  const invitation = await TeacherInvitation.findOne({ tokenHash });
  if (!invitation) {
    throw new AppError('Invalid invitation token', 400, 'INVITE_INVALID');
  }

  if (invitation.status !== 'PENDING' || invitation.usedAt) {
    throw new AppError('This invitation link has already been used or revoked', 409, 'INVITE_ALREADY_USED');
  }

  if (invitation.expiresAt.getTime() < Date.now()) {
    invitation.status = 'EXPIRED';
    await invitation.save();
    throw new AppError('This invitation link has expired', 410, 'INVITE_EXPIRED');
  }

  return invitation;
}

export async function previewTeacherInvite(token: string) {
  const invitation = await loadPendingInvitation(token);
  const user = await User.findById(invitation.user);
  if (!user || user.role !== 'teacher') {
    throw new AppError('Invited teacher account not found', 404, 'INVITE_USER_NOT_FOUND');
  }

  return {
    name: user.name,
    email: user.email,
    expiresAt: invitation.expiresAt,
  };
}

/**
 * Public: validates a single-use teacher invitation token, lets the teacher set their
 * own password, activates the TEACHER account, and invalidates the token.
 */
export async function acceptTeacherInvite(input: AcceptTeacherInviteInput): Promise<AuthResult> {
  const invitation = await loadPendingInvitation(input.token);

  const user = await User.findById(invitation.user).select('+passwordHash');
  if (!user || user.role !== 'teacher') {
    throw new AppError('Invited teacher account not found', 404, 'INVITE_USER_NOT_FOUND');
  }

  if (input.email && input.email.trim().toLowerCase() !== user.email) {
    throw new AppError('Use the email address this invitation was sent to', 400, 'INVITE_EMAIL_MISMATCH');
  }

  if (input.name && input.name.trim().length >= 2) {
    user.name = input.name.trim();
  }

  user.passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  user.status = 'active';
  await user.save();

  invitation.status = 'ACCEPTED';
  invitation.usedAt = new Date();
  await invitation.save();

  const authToken = signToken(user._id.toString(), user.role);
  return { user: toAuthUserDTO(user), token: authToken };
}
