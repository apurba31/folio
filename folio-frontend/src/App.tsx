import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { setAxiosNavigator } from './api/axiosInstance'
import { AppRoutes } from './routes/AppRoutes'

const AxiosNavigationBridge = (): null => {
  const navigate = useNavigate()

  useEffect(() => {
    setAxiosNavigator((path: string) => navigate(path))
  }, [navigate])

  return null
}

const App = (): JSX.Element => {
  return (
    <>
      <AxiosNavigationBridge />
      <AppRoutes />
    </>
  )
}

export default App
