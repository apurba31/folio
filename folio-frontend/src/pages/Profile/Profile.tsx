import { format } from 'date-fns'
import { PageView } from '../../components/PageView'
import { useAuth } from '../../hooks/useAuth'
import { getDisplayRole } from '../../utils/auth.utils'

export const Profile = (): JSX.Element => {
  const { profile } = useAuth()
  const roleLabel = profile ? getDisplayRole(profile.role) : 'Guest'
  const joined = profile?.joinDate ? format(new Date(profile.joinDate), 'PPP') : 'N/A'

  return (
    <PageView
      title="My Profile"
      description={`Signed in as ${roleLabel}. Joined on ${joined}.`}
    />
  )
}
