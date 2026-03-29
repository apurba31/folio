import axios, { AxiosError } from 'axios'
import toast from 'react-hot-toast'
import { useAuthStore } from '../store/authStore'

type Navigator = (path: string) => void

let navigateTo: Navigator | null = null

export const setAxiosNavigator = (navigate: Navigator): void => {
  navigateTo = navigate
}

export const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
})

axiosInstance.interceptors.request.use((config) => {
  const credential = useAuthStore.getState().credential
  if (credential) {
    config.headers.Authorization = `Bearer ${credential}`
  }
  return config
})

axiosInstance.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status
    if (status === 401) {
      useAuthStore.getState().clearSession()
      navigateTo?.('/login')
      toast.error('Session expired')
    } else if (status === 403) {
      navigateTo?.('/unauthorized')
      toast.error('Permission denied')
    } else if (status !== undefined && status >= 500 && status < 600) {
      toast.error('Server error - please try again')
    }
    return Promise.reject(error)
  },
)
