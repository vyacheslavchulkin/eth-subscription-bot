import {TokenRepository} from "../repository/Token.js";
import {Web3Base} from "./Web3Base.js";

export class Token {
    constructor(address) {
        this.address = address;
    }

    /**
     * Calculates the USD value of a token amount
     * @param {number} value - The token amount
     * @returns {Promise<string>} The USD value as a string with 2 decimal places
     */
    async calculateUSDValue(value) {
        const tokenInto = await this.getTokenInfo();
        const BNBPrice = await this.getBNBPrice();
        const tokenBNBPrice = await this.#getTokenToBNBPrice(tokenInto.decimals);
        return (value * BNBPrice * tokenBNBPrice).toFixed(2);
    }

    /**
     * Gets token information from cache or fetches from blockchain
     * @returns {Promise<Object>} Token information including address, symbol, decimals, and name
     */
    async getTokenInfo() {
        const tokenInfo = await TokenRepository.findByAddress(this.address);
        return tokenInfo || await this.#fetchTokenInfo();
    }

    /**
     * Gets the current BNB price in USD
     * @returns {Promise<number>} The BNB price in USD
     */
    async getBNBPrice() {
        const amount = Web3Base.web3.utils.toWei("1", "ether");
        return await this.#tokensConverter(amount, this.BNBTokenAddress, this.USDTokenAddress);
    }

    /**
     * Gets the token to BNB conversion rate
     * @private
     * @param {number} decimal - The token decimals
     * @returns {Promise<number>} The conversion rate
     */
    async #getTokenToBNBPrice(decimal) {
        if (this.address.toLowerCase() === '0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c') {
            return 1;
        }

        const value = Token.#setDecimals(1, decimal);
        return await this.#tokensConverter(value, this.address, this.BNBTokenAddress);
    }

    /**
     * Fetches token information directly from the blockchain
     * @private
     * @returns {Promise<Object>} Token information
     */
    async #fetchTokenInfo() {
        const eth = Web3Base.web3.eth;
        const tokenContract = new eth.Contract(this.tokenABI, this.address);
        const symbol = await tokenContract.methods.symbol().call();
        const decimals = await tokenContract.methods.decimals().call();
        const name = await tokenContract.methods.name().call();
        await TokenRepository.new(this.address, symbol, decimals, name);

        return {address: this.address, symbol: symbol, decimals: decimals, name: name};
    }

    async #tokensConverter(amount, fromAddress, toAddress) {
        const web3 = Web3Base.web3;
        const router = await new web3.eth.Contract(this.pancakeSwapAbi, this.pancakeSwapContract);
        try {
            // noinspection JSUnresolvedFunction
            const amountOut = await router.methods.getAmountsOut(amount, [fromAddress, toAddress]).call();
            return web3.utils.fromWei(amountOut[1]);
        } catch (e) {
            return amount;
        }
    }

    static #setDecimals(value, decimal) {
        value = value.toString();
        let numberAbs = value.split('.')[0]
        let numberDecimals = value.split('.')[1] ? value.split('.')[1] : '';
        while (numberDecimals.length < decimal) {
            numberDecimals += "0";
        }
        return numberAbs + numberDecimals;
    }

    tokenABI = [
        {
            "inputs": [],
            "name": "decimals",
            "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
            "stateMutability": "view",
            "type": "function"
        },
        {
            "inputs": [],
            "name": "name",
            "outputs": [{"internalType": "string", "name": "", "type": "string"}],
            "stateMutability": "view",
            "type": "function"
        },
        {
            "inputs": [],
            "name": "symbol",
            "outputs": [{"internalType": "string", "name": "", "type": "string"}],
            "stateMutability": "view",
            "type": "function"
        }
    ];

    pancakeSwapAbi = [
        {
            "inputs": [
                {"internalType": "uint256", "name": "amountIn", "type": "uint256"},
                {"internalType": "address[]", "name": "path", "type": "address[]"}
            ],
            "name": "getAmountsOut",
            "outputs": [{"internalType": "uint256[]", "name": "amounts", "type": "uint256[]"}],
            "stateMutability": "view",
            "type": "function"
        }
    ];


    BNBTokenAddress = "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c";
    USDTokenAddress = "0x55d398326f99059fF775485246999027B3197955";
    pancakeSwapContract = "0x10ED43C718714eb63d5aA57B78B54704E256024E".toLowerCase();

}
