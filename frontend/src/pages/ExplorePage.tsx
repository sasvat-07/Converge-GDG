// ============================================================================
// src/pages/ExplorePage.tsx — Explore/Discover Public Projects
// ============================================================================
//
// This page shows ALL public projects from all users (not just your own).
// Users can search by title/description/skills and filter by project type.
//
// PATTERNS IN THIS FILE:
//   • Client-side filtering — Instead of re-fetching from the API with each
//     search/filter change, we load all projects once and filter in JS.
//     This is fine for small datasets but wouldn't scale to millions of records.
//   • Controlled search input — The search query is stored in React state
//   • Filter chips — Buttons that toggle a filter selection
// ============================================================================

import { useEffect, useState } from "react";
import { exploreProjects } from "../api/client";
import type { Project } from "../types";
import { Search, Compass, X } from "lucide-react";

import ProjectCard from "../components/ProjectCard";
import { ProjectGridSkeleton, LoadingAnnouncement } from "../components/Skeleton";

// ---- CONSTANTS ----
// Project type filter options. Defined outside the component so they're created
// once and reused (not recreated on every render).
const TYPES = ["All", "Software Development", "Research", "Design", "Other"];

export default function ExplorePage() {
    // ---- STATE ----
    const [projects, setProjects] = useState<Project[]>([]);    // All projects from API
    const [loading, setLoading] = useState(true);               // Loading indicator
    const [search, setSearch] = useState("");                   // Search query text
    const [typeFilter, setTypeFilter] = useState("All");        // Active type filter

    // ---- FETCH ALL PUBLIC PROJECTS ON MOUNT ----
    useEffect(() => {
        exploreProjects()
            .then((p) => setProjects(p as unknown as Project[]))
            .catch(() => { })           // Silently handle errors
            .finally(() => setLoading(false));
    }, []);

    // ---- CLIENT-SIDE FILTERING ----
    // This runs on every render (whenever `search` or `typeFilter` state changes).
    // .filter() returns a NEW array with only the items that pass both conditions.
    //
    // The query is lower-cased ONCE here rather than inside the loop, where it
    // would be recomputed for every project on every keystroke.
    const query = search.trim().toLowerCase();

    const filtered = projects.filter((p) => {
        // Search filter: check if the query appears in title, description, or skills.
        // `!query` means "if search is empty, match everything".
        const matchSearch =
            !query ||
            p.title.toLowerCase().includes(query) ||
            p.description?.toLowerCase().includes(query) ||
            p.requiredSkills?.toLowerCase().includes(query);

        // Type filter: "All" matches everything, otherwise must match exactly
        const matchType = typeFilter === "All" || p.type === typeFilter;

        // Both conditions must be true for the project to appear
        return matchSearch && matchType;
    });

    // True when the user has narrowed the list in some way — used to decide
    // whether to offer a "clear filters" action in the empty state.
    const isFiltered = query !== "" || typeFilter !== "All";

    const clearFilters = () => {
        setSearch("");
        setTypeFilter("All");
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>Explore Projects</h1>
                <p>Discover projects that match your skills and interests</p>
            </div>

            {/* ---- SEARCH BAR ---- */}
            {/* The Search icon and input are styled together via the .search-bar class */}
            <div className="search-bar">
                <Search aria-hidden="true" />
                <input
                    id="explore-search"
                    type="search"
                    placeholder="Search by title, description, or skills…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search projects"
                // Every keystroke updates the `search` state, which triggers a re-render,
                // which re-runs the filter above, updating the displayed projects instantly.
                />
            </div>

            {/* ---- FILTER CHIPS ---- */}
            {/* A row of buttons. Clicking one sets it as the active filter.        */}
            {/* role="group" bundles them into one labelled control for assistive   */}
            {/* tech; aria-pressed tells it which chip is currently on.             */}
            <div className="filter-bar" role="group" aria-label="Filter by project type">
                {TYPES.map((t) => (
                    <button
                        key={t}
                        // Dynamic class: adds "active" class to the currently selected filter
                        className={`filter-chip ${typeFilter === t ? "active" : ""}`}
                        onClick={() => setTypeFilter(t)}
                        aria-pressed={typeFilter === t}
                    >
                        {t}
                    </button>
                ))}
            </div>

            {/* ---- RESULTS ---- */}
            {loading ? (
                <>
                    <LoadingAnnouncement label="Loading projects…" />
                    <ProjectGridSkeleton count={6} />
                </>
            ) : filtered.length === 0 ? (
                // Empty state when no projects match the search/filter
                <div className="empty-state">
                    <Compass />
                    <h3>No projects found</h3>
                    <p>
                        {isFiltered
                            ? "No projects match your current search and filters."
                            : "There are no public projects to explore yet."}
                    </p>
                    {/* Only offer to clear filters when there are filters to    */}
                    {/* clear — otherwise the button would do nothing visible.   */}
                    {isFiltered && (
                        <button className="btn btn-secondary" onClick={clearFilters}>
                            <X size={16} /> Clear filters
                        </button>
                    )}
                </div>
            ) : (
                <>
                    {/* A quiet result count. Worth showing because the filters   */}
                    {/* above can silently hide most of the list, and without a   */}
                    {/* count it is not obvious how much was filtered out.        */}
                    {/* aria-live announces the new total as the user types.      */}
                    <p
                        className="form-hint"
                        style={{ marginBottom: "0.85rem" }}
                        aria-live="polite"
                    >
                        {filtered.length} project{filtered.length === 1 ? "" : "s"}
                        {isFiltered && ` of ${projects.length}`}
                    </p>

                    {/* Project cards grid — the same shared card the dashboard uses */}
                    <div className="projects-grid">
                        {filtered.map((p, i) => (
                            <ProjectCard
                                key={p.id}
                                project={p}
                                index={i}
                                maxSkills={5}
                                showDomain
                            />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
