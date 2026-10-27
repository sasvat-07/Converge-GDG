import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { authApi } from "../../api/endpoints";
import { errorMessage } from "../../api/http";
import { useAuthConfig, useTaxonomy } from "../../api/queries";
import type { AuthResponse } from "../../api/types";
import { nextPathAfterAuth } from "../../auth/redirects";
import { useSession } from "../../auth/session";
import { Field } from "../../components/Field";
import { usePageMeta } from "../../context/pageMeta";
import { describedBy } from "../../lib/a11y";
import { applyServerErrors } from "../../lib/forms";
import { YEARS_LIST } from "../../lib/options";
import { AuthLayout } from "./AuthLayout";
import { MicrosoftButton } from "./MicrosoftButton";


const schema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(100),
  email: z.email("Enter a valid e-mail address").max(320),
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .max(128)
    .refine((v) => new Set(v).size >= 4, "Use a less repetitive password"),
  year: z.string().max(40).optional(),
  department: z.string().trim().max(100).optional(),
  institution: z.string().trim().max(150).optional(),
  availability: z.enum(["LOW", "MEDIUM", "HIGH"]),
  agree: z.literal(true, { error: "Please accept the guidelines and privacy notice" }),
});
type RegisterForm = z.infer<typeof schema>;
const FIELDS = ["name", "email", "password", "year", "department", "institution", "availability"] as const;

export function RegisterPage() {
  usePageMeta("Create your account");
  const { signIn } = useSession();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const config = useAuthConfig();
  const { data: taxonomy } = useTaxonomy();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(schema),
    // The landing page's "Sign me up as …" sentence passes the address along.
    defaultValues: { availability: "MEDIUM", email: searchParams.get("email") ?? "" },
  });

  const done = (response: AuthResponse) => {
    signIn(response);
    navigate(nextPathAfterAuth(response), { replace: true });
  };

  const domains = config.data?.allowedEmailDomains ?? [];
  const passwordEnabled = config.data?.passwordLoginEnabled ?? true;
  const microsoftEnabled = config.data?.microsoft.enabled ?? false;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const response = await authApi.register({
        email: values.email,
        password: values.password,
        name: values.name,
        year: values.year || undefined,
        department: values.department || undefined,
        institution: values.institution || undefined,
        availability: values.availability,
      });
      done(response);
    } catch (error) {
      if (!applyServerErrors(error, setError, FIELDS)) setFormError(errorMessage(error, "Sign-up failed"));
    }
  });

  return (
    <AuthLayout alternative={{ to: "/login", label: "Sign in" }} chapter="hackathon" statement={["Bring your", "resume."]} wide>
      <h1>Join Converge</h1>
      <p className="subtitle">Create your account. Next, upload your resume and we'll read your skills from it.</p>

      {formError && (
        <div className="form-alert" role="alert">
          {formError}
        </div>
      )}

      {microsoftEnabled && config.data && (
        <>
          <MicrosoftButton
            config={config.data}
            label="Continue with your campus Microsoft account"
            onSuccess={done}
            onError={setFormError}
          />
          {passwordEnabled && <div className="auth-divider">or sign up with e-mail</div>}
        </>
      )}

      {passwordEnabled ? (
        <form className="auth-form" onSubmit={onSubmit} noValidate>
          <div className="form-row">
            <Field id="reg-name" label="Full name" required error={errors.name?.message}>
              <input
                id="reg-name"
                className="form-input"
                autoComplete="name"
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={describedBy("reg-name", undefined, errors.name)}
                {...register("name")}
              />
            </Field>
            <Field
              id="reg-email"
              label="E-mail"
              required
              hint={domains.length ? `Use your ${domains.join(" or ")} address` : undefined}
              error={errors.email?.message}
            >
              <input
                id="reg-email"
                className="form-input"
                type="email"
                autoComplete="email"
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={describedBy("reg-email", domains.length, errors.email)}
                {...register("email")}
              />
            </Field>
          </div>
          <Field id="reg-password" label="Password" required hint="At least 8 characters" error={errors.password?.message}>
            <input
              id="reg-password"
              className="form-input"
              type="password"
              autoComplete="new-password"
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={describedBy("reg-password", true, errors.password)}
              {...register("password")}
            />
          </Field>
          <div className="form-row">
            <Field id="reg-year" label="Year">
              <select id="reg-year" className="form-select" {...register("year")}>
                <option value="">Select year</option>
                {YEARS_LIST.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="reg-dept" label="Department">
              <input id="reg-dept" className="form-input" autoComplete="organization-title" {...register("department")} />
            </Field>
          </div>
          <div className="form-row">
            <Field id="reg-institution" label="Institution">
              <input id="reg-institution" className="form-input" autoComplete="organization" {...register("institution")} />
            </Field>
            <Field id="reg-availability" label="Availability">
              <select id="reg-availability" className="form-select" {...register("availability")}>
                {(taxonomy?.availability ?? [
                  { value: "LOW", label: "Low" },
                  { value: "MEDIUM", label: "Medium" },
                  { value: "HIGH", label: "High" },
                ]).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="form-group">
            <label className="checkbox">
              <input
                type="checkbox"
                aria-invalid={errors.agree ? true : undefined}
                aria-describedby={errors.agree ? "reg-agree-error" : undefined}
                {...register("agree")}
              />
              <span>
                I agree to the <Link to="/guidelines">community guidelines</Link> and have read the{" "}
                <Link to="/privacy">privacy notice</Link>, including that my resume is processed by Google Gemini to
                extract skills.
              </span>
            </label>
            {errors.agree && (
              <span id="reg-agree-error" className="form-error">
                {errors.agree.message}
              </span>
            )}
          </div>
          <button className="btn btn-primary" type="submit" disabled={isSubmitting}>
            {isSubmitting && <span className="spinner spinner-inline" aria-hidden="true" />}
            <span>{isSubmitting ? "Creating account…" : "Create account"}</span>
            {!isSubmitting && <UserPlus size={18} aria-hidden="true" />}
          </button>
          <p className="form-hint">You'll upload your resume on the next step.</p>
        </form>
      ) : (
        !microsoftEnabled && <p>Sign-up is currently closed.</p>
      )}

      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
