import axios from "axios";
import fs from 'fs';
import path from "path";
import downloadManager from "../services/downloadManager.js";
import Logging from "../logging.js";
import { spawn } from "child_process";
import Util from "./util.js";
import installManager from "../services/installManager.js";

const logging = new Logging();
const util = new Util();

const PYTHON_BASE_URL = "https://www.python.org/ftp/python/%s/python-%s-amd64.exe";
const JAVA_BASE_URL = "https://builds.openlogic.com/downloadJDK/openlogic-openjdk-jre/%s/openlogic-openjdk-jre-%s-windows-x64.msi";
const NODEJS_BASE_URL = "https://npmmirror.com/mirrors/node/%s/node-%s-x64.msi";
const GIT_BASE_URL = "https://github.com/git-for-windows/git/releases/download/v%s.windows.1/Git-%s-64-bit.exe";

export default class DeployUtil {

    constructSetupPath(env, version) {
        switch (env) {
            case "python":
                return `.\\Downloads\\python-${version}-amd64.exe`;
            case "java":
                return `.\\Downloads\\openlogic-openjdk-jre-${version}-windows-x64.msi`;
            case "nodejs":
                return `.\\Downloads\\node-${version}-x64.msi`;
            case "git":
                return `.\\Downloads\\Git-${version}-64-bit.exe`;
            default:
                logging.error(`Unsupported environment type: ${env}`);
                return null;
        }
    }
    
    async _installAsync(env, version, taskId, options=[]) {
        const setupPath = this.constructSetupPath(env, version);

        const installProcess = spawn(setupPath, options, 
            {
                detached: true,
                stdio: 'ignore',
                windowsHide: true
            }
        );
        logging.info(`Starting installation ${env} ${version}, taskId: ${taskId}`);

        installProcess.unref();

        installProcess.on('error', (err) => {
            installManager.failinstall(taskId, err);
            logging.error(`Installation failed: ${err.message}`);
        });

        installProcess.on('exit', (code, signal) => {
            logging.info(`Installation process exited with code ${code}, signal: ${signal}`);

            setTimeout(() => {
                if (code === 0) {
                    installManager.completeInstall(taskId);
                    logging.info(`Installation completed successfully for taskId: ${taskId}`);
                } else {
                    const error = new Error(`Installation failed with exit code: ${code}`);
                    installManager.failinstall(taskId, error);
                    logging.error(`Installation failed: ${code}`);
                }
            }, 100);
        })
    }

    async _downloadAsync(env, version, taskId) {
        const downloadDir = "./downloads";
        if (!fs.existsSync(downloadDir)) {
            fs.mkdirSync(downloadDir, { recursive: true });
        }

        let url;
        let fileName;

        switch (env) {
            case "python":
                url = PYTHON_BASE_URL.replaceAll("%s", version);
                fileName = `python-${version}-amd64.exe`;
                break;
            case "java":
                url = JAVA_BASE_URL.replaceAll("%s", version);
                fileName = `openlogic-openjdk-jre-${version}-windows-x64.msi`;
                break;
            case "nodejs":
                url = NODEJS_BASE_URL.replaceAll("%s", version);
                fileName = `node-${version}-x64.msi`;
                break;
            case "git":
                url = GIT_BASE_URL.replaceAll("%s", version);
                fileName = `Git-${version}-64-bit.exe`;
                break;
            default:
                logging.error(`Unsupported environment type: ${env}`);
                downloadManager.failDownload(taskId, new Error("Unsupported environment type"));
                return;
        }
        
        const filePath = path.join(downloadDir, fileName);
        
        try {
            logging.info(`Starting download ${env} ${version}, taskId: ${taskId}`);
            
            const response = await axios({
                method: 'GET',
                url: url,
                responseType: 'stream',
                onDownloadProgress: (progressEvent) => {
                    if (progressEvent.total) {
                        const progress = Math.round((progressEvent.loaded / progressEvent.total) * 100);
                        downloadManager.updateProgress(
                            taskId,
                            progress,
                            progressEvent.total,
                            progressEvent.loaded
                        );
                    }
                }
            });

            const writer = fs.createWriteStream(filePath);
            response.data.pipe(writer);

            await new Promise((resolve, reject) => {
                writer.on('finish', () => {
                    writer.close();
                    logging.info(`Download completed: ${filePath}`);
                    downloadManager.completeDownload(taskId, filePath);
                    resolve();
                });
                
                writer.on('error', (err) => {
                    fs.unlink(filePath, () => {});
                    downloadManager.failDownload(taskId, err);
                    reject(err);
                });
            });

        } catch (err) {
            downloadManager.failDownload(taskId, err);
            logging.error(`Download failed: ${err.message}`);
        }
    }
}