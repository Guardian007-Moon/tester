'use server';

import { db } from '@/lib/db';
import { hash } from 'bcrypt';
import { redirect } from 'next/navigation';

/**
 * Server action to handle user signup.
 * Hashes the password and inserts a new user into the database.
 * 
 * @param {FormData} formData - The form data from the signup form.
 */
export async function signup(formData) {
  const name = formData.get('name');
  const email = formData.get('email');
  const password = formData.get('password');

  if (!name || !email || !password) {
    return { error: 'All fields are required.' };
  }

  // Hash the password for security
  const hashedPassword = await hash(password, 10);

  try {
    // Insert the new user into the database
    await db.query(
      'INSERT INTO users (name, email, password) VALUES ($1, $2, $3)',
      [name, email, hashedPassword]
    );
  } catch (error) {
    // Handle potential errors, like a user with the same email already existing
    if (error.code === '23505') { // Unique violation
      return { error: 'A user with this email already exists.' };
    }
    console.error('Error creating user:', error);
    return { error: 'Something went wrong. Please try again.' };
  }

  // Redirect the user to the login page after successful signup
  redirect('/login');
}
