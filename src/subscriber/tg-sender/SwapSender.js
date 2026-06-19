import {Base} from "./Base.js";

export class SwapSender extends Base {
    constructor(data) {
        super(data);
    }

    async send() {
        const text = this.#buildTextSwap();
        await this.sendContractActionsToSubscribe(this.data.wallet, this.data.contract, text);
    }

    #buildTextSwap() {
        console.log(this.data)
        const depositedLabel = this.buildTokenLabel({
            address: this.data.depositedToken,
            symbol: this.data.depositedTokenSymbol,
            name: this.data.depositedTokenName
        });

        const receivedLabel = this.buildTokenLabel({
            address: this.data.receivedToken,
            symbol: this.data.receivedTokenSymbol,
            name: this.data.receivedTokenName
        });

        const dateTimeTransaction = new Date(this.data.timestamp * 1000).toUTCString();
        return `🔄 <b>️Новый обмен</b> \n` +
            `👤 <a href="https://bscscan.com/address/${this.data.wallet}">${this.data.wallet}</a> \n\n` +
            `${this.data.depositedAmount} ($${this.data.depositedUDSValue}) ${depositedLabel}\n` +
            `⬇️\n` +
            `${this.data.receivedTokenAmount} ($${this.data.receivedUDSValue}) ${receivedLabel}\n\n` +
            `⏰ ${dateTimeTransaction} \n` +
            `🔗 <a href="https://bscscan.com/tx/${this.data.transactionHash}">Ссылка на транзакцию</a>`;
    }
}
