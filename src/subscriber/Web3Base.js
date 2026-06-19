import Web3 from "web3";

export class Web3Base {
    static _web3 = null;

    /**
     * @returns {Web3}
     */
    static get web3() {
        return this._web3;
    }

    static set web3(value) {
        this._web3 = value;
    }

    static async getTimestampFromBlock(blockNumber) {
        const block = await this.web3.eth.getBlock(blockNumber);
        return block.timestamp;
    }

    static async isContract(address) {
        const code = await this.web3.eth.getCode(address);
        return code !== "0x";
    }
}