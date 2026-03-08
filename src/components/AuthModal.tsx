'use client';

import { useState, useEffect } from 'react';
import { auth } from '@/lib/firebase';
import { signInWithPopup, GoogleAuthProvider, signInAnonymously, onAuthStateChanged, updateProfile } from 'firebase/auth';
import { useStore } from '@/store/useStore';

// predefined colors for user avatars/cursors
const COLORS = ['#ef4444', '#f97316', '#f59e0b', '#84cc16', '#22c55e', '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#d946ef', '#f43f5e'];

function getRandomColor() {
  return COLORS[Math.floor(Math.random() * COLORS.length)];
}

export function AuthModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const { currentUser, setCurrentUser } = useStore();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // We inject a random color into the session state
        // In a real app we might persist this to a user profile doc
        setCurrentUser({
          uid: user.uid,
          displayName: user.displayName || 'Anonymous Guest',
          isAnonymous: user.isAnonymous,
          color: getRandomColor(),
        });
        setIsOpen(false);
      } else {
        setCurrentUser(null);
        setIsOpen(true);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [setCurrentUser]);

  const handleGoogleSignIn = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.warn('Google Sign In Error. Using mock auth:', error);
      // Fallback
      setCurrentUser({
        uid: `mock-user-${Date.now()}`,
        displayName: 'Demo User',
        isAnonymous: true,
        color: getRandomColor()
      });
      setIsOpen(false);
    }
  };

  const handleGuestSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) return;
    try {
      const { user } = await signInAnonymously(auth);
      await updateProfile(user, { displayName: guestName.trim() });
    } catch (error) {
      console.warn('Guest Sign In Error. Using mock auth:', error);
      // Fallback
      setCurrentUser({
        uid: `mock-user-${Date.now()}`,
        displayName: guestName.trim() || 'Guest',
        isAnonymous: true,
        color: getRandomColor()
      });
      setIsOpen(false);
    }
  };

  if (isLoading || !isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full">
        <h2 className="text-2xl font-bold text-center mb-6">Welcome to TrademarkiaSheets</h2>
        
        <button
          onClick={handleGoogleSignIn}
          className="w-full flex items-center justify-center gap-3 bg-white border border-gray-300 rounded-lg px-4 py-3 text-gray-700 font-medium hover:bg-gray-50 transition-colors mb-6 shadow-sm"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          Sign in with Google
        </button>

        <div className="relative flex items-center py-2 mb-6">
          <div className="flex-grow border-t border-gray-200"></div>
          <span className="flex-shrink-0 mx-4 text-gray-400 text-sm">or proceed as guest</span>
          <div className="flex-grow border-t border-gray-200"></div>
        </div>

        <form onSubmit={handleGuestSignIn} className="space-y-4">
          <div>
            <label htmlFor="guestName" className="block text-sm font-medium text-gray-700 mb-1">
              Display Name
            </label>
            <input
              type="text"
              id="guestName"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-shadow"
              placeholder="e.g., Cool Capybara"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full bg-blue-600 text-white font-medium rounded-lg px-4 py-2.5 hover:bg-blue-700 transition-colors shadow-sm"
          >
            Join as Guest
          </button>
        </form>
      </div>
    </div>
  );
}
