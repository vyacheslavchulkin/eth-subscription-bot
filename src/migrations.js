import {DbBase} from "./repository/DbBase.js";

/**
 * Database migrations script.
 * Creates necessary tables if they don't exist.
 */
const db = DbBase.getDb();

// language=sqlite
db.run(`create table if not exists tokens
        (
            address  text,
            symbol   text,
            decimals integer,
            name     text
        );`);

// language=sqlite
db.run(`create table if not exists subscriptions
        (
            address text,
            chat_id text,
            name    text
        );`);

// language=sqlite
db.run(`create table if not exists abi (
            address text,
            abi text
        );`);

