import {Base} from "./Base.js";
import {SubscriptionsRepository} from "../../repository/Subscriptions.js";
import {Telegram} from "../../bot/Telegram.js";

/**
 * Sender class for transfer transaction notifications.
 * Formats and sends messages about token transfers to subscribed users.
 */
export class TransferSender extends Base {
    /**
     * Creates a new TransferSender instance
     * @param {Object} data - The transfer transaction data
     */
    constructor(data) {
        super(data);
    }

    /**
     * Sends transfer notifications to all subscribers
     * @returns {Promise<void>}
     */
    async send() {
        try {
            const fromSubscriptions = this.data.from ? await SubscriptionsRepository.findByAddress(this.data.from) : [];
            let sendCount = 0;

            for (const subscribe of fromSubscriptions) {
                const text = this.#buildTransferText(subscribe.name, true);
                await Telegram.sendHTMLMessage(subscribe.chat_id, text);
                sendCount++;
            }

            const toSubscriptions = this.data.to ? await SubscriptionsRepository.findByAddress(this.data.to) : [];
            for (const subscribe of toSubscriptions) {
                const text = this.#buildTransferText(subscribe.name, false);
                await Telegram.sendHTMLMessage(subscribe.chat_id, text);
                sendCount++;
            }

            if (sendCount > 0) {
                console.log(this.data);
            }
        } catch (error) {
            console.error('Failed to send transfer notification:', error);
        }
    }

    /**
     * Builds the HTML message text for a transfer notification
     * @private
     * @param {string} name - The name of the subscribed address
     * @param {boolean} isSender - True if the address is the sender, false if receiver
     * @returns {string} HTML formatted message text
     */
    #buildTransferText(name, isSender) {
        const txTypeLabel = TransferSender.#buildTxTypeLabel(isSender);
        const tokenLabel = this.buildTokenLabel(this.data);
        const dateTimeTransaction = new Date(this.data.timestamp * 1000).toUTCString();
        return `<b>${txTypeLabel}</b> ${name} \n` +
            `👤 <a href="https://bscscan.com/address/${this.data.from}">${this.data.from}</a> \n` +
            `👤 <a href="https://bscscan.com/address/${this.data.to}">${this.data.to}</a> \n` +
            `📦 ${this.data.amount} ${tokenLabel} \n` +
            `💰 ${this.data.USDValue}$ \n` +
            `⏰ ${dateTimeTransaction} \n` +
            `🔗 <a href="https://bscscan.com/tx/${this.data.transactionHash}">Ссылка на транзакцию</a>`;
    }

    /**
     * Builds the transaction type label with direction indicator
     * @private
     * @param {boolean} isSender - True for outgoing, false for incoming
     * @returns {string} Transaction type label with emoji
     */
    static #buildTxTypeLabel(isSender) {
        const sign = isSender ? "⬅️" : "➡️";
        return `${sign} Перевод`;
    }
}
