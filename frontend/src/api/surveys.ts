import apiFetch from './client'
import type { Survey, SurveyCreate } from '../types'

export async function getSurvey(id: string): Promise<Survey> {
  return apiFetch<Survey>(`/api/v1/surveys/${id}`)
}

export async function createSurvey(data: SurveyCreate): Promise<Survey> {
  return apiFetch<Survey>('/api/v1/surveys', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}
