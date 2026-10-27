import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { usePageMeta } from "../../context/pageMeta";
import { KIND_LABEL, KINDS, MATCHING } from "../../lib/matching";
import { useReveal, type Chapter } from "./chapters";
import { PhotoStrip } from "./PhotoStrip";

/** A reading page: a colour field with the title, then the text on charcoal in a 66ch measure. */
function ReadPage({ chapter, title, lead, children }: { chapter: Chapter; title: string; lead?: ReactNode; children: ReactNode }) {
  const ref = useReveal<HTMLElement>();
  return (
    <article ref={ref}>
      <header className="chapter read-head" data-chapter={chapter}>
        <h1 data-reveal>{title}</h1>
        {lead && (
          <p data-reveal style={{ "--i": 1 } as CSSProperties}>
            {lead}
          </p>
        )}
      </header>
      <div className="chapter read-strip" data-chapter="charcoal">
        <PhotoStrip label="Hackathons, research, startups and open source: the kinds of project on Converge" />
      </div>
      <div className="chapter read-body" data-chapter="charcoal">
        <div className="prose">{children}</div>
      </div>
    </article>
  );
}

const pct = (n: number) => Math.round(n * 100);

export function HelpPage() {
  usePageMeta("Help");
  return (
    <ReadPage
      chapter="research"
      title="How Converge works"
      lead="From your resume to a team, and what the matcher weighs on the way."
    >
      <h2>Getting started</h2>
      <ol>
        <li>Sign in with your campus Microsoft account (or e-mail and password, if your campus allows it).</li>
        <li>Upload your resume as a PDF. We read it in the background, usually in under a minute.</li>
        <li>Check the skills we found under <em>Settings → Resume &amp; skills</em> and fix anything that's wrong.</li>
        <li>Browse <em>Explore</em> for projects, or create your own.</li>
      </ol>

      <h2>How are teammates suggested?</h2>
      <p>
        When you own an active project, <em>Find teammates</em> ranks members in two layers. The first looks at fit:
        how close their resume is to your project description, how many of your required skills they list, and
        whether their experience suits the kind of project. The second looks at track record: projects they have
        completed on Converge and how available they say they are. People already on your team, people you've invited
        and administrators are never suggested.
      </p>
      <p>
        How much fit counts against track record depends on the kind of project. Every project type you can choose
        belongs to one of four kinds:
      </p>
      <ul className="weights">
        {KINDS.map((k) => (
          <li key={k} data-chapter={k}>
            <b>{pct(MATCHING.alpha[k])}%</b>
            fit for {KIND_LABEL[k].toLowerCase()}, {100 - pct(MATCHING.alpha[k])}% track record
          </li>
        ))}
      </ul>
      <p>
        Fit itself is {pct(MATCHING.capability.semantic)}% how close a resume is to the project description,{" "}
        {pct(MATCHING.capability.skills)}% the required skills they list, and {pct(MATCHING.capability.experience)}%
        experience suited to the kind. Track record is {pct(MATCHING.trust.rating)}% ratings from past teammates and{" "}
        {pct(MATCHING.trust.reliability)}% finished projects.
      </p>
      <p>Suggestions are a starting point. Look at the profile, check the skills listed, then decide.</p>

      <h2>Why can't I see someone's profile or resume?</h2>
      <p>
        Members choose who can see their profile. Resumes are only visible to people working with you: teammates
        and people you have an invitation with.
      </p>

      <h2>My resume says "We couldn't read your resume"</h2>
      <p>
        Scanned or image-only PDFs have no text we can read. Export your resume from your editor as a PDF (not a
        scan), or add your skills by hand under <em>Settings → Resume &amp; skills</em>.
      </p>

      <h2>Keyboard shortcuts</h2>
      <p>
        Press <kbd>Ctrl</kbd> + <kbd>K</kbd> (<kbd>⌘</kbd> + <kbd>K</kbd> on Mac) to jump anywhere, and <kbd>?</kbd> to
        list all shortcuts.
      </p>

      <h2>Something's wrong</h2>
      <p>
        Use <em>Send feedback</em> in the account menu. It opens a GitHub issue you can review before submitting.
        Please don't include anyone's personal data.
      </p>
    </ReadPage>
  );
}

