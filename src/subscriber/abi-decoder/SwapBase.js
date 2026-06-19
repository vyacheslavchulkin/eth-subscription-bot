import abiDecode from "abi-decoder";
import {ABI} from "../../repository/ABI.js";
import {Web3Base} from "../Web3Base.js";
import {Token} from "../Token.js";
import {Base} from "./Base.js";

export class SwapBase extends Base {

    constructor(transaction, receipt) {
        super(transaction, receipt);
    }

    async buildResult(depositedLog, receivedLog) {
        const deposited = await this.parseTokenLog(depositedLog);
        const received = await this.parseTokenLog(receivedLog);

        return {
            transactionHash: this.transaction.hash,
            wallet: this.transaction.from,
            contract: this.transaction.to,

            depositedAmount: deposited.amount,
            depositedToken: deposited.address,
            depositedTokenSymbol: deposited.symbol,
            depositedTokenName: deposited.name,
            depositedUDSValue: deposited.UDSValue,

            receivedTokenAmount: received.amount,
            receivedToken: received.address,
            receivedTokenSymbol: received.symbol,
            receivedTokenName: received.name,
            receivedUDSValue: received.UDSValue,

            timestamp: await Web3Base.getTimestampFromBlock(this.transaction.blockNumber)
        }
    }

    async parseTokenLog(log) {
        const value = log.events?.find(event => event.type === "uint256").value;
        const token = new Token(log.address);
        const tokenInfo = await token.getTokenInfo();
        const amount = parseInt(value) / 10 ** tokenInfo.decimals;

        return {
            amount: amount.toFixed(4),
            address: log.address?.toLowerCase(),
            symbol: tokenInfo.symbol,
            name: tokenInfo.name,
            UDSValue: await token.calculateUSDValue(amount),
        }
    }

    async loadAllABI() {
        const methods = abiDecode.decodeMethod(this.transaction.input);
        const pathParam = methods.params.find(param => param.name === "path");

        for (const address of pathParam.value) {
            const abi = await ABI.findByAddress(address);

            if (abi) {
                abiDecode.addABI(abi);
            }
        }
    }
}
