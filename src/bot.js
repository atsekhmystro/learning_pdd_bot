import { Telegraf } from "telegraf";
import { getQuestionById } from "./db";
import { textHandler } from "./handlers/textHandler";
import { callbackHandler } from "./handlers/callbackHandler";
import { readFileSync } from "node:fs";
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
            await ctx.reply('Добро пожаловать! Используйте меню для навигации.');
        });
        this.bot.on('text', async (ctx) => {
            var _a;
            const userId = (_a = ctx.from) === null || _a === void 0 ? void 0 : _a.id.toString();
            if (userId && !this.userSessions[userId]) {
                this.userSessions[userId] = new Set(); // Гарантируем, что есть Set для пользователя
            }
            // Вызываем textHandler
            await textHandler(ctx, this.userSessions, this);
        });
        // Подключаем обработчик callback_query
        this.bot.on('callback_query', async (ctx) => {
            await callbackHandler(ctx, this.userLastQuestion, this.userSessions, this); // Обработчик работает отдельно
        });
    }
    // Метод отправки вопроса
    async sendQuestion(ctx, userId, questionId) {
        console.log(`Отправляем вопрос с ID: ${questionId} для пользователя ${userId}`);
        this.userLastQuestion[userId] = questionId; // Сохраняем последний заданный вопрос
        const question = await getQuestionById(questionId); // Получаем данные вопроса из базы
        if (!question) {
            await ctx.reply('Произошла ошибка: вопрос не найден.');
            return;
        }
        // Если у вопроса есть локальный путь к изображению
        if (question.image_path) {
            console.log(`Вопрос содержит изображение: ${question.image_path}`);
            const image = readFileSync(question.image_path); // Загружаем изображение из файла
            await ctx.replyWithPhoto({ source: image }, // Указываем локальный файл
            {
                caption: question.question, // Текст вопроса сопровождает картинку
            });
        }
        else {
            console.log(`Вопрос без изображения.`);
            await ctx.reply(question.question); // Отправляем только текст, если нет изображения
        }
        // Отправляем варианты ответа
        await ctx.reply('Выберите правильный вариант:', {
            reply_markup: {
                inline_keyboard: question.options.map((option, index) => [
                    { text: option, callback_data: String(index) },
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
