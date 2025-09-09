import React, { createContext, useState, useEffect } from 'react';
import { 
  onAuthStateChanged, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut,
  updateProfile 
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../../firebase'; // Make sure db is also exported from your firebase config

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Listen for authentication state changes and fetch user data from Firestore
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // User is signed in, get their custom data from Firestore
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists()) {
          // Combine Firebase auth data with Firestore data
          setUser({ ...firebaseUser, ...userDocSnap.data() });
        } else {
          // Fallback to auth user if Firestore doc doesn't exist
          setUser(firebaseUser);
        }
      } else {
        // User is signed out
        setUser(null);
      }
      setLoading(false);
    });
    return unsubscribe; // Unsubscribe on component unmount
  }, []);

  const login = async (email, password) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message.replace('auth/', '').replace(/-/g, ' ') };
    }
  };

  const signup = async (name, email, password, mobile) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Update the main Firebase user profile with the name
      await updateProfile(user, {
        displayName: name,
      });

      // Save extra fields to a "users" collection in Firestore
      await setDoc(doc(db, "users", user.uid), {
        name,
        mobile,
        email,
        uid: user.uid
      });

      return { success: true };
    } catch (error) {
      return { success: false, error: error.message.replace('auth/', '').replace(/-/g, ' ') };
    }
  };


  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out: ", error);
    }
  };

  if (loading) {
    return null; // Or a splash screen
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};