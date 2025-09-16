
import { getCourses } from '@/app/courses/actions';
import { CourseList } from '@/components/component/course-list';
import { CreateCourseDialog } from '@/components/component/create-course-dialog';

export default async function CoursesPage() {
  // This is a server component, so we can fetch data directly.
  const courses = await getCourses();

  return (
    <div className="container mx-auto p-4 md:p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">My Courses</h1>
        <CreateCourseDialog />
      </div>
      <CourseList courses={courses} />
    </div>
  );
}
