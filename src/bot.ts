import {Context, Telegraf} from "telegraf";
import {getQuestionById} from "./db";
import {textHandler} from "./handlers/textHandler";
import { callbackHandler } from "./handlers/callbackHandler";
import {readFileSync} from "node:fs";
import {menu} from "./handlers/menu";
import {startHandler} from "./handlers/startHandler";

export class Bot {
    private bot: Telegraf<Context>;
    private userSessions: Record<string, Set<number>>; // userSessions хранит Set<number> для каждого пользователя
    private userLastQuestion: Record<string, number | null>; // Храним последний заданный вопрос для каждого пользователя

    constructor(token: string) {
        this.bot = new Telegraf(token);
        this.userSessions = {}; // Пустое хранилище userSessions
        this.userLastQuestion = {}; // Инициализация пустого userLastQuestion
    }

    private setCommands(): void {
        this.bot.start(async (ctx: Context) => {
            const userId = ctx.from?.id.toString();

            if (userId && !this.userSessions[userId]) {
                this.userSessions[userId] = new Set(); // Инициализируем множество для нового пользователя
            }

            // Вызываем startHandler с контекстом и сессиями пользователя
            await startHandler(ctx, this.userSessions);

            // Отправляем меню и сообщение
            await ctx.reply('Добро пожаловать! Используйте меню для навигации.', menu);
        });

        // this.bot.on('text', async (ctx: Context) => {
        //     const userId = ctx.from?.id.toString();
        //
        //     if (userId && !this.userSessions[userId]) {
        //         this.userSessions[userId] = new Set(); // Гарантируем, что есть Set для пользователя
        //     }
        //
        //     // Вызываем textHandler
        //     await textHandler(ctx, this.userSessions, this);
        // });

        // this.bot.on('text', async (ctx: Context) => {
        //     await ctx.reply('Пожалуйста, выберите действие через кнопки ниже.', menu); // Возвращаем пользователя обратно к меню
        // });

        this.bot.command('menu', async (ctx: Context) => {
            await ctx.reply('Вот доступное меню:', menu);
        });

        // Подключаем обработчик callback_query
        this.bot.on('callback_query', async (ctx: Context) => {
            await callbackHandler(ctx, this.userLastQuestion, this.userSessions, this); // Обработчик работает отдельно
        });
    }

    // Метод отправки вопроса
    public async sendQuestion(ctx: Context, userId: string, questionId: number): Promise<void> {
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

            await ctx.replyWithPhoto(
                { source: image }, // Указываем локальный файл
                {
                    caption: question.question, // Текст вопроса сопровождает картинку
                }
            );
        } else {
            console.log(`Вопрос без изображения.`);
            await ctx.reply(question.question); // Отправляем только текст, если нет изображения
        }

        // Отправляем варианты ответа
        await ctx.reply('Выберите правильный вариант:', {
            reply_markup: {
                inline_keyboard: question.options.map((option: string, index: number) => [
                    { text: option, callback_data: String(index) },
                ]),
            },
        });
    }


    public async launch(): Promise<void> {
        this.setCommands();
        await this.bot.launch();
        console.log('Бот успешно запущен!');
    }
}
