import {Pool} from 'pg';
import * as dotenv from 'dotenv';
import {Question} from "./questions";

dotenv.config(); // Загрузка файла .env

console.log('Файл db.ts загружен');

console.log('DATABASE_PASSWORD:', process.env.DATABASE_PASSWORD);

console.log({
    host: 'localhost',
    port: 5432,
    user: 'bot_user',
    password: 'nimda',
    database: 'pdd_bot',
});

export const pool = new Pool({
    host: 'localhost',
    port: 5432,
    user: 'bot_user',
    password: 'nimda',
    database: 'pdd_bot',
});

// Получение всех вопросов
export async function getQuestions(): Promise<Question[]> {
    const query = 'SELECT * FROM questions;';
    const result = await pool.query(query);
    return result.rows as Question[]; // Гарантируем массив вопросов
}

// Получение вопроса по id
export async function getQuestionById(id: number): Promise<Question | null> {
    const query = `
        SELECT * FROM questions WHERE id = $1;
    `;

    console.log(`Ищем вопрос с ID: ${id}`);

    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
        console.log(`Вопрос с ID=${id} не найден.`);
        return null;
    }

    console.log('Вопрос из базы данных:', result.rows[0]);

    return result.rows[0]; // В результате должно быть image_path, если оно есть
}

// Обновление статистики пользователя
export async function updateUserStats(userId: number, isCorrect: boolean): Promise<void> {
    const query = `
        INSERT INTO user_stats (user_id, correct_answers, incorrect_answers)
        VALUES ($1, $2, $3) ON CONFLICT (user_id)
        DO
        UPDATE SET
            correct_answers = user_stats.correct_answers + $2,
            incorrect_answers = user_stats.incorrect_answers + $3;
    `;
    await pool.query(query, [userId, isCorrect ? 1 : 0, isCorrect ? 0 : 1]);
}

// Получение статистики пользователя
// Экспорт функции getUserStats
export async function getUserStats(userId: number): Promise<any> {
    const query = `
        SELECT *
        FROM user_stats
        WHERE user_id = $1;
    `;
    const result = await pool.query(query, [userId]);
    return result.rows[0];
}
