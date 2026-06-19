import {SubscriptionsRepository} from "../../repository/Subscriptions.js";
import {Telegram} from "../../bot/Telegram.js";

/**
 * Base class for Telegram message senders.
 * Provides common functionality for building and sending transaction notifications.
 */
export class Base {
    /** @type {Object} Transaction or action data */
    data;

    /**
     * Creates a new Base sender instance
     * @param {Object} data - The transaction or action data
     */
    constructor(data) {
        this.data = data;
    }

    /**
     * Builds an HTML label for a token with optional link to BSCScan
     * @param {Object} tokenData - Token information including symbol, name, and address
     * @returns {string} HTML formatted token label
     */
    buildTokenLabel(tokenData) {
        if (tokenData.address) {
            return `${tokenData.symbol} (<a href="https://bscscan.com/address/${tokenData.address}">${tokenData.name}</a>)`;
        }
        return tokenData.symbol;
    }

    /**
     * Sends contract action notifications to all subscribers of the wallet or contract
     * @param {string} walletAddress - The wallet address involved
     * @param {string} contractAddress - The contract address involved
     * @param {string} text - The message text to send
     * @returns {Promise<void>}
     */
    async sendContractActionsToSubscribe(walletAddress, contractAddress, text) {
        try {
            const walletSubscriptions = await SubscriptionsRepository.findByAddress(walletAddress);
            const contractSubscriptions = await SubscriptionsRepository.findByAddress(contractAddress);
            let sendCount = 0;

            for (const subscribe of walletSubscriptions) {
                await Telegram.sendHTMLMessage(subscribe.chat_id, text);
                sendCount++;
            }

            for (const subscribe of contractSubscriptions) {
                await Telegram.sendHTMLMessage(subscribe.chat_id, text);
                sendCount++;
            }

            if (sendCount > 0) {
                console.log(this.data);
            }
        } catch (error) {
            console.error('Failed to send contract actions:', error);
        }
    }
}
