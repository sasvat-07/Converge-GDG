import { ArrowRight, BrainCircuit, ShieldCheck, Sparkles, Users } from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { useSession } from "../../auth/session";
import { usePageMeta } from "../../context/pageMeta";

const FEATURES = [
  {
    icon: BrainCircuit,
    title: "Your resume does the talking",
    body: "Upload your resume once. We pull out your skills and interests so you don't fill in another form, and you can correct anything we got wrong.",
  },
  {
    icon: Sparkles,
    title: "Teammates who fit",
    body: "Post a project and get suggestions ranked by skills, experience and reliability, with the skills each person brings.",
  },
  {
    icon: Users,
    title: "Built for campus",
    body: "Sign in with your college Microsoft account. Everyone you meet here is from your campus community.",
  },
  {
    icon: ShieldCheck,
    title: "You control your data",
    body: "Choose who sees your profile, download everything we hold, or delete your account at any time.",
  },
];

export function LandingPage() {
  const { status } = useSession();
  usePageMeta("Find your project team");
  if (status === "authenticated") return <Navigate to="/dashboard" replace />;
  return (
    <div className="landing">
      <section className="landing-hero">
        <h1>
          Great projects need the <span className="gradient-text">right team</span>.
        </h1>
        <p className="landing-lead">
          Converge connects students who want to build things: hackathon squads, research groups, open-source
          crews and startup ideas, matched by what you can actually do.
        </p>
        <div className="landing-cta">
          <Link to="/register" className="btn btn-primary btn-lg">
            Get started <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <Link to="/login" className="btn btn-secondary btn-lg">
            I have an account
          </Link>
        </div>
      </section>
      <section className="landing-features" aria-label="What you can do">
        {FEATURES.map(({ icon: Icon, title, body }) => (
          <article key={title} className="card landing-feature">
            <span className="stat-icon accent" aria-hidden="true">
              <Icon />
            </span>
            <h2>{title}</h2>
            <p>{body}</p>
          </article>
        ))}
      </section>
      <section className="landing-steps" aria-labelledby="how-heading">
        <h2 id="how-heading">How it works</h2>
        <ol>
          <li>
            <strong>Sign up</strong> with your campus account and upload your resume.
          </li>
          <li>
            <strong>Post a project</strong> or browse what others are building.
          </li>
          <li>
            <strong>Invite or get invited</strong>: owners see suggested teammates and send invitations.
          </li>
          <li>
            <strong>Build it</strong>, mark it complete, and grow a record of finished projects.
          </li>
        </ol>
      </section>
    </div>
  );
}
