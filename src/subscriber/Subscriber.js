import {Web3Base} from "./Web3Base.js";
import {SubscriptionsRepository} from "../repository/Subscriptions.js";
import {Telegram} from "../bot/Telegram.js";
import {TGSender} from "./tg-sender/TGSender.js";

/**
 * Subscriber class that monitors Ethereum blockchain for transactions
 * related to subscribed addresses and sends notifications via Telegram.
 */
export class Subscriber extends Web3Base {
    /** @type {string[]} */
    static addresses = [];
    
    /** @type {string[]} */
    static transactionsPool = [];
    
    /** @type {boolean} */
    static _isRunning = false;
    
    /** @type {any|null} */
    static _subscription = null;

    /**
     * Creates a new subscription for an address
     * @param {string|number} chatId - The Telegram chat ID
     * @param {string} address - The Ethereum address to subscribe to
     * @param {string} name - A friendly name for the address
     * @returns {Promise<void>}
     */
    static async newSubscribeAddress(chatId, address, name) {
        try {
            SubscriptionsRepository.new(address.toLowerCase(), chatId, name);
            await this.#updateAddresses();
        } catch (error) {
            console.error('Failed to subscribe:', error);
            throw error;
        }
    }

    /**
     * Starts monitoring pending transactions for all subscribed addresses
     * @returns {Promise<void>}
     */
    static async runAll() {
        await this.#updateAddresses();
        this._isRunning = true;

        this._subscription = this.web3.eth.subscribe('pendingTransactions');
        
        this._subscription.on('data', (txHash) => {
            this.web3.eth.getTransaction(txHash)
                .then(tx => {
                    if (tx) {
                        this.#pushTxToPool(tx);
                    }
                })
                .catch(err => {
                    console.error('Failed to fetch transaction:', err);
                });
        });

        this._subscription.on('error', (err) => {
            console.error('WebSocket subscription error:', err);
            this.#reconnectSubscription();
        });

        await this.#txPool();
    }

    /**
     * Stops the subscriber and cleans up resources
     */
    static stop() {
        this._isRunning = false;
        if (this._subscription) {
            this._subscription.unsubscribe((error, success) => {
                if (error) {
                    console.error('Error unsubscribing:', error);
                }
            });
        }
    }

    /**
     * Reconnects the WebSocket subscription after an error
     * @private
     * @returns {Promise<void>}
     */
    static async #reconnectSubscription() {
        console.log('Attempting to reconnect subscription...');
        await new Promise(resolve => setTimeout(resolve, 5000));
        
        if (this._isRunning) {
            this._subscription = this.web3.eth.subscribe('pendingTransactions');
            this._subscription.on('data', (txHash) => {
                this.web3.eth.getTransaction(txHash)
                    .then(tx => {
                        if (tx) this.#pushTxToPool(tx);
                    })
                    .catch(err => console.error('Failed to fetch transaction:', err));
            });
            console.log('Subscription reconnected');
        }
    }

    /**
     * Processes the transaction pool and sends notifications for confirmed transactions
     * @private
     * @returns {Promise<void>}
     */
    static async #txPool() {
        const CHECK_INTERVAL_MS = 2000;
        
        while (this._isRunning) {
            const currentPool = [...this.transactionsPool];
            this.transactionsPool = [];

            for (const txHash of currentPool) {
                try {
                    const tx = await this.web3.eth.getTransaction(txHash);
                    if (tx?.blockNumber) {
                        await TGSender.send(tx).catch(err => {
                            console.error('Failed to send transaction notification:', err);
                        });
                    } else {
                        // Transaction not yet confirmed, add back to pool
                        this.transactionsPool.push(txHash);
                    }
                } catch (error) {
                    console.error(`Error processing tx ${txHash}:`, error);
                }
            }

            await new Promise(resolve => setTimeout(resolve, CHECK_INTERVAL_MS));
        }
    }

    /**
     * Unsubscribes all addresses for a specific chat
     * @param {string|number} chatId - The Telegram chat ID
     * @returns {Promise<void>}
     */
    static async unsubscribeByChat(chatId) {
        try {
            SubscriptionsRepository.deleteByChat(chatId);
            await this.#updateAddresses();
        } catch (error) {
            console.error('Failed to unsubscribe by chat:', error);
            throw error;
        }
    }

    /**
     * Unsubscribes a specific address for a chat
     * @param {string|number} chatId - The Telegram chat ID
     * @param {string} address - The Ethereum address to unsubscribe
     * @returns {Promise<void>}
     */
    static async unsubscribeAddress(chatId, address) {
        try {
            SubscriptionsRepository.deleteItem(chatId, address.toLowerCase());
            await Telegram.sendHTMLMessage(chatId, `Адрес ${address} был удален`);
            await this.#updateAddresses();
        } catch (error) {
            console.error('Failed to unsubscribe address:', error);
            throw error;
        }
    }

    /**
     * Checks if an address is in the subscribed addresses list
     * @private
     * @param {string} address - The Ethereum address to check
     * @returns {boolean} True if the address is subscribed
     */
    static #checkAddress(address) {
        if (!address) {
            return false;
        }
        return this.addresses.includes(address.toLowerCase());
    }

    /**
     * Updates the internal list of subscribed addresses from the database
     * @private
     * @returns {Promise<void>}
     */
    static async #updateAddresses() {
        try {
            const result = await SubscriptionsRepository.findAll();
            this.addresses = result.map(i => i.address.toLowerCase());
            console.log(`Updated addresses list: ${this.addresses.join(", ")}`);
        } catch (error) {
            console.error('Failed to update addresses:', error);
        }
    }

    /**
     * Adds a transaction to the processing pool if it matches subscribed addresses
     * @private
     * @param {Object} tx - The transaction object
     */
    static #pushTxToPool(tx) {
        if (!tx || !tx.hash) {
            return;
        }

        // Prevent duplicates
        if (this.transactionsPool.includes(tx.hash)) {
            return;
        }

        if (this.#checkAddress(tx?.from) || this.#checkAddress(tx?.to)) {
            console.log(`Add to pool tx ${tx.hash}`);
            this.transactionsPool.push(tx.hash);
            return;
        }

        if (!tx.input || typeof tx.input !== "string") {
            return;
        }

        for (const address of this.addresses) {
            if (tx.input.includes(address.slice(2))) {
                this.transactionsPool.push(tx.hash);
                return;
            }
        }
    }
}
