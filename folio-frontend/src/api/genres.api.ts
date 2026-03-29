import { axiosInstance } from './axiosInstance'
import type { Genre } from '../types/api'
import { extractPageContent } from './pageContent'

/**
 * Fetch all genres.
 *
 * Backend returns {@link PageDto} (`content` + `page` + …). Always normalise to
 * `Genre[]` so React Query and `.map` never see a non-array.
 */
export async function getGenres(): Promise<Genre[]> {
  const { data } = await axiosInstance.get<unknown>('/genres')
  return extractPageContent<Genre>(data)
}
