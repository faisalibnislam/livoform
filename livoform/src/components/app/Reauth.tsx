"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { useSignOut } from "@/lib/leaving";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { Button, Field, Input, Modal } from "@/components/ui";

/**
 * "Confirm it's you." Sensitive changes (a new sign-in email, a passkey,
 * two-factor, API keys, apps, deleting a lot at once) are refused by the
 * server unless this session signed in or confirmed in the last ten minutes
 * (convex/model/identity.ts requireRecentAuth). `useReauth()` wraps such a
 * call: when the server asks, this asks the person for their password or
 * authenticator code, then tries the call once more.
 */

type Confirm = <T>(run: () => Promise<T>) => Promise<T>;
const ReauthContext = createContext<Confirm | null>(null);

/** The person closed the window instead of confirming. */
export class NotConfirmed extends Error {}

/** Whether an error is the server asking to confirm it's the person. */
export function needsReauth(e: unknown) {
  return (e as { data?: { code?: string } } | null)?.data?.code === "reauth";
}

export function useReauth(): Confirm {
  // Outside the provider (a preview, a test), calls simply run.
  return useContext(ReauthContext) ?? ((run) => run());
}

export function ReauthProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const waiting = useRef<{ resolve: () => void; reject: (e: unknown) => void } | null>(null);

  const confirm = useCallback<Confirm>(async (run) => {
    try {
      return await run();
    } catch (e) {
      if (!needsReauth(e)) throw e;
      await new Promise<void>((resolve, reject) => {
        waiting.current = { resolve, reject };
        setOpen(true);
      });
      return await run();
    }
  }, []);

  const finish = (ok: boolean) => {
    setOpen(false);
    const w = waiting.current;
    waiting.current = null;
    if (ok) w?.resolve();
    else w?.reject(new NotConfirmed("Not confirmed. Nothing was changed."));
  };

  return (
    <ReauthContext.Provider value={confirm}>
      {children}
      {open && <ReauthDialog onDone={() => finish(true)} onCancel={() => finish(false)} />}
    </ReauthContext.Provider>
  );
}

function ReauthDialog({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const methods = useQuery(api.security.reauthMethods, {});
  const withPassword = useAction(api.security.reauthWithPassword);
  const withCode = useMutation(api.security.reauthWithCode);
  const signOut = useSignOut();
  const router = useRouter();
  const [mode, setMode] = useState<"password" | "code" | null>(null);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const using = mode ?? (methods?.code ? "code" : methods?.password ? "password" : null);

  const submit = async () => {
    if (!using || !value.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = using === "password" ? await withPassword({ password: value }) : await withCode({ code: value.trim() });
      if (res.ok) onDone();
      else setError(res.message ?? "That didn't work. Try again.");
    } catch {
      setError("Livoform couldn't check that. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Confirm it’s you"
      description="This change needs your password or code, so it can’t be made from a session someone else has taken."
      icon={<ShieldCheck size={20} strokeWidth={1.8} aria-hidden />}
      onClose={onCancel}
      width={440}
    >
      {methods && !using ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <p style={{ margin: 0 }}>Your account signs in with Google. Sign out and sign in again, then make the change within ten minutes.</p>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
            <Button onClick={() => void signOut().then(() => router.push("/signin"))}>Sign out</Button>
          </div>
        </div>
      ) : (
        <form
          style={{ display: "flex", flexDirection: "column", gap: 14 }}
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <Field label={using === "code" ? "Code from your authenticator app" : "Your password"} error={error || undefined}>
            <Input
              id="lf-reauth-value"
              type={using === "code" ? "text" : "password"}
              inputMode={using === "code" ? "numeric" : undefined}
              autoComplete={using === "code" ? "one-time-code" : "current-password"}
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </Field>
          {methods?.code && methods.password && (
            <button
              type="button"
              className="lf-linkbtn"
              style={{ alignSelf: "flex-start", background: "none", border: 0, padding: 0, color: "var(--color-text-link, inherit)", cursor: "pointer" }}
              onClick={() => {
                setMode(using === "code" ? "password" : "code");
                setValue("");
                setError("");
              }}
            >
              {using === "code" ? "Use your password instead" : "Use a code instead"}
            </button>
          )}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
            <Button variant="secondary" type="button" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !value.trim() || !using}>
              Confirm
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

/** A mutation or action that asks the person to confirm it's them when the server wants that. */
export function useConfirmed<F extends (...args: never[]) => Promise<unknown>>(fn: F): F {
  const confirm = useReauth();
  const run = useCallback((...args: Parameters<F>) => confirm(() => fn(...args)), [confirm, fn]);
  return run as unknown as F;
}
