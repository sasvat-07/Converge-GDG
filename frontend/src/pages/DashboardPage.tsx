// ============================================================================
// src/pages/DashboardPage.tsx — User Dashboard (Home Page After Login)
// ============================================================================
//
// The dashboard is the first page users see after logging in. It shows:
//   • A personalised greeting
//   • Stats cards (total projects, active, completed, pending requests)
//   • Quick action buttons (New Project, Explore)
//   • A grid of the user's recent projects
//
// REACT CONCEPTS:
//   • Promise.all — Runs multiple API calls in parallel (faster than sequential)
//   • Array methods — .filter(), .slice(), .map() to transform data for display
//   • Conditional rendering — Show different UI based on data state
//   • Skeleton screens — Placeholder shapes shown while data loads, so the
//     layout does not jump when the real content arrives
// ============================================================================

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getMyProjects, getIncomingRequests } from "../api/client";
import type { Project, TeamRequest } from "../types";
// `type` keyword means we're importing TypeScript types only (no runtime code)

import ProjectCard from "../components/ProjectCard";
import {
    StatsGridSkeleton,
    ProjectGridSkeleton,
    LoadingAnnouncement,
} from "../components/Skeleton";

import {
    FolderGit2,
    Users,
    Bell,
    ArrowRight,
    Rocket,
    CheckCircle2,
    Plus,
} from "lucide-react";

