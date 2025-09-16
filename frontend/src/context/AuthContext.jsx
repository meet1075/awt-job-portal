// src/context/AuthContext.jsx
import React, { useEffect, useState } from "react";
import { getProfile, getRecruiterProfile } from "../services/userService";
import { login as loginApi, recruiterLogin } from "../services/authService";
import { AuthContext } from "./AuthContext.js";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    // Restore user from localStorage immediately
    const savedUser = localStorage.getItem("userData");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [userType, setUserType] = useState(localStorage.getItem("userType") || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const login = async (credentials, type = "user") => {
    try {
      let res;
      if (type === "recruiter") {
        res = await recruiterLogin(credentials);
        if (res.token && res.recruiter) {
          localStorage.setItem("userType", "recruiter");
          localStorage.setItem("token", res.token);
          localStorage.setItem("recruiterId", res.recruiter.id);
          localStorage.setItem("userData", JSON.stringify(res.recruiter));

          setUserType("recruiter");
          setUser(res.recruiter);
          setError(null);
        } else {
          throw new Error(res.message || "Recruiter login failed: Missing recruiter data");
        }
      } else {
        res = await loginApi(credentials);
        if (res.token && res.user) {
          localStorage.setItem("userType", "user");
          localStorage.setItem("token", res.token);
          localStorage.setItem("userId", res.user.id);
          localStorage.setItem("userData", JSON.stringify(res.user));

          setUserType("user");
          setUser(res.user);
          setError(null);
        } else {
          throw new Error(res.message || "User login failed: Missing user data");
        }
      }
      return res;
    } catch (error) {
      console.error("Login error:", error);
      localStorage.removeItem("token");
      localStorage.removeItem("userType");
      localStorage.removeItem("userData");
      setUser(null);
      setUserType(null);
      setError(error.response?.data?.message || error.message || "Login failed. Please try again.");
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userType");
    localStorage.removeItem("userId");
    localStorage.removeItem("recruiterId");
    localStorage.removeItem("userData");

    setUser(null);
    setUserType(null);
    setError(null);
  };

  const fetchProfile = async () => {
    const token = localStorage.getItem("token");
    const storedUserType = localStorage.getItem("userType");

    if (!token || !storedUserType) {
      setUser(null);
      setUserType(null);
      setLoading(false);
      setError(null);
      return;
    }

    try {
      let res;
      if (storedUserType === "recruiter") {
        res = await getRecruiterProfile();
        if (res.recruiter) {
          setUser(res.recruiter);
          localStorage.setItem("userData", JSON.stringify(res.recruiter));
        }
        setUserType("recruiter");
      } else {
        res = await getProfile();
        if (res.user) {
          setUser(res.user);
          localStorage.setItem("userData", JSON.stringify(res.user));
        }
        setUserType("user");
      }
      setError(null);
    } catch (error) {
      console.error("Error fetching profile:", error);
      logout();
      setError(error.response?.data?.message || "Failed to load profile. Please try again later.");
      if (error.message === "Network Error") {
        setError("Unable to connect to the server. Please check your internet connection.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      await fetchProfile();
    };
    init();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        userType,
        loading,
        error,
        login,
        logout,
        fetchProfile,
        isAuthenticated: !!user && !!localStorage.getItem("token"),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
