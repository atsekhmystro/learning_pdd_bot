import { Context, Telegraf } from 'telegraf';
import { callbackHandler } from './handlers/callbackHandler';
import { menu } from './handlers/menu';
import { startHandler } from './handlers/startHandler';
import { getFilteredQuestions } from './db'; // Методы для выборки данных из базы
import * as path from 'path'; // Для работы с путями

export class Bot {
    private bot: Telegraf<Context>;
    private userSessions: Record<string, Set<number>>; // userSessions хранит Set<number> для каждого пользователя
    private userLastQuestion: Record<string, number | null>; // Храним последний заданный вопрос для каждого пользователя

    constructor(token: string) {
        this.bot = new Telegraf(token);
        this.userSessions = {}; // Инициализация пустого хранилища userSessions
        this.userLastQuestion = {}; // Инициализация пустого userLastQuestion
    }

    /**
     * Отправка вопроса конкретному пользователю
     */
    public async sendQuestion(
        ctx: Context,
        userId: string,
        filter: { categoryId?: number; difficulty?: number } = {}
    ): Promise<void> {
        const questions = await getFilteredQuestions({ ...filter, isRandom: true, limit: 1 });

        if (questions.length === 0) {
            await ctx.reply('Вопросы по заданным параметрам не найдены.');
            return;
        }

        const question = questions[0];

        // Проверяем или создаём userSessions для пользователя
        if (!this.userSessions[userId]) {
            this.userSessions[userId] = new Set<number>();
        }

        // Проверяем, не задавался ли уже этот вопрос
        if (this.userSessions[userId].has(question.id)) {
            console.log(`Пользователь ${userId} уже ответил на вопрос ID: ${question.id}`);
            await this.sendQuestion(ctx, userId, filter); // Рекурсия: ищем другой вопрос
            return;
        }

        // Помечаем этот вопрос как показанный
        this.userSessions[userId].add(question.id);

        // Отправляем вопрос и картинку, если она есть
        try {
            if (question.image_path) {
                const absolutePath = path.resolve(__dirname,'images/', question.image_path);
                console.log(`Абсолютный путь к картинке: ${absolutePath}`);
                await ctx.replyWithPhoto(
                    { source: absolutePath },
                    { caption: question.question }
                );
            } else {
                await ctx.reply(question.question);
            }
        } catch (err) {
            console.error(`Ошибка при отправке картинки: ${err instanceof Error ? err.message : err}`);
            await ctx.reply('Ошибка с загрузкой изображения. Продолжаем с текстом вопроса:');
            await ctx.reply(question.question);
        }

        // Отправляем варианты ответа
        await ctx.reply('Выберите ответ:', {
            reply_markup: {
                inline_keyboard: question.options.map((option: string, index: number) => [
                    { text: option, callback_data: `${question.id}_${index}` },
                ]),
            },
        });

        // Обновляем последний заданный вопрос
        this.userLastQuestion[userId] = question.id;
        console.log(`Текущий lastQuestionId для пользователя ${userId}: ${this.userLastQuestion[userId]}`);
    }

    /**
     * Установка обработчиков команд и событий
     */
    private setCommands(): void {
        // Обработчик команды /start
        this.bot.start(async (ctx: Context) => {
            const userId = ctx.from?.id.toString();

            if (userId && !this.userSessions[userId]) {
                this.userSessions[userId] = new Set(); // Инициализация хранилища для нового пользователя
            }

            // Вызываем обработчик startHandler
            await startHandler(ctx, this.userSessions);

            // Отправляем приветственное сообщение
            await ctx.reply('Добро пожаловать! Используйте меню для навигации.', menu);
        });

        // Обработчик текстовых сообщений
        this.bot.on('text', async (ctx: Context) => {
            const userId = ctx.from?.id.toString();
            if (!userId || !ctx.message || !('text' in ctx.message)) {
                return;
            }

            const userText = ctx.message.text;

            switch (userText) {
                case 'Все вопросы':
                    await this.sendQuestion(ctx, userId); // Полная выборка без фильтров
                    break;

                case 'Тесты':
                    await ctx.reply('Тесты пока создаются...');
                    break;

                case 'Категории':
                    await ctx.reply('Доступные категории скоро появятся.');
                    break;

                case 'Личный кабинет':
                    await ctx.reply('Ваш личный кабинет недоступен.');
                    break;

                case 'О приложении':
                    await ctx.reply('Бот для подготовки к ПДД 🚗. Удачи на экзаменах!');
                    break;

                default:
                    await ctx.reply('Команда не распознана. Используйте кнопки меню.');
                    break;
            }
        });

        // Обработчик команды /menu для вывода меню
        this.bot.command('menu', async (ctx: Context) => {
            await ctx.reply('Вот доступное меню:', menu);
        });

        // Обработчик callback_query (нажатия на inline-кнопки)
        this.bot.on('callback_query', async (ctx: Context) => {
            const userId = ctx.from?.id.toString();
            if (!userId) return;

            // Вызываем обработчик callback_query
            await callbackHandler(ctx, this.userLastQuestion, this.userSessions, this);
        });
    }

    /**
     * Запуск бота
     */
    public async launch(): Promise<void> {
        this.setCommands();
        await this.bot.launch();
        console.log('Бот успешно запущен!');
    }
}
