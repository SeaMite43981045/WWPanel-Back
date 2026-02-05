import Logging from '../logging.js';
import si from 'systeminformation';
import os from 'os';
import { stat } from 'fs';
import Util from '../common/util.js';

const logging = new Logging();
const util = new Util();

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
        const cpuUsageMS = 500;
        const t1 = this._getCpuTime();

        await sleep(cpuUsageMS);

        const t2 = this._getCpuTime();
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

    async cpu(_req, res, _next) {
        const cpus = await si.cpu();
        const response = {
            status: 200,
            message: "CPU Details",
            data: {
                amount: os.cpus().length,
                cpu: cpus
            }
        };
        res.status(200).json(response);
    }

    async memoryLayout(_req, res, _next) {
        const memoryLayout = await si.memLayout()
        const memoryNumber = memoryLayout.length
        const response = {
            status: 200,
            message: "Get Memory Layout Successfully!",
            data: {
                memory_number: memoryNumber,
                memory_layout: memoryLayout
            }
        }

        res.status(200).json(response)
    }

    async diskLayout(_req, res, _next) {
        const diskLayout = await si.diskLayout()
        const diskNumber = diskLayout.length
        const response = {
            status: 200,
            message: "Get Disk Layout Successfully!",
            data: {
                disk_number: diskNumber,
                disk_layout: diskLayout
            }
        }

        res.status(200).json(response)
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

    async process(req, res, _next) {
        try {
            if (os.platform() !== 'win32') {
                return res.status(400).json({
                    status: 400,
                    message: "This endpoint is only available on Windows systems"
                });
            }

            let processCount, totalThreads, totalHandles, processes;
            
            try {
                const processesData = await si.processes();
                
                processes = processesData;
                processCount = processesData.all;
                
                const processList = await si.processes();
                
                totalThreads = 0;
                totalHandles = 0;
                
                processList.list.forEach(proc => {
                    totalThreads += proc.threads || 0;
                    totalHandles += proc.handles || 0;
                });
                
            } catch (error) {
                logging.warning('systeminformation failed, falling back to WMIC:', error.message);
                
                const wmicCommand = 'wmic process get ProcessId,ThreadCount,HandleCount /format:csv';
                
                try {
                    const { stdout } = await execAsync(wmicCommand);
                    const lines = stdout.trim().split('\r\n');
                    
                    processCount = 0;
                    totalThreads = 0;
                    totalHandles = 0;
                    
                    for (let i = 2; i < lines.length; i++) {
                        const line = lines[i].trim();
                        if (line) {
                            const parts = line.split(',');
                            if (parts.length >= 4) {
                                const threadCount = parseInt(parts[2]) || 0;
                                const handleCount = parseInt(parts[3]) || 0;
                                
                                totalThreads += threadCount;
                                totalHandles += handleCount;
                                processCount++;
                            }
                        }
                    }
                } catch (wmicError) {
                    logging.error('WMIC command failed:', wmicError);
                    throw new Error('Failed to get process information from system');
                }
            }
            
            const response = {
                status: 200,
                message: "Process Information (Windows)",
                data: {
                    processes: processCount,
                    threads: totalThreads,
                    handles: totalHandles
                }
            };
            
            res.status(200).json(response);
            
        } catch (error) {
            logging.error('获取进程信息失败:', error);
            
            const errorResponse = {
                status: 500,
                message: "Failed to get process information",
                error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
            };
            
            res.status(500).json(errorResponse);
        }
    }

    async graphics(req, res, next) {
        const data = await si.graphics();
        const response = {
            status: 200,
            message: "Graphics monitor",
            data: data
        }

        res.status(200).json(response)
    }
}