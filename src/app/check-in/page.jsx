'use client';

import { useFormState } from 'react-dom';
import { recordStudentAttendance } from '@/app/courses/[courseId]/sessions/actions';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

export default function CheckInPage() {
  // Note: The action doesn't rely on courseId from the URL anymore,
  // it finds it via the check-in code in the database.
  const [state, formAction] = useFormState(recordStudentAttendance, null);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-950">
      <Card className="w-full max-w-md mx-4">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Student Check-in</CardTitle>
          <CardDescription>Enter the code from the session and your email</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="checkInCode">Check-in Code</Label>
              <Input
                id="checkInCode"
                name="checkInCode"
                type="text"
                placeholder="ABCDEF"
                className="uppercase tracking-widest text-center"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="studentEmail">Your Email</Label>
              <Input
                id="studentEmail"
                name="studentEmail"
                type="email"
                placeholder="you@example.com"
                required
              />
            </div>
            {state?.error && (
              <p className="text-sm text-red-500">{state.error}</p>
            )}
            <Button type="submit" className="w-full">Check In</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
