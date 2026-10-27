import { zodResolver } from "@hookform/resolvers/zod";
import { Lock, LogIn, Mail } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { authApi } from "../../api/endpoints";
import { errorMessage } from "../../api/http";
import { useAuthConfig } from "../../api/queries";
import type { AuthResponse } from "../../api/types";
import { nextPathAfterAuth } from "../../auth/redirects";
import { useSession } from "../../auth/session";
import { usePageMeta } from "../../context/pageMeta";
import { describedBy } from "../../lib/a11y";
import { AuthLayout } from "./AuthLayout";
import { MicrosoftButton } from "./MicrosoftButton";

const schema = z.object({
  email: z.email("Enter a valid e-mail address"),
  password: z.string().min(1, "Enter your password"),
});
type LoginForm = z.infer<typeof schema>;

export function LoginPage() {
  usePageMeta("Sign in");
  const { signIn } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  const config = useAuthConfig();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(schema) });

  const done = (response: AuthResponse) => {
    signIn(response);
    navigate(nextPathAfterAuth(response, from), { replace: true });
  };

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      done(await authApi.login(values.email, values.password));
    } catch (error) {
      setFormError(errorMessage(error, "Sign-in failed"));
    }
  });

  const passwordEnabled = config.data?.passwordLoginEnabled ?? true;
  const microsoftEnabled = config.data?.microsoft.enabled ?? false;

  return (
    <AuthLayout alternative={{ to: "/register", label: "Create an account" }} chapter="research" statement={["Your team", "is waiting."]}>
      <h1>Sign in</h1>
      <p className="subtitle">Welcome back to Converge.</p>

      {formError && (
        <div className="form-alert" role="alert">
          {formError}
        </div>
      )}

      {microsoftEnabled && config.data && (
        <>
          <MicrosoftButton
            config={config.data}
            label="Sign in with your campus Microsoft account"
            onSuccess={done}
            onError={setFormError}
          />
          {passwordEnabled && <div className="auth-divider">or</div>}
        </>
      )}

      {passwordEnabled && (
        <form className="auth-form" onSubmit={onSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">
              E-mail
            </label>
            <div className="input-icon-wrapper">
              <input
                id="login-email"
                className="form-input"
                type="email"
                autoComplete="email"
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={describedBy("login-email", undefined, errors.email)}
                {...register("email")}
              />
              <div className="input-icon">
                <Mail size={19} aria-hidden="true" />
              </div>
            </div>
            {errors.email && (
              <span id="login-email-error" className="form-error">
                {errors.email.message}
              </span>
            )}
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="login-password">
              Password
            </label>
            <div className="input-icon-wrapper">
              <input
                id="login-password"
                className="form-input"
                type="password"
                autoComplete="current-password"
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={describedBy("login-password", undefined, errors.password)}
                {...register("password")}
              />
              <div className="input-icon">
                <Lock size={19} aria-hidden="true" />
              </div>
            </div>
            {errors.password && (
              <span id="login-password-error" className="form-error">
                {errors.password.message}
              </span>
            )}
          </div>
          <button className="btn btn-primary" type="submit" disabled={isSubmitting}>
            {isSubmitting && <span className="spinner spinner-inline" aria-hidden="true" />}
            <span>{isSubmitting ? "Signing in…" : "Sign in"}</span>
            {!isSubmitting && <LogIn size={19} aria-hidden="true" />}
          </button>
        </form>
      )}

      <p className="auth-switch">
        New to Converge? <Link to="/register">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
