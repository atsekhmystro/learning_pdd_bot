import { getQuestions, getQuestionById } from './db';

export interface Question {
    id: number; // Уникальный идентификатор вопроса
    question: string; // Текст вопроса
    options: string[]; // Массив вариантов ответа
    correct_option: number; // Индекс правильного варианта
    image_path?: string; // Путь к картинке (опционально)
}

// Экспорт функций для работы с вопросами
export { getQuestions, getQuestionById };
