import { apiRequest } from './api-client';

interface ApiResponse<TData> {
  status: string;
  code: number;
  data: TData;
  message: string | null;
}

export type SyncStatus = 'PENDING' | 'REQUESTED' | 'COMPLETED' | 'FAILED';

export interface SubmissionStatus {
  resumeCompleted: boolean;
  essayCompleted: boolean;
  portfolioCompleted: boolean;
  submitted: boolean;
  syncStatus: SyncStatus;
  submittable: boolean;
}

export interface EssayAnswer {
  answerId: number;
  questionId: number;
  sequence: number;
  question: string;
  maxLength: number;
  answer: string;
}

export interface EssayAnswersData {
  answers: EssayAnswer[];
}

export interface PortfolioData {
  portfolioId: number | null;
  downloadUrl: string | null;
  fileName: string | null;
  fileType: string | null;
  fileSize: number | null;
  urlGithub: string | null;
  urlTech: string | null;
  urlEtc: string | null;
}

export interface ApplicantsAllData {
  ApplicantDTO: {
    photoUrl: string | null;
    name: string;
    birthday: string | null;
    phoneNumber: string | null;
    email: string;
    address: string | null;
  } | null;
  EducationDTO?:
    | {
        educationId: number;
        schoolName: string;
        degree: string;
        major: string | null;
        gpa: number | null;
        startDate: string | null;
        endDate: string | null;
        status: string | null;
      }[]
    | null;
  AwardDTO?:
    | {
        awardId: number;
        awardName: string;
        awardDate: string | null;
        issuer: string | null;
      }[]
    | null;
  WorkExperienceDTO?:
    | {
        workExperienceId: number;
        companyName: string;
        position: string | null;
        startDate: string | null;
        endDate: string | null;
        duties: string | null;
        employmentType: string | null;
        isRecognized: boolean;
      }[]
    | null;
  CertificateDTO?:
    | {
        certificateId: number;
        certificateName: string;
        acquisitionDate: string | null;
        issuer: string | null;
      }[]
    | null;
}

export function getSubmissionStatus() {
  return apiRequest<ApiResponse<SubmissionStatus>>('/api/applicants/submission-status');
}

export function postProfileSubmit() {
  return apiRequest<ApiResponse<null>>('/api/applicants/profile/submit', { method: 'POST' });
}

export function getApplicantsAll(signal?: AbortSignal) {
  return apiRequest<ApiResponse<ApplicantsAllData>>('/api/applicants', { signal });
}

export function getEssayAnswers() {
  return apiRequest<ApiResponse<EssayAnswersData>>('/api/essay-answers');
}

export function postEssayAnswers(answers: { questionId: number; answer: string }[]) {
  return apiRequest<ApiResponse<null>>('/api/essay-answers', {
    method: 'POST',
    body: { answers },
  });
}

export function putEssayAnswers(answers: { answerId: number; answer: string }[]) {
  return apiRequest<ApiResponse<null>>('/api/essay-answers', {
    method: 'PUT',
    body: { answers },
  });
}

export function getPortfolio() {
  return apiRequest<ApiResponse<PortfolioData>>('/api/portfolios');
}

export function saveApplicantInfo(formData: FormData) {
  return apiRequest<ApiResponse<null>>('/api/applicants/info', { method: 'PUT', body: formData });
}

export interface EducationDTO {
  degreeType: string;
  schoolName: string;
  major?: string;
  gpa?: number;
  startDate?: string;
  endDate?: string;
  status?: string;
}

export interface EducationUpdateDTO extends EducationDTO {
  educationId?: number;
}

export function postEducations(educations: EducationDTO[]) {
  return apiRequest<ApiResponse<string | null>>('/api/applicants/education', {
    method: 'POST',
    body: { EducationDTO: educations },
  });
}

export function putEducations(educations: EducationUpdateDTO[]) {
  return apiRequest<ApiResponse<string | null>>('/api/applicants/education', {
    method: 'PUT',
    body: { EducationUpdateDTO: educations },
  });
}

export interface WorkExperienceDTO {
  companyName: string;
  startDate?: string;
  endDate?: string;
  employmentType?: string;
  position?: string;
  duties?: string;
  isRecognized: boolean;
}

export interface WorkExperienceUpdateDTO extends WorkExperienceDTO {
  workExperienceId?: number;
}

export function postExperiences(workExperiences: WorkExperienceDTO[]) {
  return apiRequest<ApiResponse<string | null>>('/api/applicants/experience', {
    method: 'POST',
    body: { WorkExperienceDTO: workExperiences },
  });
}

export function putExperiences(workExperiences: WorkExperienceUpdateDTO[]) {
  return apiRequest<ApiResponse<string | null>>('/api/applicants/experience', {
    method: 'PUT',
    body: { WorkExperienceUpdateDTO: workExperiences },
  });
}

export interface CertificateDTO {
  acquisitionDate?: string;
  certificateName: string;
  issuer?: string;
}

export interface CertificateUpdateDTO extends CertificateDTO {
  certificateId?: number;
}

export function postCertificates(certificates: CertificateDTO[]) {
  return apiRequest<ApiResponse<string | null>>('/api/applicants/certificate', {
    method: 'POST',
    body: { CertificateDTO: certificates },
  });
}

export function putCertificates(certificates: CertificateUpdateDTO[]) {
  return apiRequest<ApiResponse<string | null>>('/api/applicants/certificate', {
    method: 'PUT',
    body: { CertificateUpdateDTO: certificates },
  });
}

export interface AwardDTO {
  awardDate?: string;
  awardName: string;
  issuer?: string;
}

export interface AwardUpdateDTO extends AwardDTO {
  awardId?: number;
}

export function postAwards(awards: AwardDTO[]) {
  return apiRequest<ApiResponse<string | null>>('/api/applicants/award', {
    method: 'POST',
    body: { AwardDTO: awards },
  });
}

export function putAwards(awards: AwardUpdateDTO[]) {
  return apiRequest<ApiResponse<string | null>>('/api/applicants/award', {
    method: 'PUT',
    body: { AwardUpdateDTO: awards },
  });
}

export function postPortfolio(formData: FormData) {
  return apiRequest<ApiResponse<string>>('/api/portfolios', { method: 'POST', body: formData });
}

export function patchPortfolio(portfolioId: number, formData: FormData) {
  return apiRequest<ApiResponse<string>>(`/api/portfolios/${portfolioId}`, {
    method: 'PATCH',
    body: formData,
  });
}