export default function DashboardPage() {
    const { profile } = useAuth();     // Current user's profile data
    const navigate = useNavigate();    // Function to navigate to other pages

    // ---- STATE ----
    const [projects, setProjects] = useState<Project[]>([]);       // User's projects
    const [requests, setRequests] = useState<TeamRequest[]>([]);   // Pending team requests
    const [loading, setLoading] = useState(true);                  // Loading indicator

    // ---- FETCH DATA ON MOUNT ----
    // useEffect with [] runs once when the component first renders ("mounts").
    useEffect(() => {
        // Promise.all() runs both API calls SIMULTANEOUSLY (not one after the other).
        // This is faster than calling getMyProjects() and then getIncomingRequests().
        // .catch(() => []) means "if the API fails, return an empty array instead of crashing".
        Promise.all([
            getMyProjects().catch(() => []),
            getIncomingRequests().catch(() => []),
        ]).then(([p, r]) => {
            // [p, r] is DESTRUCTURING — Promise.all returns an array of results.
            // p = projects array, r = requests array (in the same order as the input).

            // Type casting: the API returns generic objects, but we know they match our types
            setProjects(p as unknown as Project[]);

            // Filter requests to only show PENDING ones (not already accepted/rejected)
            setRequests((r as unknown as TeamRequest[]).filter((n) => n.status === "PENDING"));
            setLoading(false);
        });
    }, []);

    // ---- COMPUTED VALUES ----
    // These are derived from `projects` state — they recalculate on every render.
    // .filter() creates a new array containing only items that match the condition.
    const activeProjects = projects.filter((p) => p.status === "ACTIVE");
    const completedProjects = projects.filter((p) => p.status === "COMPLETED");

    // Time-based greeting function
    const greeting = () => {
        const h = new Date().getHours();
        if (h < 12) return "Good morning";
        if (h < 18) return "Good afternoon";
        return "Good evening";
    };

    // ---- JSX ----
    return (
        <div className="page-container">
            {/* ---- GREETING HEADER ---- */}
            {/* This renders in BOTH the loading and loaded states. The greeting  */}
            {/* does not depend on the API, so showing it immediately — rather    */}
            {/* than behind a full-page spinner — means the user sees a real page */}
            {/* straight away instead of a blank screen.                          */}
            {/* profile?.name?.split(" ")[0] gets the first name (e.g., "John" from "John Doe") */}
            {/* The ?. operator safely handles null — if profile is null, it returns undefined */}
            {/* || "there" provides a fallback: "Good morning, there 👋" */}
            <div className="page-header">
                <h1>{greeting()}, {profile?.name?.split(" ")[0] || "there"} 👋</h1>
                <p>Here's what's happening with your projects</p>
            </div>

            {/* ---- CONDITIONAL RENDERING: LOADING vs LOADED ---- */}
            {/* Ternary operator: condition ? (if true) : (if false) */}
            {/* This is how React handles "if/else" inside JSX */}
            {loading ? (
                // ============================================================
                // LOADING STATE — skeleton placeholders
                // ============================================================
                // The skeletons occupy the same space as the real stats grid and
                // project cards, so when the data lands nothing shifts position.
                // One LoadingAnnouncement covers both regions, so a screen
                // reader hears "Loading your dashboard…" once rather than
                // reading out ten meaningless placeholder blocks.
                <>
                    <LoadingAnnouncement label="Loading your dashboard…" />
                    <StatsGridSkeleton />
                    <div className="section-heading">
                        <h2>Your Projects</h2>
                    </div>
                    <ProjectGridSkeleton count={6} />
                </>
            ) : (
                <>
                    {/* ===================================================== */}
                    {/* STATS GRID — Four summary cards                        */}
                    {/* ===================================================== */}
                    <div className="stats-grid">
                        <div className="stat-card">
                            <div className="stat-icon accent">
                                <FolderGit2 />
                            </div>
                            <div className="stat-content">
                                <h4>{projects.length}</h4>
                                <p>Total Projects</p>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon success">
                                <Rocket />
                            </div>
                            <div className="stat-content">
                                <h4>{activeProjects.length}</h4>
                                <p>Active</p>
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon info">
                                <CheckCircle2 />
                            </div>
                            <div className="stat-content">
                                <h4>{completedProjects.length}</h4>
                                <p>Completed</p>
                            </div>
                        </div>

                        {/* Clickable stats card — navigates to notifications on   */}
                        {/* click. It is a real <button> rather than a div with an  */}
                        {/* onClick, so it is reachable by Tab and responds to      */}
                        {/* Enter/Space without any extra code.                     */}
                        <button
                            type="button"
                            className="stat-card stat-card-clickable"
                            onClick={() => navigate("/notifications")}
                            aria-label={`${requests.length} pending requests — view notifications`}
                        >
                            <div className="stat-icon warning">
                                <Bell />
                            </div>
                            <div className="stat-content">
                                <h4>{requests.length}</h4>
                                <p>Pending Requests</p>
                            </div>
                        </button>
                    </div>

                    {/* ===================================================== */}
                    {/* QUICK ACTION BUTTONS                                   */}
                    {/* ===================================================== */}
                    <div className="action-row">
                        <button className="btn btn-primary" onClick={() => navigate("/projects/new")}>
                            <Plus size={16} /> New Project
                        </button>
                        <button className="btn btn-secondary" onClick={() => navigate("/explore")}>
                            <Users size={16} /> Explore Projects
                        </button>
                    </div>

                    {/* ===================================================== */}
                    {/* YOUR PROJECTS SECTION                                  */}
                    {/* ===================================================== */}
                    <div className="section-heading">
                        <h2>Your Projects</h2>
                        {/* Conditionally render "View all" only if there are projects */}
                        {projects.length > 0 && (
                            <button className="btn btn-ghost btn-sm" onClick={() => navigate("/explore")}>
                                View all <ArrowRight size={14} />
                            </button>
                        )}
                    </div>

                    {projects.length === 0 ? (
                        // EMPTY STATE — shown when user has no projects
                        <div className="empty-state">
                            <FolderGit2 />
                            <h3>No projects yet</h3>
                            <p>Create your first project and start finding collaborators</p>
                            <button className="btn btn-primary" onClick={() => navigate("/projects/new")}>
                                <Plus size={16} /> Create Project
                            </button>
                        </div>
                    ) : (
                        // PROJECT CARDS GRID — show up to 6 projects
                        <div className="projects-grid">
                            {/* .slice(0, 6) takes the first 6 projects (pagination) */}
                            {/* .map() converts each project object into a card       */}
                            {/* `key` is required for list items — React uses it to   */}
                            {/* track which entries changed, were added or removed.   */}
                            {projects.slice(0, 6).map((p, i) => (
                                <ProjectCard key={p.id} project={p} index={i} maxSkills={4} />
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
