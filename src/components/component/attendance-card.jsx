'use client';

import { useState, useTransition } from 'react';
import { createAttendanceSession, getSessionDetails } from '@/app/courses/[courseId]/sessions/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { CheckCircle2, XCircle, HelpCircle } from 'lucide-react';

// Dialog to display the live check-in code
function LiveSessionDialog({ isOpen, onClose, checkInCode }) {
    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="text-center">
                <DialogHeader>
                    <DialogTitle>Live Attendance Session</DialogTitle>
                    <DialogDescription>Students can now check-in using the code below.</DialogDescription>
                </DialogHeader>
                <div className="my-8">
                    <p className="text-6xl font-bold tracking-widest text-blue-600">{checkInCode}</p>
                </div>
                <DialogFooter className="justify-center">
                    <DialogClose asChild>
                        <Button type="button">Close</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

// Dialog to show the results of a past session
function SessionDetailsDialog({ isOpen, onClose, session, courseId }) {
    const [details, setDetails] = useState([]);
    const [loading, setLoading] = useState(false);

    useState(() => {
        if (isOpen && session) {
            setLoading(true);
            getSessionDetails(session.id, courseId)
                .then(data => setDetails(data))
                .catch(err => console.error(err)) // Handle error display
                .finally(() => setLoading(false));
        }
    }, [isOpen, session, courseId]);

    const statusIcons = {
        present: <CheckCircle2 className="h-5 w-5 text-green-500" />,
        absent: <XCircle className="h-5 w-5 text-red-500" />,
        default: <HelpCircle className="h-5 w-5 text-gray-400" />
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Attendance for {session?.session_date}</DialogTitle>
                </DialogHeader>
                {loading ? (
                    <p>Loading...</p>
                ) : (
                    <div className="space-y-3 max-h-80 overflow-y-auto">
                        {details.map(record => (
                            <div key={record.email} className="flex items-center justify-between p-2 bg-gray-50 rounded-md">
                                <div>
                                    <p className="font-medium">{record.name}</p>
                                    <p className="text-sm text-gray-500">{record.email}</p>
                                </div>
                                {statusIcons[record.status] || statusIcons.default}
                            </div>
                        ))}
                    </div>
                )}
                 <DialogFooter className="justify-center">
                    <DialogClose asChild>
                        <Button type="button" variant="outline">Close</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

// Main Attendance Card Component
export function AttendanceCard({ sessions, courseId, students }) {
    const [isPending, startTransition] = useTransition();
    const [liveSessionCode, setLiveSessionCode] = useState(null);
    const [showDetails, setShowDetails] = useState(null); // holds session object
    const [error, setError] = useState(null);

    const handleNewSession = () => {
        setError(null);
        startTransition(async () => {
            const studentIds = students.map(s => s.id);
            const result = await createAttendanceSession(courseId, studentIds);
            if (result?.error) {
                setError(result.error);
            } else if (result?.success) {
                setLiveSessionCode(result.checkInCode);
            }
        });
    };

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Sessions</CardTitle>
                <Button onClick={handleNewSession} disabled={isPending || students.length === 0}>
                    {isPending ? 'Starting...' : 'New Session'}
                </Button>
            </CardHeader>
            <CardContent>
                 {error && <p className="text-sm text-red-500 mb-4 text-center">{error}</p>}
                 {students.length === 0 && <p className="text-sm text-gray-500 mb-4 text-center">You must add students before starting a session.</p>}
                <div className="space-y-4">
                    {sessions.length > 0 ? (
                        sessions.map((session) => (
                            <div key={session.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <div>
                                    <p className="font-semibold">Session - {session.session_date}</p>
                                    <p className="text-sm text-gray-600">
                                        {session.present_count} / {session.total_records} students present
                                    </p>
                                </div>
                                <Button variant="outline" size="sm" onClick={() => setShowDetails(session)}>
                                    View Details
                                </Button>
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-6 border-2 border-dashed rounded-lg">
                            <p className="text-gray-500">No attendance sessions have been run yet.</p>
                        </div>
                    )}
                </div>
            </CardContent>

            <LiveSessionDialog 
                isOpen={!!liveSessionCode} 
                onClose={() => setLiveSessionCode(null)} 
                checkInCode={liveSessionCode} 
            />

            <SessionDetailsDialog
                isOpen={!!showDetails}
                onClose={() => setShowDetails(null)}
                session={showDetails}
                courseId={courseId}
            />
        </Card>
    );
}
