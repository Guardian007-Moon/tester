'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFormState } from 'react-dom';
import { deleteCourse } from '@/app/courses/actions';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { EditCourseDialog } from './edit-course-dialog';

function CourseCard({ course, onCourseDeleted }) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const router = useRouter();
  
  const [deleteState, deleteAction] = useFormState(deleteCourse, null);

  const handleDelete = () => {
    const formData = new FormData();
    formData.append('id', course.id);
    deleteAction(formData);
  };

  // Handle successful deletion
  if (deleteState?.success && showDeleteDialog) {
      setShowDeleteDialog(false);
      // Optional: Show a success toast
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{course.name}</CardTitle>
        <CardDescription>{course.description}</CardDescription>
      </CardHeader>
      <CardFooter className="flex justify-between">
        <Button variant="outline" onClick={() => router.push(`/courses/${course.id}`)}>View Dashboard</Button>
        <div className="flex gap-2">
          <EditCourseDialog course={course} />
          <Button variant="destructive" onClick={() => setShowDeleteDialog(true)}>Delete</Button>
        </div>
      </CardFooter>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the course and all its related data.
            </AlertDialogDescription>
             {deleteState?.error && <p className="text-sm text-red-500 mt-2">{deleteState.error}</p>}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={false}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

export function CourseList({ courses }) {
  if (!courses || courses.length === 0) {
    return (
      <div className="text-center py-10 border-2 border-dashed border-gray-200 rounded-lg">
        <h3 className="text-xl font-semibold">No Courses Yet</h3>
        <p className="text-gray-500 mt-2">Get started by creating your first course.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {courses.map((course) => (
        <CourseCard key={course.id} course={course} />
      ))}
    </div>
  );
}
