import { useState } from "react";
import { authApi } from "../../api/endpoints";
import { errorMessage } from "../../api/http";
import type { AuthConfig, AuthResponse } from "../../api/types";
import { signInWithMicrosoft } from "../../auth/microsoft";

function MicrosoftLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 21 21" aria-hidden="true">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

interface MicrosoftButtonProps {
  config: AuthConfig;
  label: string;
  onSuccess: (response: AuthResponse) => void;
  onError: (message: string) => void;
}

export function MicrosoftButton({ config, label, onSuccess, onError }: MicrosoftButtonProps) {
  const [busy, setBusy] = useState(false);
  const click = async () => {
    setBusy(true);
    try {
      const idToken = await signInWithMicrosoft(config.microsoft);
      onSuccess(await authApi.microsoft(idToken));
    } catch (error) {
      onError(errorMessage(error, "Microsoft sign-in failed"));
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" className="btn btn-secondary btn-block btn-microsoft" onClick={click} disabled={busy}>
      {busy ? <span className="spinner spinner-inline" aria-hidden="true" /> : <MicrosoftLogo />}
      <span>{busy ? "Waiting for Microsoft…" : label}</span>
    </button>
  );
}
