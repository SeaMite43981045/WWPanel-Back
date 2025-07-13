import sqlite from 'better-sqlite3';
import Logging from '../logging.js';

import DBUser from './dbUser.js';

const DB_PATH = './Data/db.sqlite';
const logging = new Logging();

const dbUser = new DBUser;

const db = sqlite(DB_PATH);

export default class DBInit {
    init() {
        new DBUser().init();
        logging.info("Init database")
    }
}