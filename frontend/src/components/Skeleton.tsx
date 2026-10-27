function Block({ width, height, radius }: { width?: string | number; height?: string | number; radius?: string }) {
  return (
    <span
      className="skeleton"
      style={{ display: "block", width: width ?? "100%", height: height ?? "0.75rem", borderRadius: radius }}
    />
  );
}

export function ProjectCardSkeleton() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="skeleton-card-row">
        <Block width="55%" height="1rem" radius="var(--radius-full)" />
        <span style={{ marginLeft: "auto" }}>
          <Block width="4rem" height="1.1rem" radius="var(--radius-full)" />
        </span>
      </div>
      <Block height="0.7rem" radius="var(--radius-full)" />
      <Block width="80%" height="0.7rem" radius="var(--radius-full)" />
      <div className="skeleton-card-row" style={{ marginTop: "0.25rem" }}>
        <span className="skeleton skeleton-chip" />
        <span className="skeleton skeleton-chip" style={{ width: "4.5rem" }} />
        <span className="skeleton skeleton-chip" style={{ width: "3rem" }} />
      </div>
    </div>
  );
}

export function ProjectGridSkeleton({ count = 6, label = "Loading projects…" }: { count?: number; label?: string }) {
  return (
    <>
      <span className="sr-only" role="status">
        {label}
      </span>
      <div className="projects-grid">
        {Array.from({ length: count }).map((_, i) => (
          <ProjectCardSkeleton key={i} />
        ))}
      </div>
    </>
  );
}

export function ListSkeleton({ count = 4, label = "Loading…" }: { count?: number; label?: string }) {
  return (
    <div className="notification-list">
      <span className="sr-only" role="status">
        {label}
      </span>
      {Array.from({ length: count }).map((_, i) => (
        <div className="skeleton-card" key={i} aria-hidden="true">
          <div className="skeleton-card-row">
            <span className="skeleton skeleton-avatar" style={{ width: 40, height: 40, borderRadius: "var(--radius-md)" }} />
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.45rem" }}>
              <Block width="45%" height="0.8rem" radius="var(--radius-full)" />
              <Block width="70%" height="0.65rem" radius="var(--radius-full)" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="page-container" aria-hidden="true">
      <span className="sr-only" role="status">
        Loading…
      </span>
      <Block width="40%" height="1.8rem" radius="var(--radius-md)" />
      <div style={{ height: "1rem" }} />
      <Block width="70%" height="0.9rem" radius="var(--radius-full)" />
      <div style={{ height: "2rem" }} />
      <div className="skeleton-card">
        <Block height="0.8rem" />
        <Block width="90%" height="0.8rem" />
        <Block width="60%" height="0.8rem" />
      </div>
    </div>
  );
}
