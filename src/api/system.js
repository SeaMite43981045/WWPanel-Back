import { info } from 'console';
import Logging from '../logging.js';
import os from 'os';

const logging = new Logging();

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export class System {
    _getCpuTime() {
        const cpus = os.cpus();
        let user = 0, nice = 0, sys = 0, idle = 0, irq = 0, total = 0;

        for (let cpu in cpus) {
            const times = cpus[cpu].times;
            user += times.user;
            nice += times.nice;
            sys += times.sys;
            idle += times.idle;
            irq += times.irq;
        }

        total += user + nice + sys + idle + irq;

        return {
            user,
            sys,
            idle,
            total,
        };
    }

    async cpu(req, res, next) {
        const cpu = os.cpus()[0];
        const that = this;
        const cpuUsageMS = 500;
        const t1 = that._getCpuTime();

        await sleep(cpuUsageMS);

        const t2 = that._getCpuTime();
        const idle = t2.idle - t1.idle;
        const total = t2.total - t1.total;
        let usage = (1 - idle / total).toFixed(2);

        const response = {
            status: 200,
            message: "CPU Info",
            data: {
                cpu: {
                    info: {
                        model: cpu.model,
                        speed: cpu.speed,
                        times: cpu.times                    
                    },
                    resources: {
                        idle: idle,
                        total: total,
                        usage: usage
                    }
                }
            }
        };

        res.json(response);
    }

    platform(req, res, next) {
        const platform = os.platform();
        const response = {
            status: 200,
            message: "Platform Info",
            data: {
                platform: {
                    info: {
                        platform: platform
                    }
                }
            }
        };

        res.json(response);
    }

    release(req, res, next) {
        const release = os.release();
        const response = {
            status: 200,
            message: "Release Info",
            data: {
                release: {
                    info: {
                        os: release
                    }
                }
            }
        };

        res.json(response);
    }

    type(req, res, next) {
        const type = os.type();
        const response = {
            status: 200,
            message: "Type Info",
            data: {
                type: {
                    info: {
                        type: type
                    }
                }
            }
        };

        res.json(response);
    }

    uptime(req, res, next) {
        const uptime = os.uptime();
        const response = {
            status: 200,
            message: "Uptime Info",
            data: {
                uptime: {
                    info: {
                        uptime: uptime
                    }
                }
            }
        };

        res.json(response)
    }

    machine(req, res, next) {
        const machine = os.machine();
        const response = {
            status: 200,
            message: "Machine Info",
            data: {
                machine: {
                    info: {
                        machine: machine
                    }
                }
            }
        };

        res.json(response);
    }

    memory(req, res, next) {
        const totalmem = (os.totalmem() / 1024 / 1024).toFixed(2);
        const freemem = (os.freemem() / 1024 / 1024).toFixed(2);
        const usedmem = totalmem - freemem;
        const percent = (usedmem / totalmem).toFixed(2);
        const response = {
            status: 200,
            message: "Memory Info",
            data: {
                memory: {
                    resources: {
                        total: totalmem,
                        free: freemem,
                        usage: usedmem,
                        percent: percent
                    }
                }
            }
        };

        res.json(response);
    }
}