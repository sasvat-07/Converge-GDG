// ============================================================================
// src/components/Skeleton.tsx — Loading Placeholder Components
// ============================================================================
//
// WHAT IS A SKELETON SCREEN?
// While a page waits for its data, it has to show *something*. The usual
// choice is a spinner in the middle of an empty page. A skeleton screen
// instead shows grey blocks in the shape of the content that is coming:
//
//     spinner                    skeleton
//     ┌────────────────┐         ┌────────────────┐
//     │                │         │ ▓▓▓▓▓▓▓▓  ▓▓▓  │
//     │       ◌        │   vs    │ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
//     │                │         │ ▓▓▓ ▓▓▓ ▓▓     │
//     └────────────────┘         └────────────────┘
//
// WHY IT FEELS FASTER
// Two reasons, and neither is that it actually is faster:
//   1. The layout is already in its final shape, so when the real data
//      arrives nothing jumps around. Content shifting under your eyes is
//      the single most irritating part of a slow page load.
//   2. It communicates *what* is loading, not just *that* something is.
//      The user starts reading the shape of the page before the data lands.
//
// ACCESSIBILITY
// Skeletons are pure decoration — there is no information in a grey box.
// Each group is marked aria-hidden and the real announcement is left to a
// single "Loading…" live region, so a screen reader says "Loading" once
// instead of reading out a dozen meaningless placeholders.
// ============================================================================

/**
 * A single grey block. The building block for every skeleton below.
 *
 * `width` and `height` are plain CSS values, so callers can pass "60%",
 * "3rem", or a number of pixels. The shimmer animation itself comes from the
 * .skeleton class in index.css.
 */
function Block({
    width,
    height,
    radius,
}: {
    width?: string | number;
    height?: string | number;
    radius?: string;
}) {
    return (
        <span
            className="skeleton"
            style={{
                display: "block",
                width: width ?? "100%",
                height: height ?? "0.75rem",
                borderRadius: radius,
            }}
        />
    );
}

/**
 * Placeholder for one .project-card.
 *
 * The internal proportions deliberately echo the real card: a title row with
 * a status badge, two lines of description, a row of skill chips, and a
 * footer split between a date and a type badge.
 */
export function ProjectCardSkeleton() {
    return (
        <div className="skeleton-card" aria-hidden="true">
            {/* title + status badge */}
            <div className="skeleton-card-row">
                <Block width="55%" height="1rem" radius="var(--radius-full)" />
                <span style={{ marginLeft: "auto" }}>
                    <Block width="4rem" height="1.1rem" radius="var(--radius-full)" />
                </span>
            </div>

            {/* two description lines — the second is short, as wrapped text is */}
            <Block height="0.7rem" radius="var(--radius-full)" />
            <Block width="80%" height="0.7rem" radius="var(--radius-full)" />

            {/* skill chips */}
            <div className="skeleton-card-row" style={{ marginTop: "0.25rem" }}>
                <span className="skeleton skeleton-chip" />
                <span className="skeleton skeleton-chip" style={{ width: "4.5rem" }} />
                <span className="skeleton skeleton-chip" style={{ width: "3rem" }} />
            </div>

            {/* footer */}
            <div
                className="skeleton-card-row"
                style={{
                    marginTop: "0.4rem",
                    paddingTop: "0.75rem",
                    borderTop: "1px solid var(--border-subtle)",
                }}
            >
                <Block width="5rem" height="0.7rem" radius="var(--radius-full)" />
                <span style={{ marginLeft: "auto" }}>
                    <Block width="5.5rem" height="1.1rem" radius="var(--radius-full)" />
                </span>
            </div>
        </div>
    );
}

/**
 * A grid of project-card placeholders.
 *
 * Array.from({ length: count }) is the idiomatic way to build an array of a
 * given size in JS — you cannot .map() over `new Array(6)` because its slots
 * are empty ("holes") and .map skips them.
 *
 * The index is a valid React `key` here, unusually: this list is never
 * reordered, filtered or edited — it is thrown away wholesale the moment the
 * real data arrives.
 */
export function ProjectGridSkeleton({ count = 6 }: { count?: number }) {
    return (
        <div className="projects-grid">
            {Array.from({ length: count }).map((_, i) => (
                <ProjectCardSkeleton key={i} />
            ))}
        </div>
    );
}

/** Placeholder for the row of .stat-card tiles on the dashboard. */
export function StatsGridSkeleton({ count = 4 }: { count?: number }) {
    return (
        <div className="stats-grid">
            {Array.from({ length: count }).map((_, i) => (
                <div className="skeleton-stat" key={i} aria-hidden="true">
                    {/* the icon tile */}
                    <span
                        className="skeleton skeleton-avatar"
                        style={{ width: 42, height: 42, borderRadius: "var(--radius-md)" }}
                    />
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                        <Block width="2.5rem" height="1.35rem" radius="var(--radius-sm)" />
                        <Block width="70%" height="0.65rem" radius="var(--radius-full)" />
                    </div>
                </div>
            ))}
        </div>
    );
}

/** Placeholder for the notifications list. */
export function NotificationListSkeleton({ count = 4 }: { count?: number }) {
    return (
        <div className="notification-list">
            {Array.from({ length: count }).map((_, i) => (
                <div className="skeleton-card" key={i} aria-hidden="true">
                    <div className="skeleton-card-row">
                        <span
                            className="skeleton skeleton-avatar"
                            style={{ width: 40, height: 40, borderRadius: "var(--radius-md)" }}
                        />
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                            <Block width="45%" height="0.8rem" radius="var(--radius-full)" />
                            <Block width="70%" height="0.65rem" radius="var(--radius-full)" />
                        </div>
                        <Block width="5rem" height="1.75rem" radius="var(--radius-md)" />
                    </div>
                </div>
            ))}
        </div>
    );
}

/**
 * The single spoken announcement that accompanies any skeleton above.
 *
 * role="status" + aria-live="polite" means a screen reader announces the text
 * when it appears. It is .sr-only, so sighted users see only the skeletons.
 * Render ONE of these per loading region.
 */
export function LoadingAnnouncement({ label = "Loading…" }: { label?: string }) {
    return (
        <span className="sr-only" role="status" aria-live="polite">
            {label}
        </span>
    );
}
