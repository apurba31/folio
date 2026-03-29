/**
 * True when `value` looks like a real Google OAuth Web Client ID.
 * Used before mounting `GoogleOAuthProvider` so we never pass an empty or
 * template client id (which triggers Google's `missing_required_parameter` error).
 */
export function isConfiguredGoogleClientId(value: string | undefined): boolean {
  const v = (value ?? '').trim()
  if (v.length === 0) {
    return false
  }
  if (v.includes('your-client-id')) {
    return false
  }
  if (!v.endsWith('.apps.googleusercontent.com')) {
    return false
  }
  return true
}
