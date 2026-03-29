import Link from 'next/link';

export default function Unauthorized() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full text-center">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">403</h1>
          <h2 className="text-2xl font-semibold text-gray-700 mb-4">
            Unauthorized Access
          </h2>
          <p className="text-gray-600 mb-8">
            You don't have permission to access this page. Please contact your administrator if you think this is a mistake.
          </p>
        </div>
        
        <div className="space-y-4">
          <Link
            href="/login"
            className="inline-block bg-indigo-600 text-white px-6 py-3 rounded-md font-medium hover:bg-indigo-700 transition-colors"
          >
            Return to Login
          </Link>
          
          <div className="text-sm text-gray-500">
            <p>If you believe you should have access, please contact:</p>
            <p className="font-medium">IT Support Department</p>
            <p>support@eduschedule.edu</p>
          </div>
        </div>
      </div>
    </div>
  );
}
