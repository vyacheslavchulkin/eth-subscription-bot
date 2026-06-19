import sqlite3 from "sqlite3";

export class DbBase {
    static db = new sqlite3.Database("./database.sqlite3");

    /**
     * @returns {sqlite3.Database}
     */
    static getDb() {
        return this.db;
    }
}