export function GuidelinesPage() {
  usePageMeta("Community guidelines");
  return (
    <ReadPage chapter="open_source" title="Community guidelines" lead="Converge works when people can trust each other.">
      <p>By using Converge you agree to:</p>
      <ul>
        <li>
          <strong>Be honest.</strong> List skills you actually have, and describe projects as they really are.
        </li>
        <li>
          <strong>Respect people's time.</strong> Answer invitations, and if you join a team, show up or say you
          can't.
        </li>
        <li>
          <strong>Keep it professional.</strong> No harassment, discrimination, spam or recruiting for anything
          unrelated to student projects.
        </li>
        <li>
          <strong>Protect others' data.</strong> Resumes and contact details you see here are for forming teams, not
          for sharing elsewhere.
        </li>
        <li>
          <strong>Follow your institution's rules</strong>, including academic-integrity policies for coursework.
        </li>
      </ul>
      <p>
        Accounts that break these guidelines can be suspended. To report a problem, contact your campus administrators
        or use <em>Send feedback</em>.
      </p>
    </ReadPage>
  );
}

export function PrivacyPage() {
  usePageMeta("Privacy notice");
  return (
    <ReadPage chapter="startup" title="Privacy notice" lead="What Converge keeps about you, who sees it, and how to take it back. Last updated October 2026.">
      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Account:</strong> your e-mail address and, if you use one, a securely hashed password. With
          Microsoft sign-in we receive your name and e-mail from Microsoft.
        </li>
        <li>
          <strong>Profile:</strong> what you enter (name, year, department, availability, links, bio).
        </li>
        <li>
          <strong>Resume:</strong> the PDF you upload and the structured data we extract from it (skills, projects,
          interests, achievements).
        </li>
        <li>
          <strong>Activity on Converge:</strong> projects you create or join, invitations and their answers.
        </li>
        <li>
          <strong>Optional usage analytics</strong> (page views and performance), only if you allow them.
        </li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>To run your account and show your profile to the people you choose.</li>
        <li>To suggest teammates for projects. Your resume text is sent to Google's Gemini service to extract skills, and a numerical summary of your profile is used for matching.</li>
        <li>To keep the service secure (sign-in protection, audit logs of administrator actions).</li>
      </ul>
      <p>We do not sell your data or use it for advertising.</p>

      <h2>Who can see what</h2>
      <ul>
        <li>Your profile: everyone on Converge, or only people you work with (Settings → Privacy).</li>
        <li>Your resume PDF: only you, your teammates, people you have a pending invitation with, and administrators.</li>
        <li>Your e-mail: only teammates, and only if you allow it.</li>
      </ul>

      <h2>Your rights</h2>
      <ul>
        <li>
          <strong>Access and portability:</strong> download everything we hold about you from{" "}
          <Link to="/settings/data">Settings → Data &amp; account</Link>.
        </li>
        <li>
          <strong>Correction:</strong> edit your profile and skills at any time.
        </li>
        <li>
          <strong>Erasure:</strong> delete your account from the same page. Your profile, resume, settings and
          invitations are deleted, and the matching service is told to forget you. Projects you own that still have
          other members are handed to the longest-standing member.
        </li>
        <li>
          <strong>Consent:</strong> withdraw analytics consent at any time.
        </li>
      </ul>

      <h2>Retention</h2>
      <p>
        We keep your data while your account exists. When you delete your account it is removed from the live
        database straight away; any server backups that still contain it expire on their normal schedule.
      </p>

      <h2>Contact</h2>
      <p>Questions or requests: contact your campus Converge administrators.</p>
    </ReadPage>
  );
}

/** Inside the app: one red field, one line, and the way back. */
export function NotFoundPage() {
  usePageMeta("Page not found");
  return (
    <section className="poster chapter lost" data-chapter="hackathon" style={{ "--header-h": "0px" } as CSSProperties}>
      <h1>This page doesn't exist.</h1>
      <p>The link may be broken, or the page may have been removed.</p>
      <Link to="/" className="poster-btn">
        Go home
      </Link>
    </section>
  );
}
