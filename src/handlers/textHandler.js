import { getQuestions } from '../db';
/**
 * Обработчик текстовых команд
 */
export const textHandler = async (ctx, userSessions, // Принимаем userSessions с типом Set<number>
botInstance) => {
    var _a;
    const userId = (_a = ctx.from) === null || _a === void 0 ? void 0 : _a.id.toString();
    if (!userId)
        return;
    // Проверяем наличие множества для пользователя внутри userSessions
    if (!userSessions[userId]) {
        userSessions[userId] = new Set(); // Инициализация множества для нового пользователя
    }
    const shownQuestions = userSessions[userId];
    // Загружаем все вопросы из базы данных
    const allQuestions = await getQuestions();
    // Фильтруем доступные вопросы (которые ещё не были показаны)
    const availableQuestions = allQuestions.filter((q) => !shownQuestions.has(q.id));
    if (availableQuestions.length === 0) {
        await ctx.reply('Вы ответили на все доступные вопросы! 🎉');
        return;
    }
    // Выбираем случайный вопрос
    const randomQuestion = availableQuestions[Math.floor(Math.random() * availableQuestions.length)];
    // Добавляем ID показанного вопроса в Set
    shownQuestions.add(randomQuestion.id);
    console.log(`Пользователь ${userId} получил вопрос с ID: ${randomQuestion.id}`);
    // Отправляем вопрос
    await botInstance.sendQuestion(ctx, userId, randomQuestion.id);
};
