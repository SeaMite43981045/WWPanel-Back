import sqlite from 'better-sqlite3';
import Logging from '../logging.js';
import bcrypt from 'bcrypt';
import Util from '../common/util.js';

const DB_PATH = './Data/db.sqlite';
const SALT_ROUNDS = 12;
const logging = new Logging();
const util = new Util();

const db = sqlite(DB_PATH);

export default class DBUser {
    init() {
        db.exec(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            uuid TEXT NOT NULL,
            "group" INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);
        logging.info("Init database table - users");
    }

    checkPassword(username, password) {
        try {
            const user = this.getUserByName(username);
            if (!user) return false;
            
            return bcrypt.compareSync(password, user.password);
        } catch (error) {
            logging.warning('Failed to check the password! (' + error + ')');
            return false;
        }
    }

    addUser(username, password) {
        try {
            const hash = bcrypt.hashSync(password, SALT_ROUNDS);
            
            const userCount = db.prepare(`SELECT COUNT(*) as count FROM users`).get().count;
            const finalGroup = (userCount === 0) ? 3 : 1;
            
            db.prepare(`INSERT INTO users (username, password, uuid, "group") VALUES (?, ?, ?, ?)`)
              .run(username, hash, util.getUuid(), finalGroup);
              
            logging.info("Account created successfully! (" + username + ")");
            return true;
        } catch (error) {
            logging.warning('Failed to create the account! (' + error + ')');
            throw new Error('Failed to create the account! (' + error + ')');
        }
    }
    
    getUserByName(username) {
        return db.prepare(`SELECT * FROM users WHERE username = ?`).get(username);
    }
    getUserById(id) {
        return db.prepare(`SELECT * FROM users WHERE id = ?`).get(id);
    }
    getUserByUUID(uuid) {
        return db.prepare(`SELECT * FROM users WHERE uuid = ?`).get(uuid);
    }
    existsUserByName(username) {
        try {
            const stmt = db.prepare(`SELECT COUNT(*) AS count FROM users WHERE username = ?`);
            const result = stmt.get(username);
            logging.debug(result.count);
            logging.debug(result.count > 0);
            return result.count > 0;
        } catch (error) {
            logging.warning('Failed to check the username! (' + error + '}');
            throw new Error('Failed to check the username! (' + error + '}');
        }
    }
    existsUserById(id) {
        try {
            const stmt = db.prepare(`SELECT COUNT(*) AS count FROM users WHERE id = ?`);
            const result = stmt.get(id);
            logging.debug(result.count);
            logging.debug(result.count > 0);
            return result.count > 0;
        } catch (error) {
            logging.warning('Failed to check the id! (' + error + '}');
            return false;
        }
    }
    existsUserByUUID(uuid) {
        try {
            const stmt = db.prepare(`SELECT COUNT(*) AS count FROM users WHERE uuid = ?`);
            const result = stmt.get(uuid);
            logging.debug(result.count);
            logging.debug(result.count > 0);
            return result.count > 0;
        } catch (error) {
            logging.warning('Failed to check the uuid! (' + error + '}');
            return false;
        }
    }
}