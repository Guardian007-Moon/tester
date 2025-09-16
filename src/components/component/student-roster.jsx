'use client';

import { useState, useEffect } from 'react';
import { useFormState } from 'react-dom';
import { addStudent, removeStudent } from '@/app/courses/[courseId]/students/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Trash2 } from 'lucide-react';

// Dialog for adding a new student
function AddStudentDialog({ courseId }) {
    const [open, setOpen] = useState(false);
    const [state, formAction] = useFormState(addStudent, null);

    useEffect(() => {
        if (state?.success) {
            setOpen(false);
        }
    }, [state]);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="w-full">Add Student</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Add a New Student</DialogTitle>
                    <DialogDescription>Enter the student's name and email to enroll them in the course.</DialogDescription>
                </DialogHeader>
                <form action={formAction}>
                    <input type="hidden" name="courseId" value={courseId} />
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="name" className="text-right">Name</Label>
                            <Input id="name" name="name" className="col-span-3" required />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="email" className="text-right">Email</Label>
                            <Input id="email" name="email" type="email" className="col-span-3" required />
                        </div>
                        {state?.error && (
                            <p className="col-span-4 text-center text-sm text-red-500">{state.error}</p>
                        )}
                    </div>
                    <DialogFooter>
                        <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                        <Button type="submit">Add Student</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// Main component for the student roster
export function StudentRoster({ students, courseId }) {
    const [showDeleteDialog, setShowDeleteDialog] = useState(null); // Holds studentId to delete
    const [deleteState, deleteAction] = useFormState(removeStudent, null);

    const handleDelete = () => {
        if (showDeleteDialog) {
            const formData = new FormData();
            formData.append('courseId', courseId);
            formData.append('studentId', showDeleteDialog);
            deleteAction(formData);
        }
    };

    useEffect(() => {
        if(deleteState?.success){
            setShowDeleteDialog(null);
        }
    }, [deleteState])

    return (
        <Card>
            <CardContent className="p-4">
                <AddStudentDialog courseId={courseId} />
                <div className="mt-4 space-y-3">
                    {students.length > 0 ? (
                        students.map((student) => (
                            <div key={student.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-md">
                                <div>
                                    <p className="font-medium">{student.name}</p>
                                    <p className="text-sm text-gray-500">{student.email}</p>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => setShowDeleteDialog(student.id)}>
                                    <Trash2 className="h-4 w-4 text-red-500" />
                                </Button>
                            </div>
                        ))
                    ) : (
                        <p className="text-center text-gray-500 py-4">No students enrolled yet.</p>
                    )}
                </div>
                 <AlertDialog open={!!showDeleteDialog} onOpenChange={(open) => !open && setShowDeleteDialog(null)}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This will remove the student from the course. It will not delete their attendance history.
                            </AlertDialogDescription>
                            {deleteState?.error && <p className="text-sm text-red-500 mt-2">{deleteState.error}</p>}
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel onClick={() => setShowDeleteDialog(null)}>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDelete}>Remove</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </CardContent>
        </Card>
    );
}
