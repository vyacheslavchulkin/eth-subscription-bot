import { DbBase } from "./DbBase.js";

export class TokenRepository extends DbBase {
  static new(address, symbol, decimals, name) {
    this.getDb().run(
      "INSERT INTO tokens (address,  symbol, decimals, name) VALUES (?, ?, ?, ?)",
      [address, symbol, decimals, name],
    );
  }

  static findByAddress(address) {
    return new Promise((resolve, _) => {
      this.getDb().get(
        "SELECT * from tokens WHERE address = ?",
        [address],
        (_e, rows) => resolve(rows),
      );
    });
  }
}
