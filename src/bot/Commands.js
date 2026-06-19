import {Subscriber} from "../subscriber/Subscriber.js";
import {SubscriptionsRepository} from "../repository/Subscriptions.js";

/**
 * Класс обработчика команд Telegram бота.
 * Предоставляет парсинг команд, валидацию и выполнение.
 */
export class Commands {
    /** @type {RegExp} Регулярное выражение для валидации Ethereum адресов */
    static ETHEREUM_ADDRESS_REGEX = /^0[xX][a-fA-F0-9]{40}$/;

    /**
     * Обрабатывает команды /start и /help
     * @param {Object} ctx - Объект контекста Telegraf
     * @returns {Promise<void>}
     */
    static async start(ctx) {
        const message = `/subscribe ***[адрес] [имя]*** ___подписка на события для адреса___\n` +
            `/unsubscribe ***[адрес]*** ___отмена подписки для адреса___\n` +
            `/stop ___отмена всех подписок___\n` +
            `/list ___список подписок___`;
        await ctx.replyWithMarkdown(message);
    }

    /**
     * Обрабатывает команду /stop - удаляет все подписки для чата
     * @param {Object} ctx - Объект контекста Telegraf
     * @returns {Promise<void>}
     */
    static async stop(ctx) {
        try {
            const message = `Все подписки отключены`;
            await Subscriber.unsubscribeByChat(ctx.update.message.chat.id);
            await ctx.replyWithMarkdown(message);
            await this.start(ctx);
        } catch (error) {
            console.error('Ошибка в команде stop:', error);
            await ctx.reply('Произошла ошибка при отмене подписок');
        }
    }

    /**
     * Обрабатывает команду /list - показывает все подписки для чата
     * @param {Object} ctx - Объект контекста Telegraf
     * @returns {Promise<void>}
     */
    static async list(ctx) {
        try {
            const subscriptions = await SubscriptionsRepository.findByChatId(ctx.chat.id);
            let messageBuilder = [];

            for (const item of subscriptions) {
                messageBuilder.push(`<b>${item.name}</b> ${item.address}`);
            }

            const message = messageBuilder.length === 0 ? "Нет активных подписок" : messageBuilder.join("\n");
            await ctx.replyWithHTML(message);
        } catch (error) {
            console.error('Ошибка в команде list:', error);
            await ctx.reply('Произошла ошибка при получении списка подписок');
        }
    }

    /**
     * Обрабатывает команду /subscribe - создает новую подписку
     * @param {Object} ctx - Объект контекста Telegraf
     * @returns {Promise<void>}
     */
    static async subscription(ctx) {
        try {
            const chatId = ctx.chat.id;
            const text = ctx.update.message.text;
            const address = this.#parseAddressFromCommand(text);

            if (!address) {
                await ctx.reply('Невалидный адрес. Используйте формат: /subscribe 0x... [имя]');
                return this.start(ctx);
            }

            if (!this.#isValidEthereumAddress(address)) {
                await ctx.reply('Невалидный Ethereum адрес');
                return this.start(ctx);
            }

            const name = this.#parseTokenNameFromCommand(text) || address;
            await ctx.replyWithMarkdown(`Запуск подписки на адрес: ***${address}***, имя: ***${name}***`);

            await Subscriber.newSubscribeAddress(chatId, address, name);
        } catch (error) {
            console.error('Ошибка в команде subscription:', error);
            await ctx.reply('Произошла ошибка при создании подписки');
        }
    }

    /**
     * Обрабатывает команду /unsubscribe - удаляет подписку
     * @param {Object} ctx - Объект контекста Telegraf
     * @returns {Promise<void>}
     */
    static async unsubscribe(ctx) {
        try {
            const chatId = ctx.chat.id;
            const text = ctx.update.message.text;
            const address = this.#parseAddressFromCommand(text);

            if (!address) {
                await ctx.reply('Невалидный адрес. Используйте формат: /unsubscribe 0x...');
                return this.start(ctx);
            }

            if (!this.#isValidEthereumAddress(address)) {
                await ctx.reply('Невалидный Ethereum адрес');
                return this.start(ctx);
            }

            await Subscriber.unsubscribeAddress(chatId, address);
        } catch (error) {
            console.error('Ошибка в команде unsubscribe:', error);
            await ctx.reply('Произошла ошибка при отмене подписки');
        }
    }

    /**
     * Валидирует формат Ethereum адреса
     * @private
     * @param {string} address - Адрес для валидации
     * @returns {boolean} True если адрес валиден
     */
    static #isValidEthereumAddress(address) {
        return this.ETHEREUM_ADDRESS_REGEX.test(address);
    }

    /**
     * Парсит имя токена из текста команды
     * @private
     * @param {string} text - Полный текст команды
     * @returns {string|null} Имя токена или null если не указано
     */
    static #parseTokenNameFromCommand(text) {
        return text.split(" ")?.slice(2)?.join(' ')?.trim();
    }

    /**
     * Парсит Ethereum адрес из текста команды
     * @private
     * @param {string} text - Полный текст команды
     * @returns {string|null} Нормализованный адрес или null если невалиден
     */
    static #parseAddressFromCommand(text) {
        const words = text.split(" ");
        if (words.length < 2) {
            return null;
        }

        const address = words[1].trim();

        if (address.length === 42 && address.startsWith('0x')) {
            return address.toLowerCase();
        }
        return null;
    }
}
