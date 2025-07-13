import moment from 'moment';
import chalk from 'chalk';

let listenedLevel = 1;

export default class Logging {

    logLevel = {
        debug: 0,
        info: 1,
        warning: 2,
        error: 3,
        fatal: 4,
        off: 5
    };

    setListenedLevel(level) {
        listenedLevel = level;
    }

    debug(msg) { // 0
        let _time = moment();
        let _formatted = _time.format("HH:mm:ss");

        if (listenedLevel <= this.logLevel.debug) {
            console.debug(`[${_formatted}] ${chalk.gray(`[DEBUG] ${msg}`)}`);
        }
    }

    info(msg) { // 1
        let _time = moment();
        let _formatted = _time.format("HH:mm:ss");

        if (listenedLevel <= this.logLevel.info) {
            console.info(`[${_formatted}] ${chalk.green(`[INFO] `)}${msg}`);
        }
    }
    
    warning(msg) { // 2
        let _time = moment();
        let _formatted = _time.format("HH:mm:ss");

        if (listenedLevel <= this.logLevel.warning) {
            console.warn(`[${_formatted}] ${chalk.yellow(`[WARNING] `)}${msg}`);
        }
    }

    error(msg) { // 3
        let _time = moment();
        let _formatted = _time.format("HH:mm:ss");

        if (listenedLevel <= this.logLevel.error) {
            console.error(`[${_formatted}] ${chalk.red(`[ERROR] `)}${msg}`);
        }
    }

    fatal(msg) { // 4
        let _time = moment();
        let _formatted = _time.format("HH:mm:ss");
        
        if (listenedLevel <= this.logLevel.fatal) {
            console.error(`[${_formatted}] ${chalk.bgRed.black(`[FATAL] `)}${msg}`);
        }
    }
}