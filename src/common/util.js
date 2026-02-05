import crypto from 'crypto';
import fs from 'fs';
import performance from 'performance';
import Logging from '../logging.js';
import md5 from 'md5';
import iconv from 'iconv-lite';

const logging = new Logging();

export default class Util {
    getUuid() {
        if (typeof crypto === 'object') {
            if (typeof crypto.randomUUID === 'function') {
            return crypto.randomUUID();
            }
            if (typeof crypto.getRandomValues === 'function' && typeof Uint8Array === 'function') {
            const callback = (c) => {
                const num = Number(c);
                return (num ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (num / 4)))).toString(16);
            };
            return ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, callback);
            }
        }
        let timestamp = new Date().getTime();
        let perforNow = (typeof performance !== 'undefined' && performance.now && performance.now() * 1000) || 0;
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            let random = Math.random() * 16;
            if (timestamp > 0) {
                random = (timestamp + random) % 16 | 0;
                timestamp = Math.floor(timestamp / 16);
            } else {
                random = (perforNow + random) % 16 | 0;
                perforNow = Math.floor(perforNow / 16);
            }
            return (c === 'x' ? random : (random & 0x3) | 0x8).toString(16);
        });
    };

    fileExists(path) {
        try {
            fs.accessSync(path, constants.F_OK);
            return true;
        } catch (err) {
            return false
        }
    }

    initConfig() {
        const path = "./Data/config.json";

        try {
            fs.readFileSync(path);
        } catch (ignore) {
            fs.writeFileSync(path, `{
  "server": {
    "front": ["http://localhost:23793"],
    "back": {
      "port": 23794
    }
  }
}`);
        }
    }
    getConfig(key = "", def = undefined, _path = "./Data/config.json") {
        const path = _path;
        const configData = fs.readFileSync(path);
        const config = JSON.parse(configData.toString());
        const keys = key.split('.');
        
        if (keys.length === 0) {
            throw new Error("Invalid path!");
        }

        let value = config;
        for (let i = 0; i < keys.length; i++) {
            const key = keys[i];
            logging.debug(key);
            logging.debug(JSON.stringify(value));
            try {
                value = value[key];
            } catch {
                value = def;
            }
        }
        return value
    }
    setConfig(key, val, _path = "./Data/config.json") {
        let config = {};
        const path = _path;
        const configData = fs.readFileSync(path);
        config = JSON.parse(configData.toString());
        const keys = key.split('.');

        if (keys.length === 0) {
            throw new Error("Invalid path!");
        }

        let current = config;
        for (let i = 0; i < keys.length - 1; i++) {
            const k = keys[i];
            if (current[k] === null || typeof current[k] !== 'object') {
                current[k] = {};
            }
            current = current[k];
        }

        const finalKey = keys[keys.length - 1];
        current[finalKey] = val;

        try {
            fs.writeFileSync(path, JSON.stringify(config, null, 2));
        } catch (err) {
            throw logging.error(`Failed to save the configuration: ${err.message}`);
        }
    }
    comparePassword(text, hash) {
        const newHash = md5(text);
        if (newHash === hash) {
            return true;
        } else {
            return false;
        }
    }
}