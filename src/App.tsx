/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as React from 'react';
import { useState, useEffect } from 'react';
import { auth, onSnapshot, doc, db, setDoc, Timestamp, getDoc } from './firebase';
import { UserProfile, UserRole } from './types';
import Auth from './components/Auth';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import ErrorBoundary from './components/ErrorBoundary';
import { onAuthStateChanged } from 'firebase/auth';
import { handleFirestoreError, OperationType } from './lib/firestoreUtils';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Check if profile exists
        const userRef = doc(db, 'users', firebaseUser.uid);
        try {
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            setUser({ uid: userSnap.id, ...userSnap.data() } as any);
          } else {
            setUser(null);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        setUser(null);
      }
      setAuthReady(true);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Listen for profile changes if user is logged in
  useEffect(() => {
    if (!auth.currentUser) return;

    const unsubscribe = onSnapshot(doc(db, 'users', auth.currentUser.uid), (doc) => {
      if (doc.exists()) {
        setUser({ uid: doc.id, ...doc.data() } as any);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${auth.currentUser?.uid}`);
    });

    return () => unsubscribe();
  }, [authReady]);

  const handleRoleSelect = async (role: UserRole) => {
    if (!auth.currentUser) return;

    const newUser: UserProfile = {
      uid: auth.currentUser.uid,
      email: auth.currentUser.email!,
      displayName: auth.currentUser.displayName,
      role: role,
      photoURL: auth.currentUser.photoURL,
      createdAt: Timestamp.now()
    };

    try {
      await setDoc(doc(db, 'users', auth.currentUser.uid), newUser);
      setUser(newUser);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${auth.currentUser.uid}`);
    }
  };

  if (loading || !authReady) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50">
        {!user ? (
          <Auth user={user} loading={loading} onRoleSelect={handleRoleSelect} />
        ) : (
          <>
            <Navbar user={user} />
            <main className="pb-20">
              <Dashboard user={user} />
            </main>
          </>
        )}
      </div>
    </ErrorBoundary>
  );
}

