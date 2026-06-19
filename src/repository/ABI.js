import { DbBase } from "./DbBase.js";
import { ScanAdapter } from "../adapters/ScanAdapter.js";

/**
 * Repository class for managing contract ABI data.
 * Fetches ABIs from scan API and caches them in the database.
 */
export class ABI extends DbBase {
  /**
   * Stores a new ABI in the database
   * @param {string} address - The contract address
   * @param {Object|string} abi - The ABI object or JSON string
   * @returns {void}
   */
  static new(address, abi) {
    if (typeof abi !== "string") {
      abi = JSON.stringify(abi);
    }

    try {
      this.getDb().run("INSERT INTO abi (address, abi) VALUES (?, ?)", [
        address,
        abi,
      ]);
    } catch (error) {
      console.error(`Failed to store ABI for ${address}:`, error);
      throw error;
    }
  }

  /**
   * Finds ABI by contract address, fetching from API if not cached
   * @param {string} address - The contract address
   * @returns {Promise<Object|null>} The ABI object or null if not found
   */
  static async findByAddress(address) {
    try {
      const result = await new Promise((resolve, reject) => {
        this.getDb().get(
          "SELECT abi from abi WHERE address = ?",
          [address],
          (error, rows) => {
            if (error) {
              reject(error);
            } else {
              resolve(rows);
            }
          },
        );
      });

      if (result) {
        return JSON.parse(result.abi);
      }

      const abi = await ScanAdapter.getABI(address);
      if (!abi) {
        return null;
      }

      this.new(address, abi);
      return abi;
    } catch (error) {
      console.error(`Failed to fetch ABI for ${address}:`, error);
      return null;
    }
  }
}
