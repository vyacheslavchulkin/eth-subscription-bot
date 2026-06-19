import axios from "axios";

export class ScanAdapter {
    static _apiKey;
    static _baseUrl;

    static set apiKey(value) {
        this._apiKey = value;
    }

    static set baseUrl(value) {
        this._baseUrl = value;
    }

    static async getABI(address) {
        const res = await axios.get(this._baseUrl, {
            params: {
                module: "contract",
                action: "getabi",
                address: address,
                apikey: this._apiKey
            }
        })
        return res.data?.status === "1" ? JSON.parse(res.data?.result) : null;
    }
}
