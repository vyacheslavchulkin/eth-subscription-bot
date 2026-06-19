import {SwapSender} from "./SwapSender.js";
import {TransferSender} from "./TransferSender.js";
import {ContractActionsSender} from "./ContractActionsSender.js";
import {ABI} from "../../repository/ABI.js";
import abiDecode from "abi-decoder";
import {SwapExactETHForTokens} from "../abi-decoder/SwapExactETHForTokens.js";
import {SwapExactTokensForTokens} from "../abi-decoder/SwapExactTokensForTokens.js";
import {SwapExactTokensForETH} from "../abi-decoder/SwapExactTokensForETH.js";
import {Transfer} from "../abi-decoder/Transfer.js";
import {Web3Base} from "../Web3Base.js";
import {Token} from "../Token.js";

/**
 * Main sender class that processes transactions and routes them to appropriate senders.
 * Handles transaction decoding, method detection, and message routing.
 */
export class TGSender {
    /**
     * Processes a transaction and sends appropriate notifications
     * @param {Object} tx - The transaction object from Web3
     * @returns {Promise<void>}
     */
    static async send(tx) {
        try {
            const receipt = await Web3Base.web3.eth.getTransactionReceipt(tx.hash);

            if (!receipt.status) {
                console.log(`Transaction ${tx.hash} failed, skipping notification`);
                return;
            }

            let data;
            let method;
            const abi = await ABI.findByAddress(tx.to);
            
            if (abi) {
                abiDecode.addABI(abi);
                const decodedMethod = abiDecode.decodeMethod(tx.input);
                method = decodedMethod?.name;
                data = await this.#decodeTransaction(tx, receipt, method);
            }

            if (!data) {
                if (tx.value === "0") {
                    data = await this.#transactionContractActionsParser(tx);
                    method = "contractActions";
                } else {
                    data = await this.#transactionParser(tx);
                    method = "transfer";
                }
            }

            if (data) {
                await this.#sendTransaction(data, method);
            }
        } catch (error) {
            console.error(`Failed to process transaction ${tx?.hash}:`, error);
        }
    }

    /**
     * Decodes transaction data based on the method name
     * @private
     * @param {Object} tx - The transaction object
     * @param {Object} receipt - The transaction receipt
     * @param {string} method - The decoded method name
     * @returns {Promise<Object|null>} Decoded transaction data or null
     */
    static async #decodeTransaction(tx, receipt, method) {
        try {
            switch (method) {
                case "swapETHForExactTokens":
                case "swapExactETHForTokens":
                case "swapExactETHForTokensSupportingFeeOnTransferTokens":
                    return await (new SwapExactETHForTokens(tx, receipt)).decode();
                case "swapExactTokensForTokens":
                case "swapTokensForExactTokens":
                case "swapExactTokensForTokensSupportingFeeOnTransferTokens":
                    return await (new SwapExactTokensForTokens(tx, receipt)).decode();
                case "swapExactTokensForETH":
                case "swapTokensForExactETH":
                case "swapExactTokensForETHSupportingFeeOnTransferTokens":
                    return await (new SwapExactTokensForETH(tx, receipt)).decode();
                case "transfer":
                case "transferFrom":
                    return await (new Transfer(tx, receipt)).decode();
                default:
                    return null;
            }
        } catch (error) {
            console.error(`Failed to decode transaction method ${method}:`, error);
            return null;
        }
    }

    /**
     * Routes decoded transaction data to the appropriate sender
     * @private
     * @param {Object} data - The decoded transaction data
     * @param {string} method - The transaction method name
     * @returns {Promise<void>}
     */
    static async #sendTransaction(data, method) {
        try {
            switch (method) {
                case "swapETHForExactTokens":
                case "swapExactETHForTokens":
                case "swapExactETHForTokensSupportingFeeOnTransferTokens":
                case "swapExactTokensForTokens":
                case "swapTokensForExactTokens":
                case "swapExactTokensForTokensSupportingFeeOnTransferTokens":
                case "swapExactTokensForETH":
                case "swapTokensForExactETH":
                case "swapExactTokensForETHSupportingFeeOnTransferTokens":
                    await (new SwapSender(data)).send();
                    return;
                case "transfer":
                case "transferFrom":
                    await (new TransferSender(data)).send();
                    return;
                case "contractActions":
                    await (new ContractActionsSender(data)).send();
                    return;
                default:
                    console.log(`Unknown method ${method}`);
            }
        } catch (error) {
            console.error(`Failed to send transaction for method ${method}:`, error);
        }
    }

    /**
     * Parses a simple ETH transfer transaction
     * @private
     * @param {Object} transaction - The transaction object
     * @returns {Promise<Object>} Parsed transaction data
     */
    static async #transactionParser(transaction) {
        try {
            const timestamp = await Web3Base.getTimestampFromBlock(transaction.blockNumber);
            const amount = parseFloat(Web3Base.web3.utils.fromWei(transaction.value));
            const BNBPrice = await (new Token()).getBNBPrice();
            const USDValue = (amount * BNBPrice).toFixed(2);

            return {
                address: null,
                from: transaction.from,
                to: transaction.to,
                transactionHash: transaction.hash,
                symbol: "BNB",
                name: "BNB",
                amount: amount.toFixed(4),
                USDValue: USDValue,
                timestamp: timestamp
            };
        } catch (error) {
            console.error('Failed to parse transaction:', error);
            throw error;
        }
    }

    /**
     * Parses contract interaction transactions
     * @private
     * @param {Object} transaction - The transaction object
     * @returns {Promise<Object|undefined>} Parsed contract action data or undefined
     */
    static async #transactionContractActionsParser(transaction) {
        try {
            const from = transaction.from?.toLowerCase();
            const to = transaction.to?.toLowerCase();

            if (await Web3Base.isContract(from)) {
                return {
                    wallet: to,
                    contract: from,
                    transactionHash: transaction.hash
                };
            } else if (await Web3Base.isContract(to)) {
                return {
                    wallet: from,
                    contract: to,
                    transactionHash: transaction.hash
                };
            }
        } catch (error) {
            console.error('Failed to parse contract actions:', error);
        }
    }
}
