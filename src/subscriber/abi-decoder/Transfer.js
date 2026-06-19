import {Base} from "./Base.js";
import abiDecode from "abi-decoder";
import {ABI} from "../../repository/ABI.js";
import {Token} from "../Token.js";
import {Web3Base} from "../Web3Base.js";

export class Transfer extends Base {
    constructor(transaction, receipt) {
        super(transaction, receipt);
    }

    async decode() {
        await this.loadAllABI();
        const transfer = abiDecode.decodeLogs(this.receipt.logs).find(item => item.name === "Transfer");
        const value = transfer.events?.find(e => e.name === "value")?.value;
        const address = transfer.address;
        const token = new Token(address)
        const tokenInfo = await token.getTokenInfo();
        const amount = parseInt(value) / 10 ** tokenInfo.decimals;
        const UDSValue = await token.calculateUSDValue(amount);
        const timestamp = await Web3Base.getTimestampFromBlock(this.transaction.blockNumber);

        return {
            address: address,
            from: transfer.events?.find(e => e.name === "from")?.value,
            to: transfer.events?.find(e => e.name === "to")?.value,
            transactionHash: this.transaction.hash,
            symbol: tokenInfo.symbol,
            name: tokenInfo.name,
            amount: amount.toFixed(4),
            USDValue: UDSValue,
            timestamp: timestamp
        };
    }


    async loadAllABI() {
        const methods = abiDecode.decodeMethod(this.transaction.input);
        const addresses = methods.params.filter(p => p.type === "address").map(p => p.value);

        for (const address of addresses) {
            const abi = await ABI.findByAddress(address);
            if (abi) {
                abiDecode.addABI(abi);
            }
        }
    }
}
