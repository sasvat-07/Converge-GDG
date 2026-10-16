// ============================================================================
// src/pages/LoginPage.tsx — Login Page Component
// ============================================================================
//
// This page handles user authentication (sign in). It renders a split-screen
// layout with a login form on the left and a hero/marketing panel on the right.
//
// FLOW:
// 1. User enters email + password
// 2. On submit, calls the login() API function
// 3. If successful, stores the JWT token via setAuth() and redirects to /dashboard
// 4. If failed, shows an error toast notification
//
// REACT CONCEPTS:
//   • useState — Manages form field values and loading state
//   • useEffect — Clears any stale token when landing on this page
//   • FormEvent — TypeScript type for the form submission event
//   • Controlled inputs — Input values are tied to React state (not DOM state)
// ============================================================================

import { useEffect, useState, type FormEvent } from "react";
// FormEvent is a TypeScript TYPE import (not runtime code).
// It types the `e` parameter in handleSubmit so you get autocomplete on e.preventDefault(), etc.

import { Link, useNavigate } from "react-router-dom";
// Link — React Router's replacement for <a href="...">. Navigates without full page reload.
// useNavigate — Returns a function to programmatically change the URL.

import { login as apiLogin } from "../api/client";
// `login as apiLogin` renames the imported function to avoid a naming conflict
// with any local variable/function called "login".

import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { LogIn, Mail, Lock } from "lucide-react";  // SVG icon components

export default function LoginPage() {
    // ---- STATE VARIABLES ----
    // useState<type>(initialValue) creates a reactive variable.
    // Returns [currentValue, setterFunction].
    // Calling the setter triggers a re-render with the new value.
    const [email, setEmail] = useState("");        // Email input value
    const [password, setPassword] = useState("");  // Password input value
    const [busy, setBusy] = useState(false);       // True while login request is in-flight

    // ---- HOOKS FROM CONTEXT ----
    const { setAuth, logout } = useAuth();   // setAuth stores token on login; logout clears it
    const { addToast } = useToast();         // Shows popup notifications
    const navigate = useNavigate();          // Function to redirect: navigate("/dashboard")

    // ---- CLEAR STALE TOKEN ON PAGE LOAD ----
    // useEffect with [] dependency runs ONCE when the component first mounts.
    // If the user navigates to /login, we clear any existing session.
    // This prevents issues like a cached invalid token causing silent failures.
    useEffect(() => { logout(); }, []);
    // eslint would warn about missing dependencies (logout), but this is intentional —
    // we only want this to run once.

    // ---- FORM SUBMISSION HANDLER ----
    // Called when the user clicks "Sign In" or presses Enter in the form.
    const handleSubmit = async (e: FormEvent) => {
        // e.preventDefault() stops the browser's default form behaviour.
        // Without this, the browser would do a full page reload (traditional HTML form submit).
        // In React SPAs, we handle form submission entirely in JavaScript.
        e.preventDefault();

        // Client-side validation before making the API call
        if (!email || !password) {
            addToast("Please fill in all fields", "error");
            return;  // Stop here, don't call the API
        }

        setBusy(true);  // Show loading state (disables the button, changes text)
        try {
            // Call the login API endpoint (POST /auth/login)
            const data = await apiLogin(email, password);

            // On success: store the JWT token in AuthContext + localStorage
            // `data.profile as any` is a type cast — the API returns a generic object,
            // but setAuth expects a Profile type. `as any` bypasses the type check.
            setAuth(data.token, data.profile as any);

            // Show success toast and redirect to dashboard (or profile for admins)
            addToast("Welcome back!", "success");
            if (data.profile?.role === "admin") {
                navigate("/profile");
            } else {
                navigate("/dashboard");
            }
        } catch (err: any) {
            // `catch (err: any)` catches any error thrown by apiLogin.
            // The `any` type allows accessing err.message without TypeScript errors.
            // In production code, you'd use a proper error type instead of `any`.
            addToast(err?.message || "Login failed — check your credentials", "error");
        } finally {
            // `finally` runs whether the try succeeded or the catch ran.
            // Always re-enable the button after the request completes.
            setBusy(false);
        }
    };

    // ---- JSX (THE UI) ----
    return (
        <div className="auth-layout bg-doodle">
            {/* Blurred background image of students & teachers collaborating */}
            <img
                src="/login-bg.png"
                alt=""
                aria-hidden="true"
                className="auth-bg-image"
            />

            {/* The --narrow / --single / --full modifiers turn the two-panel  */}
            {/* auth shell into a single centred column. These were previously */}
            {/* inline styles, which could not be overridden per breakpoint —   */}
            {/* the classes can, and are (see App.css section 13).             */}
            <div className="auth-container auth-container--narrow">
                <div className="auth-card-inner auth-card-inner--single">
                    {/* LEFT PANEL — Login form */}
                    <div className="auth-left auth-left--full">
                        <div className="auth-card auth-card--full animate-fade-in">
                            <h1>Converge</h1>
                            <p className="subtitle">Where ideas meet collaborators.</p>

                            <form className="auth-form" onSubmit={handleSubmit}>
                                <div className="form-group">
                                    <label className="form-label" htmlFor="login-email">Email</label>
                                    <div className="input-icon-wrapper">
                                        <input
                                            id="login-email"
                                            className="form-input"
                                            type="email"
                                            placeholder="student@snuchennai.edu.in"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            autoComplete="email"
                                        />
                                        {/* An envelope, not the pencil/"edit" glyph that
                                            was here before — the icon should describe
                                            the field it sits in. */}
                                        <div className="input-icon">
                                            <Mail size={19} aria-hidden="true" />
                                        </div>
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label className="form-label" htmlFor="login-password">Password</label>
                                    <div className="input-icon-wrapper">
                                        <input
                                            id="login-password"
                                            className="form-input"
                                            type="password"
                                            placeholder="Enter password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            autoComplete="current-password"
                                        />
                                        <div className="input-icon">
                                            <Lock size={19} aria-hidden="true" />
                                        </div>
                                    </div>
                                </div>
                                <button className="btn btn-primary" type="submit" disabled={busy}>
                                    {busy && <span className="spinner spinner-inline" />}
                                    <span>{busy ? "Signing in…" : "Sign in"}</span>
                                    {!busy && <LogIn size={19} aria-hidden="true" />}
                                </button>
                            </form>

                            <p className="auth-switch">
                                Don't have an account? <Link to="/register">Sign up here</Link>
                            </p>
                        </div>
                    </div>
                </div>

                <div className="footer-links">
                    <a href="#">Help Center</a>
                    <div className="footer-dot"></div>
                    <a href="#">Student Guidelines</a>
                    <div className="footer-dot"></div>
                    <a href="#">Privacy</a>
                </div>
            </div>
        </div>
    );
}
