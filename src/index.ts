import { Bot } from './bot';

const BOT_TOKEN = '8254369268:AAHr9qVGK1oF3L-dVeWQsltbsv7G2LpJKdo'; // Подставьте сюда свой токен бота
if (!BOT_TOKEN) {
    throw new Error('Не указан API токен бота. Пожалуйста, добавьте токен в файл index.ts.');
}

const bot = new Bot(BOT_TOKEN); // Создаём экземпляр бота

bot.launch() // Запускаем бота
    .then(() => console.log('🚀 Бот успешно запущен!'))
    .catch((err) => console.error('Ошибка при запуске бота:', err));
