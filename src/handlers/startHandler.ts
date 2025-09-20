import { Context } from 'telegraf';
import { menu } from "./menu";
// import { getUserStats } from "../db";

import * as db from '../db';

/**
 * Обработчик команды /start
 */
export const startHandler = async (ctx: Context, userSessions: Record<string, Set<number>>): Promise<void> => {
    const userId = ctx.from?.id.toString();

    if (!userId) return;

    // Проверяем наличие множества для пользователя внутри userSessions
    if (!userSessions[userId]) {
        userSessions[userId] = new Set<number>(); // Инициализация множества для нового пользователя
    }

    // Проверяем статистику пользователя в базе данных
    // const stats = await getUserStats(Number(userId));
    //
    // if (!stats) {
    //     await ctx.reply('Добро пожаловать в бот для подготовки к ПДД! 🚗\n\n' +
    //         'Мы создаём вашу статистику!');
    // } else {
    //     await ctx.reply(
    //         `Добро пожаловать обратно в бот для подготовки к ПДД! 🚗\n\n` +
    //         `Ваша текущая статистика:\n✅ Правильные ответы: ${stats.correct_answers}\n❌ Неправильные ответы: ${stats.incorrect_answers}`,
    //         menu
    //     );
    // }
};
