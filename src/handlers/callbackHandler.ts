import { getQuestionById, getQuestions } from "../db";
import { Context } from "telegraf";
import { Bot } from "../bot";

export const callbackHandler = async (
    ctx: Context,
    userLastQuestion: Record<string, number | null>,
    userSessions: Record<string, Set<number>>,
    botInstance: Bot
): Promise<void> => {
    const userId = ctx.from?.id.toString();
    if (!userId) {
        console.error("Ошибка: userId отсутствует.");
        return;
    }

    if (!ctx.callbackQuery || !("data" in ctx.callbackQuery)) {
        console.error("Ошибка: callbackQuery не содержит корректных данных.");
        await ctx.reply("Произошла ошибка при обработке вашего ответа.");
        return;
    }

    const callbackData = ctx.callbackQuery.data;

    if (!callbackData) {
        console.error("Ошибка: callbackData отсутствует.");
        await ctx.reply("Произошла ошибка при обработке вашего ответа.");
        return;
    }

    if (callbackData === "disabled") {
        console.warn("Получены данные от заблокированной кнопки. Пропускаем.");
        return;
    }

    const parts = callbackData.split("_");
    if (parts.length !== 2 || parts.some((part) => isNaN(Number(part)))) {
        console.error("Ошибка: callback_data неверного формата.");
        await ctx.reply("Произошла ошибка при обработке вашего ответа.");
        return;
    }

    const [questionId, answerIndex] = parts.map(Number);

    // Проверяем последний вопрос для пользователя
    const lastQuestionId = userLastQuestion[userId];
    if (!lastQuestionId || questionId !== lastQuestionId) {
        console.log(`Полученный questionId: ${questionId}`);
        console.log(`Последний заданный вопрос lastQuestionId: ${lastQuestionId}`);
        await ctx.reply("Этот вопрос уже был пройден.");
        return;
    }

    // Загружаем вопрос из базы данных
    const question = await getQuestionById(lastQuestionId); // lastQuestionId вместо questionId
    if (!question) {
        await ctx.reply("Ошибка: Вопрос отсутствует.");
        return;
    }

    // Проверяем, верный ли ответ
    const isCorrect = answerIndex === question.correct_option;

    // Обновляем inline-кнопки (заблокированные)
    const updatedKeyboard = question.options.map((option: string, index: number) => [
        {
            text: `${index === answerIndex ? (isCorrect ? "✅ " : "❌ ") : "🔒 "}${option}`,
            callback_data: "disabled",
        },
    ]);

    // Редактируем сообщение
    try {
        await ctx.editMessageReplyMarkup({ inline_keyboard: updatedKeyboard });
    } catch (error) {
        console.error("Ошибка при обновлении inline-кнопок:", error);
    }

    // Результат ответа
    if (isCorrect) {
        await ctx.reply("✅ Верный ответ! Молодец!");
        userSessions[userId].add(lastQuestionId); // Добавляем вопрос в сессию
    } else {
        await ctx.reply(`❌ Неверный ответ. Правильный ответ: "${question.options[question.correct_option]}"`);
    }

    // Готовим следующий вопрос
    const allQuestions = await getQuestions();
    const availableQuestions = allQuestions.filter((q) => !userSessions[userId]?.has(q.id));

    if (availableQuestions.length === 0) {
        await ctx.reply("Вы прошли все вопросы 🎉");
        return;
    }

    const nextQuestion = availableQuestions[
        Math.floor(Math.random() * availableQuestions.length)
        ];

    // Обновляем последний вопрос для пользователя
    userLastQuestion[userId] = nextQuestion.id;

    // Отправляем новый вопрос
    await botInstance.sendQuestion(ctx, userId, { categoryId: nextQuestion.category_id });
};
