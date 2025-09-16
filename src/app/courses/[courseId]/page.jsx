
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { getSession } from '@/lib/session';
import { getStudentsByCourse } from './students/actions';
import { getAttendanceSessions } from './sessions/actions'; // We will create this next
import { StudentRoster } from '@/components/component/student-roster';
import { AttendanceCard } from '@/components/component/attendance-card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

// Helper function to get course details and verify ownership
async function getCourse(courseId) {
  const session = await getSession();
  if (!session?.userId) {
    return null; // Or redirect to login
  }

  const result = await db.query(
    'SELECT id, name, description FROM courses WHERE id = $1 AND user_id = $2',
    [courseId, session.userId]
  );

  return result.rows[0];
}

export default async function CourseDashboardPage({ params }) {
  const courseId = params.courseId;
  const course = await getCourse(courseId);

  if (!course) {
    notFound();
  }

  // Fetch data in parallel
  const [students, sessions] = await Promise.all([
    getStudentsByCourse(courseId),
    getAttendanceSessions(courseId),
  ]);

  return (
    <div className="container mx-auto p-4 md:p-6">
      <div className="mb-6">
         <Link href="/courses" className="text-sm text-blue-500 hover:underline mb-2 block">&larr; Back to Courses</Link>
        <h1 className="text-3xl font-bold">{course.name}</h1>
        <p className="text-gray-600">{course.description}</p>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2">
          <h2 className="text-2xl font-bold mb-4">Attendance Sessions</h2>
          <AttendanceCard sessions={sessions} courseId={courseId} students={students} />
        </div>
        <div>
          <h2 className="text-2xl font-bold mb-4">Student Roster</h2>
          <StudentRoster students={students} courseId={courseId} />
        </div>
      </div>
    </div>
  );
}
