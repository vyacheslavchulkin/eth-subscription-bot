import {SwapBase} from "./SwapBase.js";
import abiDecode from "abi-decoder";

export class SwapExactETHForTokens extends SwapBase {

    constructor(transaction, receipt) {
        super(transaction, receipt);
    }

    async decode() {
        await this.loadAllABI();
        const decodedLogs = abiDecode.decodeLogs(this.receipt.logs);
        const receivedLog = this.parseReceivedLog(decodedLogs);
        const depositLog = decodedLogs.find(log => log.name === "Deposit");
        return await this.buildResult(depositLog, receivedLog);
    }


    parseReceivedLog(decodedLogs) {
        let transferToInitiatorLog;
        const transferLogs = decodedLogs.filter(log => log.name === "Transfer");

        for (const transferLog of transferLogs) {
            transferLog.events?.forEach(event => {
                if (event.value.toLowerCase() === this.transaction.from.toLowerCase()) {
                    transferToInitiatorLog = transferLog;
                }
            });
        }
        return transferToInitiatorLog;
    }
}
