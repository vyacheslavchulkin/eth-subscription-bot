import {Telegraf} from "telegraf";
import {Commands} from "./Commands.js"

/**
 * Класс обработчика Telegram бота, управляющий отправкой сообщений и регистрацией команд.
 * Использует паттерн пула сообщений для ограничения частоты исходящих сообщений.
 */
export class Telegram {
    /** @type {Telegraf|null} */
    static _bot = null;
    
    /** @type {Array<{chatId: string, text: string, retries: number}>} */
    static _messagesPool = [];
    
    /** @type {boolean} */
    static _isRunning = false;

    /**
     * Возвращает экземпляр бота Telegraf
     * @returns {Telegraf|null} Экземпляр бота
     */
    static get bot() {
        return this._bot;
    }

    /**
     * Устанавливает экземпляр бота Telegraf
     * @param {Telegraf} bot - Экземпляр бота Telegraf
     */
    static set bot(bot) {
        this._bot = bot;
    }

    /**
     * Запускает бота и запускает обработчик пула сообщений
     * @returns {Promise<void>}
     */
    static async launch() {
        this.setCommands();
        await this.bot.launch();
        this._isRunning = true;
        await this.#messagesPool();
    }

    /**
     * Останавливает бота и обработчик пула сообщений
     */
    static stop() {
        this._isRunning = false;
        if (this._bot) {
            this._bot.stop();
        }
    }

    /**
     * Регистрирует все команды бота с их обработчиками
     */
    static setCommands() {
        this.bot.start((ctx) => Commands.start(ctx));
        this.bot.help((ctx) => Commands.start(ctx));
        this.bot.command('subscribe', (ctx) => Commands.subscription(ctx));
        this.bot.command('unsubscribe', (ctx) => Commands.unsubscribe(ctx));
        this.bot.command('stop', (ctx) => Commands.stop(ctx));
        this.bot.command('list', (ctx) => Commands.list(ctx));
    }

    /**
     * Добавляет HTML сообщение в очередь отправки
     * @param {string|number} chatId - ID чата Telegram
     * @param {string} text - Текст сообщения в формате HTML
     * @returns {Promise<void>}
     */
    static async sendHTMLMessage(chatId, text) {
        if (!chatId || !text) {
            console.error('Невалидные параметры сообщения: требуются chatId и text');
            return;
        }
        this._messagesPool.push({chatId, text, retries: 0});
    }

    /**
     * Обрабатывает пул сообщений и отправляет сообщения с логикой повторных попыток
     * @private
     * @returns {Promise<void>}
     */
    static async #messagesPool() {
        const MAX_RETRIES = 3;
        const INTERVAL_MS = 100;
        
        while (this._isRunning) {
            const message = this._messagesPool.shift();
            if (!message) {
                await new Promise(resolve => setTimeout(resolve, INTERVAL_MS));
                continue;
            }

            try {
                await this.bot.telegram.sendMessage(
                    message.chatId,
                    message.text,
                    {parse_mode: 'HTML', disable_web_page_preview: true}
                );
                console.log(`Отправлено сообщение в ${message.chatId}`);
            } catch (e) {
                console.error(`Не удалось отправить сообщение в ${message.chatId}:`, e.message);
                
                if (message.retries < MAX_RETRIES) {
                    message.retries++;
                    this._messagesPool.push(message);
                    console.log(`Повторная отправка сообщения в ${message.chatId} (${message.retries}/${MAX_RETRIES})`);
                } else {
                    console.error(`Превышено максимальное количество попыток для сообщения в ${message.chatId}`);
                }
            }
            
            await new Promise(resolve => setTimeout(resolve, INTERVAL_MS));
        }
    }
}
