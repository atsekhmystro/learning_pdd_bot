import { Telegraf } from "telegraf";
import { getQuestionById } from "./db";
import { textHandler } from "./handlers/textHandler";
import { callbackHandler } from "./handlers/callbackHandler";
import { menu } from "./handlers/menu";
import { startHandler } from "./handlers/startHandler";
export class Bot {
    constructor(token) {
        this.bot = new Telegraf(token);
        this.userSessions = {}; // Пустое хранилище userSessions
        this.userLastQuestion = {}; // Инициализация пустого userLastQuestion
    }
    setCommands() {
        this.bot.start(async (ctx) => {
            var _a;
            const userId = (_a = ctx.from) === null || _a === void 0 ? void 0 : _a.id.toString();
            if (userId && !this.userSessions[userId]) {
                this.userSessions[userId] = new Set(); // Инициализируем множество для нового пользователя
            }
            // Вызываем startHandler с контекстом и сессиями пользователя
            await startHandler(ctx, this.userSessions);
            // Отправляем меню и сообщение
            await ctx.reply('Добро пожаловать! Используйте меню для навигации.', menu);
        });
        this.bot.on('text', async (ctx) => {
            var _a, _b;
            if (ctx.message && 'text' in ctx.message) {
                const userText = (_a = ctx.message) === null || _a === void 0 ? void 0 : _a.text;
                const userId = (_b = ctx.from) === null || _b === void 0 ? void 0 : _b.id.toString();
                if (!userId)
                    return;
                switch (userText) {
                    case 'Все вопросы':
                        await textHandler(ctx, this.userSessions, this); // Начинаем показывать вопросы
                        break;
                    case 'Тесты':
                        await ctx.reply('Тесты пока создаются...');
                        break;
                    case 'Категории':
                        await ctx.reply('Доступные категории скоро появятся.');
                        break;
                    case 'Личный кабинет':
                        await ctx.reply('Ваш личный кабинет ещё недоступен.');
                        break;
                    case 'О приложении':
                        await ctx.reply('Бот для подготовки к ПДД 🚗. Удачи на экзаменах!');
                        break;
                    default:
                        await ctx.reply('Команда не распознана. Используйте кнопки меню.');
                        break;
                }
            }
            else {
                await ctx.reply('Сообщение не распознано.');
            }
        });
        this.bot.command('menu', async (ctx) => {
            await ctx.reply('Вот доступное меню:', menu);
        });
        // Подключаем обработчик callback_query
        this.bot.on('callback_query', async (ctx) => {
            await callbackHandler(ctx, this.userLastQuestion, this.userSessions, this); // Обработчик работает отдельно
        });
    }
    // Метод отправки вопроса
    async sendQuestion(ctx, userId, questionId) {
        console.log(`Отправляем вопрос с ID: ${questionId} для пользователя ${userId}`);
        this.userLastQuestion[userId] = questionId;
        const question = await getQuestionById(questionId);
        if (!question) {
            console.error('Ошибка: вопрос не найден.');
            await ctx.reply('Ошибка: вопрос не найден.');
            return;
        }
        if (question.image_path) {
            await ctx.replyWithPhoto({ source: question.image_path }, { caption: question.question });
        }
        else {
            await ctx.reply(question.question);
        }
        // Добавляем отладочное логирование callback_data
        const generatedCallbackData = question.options.map((option, index) => `${questionId}_${index}`);
        console.log('Генерация callback_data:', generatedCallbackData);
        // Отправляем варианты ответа
        await ctx.reply('Выберите правильный вариант:', {
            reply_markup: {
                inline_keyboard: question.options.map((option, index) => [
                    { text: option, callback_data: `${questionId}_${index}` }
                ]),
            },
        });
    }
    async launch() {
        this.setCommands();
        await this.bot.launch();
        console.log('Бот успешно запущен!');
    }
}
