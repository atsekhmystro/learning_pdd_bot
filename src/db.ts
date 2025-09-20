import {Pool} from 'pg';
import * as dotenv from 'dotenv';

dotenv.config(); // Загрузка файла .env

console.log('Файл db.ts загружен');

console.log('DATABASE_PASSWORD:', process.env.DATABASE_PASSWORD);

export const pool = new Pool({
    host: 'localhost',
    port: 5432,
    user: 'bot_user',
    password: 'nimda',
    database: 'pdd_bot',
});

/// Основные методы для работы с базой данных
// ------------------------------------------

/**
 * Метод получения всех вопросов.
 */
export async function getQuestions(): Promise<{
    id: number;
    category_id: number;
    question: string;
    difficulty: number;
    image_path: string | null;
    correct_option: number;
}[]> {
    const query = `
        SELECT id, category_id, question, difficulty, image_path, correct_option
        FROM questions;
    `;

    const result = await pool.query(query);
    return result.rows; // Возвращаем массив вопросов
}

/**
 * Метод получения вопроса по ID.
 */
export async function getQuestionById(id: number): Promise<{
    id: number;
    question: string;
    category_id: number;
    difficulty: number;
    image_path?: string | null;
    correct_option: number;
    options: string[];
} | null> {
    const queryQuestion = `
        SELECT id, category_id, question, difficulty, image_path, correct_option
        FROM questions
        WHERE id = $1;
    `;

    const queryOptions = `
        SELECT text
        FROM options
        WHERE question_id = $1;
    `;

    const questionResult = await pool.query(queryQuestion, [id]);

    if (questionResult.rows.length === 0) {
        return null; // Если вопрос не найден
    }

    const optionsResult = await pool.query(queryOptions, [id]);

    const question = questionResult.rows[0];

    return {
        id: question.id,
        question: question.question,
        category_id: question.category_id,
        difficulty: question.difficulty,
        image_path: question.image_path || null,
        correct_option: question.correct_option,
        options: optionsResult.rows.map((row) => row.text), // Подгрузка вариантов ответа
    };
}

/**
 * Метод получения вариантов ответов для конкретного вопроса.
 */
export async function getOptionsForQuestion(questionId: number): Promise<string[]> {
    const query = `
        SELECT text
        FROM options
        WHERE question_id = $1;
    `;

    const result = await pool.query(query, [questionId]);
    return result.rows.map((row) => row.text); // Преобразование результатов в массив строк
}

/**
 * Универсальный метод для фильтрации вопросов.
 */
export async function getFilteredQuestions(
    filter: {
        categoryId?: number;
        difficulty?: number;
        isRandom?: boolean;
        limit?: number;
    } = {}
): Promise<{
    id: number;
    category_id: number;
    question: string;
    difficulty: number;
    image_path: string | null;
    correct_option: number;
    options: string[];
}[]> {
    let query = `
        SELECT id, category_id, question, difficulty, image_path, correct_option
        FROM questions
    `;

    const conditions: string[] = [];
    const values: any[] = [];

    // Фильтр по категории
    if (filter.categoryId) {
        conditions.push(`category_id = $${values.length + 1}`);
        values.push(filter.categoryId);
    }

    // Фильтр по сложности
    if (filter.difficulty) {
        conditions.push(`difficulty = $${values.length + 1}`);
        values.push(filter.difficulty);
    }

    // Условия для WHERE
    if (conditions.length > 0) {
        query += ` WHERE ` + conditions.join(` AND `);
    }

    // Случайный порядок
    if (filter.isRandom) {
        query += ` ORDER BY RANDOM()`;
    }

    // Ограничение количества вопросов
    if (filter.limit) {
        query += ` LIMIT $${values.length + 1}`;
        values.push(filter.limit);
    }

    const questionResult = await pool.query(query, values);

    const questions = questionResult.rows;

    // Подгружаем варианты ответа для каждого вопроса
    for (const question of questions) {
        const optionsResult = await pool.query(`
            SELECT text
            FROM options
            WHERE question_id = $1
        `, [question.id]);

        question.options = optionsResult.rows.map((row) => row.text); // Варианты ответа
    }

    return questions;
}

/**
 * Метод получения категорий вопросов.
 */
export async function getCategories(): Promise<{
    id: number;
    name: string;
}[]> {
    const query = `
        SELECT id, name
        FROM categories;
    `;

    const result = await pool.query(query);
    return result.rows; // Возвращаем массив категорий
}

/**
 * Добавить новый вопрос в базу данных.
 */
export async function addQuestion(
    categoryId: number,
    question: string,
    difficulty: number,
    correctOption: number,
    imagePath: string | null = null
): Promise<void> {
    const query = `
        INSERT INTO questions (category_id, question, difficulty, correct_option, image_path)
        VALUES ($1, $2, $3, $4, $5);
    `;

    const values = [categoryId, question, difficulty, correctOption, imagePath];
    await pool.query(query, values);
}

/**
 * Добавить новый вариант ответа в базу данных.
 */
export async function addOption(questionId: number, optionText: string): Promise<void> {
    const query = `
        INSERT INTO options (question_id, text)
        VALUES ($1, $2);
    `;

    const values = [questionId, optionText];
    await pool.query(query, values);
}
