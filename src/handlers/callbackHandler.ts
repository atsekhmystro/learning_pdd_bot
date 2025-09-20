import {getQuestionById, getQuestions} from "../db";
import { Context } from "telegraf";
import { CallbackQuery } from "@telegraf/types";
import {Bot} from "../bot";

export const callbackHandler = async (
    ctx: Context,
    userLastQuestion: Record<string, number | null>,
    userSessions: Record<string, Set<number>>,
    botInstance: Bot
): Promise<void> => {
    const userId = ctx.from?.id.toString();
    if (!userId) {
        console.error('Ошибка: userId отсутствует.');
        return;
    }

    // Уточняем, что ctx.callbackQuery является CallbackQuery.DataQuery
    const callbackQuery = ctx.callbackQuery as CallbackQuery.DataQuery;
    const callbackData = callbackQuery.data; // Было бы ошибкой при использовании старого вида `typings/core`

    if (!callbackData) {
        console.error('Ошибка: callbackData отсутствует.');
        await ctx.reply('Ошибка: Произошла ошибка при обработке вашего ответа.');
        return;
    }

    // Игнорируем заблокированные кнопки
    if (callbackData === 'disabled') {
        console.warn('Получены данные от заблокированной кнопки. Пропускаем.');
        return;
    }

    // Проверка формата callback_data
    const parts = callbackData.split('_');
    if (parts.length !== 2 || parts.some((part) => isNaN(Number(part)))) {
        console.error('Ошибка: callback_data неверного формата.');
        console.error(`callbackData получено: ${callbackData}`);
        await ctx.reply('Ошибка: Произошла проблема с вашим ответом.');
        return;
    }

    const [questionId, answerIndex] = parts.map(Number);
    console.log(`Данные из callback_data: questionId=${questionId}, answerIndex=${answerIndex}`);

    const lastQuestionId = userLastQuestion[userId];
    if (!lastQuestionId || questionId !== lastQuestionId) {
        console.warn(`Ошибка: questionId (${questionId}) !== lastQuestionId (${lastQuestionId})`);
        await ctx.reply('Этот вопрос уже был пройден.');
        return;
    }

    const question = await getQuestionById(lastQuestionId);
    if (!question) {
        console.error('Ошибка: Вопрос отсутствует в базе данных.');
        await ctx.reply('Ошибка: Вопрос отсутствует.');
        return;
    }

    const isCorrect = answerIndex === question.correct_option;

    // Обновляем клавиатуру
    const updatedKeyboard = question.options.map((option, index) => [
        {
            text: `${index === answerIndex ? (isCorrect ? '✅ ' : '❌ ') : '🔒 '}${option}`,
            callback_data: 'disabled',
        },
    ]);

    try {
        await ctx.editMessageReplyMarkup({
            inline_keyboard: updatedKeyboard,
        });
    } catch (error) {
        console.error('Ошибка при обновлении разметки сообщения:', error);
    }

    if (isCorrect) {
        await ctx.reply('✅ Верно! Молодец!');
        userSessions[userId].add(lastQuestionId);
    } else {
        await ctx.reply(`❌ Неверно. Правильный ответ: "${question.options[question.correct_option]}".`);
    }

    // Показ следующего вопроса
    const allQuestions = await getQuestions();
    const availableQuestions = allQuestions.filter((q) => !userSessions[userId]?.has(q.id));

    if (availableQuestions.length === 0) {
        await ctx.reply('Вы прошли все вопросы 🎉');
        return;
    }

    const nextQuestion = availableQuestions[
        Math.floor(Math.random() * availableQuestions.length)
        ];
    userLastQuestion[userId] = nextQuestion.id;
    await botInstance.sendQuestion(ctx, userId, nextQuestion.id);
};
