import type { PaginationQuery } from '@shared/api/pagination.types';

export enum TranslationStatus {
  Queued = 'queued',
  Translating = 'translating',
  Completed = 'completed',
  Failed = 'failed'
}

export interface Translation {
  id: string;
  sourceLanguage: string;
  targetLanguage: string;
  sourceText: string;
  translatedText?: string;
  status: TranslationStatus;
  confidenceScore?: number;
  createdAt: string;
  completedAt?: string;
  updatedAt: string;
}

export interface TranslateRequest {
  sourceLanguage: string;
  targetLanguage: string;
  sourceText: string;
  glossaryTerms?: Array<{
    source: string;
    target: string;
  }>;
}

export interface TranslationListQuery extends PaginationQuery {
  sourceLanguage?: string;
  targetLanguage?: string;
  status?: TranslationStatus;
}