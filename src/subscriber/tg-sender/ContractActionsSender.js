import {Base} from "./Base.js";

export class ContractActionsSender extends Base {
    constructor(data) {
        super(data);
    }

    async send() {
        const text = this.#buildTextContractAction()
        await this.sendContractActionsToSubscribe(this.data.wallet, this.data.contract, text)
    }


    #buildTextContractAction() {
        return `🛠 <b>Действие в контракте</b> \n` +
            `👤 <a href="https://bscscan.com/address/${this.data.wallet}">${this.data.wallet}</a> \n` +
            `📝 <a href="https://bscscan.com/address/${this.data.contract}">${this.data.contract}</a> \n` +
            `🔗 <a href="https://bscscan.com/tx/${this.data.transactionHash}">Ссылка на транзакцию</a>`
    }
}
