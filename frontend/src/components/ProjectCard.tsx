// ============================================================================
// src/components/ProjectCard.tsx — Project Summary Card
// ============================================================================
//
// A single project tile, used in the grids on both the Dashboard and the
// Explore page. Those two pages previously each carried their own copy of
// this markup, which had already drifted apart (different skill limits, and
// only one of them showed the domain badge).
//
// WHY THIS IS A SHARED COMPONENT NOW
// Beyond removing the duplication, it means the card's keyboard behaviour is
// implemented once. The old version was a plain <div onClick={…}>, which has
// a real accessibility problem:
//
//   • A <div> is not focusable, so it can never be reached by Tab.
//   • It is not announced as interactive, so a screen reader gives no hint
//     that it can be activated.
//   • Enter and Space do nothing, because only a click fires onClick.
//
// A native <button> would solve all three for free, but a button cannot
// legally contain the heading and badge elements this card needs. The
// standard fix is to keep the <div> and add the three things a button would
// have given us: a role, a tab stop, and keyboard activation. That is what
// the props below do.
// ============================================================================

import { useNavigate } from "react-router-dom";
import type { KeyboardEvent } from "react";
import { Clock } from "lucide-react";
import type { Project } from "../types";

interface ProjectCardProps {
    project: Project;
    /** Position in the grid — drives the staggered entrance animation. */
    index?: number;
    /** How many skill chips to show before truncating. */
    maxSkills?: number;
    /** Whether to show the project's first domain as an extra badge. */
    showDomain?: boolean;
}

export default function ProjectCard({
    project: p,
    index = 0,
    maxSkills = 4,
    showDomain = false,
}: ProjectCardProps) {
    const navigate = useNavigate();

    const open = () => navigate(`/projects/${p.id}`);

    // ---- KEYBOARD ACTIVATION ----
    // Enter and Space are the two keys that activate a button. We have to
    // wire them up by hand because this is a <div> playing the part of one.
    const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "Enter" || e.key === " ") {
            // preventDefault stops Space from scrolling the page down, which
            // is its default behaviour on a focused non-form element.
            e.preventDefault();
            open();
        }
    };

    // Comma-separated string → trimmed array, with empty entries dropped.
    // `filter(Boolean)` removes "" (and any other falsy value), which is what
    // a trailing comma in the data would otherwise leave behind.
    const skills =
        p.requiredSkills?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];

    const visibleSkills = skills.slice(0, maxSkills);
    const hiddenSkillCount = skills.length - visibleSkills.length;

    return (
        <div
            className="project-card"
            // Staggered entrance: each card starts its fade slightly after the
            // one before it, so the grid assembles rather than snapping in.
            // Capped so a long list does not leave the last cards waiting.
            style={{ animationDelay: `${Math.min(index, 12) * 0.05}s` }}
            onClick={open}
            onKeyDown={handleKeyDown}
            // The three attributes that make a div behave like a button:
            role="button"
            tabIndex={0}
            // Without this a screen reader would read the card's entire
            // contents as the control's name. This states the action instead.
            aria-label={`View project ${p.title}`}
        >
            <div className="project-card-header">
                <h3>{p.title}</h3>
                {/* ACTIVE gets the success colour, COMPLETED a neutral grey. */}
                <span
                    className={`badge ${p.status === "ACTIVE" ? "badge-success" : "badge-neutral"}`}
                >
                    {p.status}
                </span>
            </div>

            {/* Short-circuit rendering: only emit the <p> if there is a
                description. `cond && jsx` renders nothing when cond is falsy. */}
            {p.description && <p className="project-card-desc">{p.description}</p>}

            {/* Skill chips. Rendering the container only when there is at
                least one skill avoids an empty flex row eating vertical
                space in cards that have none. */}
            {visibleSkills.length > 0 && (
                <div className="tag-list">
                    {visibleSkills.map((s) => (
                        <span key={s} className="tag">{s}</span>
                    ))}
                    {/* "+3" rather than silently dropping the rest, so the
                        card admits there is more to see. */}
                    {hiddenSkillCount > 0 && (
                        <span className="tag" style={{ opacity: 0.7 }}>
                            +{hiddenSkillCount}
                        </span>
                    )}
                </div>
            )}

            <div className="project-card-footer">
                <div className="project-card-meta">
                    <Clock size={13} aria-hidden="true" />
                    {/* <time> is the correct element for a date, and dateTime
                        gives machines the unambiguous ISO value while the
                        human-readable text stays localised. */}
                    <time dateTime={p.createdAt}>
                        {new Date(p.createdAt).toLocaleDateString()}
                    </time>
                </div>

                <div className="project-detail-badges">
                    <span className="badge badge-accent">{p.type}</span>
                    {showDomain && p.domain && (
                        <span className="badge badge-info">{p.domain.split(",")[0]}</span>
                    )}
                </div>
            </div>
        </div>
    );
}
