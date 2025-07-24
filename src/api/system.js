import Logging from '../logging.js';
import si from 'systeminformation'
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

    async hardware(_req, res, _next) {
        const cpu = os.cpus()[0];
        const that = this;
        const cpuUsageMS = 500;
        const t1 = that._getCpuTime();

        await sleep(cpuUsageMS);

        const t2 = that._getCpuTime();
        const idle = t2.idle - t1.idle;
        const total = t2.total - t1.total;
        let usage = (1 - idle / total).toFixed(2);

        const totalmem = (os.totalmem() / 1024 / 1024).toFixed(2);
        const freemem = (os.freemem() / 1024 / 1024).toFixed(2);
        const usedmem = totalmem - freemem;
        const percent = Number((usedmem / totalmem).toFixed(2));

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
                },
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

    info(_req, res, _next) {
        const platform = os.platform();
        const release = os.release();
        const type = os.type();
        const uptime = os.uptime();
        const machine = os.machine();

        const response = {
            status: 200,
            message: "Platform Info",
            data: {
                info: {
                    platform: platform,
                    os: release,
                    type: type,
                    uptime: uptime,
                    machine: machine
                }
            }
        };

        res.status(200).json(response);
    }

    network(req, res, next) {
        si.networkStats().then(data => {
            const response = {
                status: 200,
                message: "Network monitor",
                data: {
                    data
                }
            }

            res.status(200).json(response)
        })
    }
}