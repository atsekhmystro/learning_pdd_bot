import { getQuestions, getQuestionById } from './db';

interface Question {
    id: number;
    question: string;
    category_id?: number;
    difficulty?: number;
    image_path?: string;
    correct_option: number;
    options: string[]; // Здесь объявляем тип массива
}

// Экспорт функций для работы с вопросами
export { getQuestions, getQuestionById };
