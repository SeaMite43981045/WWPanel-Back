import fs from 'fs';
import Logging from '../logging.js';
import path from 'path';
import si from 'systeminformation';
import Util from '../common/util.js';

const logging = new Logging();
const util = new Util();
const ignoreFiles = ["pagefile.sys", "System Volume Information", "swapfile.sys", "hiberfil.sys"];

const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg', 'ico'];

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
    
    isAudioFile(filePath) {
        const audioExtensions = ['mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac', 'wma'];
        const extension = path.extname(filePath).toLowerCase().replace('.', '');
        return audioExtensions.includes(extension);
    }
    
    getMimeType(filePath) {
        const extension = path.extname(filePath).toLowerCase().replace('.', '');
        
        switch (extension) {
            case 'mp3': return 'audio/mpeg';
            case 'wav': return 'audio/wav';
            case 'ogg': return 'audio/ogg';
            case 'flac': return 'audio/flac';
            case 'm4a': return 'audio/mp4';
            case 'aac': return 'audio/aac';
            case 'wma': return 'audio/x-ms-wma';
        }
        
        switch (extension) {
            case 'jpg': case 'jpeg': return 'image/jpeg';
            case 'png': return 'image/png';
            case 'gif': return 'image/gif';
            case 'bmp': return 'image/bmp';
            case 'webp': return 'image/webp';
            case 'svg': return 'image/svg+xml';
            case 'ico': return 'image/x-icon';
        }
        
        switch (extension) {
            case 'txt': return 'text/plain';
            case 'html': case 'htm': return 'text/html';
            case 'css': return 'text/css';
            case 'js': return 'text/javascript';
            case 'json': return 'application/json';
            case 'pdf': return 'application/pdf';
            case 'zip': return 'application/zip';
            case 'rar': return 'application/x-rar-compressed';
            case 'doc': return 'application/msword';
            case 'docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
            case 'xls': return 'application/vnd.ms-excel';
            case 'xlsx': return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
            case 'ppt': return 'application/vnd.ms-powerpoint';
            case 'pptx': return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
            case 'exe': return 'application/x-msdownload';
            case 'dll': return 'application/x-msdownload';
        }
        
        return 'application/octet-stream';
    }
    
    async downloadFile(req, res, next) {
        const { filePath } = req.body;
        let response = {
            status: 200,
            message: "Download File",
            data: {
                errors: {}
            }
        };

        logging.debug(`File: Downloading file: ${filePath}`);

        if (!this.existsPath(filePath)) {
            response.status = 404;
            response.message = "File Not Exists";
            response.data.errors.general = "File does not exist";
            res.status(404).json(response);
            return;
        }

        try {
            const stats = fs.statSync(filePath);
            
            if (stats.isDirectory()) {
                response.status = 400;
                response.message = "Cannot Download Directory";
                response.data.errors.general = "Cannot download a directory";
                res.status(400).json(response);
                return;
            }

            const fileName = path.basename(filePath);
            const mimeType = this.getMimeType(filePath);
            const fileSize = stats.size;

            res.setHeader('Content-Type', mimeType);
            res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
            res.setHeader('Content-Length', fileSize);
            res.setHeader('Cache-Control', 'no-cache');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');

            const fileStream = fs.createReadStream(filePath);
            
            fileStream.on('error', (error) => {
                logging.error(`Error reading file stream: ${error}`);
                if (!res.headersSent) {
                    response.status = 500;
                    response.message = "Server Error";
                    response.data.errors.general = "Error reading file";
                    res.status(500).json(response);
                }
            });

            fileStream.pipe(res);

            logging.info(`File downloaded: ${filePath}, size: ${fileSize} bytes, type: ${mimeType}`);

        } catch (err) {
            logging.error(`Error downloading file: ${err}`);
            response.status = 500;
            response.message = "Server Error";
            response.data.errors.general = err.message;
            res.status(500).json(response);
        }
    }

    async getAudioUrl(req, res, next) {
        const { filePath } = req.body;
        let response = {
            status: 200,
            message: "Get Audio URL",
            data: {
                errors: {}
            }
        };

        logging.debug(`File: Getting audio URL for: ${filePath}`);

        if (!this.existsPath(filePath)) {
            response.status = 404;
            response.message = "File Not Exists";
            response.data.errors.general = "File does not exist";
            res.status(404).json(response);
            return;
        }

        try {
            const stats = fs.statSync(filePath);
            
            if (!this.isAudioFile(filePath)) {
                response.status = 400;
                response.message = "Not an Audio File";
                response.data.errors.general = "The file is not a supported audio format";
                res.status(400).json(response);
                return;
            }

            const fileName = path.basename(filePath);
            const mimeType = this.getMimeType(filePath);
            const fileSize = stats.size;

            response.data = {
                fileName: fileName,
                mimeType: mimeType,
                fileSize: fileSize,
            };

            res.status(200).json(response);
            
        } catch (err) {
            logging.error(`Error getting audio URL: ${err}`);
            response.status = 500;
            response.message = "Server Error";
            response.data.errors.general = err.message;
            res.status(500).json(response);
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
    
    async getFileProperties(req, res, next) {
        const { path } = req.body;
        let response = {
            status: 200,
            message: "File Properties",
            data: {
                errors: {}
            }
        };
        if (this.existsPath(path)) {
            try {
                fs.stat(path, (err, stats) => {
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
        const { path } = req.body;
        let response = {
            status: 200,
            message: '',
            data: {
                errors: {}
            }
        }

        if (!this.existsPath(path)) {
            fs.writeFile(path, "", (err) => {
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

    async deleteFile(req, res, next) {
        const { path } = req.body;
        let response = {
            status: 200,
            message: '',
            data: {
                errors: {}
            }
        }

        logging.debug(`File: Deleting path: ${path}`);

        try {
            if (!this.existsPath(path)) {
                response.status = 404;
                response.message = 'Failed To Delete';
                response.data.errors.general = 'File or directory does not exist';
                res.status(404).json(response);
                return;
            }

            const stats = fs.statSync(path);
            
            if (stats.isDirectory()) {
                fs.rmSync(path, { recursive: true, force: false });
                response.message = 'Directory deleted successfully';
            } else {
                fs.unlinkSync(path);
                response.message = 'File deleted successfully';
            }
            
            res.status(200).json(response);
            
        } catch (err) {
            logging.error(`Error deleting path: ${err}`);
            response.status = 500;
            response.message = 'Failed To Delete';
            response.data.errors.general = err.message;
            res.status(500).json(response);
        }
    }

    async renameFile(req, res, next) {
        const { oldPath, newPath } = req.body;
        let response = {
            status: 200,
            message: "Rename File",
            data: {
            errors: {}
            }
        };

        logging.debug(`File: Renaming from ${oldPath} to ${newPath}`);

        if (!this.existsPath(oldPath)) {
            response.status = 404;
            response.message = "Source File Not Exists";
            response.data.errors.general = "Source file does not exist";
            res.status(404).json(response);
            return;
        }

        if (this.existsPath(newPath)) {
            response.status = 400;
            response.message = "Target File Already Exists";
            response.data.errors.general = "Target file already exists";
            res.status(400).json(response);
            return;
        }

        try {
            fs.renameSync(oldPath, newPath);
            response.message = "Rename Successfully";
            res.status(200).json(response);
        } catch (err) {
            logging.error(`Error renaming file: ${err}`);
            response.status = 500;
            response.message = "Rename Failed";
            response.data.errors.general = "Failed to rename file or directory";
            res.status(500).json(response);
        }
    }

    async getFileContent(req, res, next) {
        const { path } = req.body;
        let response = {
            status: 200,
            message: "Get File Content",
            data: {
                errors: {}
            }
        }

        if (this.existsPath(path)) {
            const content = fs.readFileSync(path);
            response.data.content = content.toString();
            res.status(200).json(response);
            return;
        } else {
            response.status = 404;
            response.message = "File Not Exists";
            response.data.errors.general = "Not such files or directories";
            res.status(404).json(response);
            return;
        }
    }
    
    async writeFileContent(req, res, next) {
        const { path, content } = req.body;
        let response = {
            status: 200,
            message: "Write File Content",
            data: {
                errors: {}
            }
        }

        if (this.existsPath(path)) {
            fs.writeFileSync(path, content);
            res.status(200).json(response);
            return;
        } else {
            response.status = 404;
            response.message = "File Not Exists";
            response.data.errors.general = "Not such files or directories";
            res.status(404).json(response);
            return;
        }
    }

    async getDiskProperties(req, res, next) {
        try {
            const devices = await si.blockDevices();
            
            const fixedDevices = devices.map(device => {
                const fixedDevice = { ...device };
                
                if (fixedDevice.label) {
                    fixedDevice.label = this.fixChineseEncoding(fixedDevice.label);
                }
                
                if (fixedDevice.name) {
                    fixedDevice.name = this.fixChineseEncoding(fixedDevice.name);
                }
                
                return fixedDevice;
            });
            
            const response = {
                status: 200,
                message: "Get Disk Properties",
                data: {
                    data: fixedDevices
                }
            };

            res.status(200).json(response);
        } catch (error) {
            logging.error(`Error getting disk properties: ${error}`);
            const response = {
                status: 500,
                message: "Server Error",
                data: {
                    errors: { general: error.message }
                }
            };
            res.status(500).json(response);
        }
    }

    fixChineseEncoding(text) {
        if (!text || typeof text !== 'string') return text;
        
        if (/[\u4e00-\u9fa5]/.test(text)) {
            return text;
        }
        
        const encodings = [
            { from: 'utf8', to: 'gbk' },
            { from: 'utf8', to: 'gb2312' },
            { from: 'utf8', to: 'cp936' },
            { from: 'latin1', to: 'gbk' },
            { from: 'binary', to: 'gbk' },
            { from: 'utf16le', to: 'gbk' },
            { from: 'ucs2', to: 'gbk' }
        ];
        
        for (const { from, to } of encodings) {
            try {
                const buffer = Buffer.from(text, from);
                const decoded = iconv.decode(buffer, to);
                
                if (/[\u4e00-\u9fa5]/.test(decoded)) {
                    return decoded;
                }
            } catch (e) {
                continue;
            }
        }
        
        return text;
    }

    isImageFile(filePath) {
        const extension = path.extname(filePath).toLowerCase().replace('.', '');
        return imageExtensions.includes(extension);
    }

    async getImageBase64(req, res, next) {
        const { filePath } = req.body;
        let response = {
            status: 200,
            message: "Get Image Base64",
            data: {
                errors: {}
            }
        };

        logging.debug(`File: Getting image base64 for: ${filePath}`);

        if (!this.existsPath(filePath)) {
            response.status = 404;
            response.message = "File Not Exists";
            response.data.errors.general = "No such file";
            res.status(404).json(response);
            return;
        }

        if (!this.isImageFile(filePath)) {
            response.status = 400;
            response.message = "Not an Image File";
            response.data.errors.general = "The file is not a supported image format";
            res.status(400).json(response);
            return;
        }

        try {
            const imageBuffer = fs.readFileSync(filePath);
            
            const extension = path.extname(filePath).toLowerCase().replace('.', '');
            
            let mimeType = 'image/jpeg';
            switch (extension) {
                case 'png':
                    mimeType = 'image/png';
                    break;
                case 'gif':
                    mimeType = 'image/gif';
                    break;
                case 'bmp':
                    mimeType = 'image/bmp';
                    break;
                case 'webp':
                    mimeType = 'image/webp';
                    break;
                case 'svg':
                    mimeType = 'image/svg+xml';
                    break;
                case 'ico':
                    mimeType = 'image/x-icon';
                    break;
                case 'jpg':
                case 'jpeg':
                default:
                    mimeType = 'image/jpeg';
            }

            const base64Data = imageBuffer.toString('base64');
            const dataUrl = `data:${mimeType};base64,${base64Data}`;

            response.data = {
                base64: base64Data,
                mimeType: mimeType,
                dataUrl: dataUrl,
                fileName: path.basename(filePath),
                fileSize: imageBuffer.length
            };

            res.status(200).json(response);
            
        } catch (err) {
            logging.error(`Error reading image file: ${err}`);
            response.status = 500;
            response.message = "Server Error";
            response.data.errors.general = "Failed to read image file";
            res.status(500).json(response);
        }
    }
}