/**
 * Shown when {@code VITE_GOOGLE_CLIENT_ID} is missing or still set to the
 * template placeholder. Mounting {@code GoogleOAuthProvider} without a real
 * client ID causes Google's script to throw {@code missing_required_parameter}
 * during passive effects — this screen avoids that crash and tells developers
 * exactly what to fix.
 */
export const MissingGoogleClientConfig = (): JSX.Element => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-6 text-center text-slate-100">
      <div className="max-w-lg rounded-2xl border border-slate-700 bg-slate-900/80 p-8 shadow-xl backdrop-blur">
        <h1 className="text-xl font-semibold tracking-tight text-white">
          Google sign-in is not configured
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          The app needs a Web Client ID from Google Cloud Console. Without{' '}
          <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-indigo-300">
            VITE_GOOGLE_CLIENT_ID
          </code>
          , the OAuth library cannot start and the app would crash on load.
        </p>
        <ol className="mt-6 space-y-3 text-left text-sm text-slate-300">
          <li>
            <span className="font-medium text-white">1.</span> In{' '}
            <code className="rounded bg-slate-800 px-1 font-mono text-xs">folio-frontend/</code>, copy the
            example env file:
            <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-3 text-left text-xs text-slate-400">
              cp .env.example .env
            </pre>
          </li>
          <li>
            <span className="font-medium text-white">2.</span> Open{' '}
            <code className="rounded bg-slate-800 px-1 font-mono text-xs">.env</code> and set{' '}
            <code className="rounded bg-slate-800 px-1 font-mono text-xs">VITE_GOOGLE_CLIENT_ID</code> to
            your OAuth 2.0 Web Client ID (ends with{' '}
            <code className="font-mono text-indigo-300">.apps.googleusercontent.com</code>).
          </li>
          <li>
            <span className="font-medium text-white">3.</span> Restart{' '}
            <code className="rounded bg-slate-800 px-1 font-mono text-xs">npm run dev</code> — Vite only
            reads env files at startup.
          </li>
        </ol>
        <p className="mt-6 text-xs text-slate-500">
          Create credentials:{' '}
          <a
            href="https://console.cloud.google.com/apis/credentials"
            className="text-indigo-400 underline hover:text-indigo-300"
            target="_blank"
            rel="noreferrer"
          >
            Google Cloud Console → APIs &amp; Services → Credentials
          </a>
          . Add <code className="font-mono">http://localhost:5173</code> under Authorized JavaScript origins.
        </p>
      </div>
    </div>
  )
}
