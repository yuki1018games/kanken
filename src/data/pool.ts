import { ADDITIONAL_QUESTIONS } from './additionalQuestions';
import { CATEGORIES, JUKUGO_TYPES, QUESTION_POOL as BASE_QUESTION_POOL } from './questions';
import type { Question } from '../types';

export { CATEGORIES, JUKUGO_TYPES, BASE_QUESTION_POOL, ADDITIONAL_QUESTIONS };

export const QUESTION_POOL: Question[] = [...BASE_QUESTION_POOL, ...ADDITIONAL_QUESTIONS];
