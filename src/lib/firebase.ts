import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();

// Google login utility with iframe friendly popup settings
export const loginWithGoogle = async () => {
  return signInWithPopup(auth, googleAuthProvider);
};

// Logout utility
export const logoutUser = async () => {
  return signOut(auth);
};
