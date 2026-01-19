
import { Trade, QuizQuestion, Country } from '../types';

// Deprecated: Logic moved to geminiService.ts for dynamic generation.
// This file is kept empty to avoid breaking imports but content is removed to ensure no fallback to mock data.

export const getQuizQuestions = (trade: Trade, country: Country): QuizQuestion[] => {
  return [];
};
