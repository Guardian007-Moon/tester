'use server';

import { redirect } from 'next/navigation';
import { createSession } from '@/lib/session';
import { db } from '@/lib/db';
import bcrypt from 'bcrypt';

export async function login(formData) {
  const email = formData.get('email');
  const password = formData.get('password');

  if (!email || !password) {
    return { error: 'Email and password are required.' };
  }

  let user;
  try {
    const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    user = result.rows[0];
  } catch (error) {
    console.error('Database query failed:', error);
    return { error: 'An error occurred while trying to log in.' };
  }

  if (!user) {
    return { error: 'Invalid email or password.' };
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    return { error: 'Invalid email or password.' };
  }

  // Create a secure session for the user
  await createSession(user.id);

  // Redirect to the courses dashboard
  redirect('/courses');
}
