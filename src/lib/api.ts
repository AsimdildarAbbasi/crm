import axios from "axios";
import { auth } from "./firebase.ts";

export const api = axios.create({
  baseURL: "",
});

// Automatic Token Injection interceptor
api.interceptors.request.use(
  async (config) => {
    const user = auth.currentUser;
    if (user) {
      try {
        const idToken = await user.getIdToken();
        config.headers.Authorization = `Bearer ${idToken}`;
      } catch (err) {
        console.error("Interceptor failed retrieving ID Token:", err);
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);
