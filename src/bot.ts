import {Context, Telegraf} from "telegraf";
import {getQuestionById} from "./db";
import {textHandler} from "./handlers/textHandler";
import {callbackHandler} from "./handlers/callbackHandler";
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

        this.bot.on('text', async (ctx: Context) => {
            if (ctx.message && 'text' in ctx.message) {
                const userText = ctx.message?.text;
                const userId = ctx.from?.id.toString();
                if (!userId) return;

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
            } else {
                await ctx.reply('Сообщение не распознано.');
            }
        });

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

        this.userLastQuestion[userId] = questionId;

        const question = await getQuestionById(questionId);
        if (!question) {
            console.error('Ошибка: вопрос не найден.');
            await ctx.reply('Ошибка: вопрос не найден.');
            return;
        }

        if (question.image_path) {
            await ctx.replyWithPhoto(
                { source: question.image_path },
                { caption: question.question }
            );
        } else {
            await ctx.reply(question.question);
        }

        // Добавляем отладочное логирование callback_data
        const generatedCallbackData = question.options.map((option: string, index: number) => `${questionId}_${index}`);
        console.log('Генерация callback_data:', generatedCallbackData);

        // Отправляем варианты ответа
        await ctx.reply('Выберите правильный вариант:', {
            reply_markup: {
                inline_keyboard: question.options.map((option: string, index: number) => [
                    { text: option, callback_data: `${questionId}_${index}` }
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
