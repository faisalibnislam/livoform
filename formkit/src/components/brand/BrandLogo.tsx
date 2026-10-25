/**
 * The apps Formkit sends responses to, each in its own colours, so a person
 * finds the one they use at a glance. Drawn small (16-24px), beside its name.
 */

export type Brand =
  | "sheets"
  | "excel"
  | "slack"
  | "discord"
  | "teams"
  | "webhook"
  | "notion"
  | "airtable"
  | "hubspot"
  | "stripe";

const MARKS: Record<Brand, React.ReactNode> = {
  sheets: (
    <>
      <path d="M6 1.5h8.5L20 7v14a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4.5 21V3A1.5 1.5 0 0 1 6 1.5z" fill="#0F9D58" />
      <path d="M14.5 1.5V7H20z" fill="#87CEAC" />
      <rect x="7.5" y="10.5" width="9" height="8" rx="0.6" fill="#fff" />
      <path d="M7.5 13.2h9M7.5 15.8h9M11.4 10.5v8" stroke="#0F9D58" strokeWidth="0.9" />
    </>
  ),
  excel: (
    <>
      <rect x="2" y="2" width="20" height="20" rx="4.5" fill="#107C41" />
      <path d="M8 7h2.6l1.4 2.7L13.4 7H16l-2.7 5 2.7 5h-2.6L12 14.3 10.6 17H8l2.7-5z" fill="#fff" />
    </>
  ),
  slack: (
    <>
      <rect x="2" y="7" width="9" height="3" rx="1.5" fill="#36C5F0" />
      <rect x="7" y="2" width="3" height="4.5" rx="1.5" fill="#36C5F0" />
      <rect x="14" y="2" width="3" height="9" rx="1.5" fill="#2EB67D" />
      <rect x="17.5" y="7" width="4.5" height="3" rx="1.5" fill="#2EB67D" />
      <rect x="13" y="14" width="9" height="3" rx="1.5" fill="#ECB22E" />
      <rect x="14" y="17.5" width="3" height="4.5" rx="1.5" fill="#ECB22E" />
      <rect x="7" y="13" width="3" height="9" rx="1.5" fill="#E01E5A" />
      <rect x="2" y="14" width="4.5" height="3" rx="1.5" fill="#E01E5A" />
    </>
  ),
  discord: (
    <path
      fill="#5865F2"
      d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.028C.533 9.046-.32 13.58.099 18.058a.082.082 0 0 0 .031.056 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.873-1.295 1.226-1.994a.076.076 0 0 0-.042-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .079.009c.12.099.246.198.373.292a.077.077 0 0 1-.007.128c-.598.349-1.22.645-1.873.891a.077.077 0 0 0-.041.107c.36.698.772 1.363 1.225 1.993a.076.076 0 0 0 .084.029 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.055c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.029zM8.02 15.331c-1.183 0-2.157-1.086-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.332-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.086-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.332-.946 2.418-2.157 2.418z"
    />
  ),
  teams: (
    <>
      <circle cx="19" cy="6.5" r="2.5" fill="#7B83EB" />
      <path d="M15.5 10.5h6a1 1 0 0 1 1 1v5a3.5 3.5 0 0 1-7 0z" fill="#7B83EB" />
      <rect x="1.5" y="5" width="15" height="15" rx="3" fill="#5B5FC7" />
      <path d="M5 8.6h8v2.1h-2.9V17H7.9v-6.3H5z" fill="#fff" />
    </>
  ),
  webhook: (
    <g fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 16.98h-5.99c-1.1 0-1.95.94-2.48 1.9A4 4 0 0 1 2 17c.01-.7.2-1.4.57-2" stroke="#4B4B4B" />
      <path d="m6 17 3.13-5.78c.53-.97.1-2.18-.5-3.1a4 4 0 1 1 6.89-4.06" stroke="#C73A63" />
      <path d="m12 6 3.13 5.73C15.66 12.7 16.9 13 18 13a4 4 0 0 1 0 8" stroke="#4B4B4B" />
    </g>
  ),
  notion: (
    <>
      <rect x="3" y="2.5" width="18" height="19" rx="3.5" fill="#fff" stroke="#191919" strokeWidth="1.6" />
      <path d="M8 7h2l4.2 6.4V7H16v10h-2l-4.2-6.4V17H8z" fill="#191919" />
    </>
  ),
  airtable: (
    <>
      <path d="M11.1 2.6 3 5.9c-.5.2-.5.9 0 1.1l8.2 3.2c.5.2 1.1.2 1.6 0L21 7c.5-.2.5-.9 0-1.1l-8.2-3.3c-.5-.2-1.2-.2-1.7 0z" fill="#FCB400" />
      <path d="M13 12.4v8.4c0 .4.4.7.8.5l8.4-3.3c.3-.1.5-.4.5-.7V8.9c0-.4-.4-.7-.8-.5l-8.4 3.3c-.3.1-.5.4-.5.7z" fill="#18BFFF" />
      <path d="M11.2 12.9 2.6 8.8c-.4-.2-.9.1-.9.5v8.3c0 .3.2.5.4.6l8.6 3.9c.4.2.8-.1.8-.5v-8.1c0-.3-.1-.5-.3-.6z" fill="#F82B60" />
    </>
  ),
  hubspot: (
    <g stroke="#FF7A59" strokeLinecap="round">
      <circle cx="15" cy="14.5" r="3.6" fill="none" strokeWidth="2.6" />
      <path d="M15 10.9V6.2M12.2 16.9 7.4 20.6M11.6 12.6 5.6 8.4" strokeWidth="2.2" />
      <circle cx="15" cy="4.6" r="1.7" fill="#FF7A59" stroke="none" />
      <circle cx="6.6" cy="21.2" r="1.5" fill="#FF7A59" stroke="none" />
      <circle cx="4.3" cy="7.4" r="2" fill="#FF7A59" stroke="none" />
    </g>
  ),
  stripe: (
    <>
      <rect x="1" y="1" width="22" height="22" rx="5" fill="#635BFF" />
      <path
        transform="translate(5.4 5.4) scale(0.55)"
        fill="#fff"
        d="M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305h.003z"
      />
    </>
  ),
};

export function BrandLogo({ brand, size = 20 }: { brand: Brand; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable="false" style={{ display: "block", flex: "0 0 auto" }}>
      {MARKS[brand]}
    </svg>
  );
}
