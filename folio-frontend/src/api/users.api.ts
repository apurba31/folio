import { axiosInstance } from './axiosInstance'
import { MemberProfile, UpdateProfileRequest } from '../types/auth'

export const getMe = async (): Promise<MemberProfile> => {
  const response = await axiosInstance.get<MemberProfile>('/users/me')
  return response.data
}

export const getMeWithCredential = async (
  credential: string,
): Promise<MemberProfile> => {
  const response = await axiosInstance.get<MemberProfile>('/users/me', {
    headers: { Authorization: `Bearer ${credential}` },
  })
  return response.data
}

export const updateMyProfile = async (
  data: UpdateProfileRequest,
): Promise<MemberProfile> => {
  const response = await axiosInstance.put<MemberProfile>('/users/me', data)
  return response.data
}
