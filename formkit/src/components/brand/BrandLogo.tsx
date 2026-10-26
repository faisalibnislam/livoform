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
  | "zapier";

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
  zapier: (
    <g stroke="#FF4F00" strokeWidth="3.4" strokeLinecap="round">
      <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" />
    </g>
  ),
};

export function BrandLogo({ brand, size = 20 }: { brand: Brand; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable="false" style={{ display: "block", flex: "0 0 auto" }}>
      {MARKS[brand]}
    </svg>
  );
}

/** Stripe's full wordmark, in its own purple, where a payment goes through Stripe. */
export function StripeWordmark({ height = 24 }: { height?: number }) {
  return (
    <svg
      height={height}
      width={(height * 360.02) / 149.84}
      viewBox="54 36 360.02 149.84"
      role="img"
      aria-label="Stripe"
      fill="#635BFF"
      fillRule="evenodd"
      style={{ display: "block", flex: "0 0 auto" }}
    >
      <path d="M414,113.4c0-25.6-12.4-45.8-36.1-45.8c-23.8,0-38.2,20.2-38.2,45.6c0,30.1,17,45.3,41.4,45.3c11.9,0,20.9-2.7,27.7-6.5v-20c-6.8,3.4-14.6,5.5-24.5,5.5c-9.7,0-18.3-3.4-19.4-15.2h48.9C413.8,121,414,115.8,414,113.4zM364.6,103.9c0-11.3,6.9-16,13.2-16c6.1,0,12.6,4.7,12.6,16H364.6z" />
      <path d="M301.1,67.6c-9.8,0-16.1,4.6-19.6,7.8l-1.3-6.2h-22v116.6l25-5.3l0.1-28.3c3.6,2.6,8.9,6.3,17.7,6.3c17.9,0,34.2-14.4,34.2-46.1C335.1,83.4,318.6,67.6,301.1,67.6zM295.1,136.5c-5.9,0-9.4-2.1-11.8-4.7l-0.1-37.1c2.6-2.9,6.2-4.9,11.9-4.9c9.1,0,15.4,10.2,15.4,23.3C310.5,126.5,304.3,136.5,295.1,136.5z" />
      <path d="M196.9,76.7l-1.6-7.4h-21.6v87.5h25V97.5c5.9-7.7,15.9-6.3,19-5.2v-23C214.5,68.1,202.8,65.9,196.9,76.7z" />
      <path d="M146.9,47.6l-24.4,5.2l-0.1,80.1c0,14.8,11.1,25.7,25.9,25.7c8.2,0,14.2-1.5,17.5-3.3V135c-3.2,1.3-19,5.9-19-8.9V90.6h19V69.3h-19L146.9,47.6z" />
      <path d="M79.3,94.7c0-3.9,3.2-5.4,8.5-5.4c7.6,0,17.2,2.3,24.8,6.4V72.2c-8.3-3.3-16.5-4.6-24.8-4.6C67.5,67.6,54,78.2,54,95.9c0,27.6,38,23.2,38,35.1c0,4.6-4,6.1-9.6,6.1c-8.3,0-18.9-3.4-27.3-8v23.8c9.3,4,18.7,5.7,27.3,5.7c20.8,0,35.1-10.3,35.1-28.2C117.4,100.6,79.3,105.9,79.3,94.7z" />
      <polygon points="223.8,61.7 248.9,56.3 248.9,36 223.8,41.3" />
      <rect x="223.8" y="69.3" width="25.1" height="87.5" />
    </svg>
  );
}
