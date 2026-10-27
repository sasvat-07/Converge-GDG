import { useState, type CSSProperties, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useSession } from "../../auth/session";
import { usePageMeta } from "../../context/pageMeta";
import { KIND_LABEL, MATCHING, type Kind } from "../../lib/matching";
import { useReveal } from "./chapters";
import { OUTPUTS } from "./OutputSheets";
import { KIND_PHOTOS } from "./photos";
import { TeamBuilder } from "./TeamBuilder";

const pct = (n: number) => Math.round(n * 100);
const i = (n: number) => ({ "--i": n }) as CSSProperties;

export function LandingPage() {
  const { status } = useSession();
  usePageMeta("Find your project team");
  if (status === "authenticated") return <Navigate to="/dashboard" replace />;
  return (
    <>
      <Hero />
      <Showcase />
      <TeamBuilder />
      <Proof />
      <Questions />
      <SignUpSentence />
    </>
  );
}

/** Colour field, two-ink statement. Red: the hackathon chapter opens the page. */
function Hero() {
  return (
    <section className="hero" data-chapter="hackathon" aria-labelledby="hero-title">
      <h1 id="hero-title">
        <span className="line" style={i(0)}>
          Find your
        </span>
        <span className="line line--dark" style={i(1)}>
          team.
        </span>
      </h1>
      <div className="hero-foot">
        <p>
          Converge reads your resume and ranks people on your campus by what they can actually do, for your
          hackathon, research, startup or open-source project.
        </p>
      </div>
    </section>
  );
}

/** Output index, live sheet: the four things Converge hands you, as the app shows them. */
function Showcase() {
  const [current, setCurrent] = useState(0);
  const ref = useReveal<HTMLElement>();
  const { Sheet, note } = OUTPUTS[current];
  return (
    <section ref={ref} className="chapter showcase" data-chapter="charcoal" aria-labelledby="showcase-title">
      <h2 id="showcase-title" className="visually-hidden">
        What Converge gives you
      </h2>
      <div className="grid12">
        <ul className="output-index">
          {OUTPUTS.map((o, n) => (
            <li key={o.name} data-reveal style={i(n)}>
              <button type="button" aria-pressed={current === n} aria-controls="output-stage" onClick={() => setCurrent(n)}>
                {o.name}
              </button>
            </li>
          ))}
        </ul>
        <p className="output-note" aria-live="polite" data-reveal style={i(4)}>
          {note}
        </p>
        <div className="stage" id="output-stage" data-reveal style={i(2)}>
          <div className="stage-sheet" key={current}>
            <Sheet />
          </div>
        </div>
      </div>
    </section>
  );
}

function Photo({ kind }: { kind: Kind }) {
  const p = KIND_PHOTOS[kind];
  return (
    <figure className="tile tile--photo" data-kind={kind} data-reveal>
      <img src={p.src} alt={p.alt} width={p.width} height={p.height} loading="lazy" decoding="async" />
      <figcaption>{KIND_LABEL[kind]}</figcaption>
    </figure>
  );
}

function Fact({ mark, children }: { mark: string; children: string }) {
  return (
    <div className="tile" data-reveal>
      <span className="tile-mark">{mark}</span>
      <p>{children}</p>
    </div>
  );
}

/** Large marks on tiles: the matcher's real numbers, and pictures of the world each kind lives in. */
function Proof() {
  const ref = useReveal<HTMLElement>();
  return (
    <section ref={ref} className="chapter" data-chapter="charcoal" aria-labelledby="proof-title">
      <div className="board">
        <div className="tile tile--head" data-reveal>
          <h2 id="proof-title">How it decides who fits</h2>
        </div>
        <Fact mark="768 numbers">describe each profile and each project, so meaning counts, not just matching words.</Fact>
        <Photo kind="hackathon" />
        <Photo kind="research" />
        <Fact
          mark={`${pct(MATCHING.capability.semantic)} · ${pct(MATCHING.capability.skills)} · ${pct(MATCHING.capability.experience)}`}
        >
          Fit, in per cent: how close your resume is to the project, the skills it asks for, and the right experience.
        </Fact>
        <Photo kind="startup" />
        <Fact mark={`${pct(MATCHING.trust.rating)} · ${pct(MATCHING.trust.reliability)}`}>
          Track record, in per cent: ratings from past teammates, and projects actually finished.
        </Fact>
        <Fact mark={MATCHING.semanticGate.toFixed(2)}>
          The least similarity a resume needs to a project before it is considered at all.
        </Fact>
        <Photo kind="open_source" />
        <Fact mark="Campus only">You sign in with your campus Microsoft account, so everyone here is from your campus.</Fact>
        <Fact mark="404">What someone outside your projects sees if they go looking for your profile or resume.</Fact>
      </div>
    </section>
  );
}

const QUESTIONS: { q: string; a: string }[] = [
  {
    q: "Who can join?",
    a: "Anyone with an account on your campus's Microsoft sign-in, or an e-mail address on the domains your campus allows.",
  },
  {
    q: "Who can see my resume?",
    a: "You, the people on a project with you, and people you have an invitation with. Anyone else gets a page that doesn't exist.",
  },
  {
    q: "What if it reads my resume wrong?",
    a: "Correct any skill it found in Settings, or upload a new resume. Suggestions use your corrected list from then on.",
  },
  {
    q: "Why was this person suggested?",
    a: "Every suggestion shows the skills they have and the ones they lack for your project, with their fit and track record. You decide who to invite.",
  },
  {
    q: "Does it cost anything?",
    a: "No. Converge is built by students on campus and free to use.",
  },
  {
    q: "Can I leave?",
    a: "Yes. Download everything Converge holds about you, or delete your account. Projects you own pass to a teammate.",
  },
];

/** A band per question; every answer visible. */
function Questions() {
  const ref = useReveal<HTMLElement>();
  return (
    <section ref={ref} className="chapter faq" aria-labelledby="faq-title" data-chapter="charcoal">
      <div className="faq-band faq-band--head" data-chapter="open_source">
        <h2 id="faq-title" data-reveal>
          Questions
        </h2>
      </div>
      {QUESTIONS.map((item, n) => (
        <div key={item.q} className="faq-band grid12" data-chapter={n % 2 ? "surface" : "charcoal"}>
          <h3 data-reveal>{item.q}</h3>
          <p data-reveal style={i(1)}>
            {item.a}
          </p>
        </div>
      ))}
    </section>
  );
}

/** A sentence with a blank: the e-mail field is part of the sentence, the last word is the button. */
function SignUpSentence() {
  const navigate = useNavigate();
  const ref = useReveal<HTMLElement>();
  const [email, setEmail] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    navigate(email.trim() ? `/register?email=${encodeURIComponent(email.trim())}` : "/register");
  };
  return (
    <section ref={ref} className="chapter cta" data-chapter="startup" aria-labelledby="cta-title">
      <h2 id="cta-title" className="visually-hidden">
        Sign up
      </h2>
      <form onSubmit={submit}>
        <p className="cta-sentence" data-reveal>
          <label htmlFor="cta-email">Sign me up as</label>
          <input
            id="cta-email"
            type="email"
            autoComplete="email"
            placeholder="you@campus"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit">go.</button>
        </p>
      </form>
      <p className="cta-note" data-reveal style={i(1)}>
        Takes you to sign-up with this address filled in. Nothing is sent until you create your account.
      </p>
    </section>
  );
}
