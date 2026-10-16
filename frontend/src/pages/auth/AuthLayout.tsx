import type { ReactNode } from "react";
import { PublicFooter } from "../public/PublicLayout";
import { PageMetaProvider } from "../../context/PageMetaProvider";

export function AuthLayout({ background, children, wide = false }: { background: string; children: ReactNode; wide?: boolean }) {
  return (
    <PageMetaProvider>
      <div className="auth-layout bg-doodle">
        <img src={background} alt="" aria-hidden="true" className="auth-bg-image" />
        <main className={`auth-container ${wide ? "auth-container--form" : "auth-container--narrow"}`} id="main">
          <div className="auth-panel animate-fade-in">
            <div className="auth-card auth-card--full">{children}</div>
          </div>
          <PublicFooter />
        </main>
      </div>
    </PageMetaProvider>
  );
}
