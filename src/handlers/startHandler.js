/**
 * Обработчик команды /start
 */
export const startHandler = async (ctx, userSessions) => {
    var _a;
    const userId = (_a = ctx.from) === null || _a === void 0 ? void 0 : _a.id.toString();
    if (!userId)
        return;
    // Проверяем наличие множества для пользователя внутри userSessions
    if (!userSessions[userId]) {
        userSessions[userId] = new Set(); // Инициализация множества для нового пользователя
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
