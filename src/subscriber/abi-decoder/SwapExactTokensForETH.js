import {SwapBase} from "./SwapBase.js";
import abiDecode from "abi-decoder";

export class SwapExactTokensForETH extends SwapBase {

    constructor(transaction, receipt) {
        super(transaction, receipt);
    }

    async decode() {
        await this.loadAllABI();
        const decodedLogs = abiDecode.decodeLogs(this.receipt.logs);
        let depositLog;
        let receivedLog;

        for (const log of decodedLogs) {
            if (log.name === "Transfer") {
                log.events?.forEach(event => {
                    if (event.name === "src" && event.value.toLowerCase() === this.transaction.from.toLowerCase()) {
                        depositLog = log;
                    }
                });
            } else if (log.name === "Withdrawal") {
                receivedLog = log;
            }
        }
        return await this.buildResult(depositLog, receivedLog);
    }
}
