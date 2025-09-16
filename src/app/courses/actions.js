'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/session';
import { db } from '@/lib/db';

// Helper to check for a valid session and user ID
async function getUserId() {
  const session = await getSession();
  if (!session?.userId) {
    redirect('/login');
  }
  return session.userId;
}

// Fetch all courses for the logged-in user
export async function getCourses() {
  const userId = await getUserId();
  try {
    const result = await db.query(
      'SELECT id, name, description FROM courses WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    return result.rows;
  } catch (error) {
    console.error('Database error fetching courses:', error);
    throw new Error('Failed to fetch courses.');
  }
}

// Create a new course
export async function createCourse(formData) {
  const userId = await getUserId();
  const name = formData.get('name')?.toString();
  const description = formData.get('description')?.toString();

  if (!name) {
    return { error: 'Course name is required.' };
  }

  try {
    await db.query(
      'INSERT INTO courses (user_id, name, description) VALUES ($1, $2, $3)',
      [userId, name, description]
    );
    revalidatePath('/courses'); // Refresh the courses page
    return { success: true };
  } catch (error) {
    console.error('Database error creating course:', error);
    return { error: 'Failed to create course.' };
  }
}

// Update an existing course
export async function updateCourse(formData) {
  const userId = await getUserId();
  const id = formData.get('id')?.toString();
  const name = formData.get('name')?.toString();
  const description = formData.get('description')?.toString();

  if (!id || !name) {
    return { error: 'Course ID and name are required.' };
  }

  try {
    const result = await db.query(
      'UPDATE courses SET name = $1, description = $2 WHERE id = $3 AND user_id = $4',
      [name, description, id, userId]
    );
    if (result.rowCount === 0) {
      return { error: 'Course not found or you do not have permission to edit it.' };
    }
    revalidatePath('/courses');
    revalidatePath(`/courses/${id}`);
    return { success: true };
  } catch (error) {
    console.error('Database error updating course:', error);
    return { error: 'Failed to update course.' };
  }
}

// Delete a course
export async function deleteCourse(formData) {
  const userId = await getUserId();
  const id = formData.get('id')?.toString();

  if (!id) {
    return { error: 'Course ID is required.' };
  }

  try {
    const result = await db.query(
      'DELETE FROM courses WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    if (result.rowCount === 0) {
      return { error: 'Course not found or you do not have permission to delete it.' };
    }
    revalidatePath('/courses');
    return { success: true };
  } catch (error) {
    console.error('Database error deleting course:', error);
    // Handle foreign key constraints, etc.
    return { error: 'Failed to delete course. It might have active sessions.' };
  }
}
