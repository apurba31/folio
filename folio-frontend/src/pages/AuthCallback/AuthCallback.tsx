import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageSkeleton } from '../../components/PageSkeleton'

export const AuthCallback = (): JSX.Element => {
  const navigate = useNavigate()

  useEffect(() => {
    navigate('/dashboard', { replace: true })
  }, [navigate])

  return <PageSkeleton />
}
