
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function CheckInSuccessPage() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-950">
        <Card className="w-full max-w-md mx-4 text-center">
            <CardHeader>
                <CardTitle className="flex items-center justify-center gap-2">
                    <CheckCircle2 className="h-8 w-8 text-green-500" />
                    <span className="text-2xl">Check-in Successful!</span>
                </CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-gray-600 mb-6">Your attendance has been recorded.</p>
                <Link href="/" className="text-blue-500 hover:underline">
                    Go to Homepage
                </Link>
            </CardContent>
        </Card>
    </div>
  );
}
