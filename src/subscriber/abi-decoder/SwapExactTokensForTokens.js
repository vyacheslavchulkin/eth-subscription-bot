import abiDecode from "abi-decoder";
import {SwapBase} from "./SwapBase.js";

export class SwapExactTokensForTokens extends SwapBase {
    constructor(transaction, receipt) {
        super(transaction, receipt);
    }

    async decode() {
        await this.loadAllABI();
        const decodedLogs = abiDecode.decodeLogs(this.receipt.logs);

        let depositLog;
        let receivedLog;

        for (const log of decodedLogs) {
            log.events?.find((event) => {
                if (event.name === "from" && event.value.toLowerCase() === this.transaction.from.toLowerCase()) {
                    depositLog = log;
                }
                if (event.name === "to" && event.value.toLowerCase() === this.transaction.from.toLowerCase()) {
                    receivedLog = log;
                }
            })
        }

        if (!decodedLogs || !receivedLog) {
            return null
        }

        return await this.buildResult(depositLog, receivedLog);
    }
}
