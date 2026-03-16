import sqlite from 'better-sqlite3';
import Logging from '../logging.js';
import Util from '../common/util.js';
import md5 from 'md5';

const DB_PATH = './Data/db.sqlite';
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
            priority INTEGER DEFAULT 0,
            email TEXT DEFAULT '',
            enable INTEGER DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);
        logging.info("Init database table - users");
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

    getUserByEmail(email) {
        return db.prepare(`SELECT * FROM users WHERE email = ?`).get(email);
    }

    getAllUsers(limit = 100, offset = 0) {
        return db.prepare(`SELECT * FROM users ORDER BY id DESC LIMIT ? OFFSET ?`).all(limit, offset);
    }

    existsUserByName(username) {
        try {
            const stmt = db.prepare(`SELECT COUNT(*) AS count FROM users WHERE username = ?`);
            const result = stmt.get(username);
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
            return result.count > 0;
        } catch (error) {
            logging.warning('Failed to check the uuid! (' + error + '}');
            return false;
        }
    }
    
    existsUserByEmail(email) {
        try {
            const stmt = db.prepare(`SELECT COUNT(*) AS count FROM users WHERE email = ?`);
            const result = stmt.get(email);
            return result.count > 0;
        } catch (error) {
            logging.warning('Failed to check the email! (' + error + '}');
            return false;
        }
    }

    checkPassword(username, password) {
        try {
            const user = this.getUserByName(username);
            if (!user) return false;
            
            return util.comparePassword(password, user.password);
        } catch (error) {
            logging.warning('Failed to check the password! (' + error + ')');
            return false;
        }
    }

    addUser(username, password, email = '', enable = 1, priority = null) {
        try {
            const hash = md5(password);
            
            if (priority === null) {
                const userCount = db.prepare(`SELECT COUNT(*) as count FROM users`).get().count;
                priority = (userCount === 0) ? 3 : util.getConfig("settings").auth.register.default_priority || 0;
            }
            
            db.prepare(`INSERT INTO users (username, password, uuid, priority, email, enable) 
                       VALUES (?, ?, ?, ?, ?, ?)`)
              .run(username, hash, util.getUuid(), priority, email, enable);
              
            logging.info("Account created successfully! (" + username + ")");
            return true;
        } catch (error) {
            logging.warning('Failed to create the account! (' + error + ')');
            throw new Error('Failed to create the account! (' + error + ')');
        }
    }

    updateUser(id, updates) {
        try {
            const allowedFields = ['username', 'password', 'email', 'priority', 'enable'];
            const fieldsToUpdate = {};
            
            for (const [key, value] of Object.entries(updates)) {
                if (allowedFields.includes(key)) {
                    fieldsToUpdate[key] = value;
                }
            }
            
            if (Object.keys(fieldsToUpdate).length === 0) {
                throw new Error('No valid fields to update');
            }
            
            if (fieldsToUpdate.password) {
                fieldsToUpdate.password = md5(fieldsToUpdate.password);
            }
            
            const setClause = Object.keys(fieldsToUpdate)
                .map(key => `${key} = ?`)
                .join(', ');
            
            const values = Object.values(fieldsToUpdate);
            values.push(id);
            
            const stmt = db.prepare(`UPDATE users SET ${setClause} WHERE id = ?`);
            const result = stmt.run(...values);
            
            if (result.changes > 0) {
                logging.info(`User ${id} updated successfully`);
                return true;
            } else {
                logging.warning(`User ${id} not found for update`);
                return false;
            }
        } catch (error) {
            logging.warning('Failed to update user! (' + error + ')');
            throw new Error('Failed to update user! (' + error + ')');
        }
    }

    deleteUser(id) {
        try {
            const stmt = db.prepare(`DELETE FROM users WHERE id = ?`);
            const result = stmt.run(id);
            
            if (result.changes > 0) {
                logging.info(`User ${id} deleted successfully`);
                return true;
            } else {
                logging.warning(`User ${id} not found for deletion`);
                return false;
            }
        } catch (error) {
            logging.warning('Failed to delete user! (' + error + ')');
            throw new Error('Failed to delete user! (' + error + ')');
        }
    }

    updateUsername(id, newUsername) {
        return this.updateUser(id, { username: newUsername });
    }

    updatePassword(id, newPassword) {
        return this.updateUser(id, { password: newPassword });
    }

    updateEmail(id, newEmail) {
        return this.updateUser(id, { email: newEmail });
    }

    updatePriority(id, newPriority) {
        return this.updateUser(id, { priority: newPriority });
    }

    updateEnable(id, enable) {
        return this.updateUser(id, { enable: enable ? 1 : 0 });
    }

    getUserCount() {
        try {
            const result = db.prepare(`SELECT COUNT(*) as count FROM users`).get();
            return result.count;
        } catch (error) {
            logging.warning('Failed to get user count! (' + error + ')');
            return 0;
        }
    }

    getEnabledUserCount() {
        try {
            const result = db.prepare(`SELECT COUNT(*) as count FROM users WHERE enable = 1`).get();
            return result.count;
        } catch (error) {
            logging.warning('Failed to get enabled user count! (' + error + ')');
            return 0;
        }
    }

    validateUserCredentials(username, password) {
        try {
            const user = this.getUserByName(username);
            if (!user) {
                return { success: false, message: '用户不存在' };
            }
            
            if (user.enable === 0) {
                return { success: false, message: '用户已被禁用' };
            }
            
            const passwordValid = util.comparePassword(password, user.password);
            if (!passwordValid) {
                return { success: false, message: '密码错误' };
            }
            
            return { 
                success: true, 
                user: {
                    id: user.id,
                    username: user.username,
                    priority: user.priority,
                    email: user.email,
                    uuid: user.uuid
                }
            };
        } catch (error) {
            logging.warning('Failed to validate user credentials! (' + error + ')');
            return { success: false, message: '验证过程出错' };
        }
    }
}