'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { useStore } from '@/store/useStore';
import { useRouter } from 'next/navigation';
import { Plus, FileSpreadsheet, Clock, ChevronRight } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

type SpreadsheetDoc = {
  id: string;
  title: string;
  updatedAt: any;
  ownerId: string;
};

export function DocumentList() {
  const [documents, setDocuments] = useState<SpreadsheetDoc[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const { currentUser } = useStore();
  const router = useRouter();

  useEffect(() => {
    if (!currentUser) return;

    try {
      const q = query(collection(db, 'documents'), orderBy('updatedAt', 'desc'));
      
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const docsData: SpreadsheetDoc[] = [];
        snapshot.forEach((doc) => {
          docsData.push({ id: doc.id, ...doc.data() } as SpreadsheetDoc);
        });
        setDocuments(docsData);
      }, (error) => {
        console.warn("Firebase not configured properly, using mock data:", error);
        setDocuments([{ id: 'mock-doc-1', title: 'Demo Spreadsheet (Local)', updatedAt: { toMillis: () => Date.now() }, ownerId: currentUser.uid }]);
      });

      return () => unsubscribe();
    } catch (e) {
      console.warn("Firebase DB exception, using mock data", e);
      setDocuments([{ id: 'mock-doc-1', title: 'Demo Spreadsheet (Local)', updatedAt: { toMillis: () => Date.now() }, ownerId: currentUser.uid }]);
    }
  }, [currentUser]);

  const handleCreateNew = async () => {
    if (!currentUser || isCreating) return;
    setIsCreating(true);

    try {
      const docRef = await addDoc(collection(db, 'documents'), {
        title: 'Untitled Spreadsheet',
        ownerId: currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      
      router.push(`/doc/${docRef.id}`);
    } catch (error) {
      console.warn('Firebase error creating document, using local mock route:', error);
      setIsCreating(false);
      // Fallback for demo
      router.push(`/doc/mock-doc-${Date.now()}`);
    }
  };

  return (
    <div className="space-y-6">
      <button
        onClick={handleCreateNew}
        disabled={isCreating}
        className="group relative flex flex-col items-center justify-center p-8 bg-blue-50 border-2 border-dashed border-blue-200 rounded-xl hover:bg-blue-100/50 hover:border-blue-400 disabled:opacity-50 transition-all cursor-pointer w-full sm:w-64"
      >
        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm mb-4 group-hover:scale-110 transition-transform text-blue-600">
          <Plus size={24} />
        </div>
        <span className="text-blue-700 font-medium">Create Blank Node</span>
        <span className="text-blue-500/80 text-sm mt-1">Start from scratch</span>
      </button>

      <div className="bg-white border rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50/50 flex items-center gap-2 text-gray-500 text-sm font-medium">
          <Clock size={16} /> Recent Documents
        </div>
        
        {documents.length === 0 ? (
          <div className="px-6 py-12 text-center text-gray-500">
            No documents found. Create one to get started.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {documents.map((doc) => (
              <div
                key={doc.id}
                onClick={() => router.push(`/doc/${doc.id}`)}
                className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 cursor-pointer transition-colors group"
              >
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                    <FileSpreadsheet size={24} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                      {doc.title}
                    </h3>
                    <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                      Updated {doc.updatedAt?.toMillis ? formatDistanceToNow(doc.updatedAt.toMillis(), { addSuffix: true }) : 'just now'}
                    </p>
                  </div>
                </div>
                
                <div className="text-gray-400 group-hover:text-blue-500 opacity-0 group-hover:opacity-100 transition-all transform translate-x-4 group-hover:translate-x-0 outline-none">
                  <ChevronRight size={20} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
