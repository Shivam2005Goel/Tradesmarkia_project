'use client';

import { useStore } from '@/store/useStore';
import { AuthModal } from '@/components/AuthModal';
import { DocumentList } from '@/components/DocumentList';

export default function Home() {
  const { currentUser } = useStore();

  return (
    <div className="flex-1 w-full max-w-6xl mx-auto p-6">
      <AuthModal />
      
      {currentUser && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">Your Documents</h1>
          </div>
          <DocumentList />
        </div>
      )}
    </div>
  );
}
