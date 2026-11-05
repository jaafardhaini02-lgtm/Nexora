import { supabase } from './supabase'
import { getPublicJob } from './jobs'
import { createApplicationsService } from './applicationService'

export { COMPANY_REVIEW_STATUSES, isAuthRequiredError } from './applicationService'

const service = createApplicationsService(supabase, getPublicJob)
export const getMyApplications = (...args) => service.getMyApplications(...args)
export const getMyApplicationForJob = (...args) => service.getMyApplicationForJob(...args)
export const submitApplication = (...args) => service.submitApplication(...args)
export const withdrawApplication = (...args) => service.withdrawApplication(...args)
export const getCompanyApplications = (...args) => service.getCompanyApplications(...args)
export const updateCompanyApplicationStatus = (...args) => service.updateCompanyApplicationStatus(...args)
