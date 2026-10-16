import type { ReactNode } from "react";

export function SettingsCard({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="card settings-card">
      <h2>{title}</h2>
      {description && <p className="form-hint settings-card-description">{description}</p>}
      {children}
    </section>
  );
}
