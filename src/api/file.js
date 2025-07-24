import fs from 'fs';
import Logging from '../logging.js';
import path from 'path';
import si from 'systeminformation';

const logging = new Logging();
const ignoreFiles = ["pagefile.sys", "System Volume Information", "swapfile.sys", "hiberfil.sys"]

export class File {
    existsPath(path) {
        try {
            const stat = fs.statSync(path);
            return true;
        } catch (err) {
            return false;
        }
    }
    isDirectory(path) {
        try {
            const stat = fs.statSync(path);
            return stat.isDirectory();
        } catch (err) {
            return false;
        }
    }
    async getDirectory(req, res, next) {
        let { dirPath } = req.body;
        let response = {
            status: 200,
            message: '',
            data: {
                errors: {}
            }
        };
        logging.debug("File: Get stat...");
        fs.readdir(dirPath, (err, data) => {
            logging.debug("File: Reading path...");
            if (err) {
                logging.debug("File: No such directories");
                response.status = 404;
                response.message = 'No Directory';
                response.data.errors = {
                    general: "There is no such directories"
                };
                res.status(404).json(response);
                return;
            }

            fs.stat(dirPath, (err, stats) => {
                if (err) {
                    logging.warning(err);
                }
                if (!stats.isDirectory()) {
                    logging.debug("File: Not a directory");
                    response.status = 400;
                    response.message = 'Not Dir';
                    response.data.errors = {
                        general: `${dirPath} is not a directory`
                    };
                    res.json(response);
                    return;
                }
                logging.debug("File: Get stat successfully");
            });

            logging.debug("File: looping...");
            let files = [];
            data.forEach((element, index) => {
                let isDir = false;
                let size = 0;
                let mtimeMs = 0;
                let birthtimeMs = 0;

                let dir = path.join(dirPath, element);
                logging.debug("File: " + dir);
                if (!ignoreFiles.includes(element)) {
                    try {
                        const stat = fs.statSync(dir);
                        isDir = stat.isDirectory();
                        size = stat.size;
                        mtimeMs = stat.mtimeMs;
                        birthtimeMs = stat.birthtimeMs;
                    } catch (err) {
                        logging.error(err);
                    }
                }
                let file = {
                    name: element,
                    path: dir,
                    dir: isDir,
                    size: size,
                    mtimeMs: mtimeMs,
                    birthtimeMs: birthtimeMs
                };
                files.push(file);
            });
            response.message = "Dir ls";
            response.data.files = files;
            res.json(response);
        });
    }

    async createDirectory(req, res, next) {
        const { dirPath } = req.body;
        let response = {
            status: 200,
            message: '',
            data: {
                errors: {}
            }
        };

        logging.debug("File: " + !this.existsPath(dirPath));
        if (!this.existsPath(dirPath)) {
            logging.debug("File: " + dirPath)
            try {
                fs.mkdirSync(dirPath);
                response.message = 'Make Directory Successfully';
                res.json(response);
                return;
            } catch (err) {
                logging.error(err);
                response.status = 500;
                response.message = 'Filed To Make Directory';
                res.json(response);
            }
        } else {
            logging.debug("File: " + this.isDirectory(dirPath));
            if (this.isDirectory(dirPath)) {
                response.status = 400;
                response.message = 'Filed To Make Directory';
                response.data.errors.general = 'Path exists'
                res.json(response);
                return;
            } else {         
                try {
                    fs.mkdirSync(dirPath);
                    response.message = 'Make Directory Successfully';
                    res.json(response);
                    return;
                } catch (err) {
                    logging.error(err);
                    response.status = 500;
                    response.message = 'Filed To Make Directory';
                    res.json(response);
                }
            }
        }
    }
    async getProperties(req, res, next) {
        const { filePath } = req.body;
        let response = {
            status: 200,
            message: "File Properties",
            data: {
                errors: {}
            }
        };
        if (this.existsPath(filePath)) {
            try {
                fs.stat(filePath, (err, stats) => {
                    const atimeMs = stats.atimeMs;
                    const mtimeMs = stats.mtimeMs;
                    const ctimeMs = stats.ctimeMs;
                    const birthtimeMS = stats.birthtimeMs;
                    const uid = stats.uid;
                    const blocks = stats.blocks;
                    const size = stats.size;
                    const isDirectory = stats.isDirectory();
                    const isFile = stats.isFile();
                    const gid = stats.gid;

                    const fileStats = {
                        atimeMs: atimeMs,
                        mtimeMs: mtimeMs,
                        ctimeMs: ctimeMs,
                        birthtimeMS: birthtimeMS,
                        uid: uid,
                        gid: gid,
                        blocks: blocks,
                        size: size,
                        isDirectory: isDirectory,
                        isFile: isFile
                    };

                    response.data.fileStats = fileStats;
                    res.json(response);
                    return;
                });
            } catch (err) {
                response.status = 500;
                response.message = "Server Error";
                res.json(response);
                return;
            }
        } else {
            response.status = 404;
            response.message = "File Not Exists";
            response.data.errors.general = "Not such files or directories";
            res.status(404).json(response);
            return;
        }
    }
    async createFile(req, res, next) {
        const { filePath } = req.body;
        let response = {
            status: 200,
            message: '',
            data: {
                errors: {}
            }
        }

        if (!this.existsPath(filePath)) {
            fs.writeFile(filePath, "", (err) => {
                if (err) {
                    response.status = 500;
                    response.message = 'Fileed To Create File';
                    logging.error(err);
                    res.json(response);
                    return;
                }
            })
            response.message = 'Create File Successfully';
            res.json(response);
            return;
        } else {
            response.status = 400;
            response.message = 'Fileed To Create File';
            response.data.errors.general = 'File exists';
            res.json(response);
            return;
        }
    }

    async getDiskProperties(req, res, next) {
        const data = await si.blockDevices()
        
        const response = {
            status: 200,
            message: "Get Disk Properties",
            data: {
                data: data
            }
        };

        res.status(200).json(response);
    }
}