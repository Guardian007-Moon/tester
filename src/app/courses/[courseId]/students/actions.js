'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getSession } from '@/lib/session';

// Helper to check for a valid session and user ID
async function getUserId() {
  const session = await getSession();
  if (!session?.userId) {
    redirect('/login'); // Or handle unauthorized access
  }
  return session.userId;
}

// Helper to verify the user owns the course
async function verifyCourseOwnership(courseId) {
  const userId = await getUserId();
  const result = await db.query('SELECT user_id FROM courses WHERE id = $1', [courseId]);
  if (result.rows.length === 0 || result.rows[0].user_id !== userId) {
    throw new Error('Course not found or permission denied.');
  }
}

// Fetch students for a specific course
export async function getStudentsByCourse(courseId) {
  await verifyCourseOwnership(courseId);
  try {
    const result = await db.query(
      `SELECT s.id, s.name, s.email
       FROM students s
       JOIN enrollments e ON s.id = e.student_id
       WHERE e.course_id = $1
       ORDER BY s.name`,
      [courseId]
    );
    return result.rows;
  } catch (error) {
    console.error('Database error fetching students:', error);
    throw new Error('Failed to fetch students.');
  }
}

// Add a new student and enroll them in the course
export async function addStudent(formData) {
  const courseId = formData.get('courseId')?.toString();
  const name = formData.get('name')?.toString();
  const email = formData.get('email')?.toString();

  if (!courseId || !name || !email) {
    return { error: 'All fields are required.' };
  }

  await verifyCourseOwnership(courseId);

  try {
    // Use a transaction to ensure both operations succeed or fail together
    await db.query('BEGIN');

    // 1. Insert the student, or find them if they already exist
    const studentResult = await db.query(
      `INSERT INTO students (name, email)
       VALUES ($1, $2)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [name, email]
    );
    const studentId = studentResult.rows[0].id;

    // 2. Enroll the student in the course (if not already enrolled)
    await db.query(
      `INSERT INTO enrollments (course_id, student_id)
       VALUES ($1, $2)
       ON CONFLICT (course_id, student_id) DO NOTHING`,
      [courseId, studentId]
    );

    await db.query('COMMIT');

    revalidatePath(`/courses/${courseId}`);
    return { success: true };

  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Database error adding student:', error);
    return { error: 'Failed to add student.' };
  }
}

// Remove a student from a course
export async function removeStudent(formData) {
  const courseId = formData.get('courseId')?.toString();
  const studentId = formData.get('studentId')?.toString();

  if (!courseId || !studentId) {
    return { error: 'Course ID and Student ID are required.' };
  }

  await verifyCourseOwnership(courseId);

  try {
    await db.query(
      'DELETE FROM enrollments WHERE course_id = $1 AND student_id = $2',
      [courseId, studentId]
    );
    revalidatePath(`/courses/${courseId}`);
    return { success: true };
  } catch (error) {
    console.error('Database error removing student:', error);
    return { error: 'Failed to remove student.' };
  }
}
