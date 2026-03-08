'use client';

import { useStore } from '@/store/useStore';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';
import { LogOut, User as UserIcon } from 'lucide-react';
import Link from 'next/link';

export function Navbar() {
  const { currentUser, setCurrentUser } = useStore();

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setCurrentUser(null);
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <nav className="border-b bg-white px-4 py-3 flex items-center justify-between">
      <Link href="/" className="text-xl font-bold tracking-tight text-blue-600">
        TrademarkiaSheets
      </Link>
      <div className="flex items-center gap-4">
        {currentUser ? (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div 
                className="w-8 h-8 rounded-full flex items-center justify-center text-white font-medium shadow-sm"
                style={{ backgroundColor: currentUser.color }}
              >
                {currentUser.displayName.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm font-medium hidden sm:block">
                {currentUser.displayName}
              </span>
            </div>
            <button
              onClick={handleSignOut}
              className="p-2 text-gray-500 hover:text-gray-900 transition-colors"
              title="Sign Out"
            >
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          <div className="flex items-center text-sm text-gray-500">
            <UserIcon size={18} className="mr-1" /> Not signed in
          </div>
        )}
      </div>
    </nav>
  );
}
