import { exec } from "node:child_process";
import DeployUtil from "../common/deployUtil.js";
import downloadManager from "../services/downloadManager.js";
import installManager from "../services/installManager.js";
import Util from "../common/util.js";
import { PYTHON_VERSIONS, JAVA_VERSIONS, NODEJS_VERSIONS, GIT_VERSIONS, SUPPORTED_ENVS } from "../common/envVersions.js";

const deployUtil = new DeployUtil();
const util = new Util();

export class Deploy {
    async getEnvVersion(req, res, _next) {
        const { env } = req.body;
        let response = {
            status: 200,
            message: "",
            data: {
                installed: false,
                version: "",
                errors: {}
            }
        };

        if (!SUPPORTED_ENVS.includes(env)) {
                response.status = 400;;
                response.message = "Get Env Version Failed";
                response.data.errors.general = "不支持的环境类型!";
                res.status(400).json(response);
                return;
        }

        switch (env) {
            case "python":
                response.message = "Get Python Version Successfully";
                exec("python --version", (error, stdout, _stderr) => {
                    if (error) {
                        response.data.installed = false;
                        res.status(200).json(response);
                    } else {
                        response.data.installed = true;
                        response.data.version = stdout.trim().split(" ")[1];
                        res.status(200).json(response);
                    }
                })
                break;
            case "java":
                response.message = "Get Java Version Successfully";
                exec("java -version", (error, _stdout, stderr) => {
                    if (error) {
                        response.data.installed = false;
                        res.status(200).json(response);
                    } else {
                        response.data.installed = true;
                        response.data.version = stderr.split("\r\n")[0].replaceAll('"', '').trim().split(" ")[2];
                        res.status(200).json(response);
                    }
                })
                break;
            case "nodejs":
                response.message = "Get NodeJs Version Successfully";
                exec("node --version", (error, stdout, _stderr) => {
                    if (error) {
                        response.data.installed = false;
                        res.status(200).json(response);
                    } else {
                        response.data.installed = true;
                        response.data.version = stdout.trim();
                        res.status(200).json(response);
                    }
                })
                break;
            case "git":
                response.message = "Get Git Version Successfully";
                exec("git --version", (error, stdout, _stderr) => {
                    if (!error) {
                        response.data.installed = false;
                        res.status(200).json(response);
                    } else {
                        response.data.installed = true;
                        response.data.version = stdout.split(" ")[2].trim();
                        res.status(200).json(response);
                    }
                })
                break;
            case "go":
                response.message = "Get Go Version Successfully";
                exec("go version", (error, stdout, _stderr) => {
                    if (error) {
                        response.data.installed = false;
                        res.status(200).json(response);
                    } else {
                        response.data.installed = true;
                        response.data.version = stdout.split(" ")[2].trim();
                        res.status(200).json(response);
                    }
                })
                break;
        }
    }

    async getEnvList(req, res, _next) {
        const { env } = req.body;
        let response = {
            status: 200,
            message: "",
            data: {}
        }

        if (!SUPPORTED_ENVS.includes(env)) {
                response.status = 400;;
                response.message = "Get Env Versions Failed";
                response.data.errors.general = "不支持的环境类型!";
                res.status(400).json(response);
                return;
        }

        switch (env) {
            case "python":
                response.message = "Get Python Version List Successfully";
                response.data.versions = PYTHON_VERSIONS;
                res.status(200).json(response);
                break;
            case "java":
                response.message = "Get Java Version List Successfully";
                response.data.versions = JAVA_VERSIONS;
                res.status(200).json(response);
                break;
            case "nodejs":
                response.message = "Get NodeJs Version List Successfully";
                response.data.versions = NODEJS_VERSIONS;
                res.status(200).json(response);
                break;
            case "git":
                response.message = "Get Git Version List Successfully";
                response.data.versions = GIT_VERSIONS;
                res.status(200).json(response);
                break;
        }
    }

    async getEnvOptions(req, res, _next) {
        const { env } = req.body;
        let response = {
            status: 200,
            message: "",
            data: {}
        };
        
        if (!SUPPORTED_ENVS.includes(env.toLowerCase())) {
                response.status = 400;
                response.message = "Get Env Option Failed";
                response.data.errors.general = "不支持的环境类型!";
                res.status(400).json(response);
                return;
        }

        const options = util.getConfig("options", {}, `./Resources/Options/${env.toLowerCase()}_install.json`);

        response.message = "Get Env Option Successfully";
        response.data.options = options;
        res.status(200).json(response);
    }

    async downloadEnv(req, res, _next) {
        const { version, env } = req.body;
        const taskId = downloadManager.createDownloadTask(version, env);
        
        res.status(202).json({
            status: 202,
            message: "Download started",
            data: {
                taskId: taskId,
                version: version
            }
        });

        deployUtil._downloadAsync(env, version, taskId);
    }

    async getDownloadProgress(req, res, _next) {
        const { taskId } = req.params;
        
        const task = downloadManager.getProgress(taskId);
        
        if (!task) {
            return res.status(404).json({
                status: 404,
                message: "Download task not found",
                data: null
            });
        }

        res.status(200).json({
            status: 200,
            message: "Get download progress successfully",
            data: {
                taskId: task.id,
                version: task.version,
                type: task.type,
                status: task.status,
                progress: task.progress,
                totalSize: task.totalSize,
                downloadedSize: task.downloadedSize,
                startTime: task.startTime,
                elapsedTime: task.endTime 
                    ? task.endTime - task.startTime
                    : Date.now() - task.startTime,
                filePath: task.filePath,
                error: task.error
            }
        });
    }

    async getAllDownloads(req, res, _next) {
        const downloads = Array.from(downloadManager.downloads.values());
        
        res.status(200).json({
            status: 200,
            message: "Get all downloads successfully",
            data: {
                total: downloads.length,
                active: downloads.filter(d => d.status === 'downloading').length,
                downloads: downloads
            }
        });
    }

    async installEnv(req, res, _next) {
        const { version, env, options } = req.body;
        const taskId = installManager.createInstallTask(version, env);

        res.status(202).json({
            status: 202,
            message: "Installation started",
            data: {
                taskId: taskId,
                version: version
            }
        });

        deployUtil._installAsync(env, version, taskId, options);
    }

    async getInstallProgress(req, res, _next) {
        const { taskId } = req.params;
        
        const task = installManager.getProgress(taskId);
        
        if (!task) {
            return res.status(404).json({
                status: 404,
                message: "Install task not found",
                data: null
            });
        }

        res.status(200).json({
            status: 200,
            message: "Get install progress successfully",
            data: {
                taskId: task.id,
                version: task.version,
                type: task.type,
                status: task.status,
                startTime: task.startTime,
                elapsedTime: task.endTime 
                    ? task.endTime - task.startTime
                    : Date.now() - task.startTime,
                error: task.error
            }
        });
    }

    async getAllInstalls(req, res, _next) {
        const installs = Array.from(installManager.installs.values());
        
        res.status(200).json({
            status: 200,
            message: "Get all installs successfully",
            data: {
                total: installs.length,
                active: installs.filter(d => d.status === 'installing').length,
                installs: installs
            }
        });
    }
}