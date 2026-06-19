import { DbBase } from "./DbBase.js";

/**
 * Repository class for managing subscription data in the database.
 * Provides CRUD operations for address subscriptions.
 */
export class SubscriptionsRepository extends DbBase {
  /**
   * Creates a new subscription
   * @param {string} address - The Ethereum address to subscribe to
   * @param {string|number} chatId - The Telegram chat ID
   * @param {string} [name] - Optional friendly name for the address
   * @returns {void}
   */
  static new(address, chatId, name) {
    if (!name) {
      name = address;
    }

    try {
      this.getDb().run(
        "INSERT INTO subscriptions (address, chat_id, name) VALUES (?, ?, ?)",
        [address.toLowerCase(), chatId, name],
      );
    } catch (error) {
      console.error('Failed to create subscription:', error);
      throw error;
    }
  }

  /**
   * Retrieves all subscriptions from the database
   * @returns {Promise<Array>} Array of subscription objects
   */
  static findAll() {
    return new Promise((resolve, reject) => {
      this.getDb().all("SELECT * from subscriptions", (error, rows) => {
        if (error) {
          console.error('Failed to fetch all subscriptions:', error);
          reject(error);
        } else {
          resolve(rows || []);
        }
      });
    });
  }

  /**
   * Finds all subscriptions for a specific chat
   * @param {string|number} chatId - The Telegram chat ID
   * @returns {Promise<Array>} Array of subscription objects with address and name
   */
  static findByChatId(chatId) {
    return new Promise((resolve, reject) => {
      this.getDb().all(
        "SELECT address, name from subscriptions WHERE chat_id = ?",
        [chatId],
        (error, rows) => {
          if (error) {
            console.error(`Failed to fetch subscriptions for chat ${chatId}:`, error);
            reject(error);
          } else {
            resolve(rows || []);
          }
        },
      );
    });
  }

  /**
   * Finds all subscriptions for a specific address
   * @param {string} address - The Ethereum address
   * @returns {Promise<Array>} Array of subscription objects with chat_id and name
   */
  static findByAddress(address) {
    return new Promise((resolve, reject) => {
      this.getDb().all(
        "SELECT chat_id, name from subscriptions WHERE address = ?",
        [address.toLowerCase()],
        (error, rows) => {
          if (error) {
            console.error(`Failed to fetch subscriptions for address ${address}:`, error);
            reject(error);
          } else {
            resolve(rows || []);
          }
        },
      );
    });
  }

  /**
   * Deletes all subscriptions for a specific chat
   * @param {string|number} chatId - The Telegram chat ID
   * @returns {void}
   */
  static deleteByChat(chatId) {
    try {
      this.getDb().run("DELETE FROM subscriptions WHERE chat_id = ?", [chatId]);
    } catch (error) {
      console.error(`Failed to delete subscriptions for chat ${chatId}:`, error);
      throw error;
    }
  }

  /**
   * Deletes a specific subscription
   * @param {string|number} chatId - The Telegram chat ID
   * @param {string} address - The Ethereum address
   * @returns {void}
   */
  static deleteItem(chatId, address) {
    try {
      this.getDb().run(
        "DELETE FROM subscriptions WHERE chat_id = ? AND address = ?",
        [chatId, address.toLowerCase()],
      );
    } catch (error) {
      console.error(`Failed to delete subscription for chat ${chatId} and address ${address}:`, error);
      throw error;
    }
  }
}
