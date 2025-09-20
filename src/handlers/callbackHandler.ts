import { Context } from 'telegraf';
import { Bot } from '../bot'; // Для вызова sendQuestion
import { getQuestionById, getQuestions } from '../db';

/**
 * Обработчик нажатий на inline-кнопки (callback_query)
 */
export const callbackHandler = async (
    ctx: Context,
    userLastQuestion: Record<string, number | null>, // Состояние последнего вопроса
    userSessions: Record<string, Set<number>>,      // Состояние просмотренных вопросов
    botInstance: Bot                                // Доступ к методам Bot
): Promise<void> => {
    const userId = ctx.from?.id.toString();
    if (!userId) return;


    const callbackQuery = ctx.callbackQuery;
    if (!callbackQuery || !('data' in callbackQuery)) {
        await ctx.reply('Возникла ошибка: недопустимый тип callbackQuery.');
        return;
    }

    const callbackData = (callbackQuery as { data: string }).data; // Получаем данные из callback_query
    if (!callbackData) return;

    console.log(`Полученный ответ от пользователя ${userId}: ${callbackData}`);


    // Проверяем, есть ли последний вопрос для пользователя
    const lastQuestionId = userLastQuestion[userId];
    if (lastQuestionId === undefined || lastQuestionId === null) {
        await ctx.reply('Произошла ошибка: не найден предыдущий вопрос.');
        return;
    }

    // Загружаем вопрос из базы данных
    const question = await getQuestionById(lastQuestionId);

    if (!question) {
        await ctx.reply('Произошла ошибка: вопрос не найден.');
        return;
    }

    // Проверяем корректность ответа пользователя
    const correct = parseInt(callbackData, 10) === question.correct_option;

    if (correct) {
        await ctx.reply('✅ Верно!');
    } else {
        await ctx.reply(`❌ Неверно. Правильный ответ: "${question.options[question.correct_option]}"`);
    }

    // Удаляем предыдущий вопрос
    delete userLastQuestion[userId];

    // Блокируем кнопки, чтобы пользователь не мог нажать повторно
    const updatedKeyboard = question.options.map((option: string, index: number) => [
        {
            text: `${index === parseInt(callbackData, 10) ? '➤ ' : ''}${option}`, // Отмечаем выбранный ответ
            callback_data: 'disabled', // Блокируем кнопки, передавая недействительное значение
        },
    ]);

    // Редактируем сообщение, заменяя inline-кнопки
    await ctx.editMessageReplyMarkup({
        inline_keyboard: updatedKeyboard,
    });

    // Загружаем доступные вопросы
    const allQuestions = await getQuestions();
    const availableQuestions = allQuestions.filter((q) => !userSessions[userId]?.has(q.id));

    if (availableQuestions.length === 0) {
        await ctx.reply('Вы ответили на все вопросы! 🎉');
        return;
    }

    // Выбор и отправка случайного следующего вопроса
    const nextQuestion = availableQuestions[
        Math.floor(Math.random() * availableQuestions.length)
        ];
    userLastQuestion[userId] = nextQuestion.id; // Сохраняем текущий вопрос
    await botInstance.sendQuestion(ctx, userId, nextQuestion.id);
};
