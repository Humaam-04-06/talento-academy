import http from 'node:http';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import app from '../../app';
import { User } from '../../models/User.model';

export const TEST_MONGO_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/talento-academy';

export interface TestServer {
  baseUrl: string;
  close: () => Promise<void>;
}

export async function connectTestDb(): Promise<void> {
  if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = 'test-jwt-secret';
  }
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(TEST_MONGO_URI);
  }
}

export async function startTestServer(): Promise<TestServer> {
  await connectTestDb();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to bind ephemeral test server');
  }
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: async () => {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    },
  };
}

export async function createTestUser(role: 'admin' | 'teacher' | 'student', label: string) {
  const email = `lms_test_${role}_${label}_${Date.now()}_${Math.floor(Math.random() * 10000)}@test.com`;
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const user = await User.create({
    name: `Test ${role} ${label}`,
    email,
    passwordHash,
    role,
    status: 'active',
  });
  const token = jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET || 'test-jwt-secret',
    { expiresIn: '1h' }
  );
  return { user, email, token };
}

export async function apiCall(
  baseUrl: string,
  method: string,
  urlPath: string,
  body?: unknown,
  token?: string
) {
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}
