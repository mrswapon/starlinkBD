import Placeholder from '@/shared/components/Placeholder';

export const metadata = { title: 'Admin Login' };

// Separate admin login — the user login page never links here
export default function AdminLoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-gray-900 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 text-gray-900 sm:p-8">
        <Placeholder title="Admin Login" description="Admin login form placeholder." />
      </div>
    </main>
  );
}
