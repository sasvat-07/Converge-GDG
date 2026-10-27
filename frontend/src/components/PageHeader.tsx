import type { ReactNode } from "react";
import { usePageMeta, type Crumb } from "../context/pageMeta";

interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  breadcrumbs?: Crumb[];
  /** Visible heading text when it should differ from the document title. */
  heading?: ReactNode;
}

/** Page heading; also sets the browser tab title and the top bar breadcrumbs. */
export function PageHeader({ title, subtitle, actions, breadcrumbs, heading }: PageHeaderProps) {
  usePageMeta(title, breadcrumbs);
  return (
    <div className="page-header page-header--with-actions">
      <div>
        <h1>{heading ?? title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </div>
  );
}
