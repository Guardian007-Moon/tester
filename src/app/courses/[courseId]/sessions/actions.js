'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getSession } from '@/lib/session';

// Helper to get user ID, ensuring user is logged in
async function getUserId() {
  const session = await getSession();
  if (!session?.userId) {
    throw new Error('Authentication required.');
  }
  return session.userId;
}

// Helper to verify that the logged-in user owns the specified course
async function verifyCourseOwnership(courseId) {
  const userId = await getUserId();
  try {
    const courseResult = await db.query('SELECT user_id FROM courses WHERE id = $1', [courseId]);
    if (courseResult.rows.length === 0 || courseResult.rows[0].user_id !== userId) {
      throw new Error('Course not found or permission denied.');
    }
  } catch (error) {
    // Re-throw custom error to be caught by the calling function
    throw new Error('Permission verification failed.');
  }
}


// Fetch all attendance sessions for a given course
export async function getAttendanceSessions(courseId) {
    await verifyCourseOwnership(courseId);
    try {
        const result = await db.query(
            `SELECT 
                s.id, 
                s.created_at as session_date,
                s.is_active,
                s.check_in_code,
                COUNT(ar.id) as total_records,
                SUM(CASE WHEN ar.status = 'present' THEN 1 ELSE 0 END) as present_count
             FROM attendance_sessions s
             LEFT JOIN attendance_records ar ON s.id = ar.session_id
             WHERE s.course_id = $1
             GROUP BY s.id
             ORDER BY s.created_at DESC`,
            [courseId]
        );
        return result.rows.map(row => ({
            ...row,
            session_date: new Date(row.session_date).toLocaleDateString(),
            present_count: parseInt(row.present_count, 10) || 0,
            total_records: parseInt(row.total_records, 10) || 0,
        }));
    } catch (error) {
        console.error('Database error fetching sessions:', error);
        throw new Error('Failed to fetch attendance sessions.');
    }
}

// Create a new attendance session for a course
export async function createAttendanceSession(courseId, studentIds) {
    await verifyCourseOwnership(courseId);

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
        return { error: 'Cannot create a session with no enrolled students.' };
    }

    const checkInCode = Math.random().toString(36).substring(2, 8).toUpperCase();

    try {
        await db.query('BEGIN');

        // Deactivate any other active sessions for this course
        await db.query('UPDATE attendance_sessions SET is_active = false WHERE course_id = $1', [courseId]);

        // Create the new session
        const sessionResult = await db.query(
            'INSERT INTO attendance_sessions (course_id, check_in_code, is_active) VALUES ($1, $2, true) RETURNING id',
            [courseId, checkInCode]
        );
        const sessionId = sessionResult.rows[0].id;

        // Create an 'absent' record for every enrolled student
        const insertPromises = studentIds.map(studentId => 
            db.query(
                'INSERT INTO attendance_records (session_id, student_id, status) VALUES ($1, $2, \'absent\')',
                [sessionId, studentId]
            )
        );
        await Promise.all(insertPromises);

        await db.query('COMMIT');
        revalidatePath(`/courses/${courseId}`);
        return { success: true, checkInCode, sessionId };

    } catch (error) {
        await db.query('ROLLBACK');
        console.error('Database error creating session:', error);
        return { error: 'Failed to create new session.' };
    }
}

// Get details for a single attendance session
export async function getSessionDetails(sessionId, courseId) {
    await verifyCourseOwnership(courseId);
    try {
        const result = await db.query(
            `SELECT 
                s.name, 
                s.email,
                ar.status
             FROM attendance_records ar
             JOIN students s ON ar.student_id = s.id
             WHERE ar.session_id = $1
             ORDER BY s.name`,
            [sessionId]
        );
        return result.rows;
    } catch (error) {
        console.error('Database error fetching session details:', error);
        throw new Error('Failed to fetch session details.');
    }
}

// Action for students to check-in
export async function recordStudentAttendance(formData) {
    const checkInCode = formData.get('checkInCode')?.toString().trim().toUpperCase();
    const studentEmail = formData.get('studentEmail')?.toString().trim();

    if (!checkInCode || !studentEmail) {
        return { error: 'Check-in code and email are required.' };
    }

    try {
        // Find the active session and the student
        const sessionQuery = db.query('SELECT id, course_id FROM attendance_sessions WHERE check_in_code = $1 AND is_active = true', [checkInCode]);
        const studentQuery = db.query('SELECT id FROM students WHERE email = $1', [studentEmail]);
        const [sessionResult, studentResult] = await Promise.all([sessionQuery, studentQuery]);

        const session = sessionResult.rows[0];
        const student = studentResult.rows[0];

        if (!session) {
            return { error: 'Invalid or expired check-in code.' };
        }
        if (!student) {
            return { error: 'No student found with that email address.' };
        }

        // Update the attendance record for this student and session to 'present'
        const updateResult = await db.query(
            'UPDATE attendance_records SET status = \'present\' WHERE session_id = $1 AND student_id = $2 RETURNING id',
            [session.id, student.id]
        );

        if (updateResult.rowCount === 0) {
            return { error: 'You are not enrolled in the course for this session.' };
        }

        revalidatePath(`/courses/${session.course_id}`);
        // Redirect to a success page or the course page
        redirect(`/check-in/success?courseId=${session.course_id}`);

    } catch (error) {
        console.error('Database error during check-in:', error);
        return { error: 'An unexpected error occurred during check-in.' };
    }
}

