import express from 'express';
import Logging from './logging.js';
import DBInit from './database/dbInit.js';
import cookieParser from 'cookie-parser';
import Util from './common/util.js';
import jwt from 'jsonwebtoken';
import RouteManager from './services/routeManager.js';
import { PermissionLevel, unauthAllowedUrl, unauthorizedResponse, unloginAllowedUrl } from './services/routeManager.js';

const app = express();
const logging = new Logging();
const dbInit = new DBInit();
const util = new Util();
const routeManager = new RouteManager();

logging.setListenedLevel(logging.logLevel.info);

// configuration initial
util.initConfig();

const frontAddrs = util.getConfig("server.front");

logging.debug(frontAddrs);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(util.getConfig('api_key')));
app.use((req, res, next) => {
    const origin = req.headers.origin;
    const fronts = util.getConfig("server.front", [])

    if (origin && fronts.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Api-Key');
        res.setHeader('Vary', 'Origin');
    }
    
    if (req.method === 'OPTIONS') {
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Api-Key');
        return res.sendStatus(200);
    }
  
    next();
})

import { router } from './exts.js';
import { Auth } from './api/auth.js';
import { System } from './api/system.js';
import { File } from './api/file.js';
import { Node } from './api/node.js';
import { Deploy } from './api/deploy.js';
import { User } from './api/user.js';

const api_auth = new Auth();
const api_system = new System();
const api_file = new File();
const api_node = new Node();
const api_deploy = new Deploy();
const api_user = new User();

router.all("*splat", function (req, res, next) {
  const method = req.method;
  const path = req.path;
  const host = req.ip;

  logging.info(`${method.toUpperCase()} - ${path} ${host}`);

  logging.debug(path.split('/'));

  const authHeader = req.header('Authorization');
  const token = authHeader && authHeader.split(' ')[1];
  const _apiKey = req.header('Api-Key');

  if (unauthAllowedUrl.includes(path)) {
    next();
    return;
  }
  if (!_apiKey) {
    res.status(401).json(unauthorizedResponse);
    return;
  } else {
    const apiKey = util.getConfig('api_key');

    if (_apiKey !== apiKey) {
      res.status(401).json(unauthorizedResponse);
      return;
    }
    if (unloginAllowedUrl.includes(path)) {
      next();
      return;
    }
    if (token) {
      try {
        const decoded = jwt.verify(token, apiKey);

        if (decoded.exp < Date.now() / 1000) {
          return res.status(401).json(unauthorizedResponse);
        }

        req.user = {
          userId: decoded.userId,
          username: decoded.username,
          role: decoded.role
        }
      } catch (err) {
        logging.warning('Failed to verify the token! (' + err + ')');
        return res.status(401).json(unauthorizedResponse);
      }
    } else {
      res.status(401).json(unauthorizedResponse)
      return;
    }
  }

  next();
})

app.use((req, res, next) => routeManager.permissionCheck(req, res, next));

routeManager.registerRoute('/auth/login', 'POST', api_auth.login, PermissionLevel.GUEST, false);
routeManager.registerRoute('/auth/register', 'POST', api_auth.register, PermissionLevel.GUEST, false);

routeManager.registerRoute('/user/check-permission', 'POST', api_user.checkPermission.bind(api_user), PermissionLevel.GUEST, false);
routeManager.registerRoute('/user/check-url-permission', 'POST', api_user.checkUrlPermission.bind(api_user), PermissionLevel.GUEST, false);
routeManager.registerRoute('/user/get-user-by-uuid', 'POST', api_user.getUserByUuid.bind(api_user), PermissionLevel.OPERATOR, true);
routeManager.registerRoute('/user/get-user-by-id', 'POST', api_user.getUserById.bind(api_user), PermissionLevel.OPERATOR, true);
routeManager.registerRoute('/user/get-user-by-name', 'POST', api_user.getUserByName.bind(api_user), PermissionLevel.OPERATOR, true);
routeManager.registerRoute('/user/get-user-by-email', 'POST', api_user.getUserByEmail.bind(api_user), PermissionLevel.OPERATOR, true);
routeManager.registerRoute('/user/get-all-users', 'POST', api_user.getAllUsers.bind(api_user), PermissionLevel.OPERATOR, true);
routeManager.registerRoute('/user/add-user', 'POST', api_user.addUser.bind(api_user), PermissionLevel.ADMINISTRATOR, true);
routeManager.registerRoute('/user/update-user', 'POST', api_user.updateUser.bind(api_user), PermissionLevel.ADMINISTRATOR, true);
routeManager.registerRoute('/user/delete-user', 'POST', api_user.deleteUser.bind(api_user), PermissionLevel.ADMINISTRATOR, true);
routeManager.registerRoute('/user/enable-user', 'POST', api_user.enableUser.bind(api_user), PermissionLevel.ADMINISTRATOR, true);
routeManager.registerRoute('/user/validate-user', 'POST', api_user.validateUser.bind(api_user), PermissionLevel.NORMAL, false);
routeManager.registerRoute('/user/check-password', 'POST', api_user.checkPassword.bind(api_user), PermissionLevel.NORMAL, false);
routeManager.registerRoute('/user/get-user-stats', 'GET', api_user.getUserStats.bind(api_user), PermissionLevel.OPERATOR, true);
routeManager.registerRoute('/user/update-user-password', 'POST', api_user.updateUserPassword.bind(api_user), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/user/update-user-email', 'POST', api_user.updateUserEmail.bind(api_user), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/user/update-user-priority', 'POST', api_user.updateUserPriority.bind(api_user), PermissionLevel.ADMINISTRATOR, true);

routeManager.registerRoute('/system/hardware', 'GET', api_system.hardware.bind(api_system), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/system/memory-layout', 'GET', api_system.memoryLayout.bind(api_system), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/system/disk-layout', 'GET', api_system.diskLayout.bind(api_system), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/system/cpu', 'GET', api_system.cpu.bind(api_system), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/system/info', 'GET', api_system.info.bind(api_system), PermissionLevel.NORMAL, false);
routeManager.registerRoute('/system/network', 'GET', api_system.network.bind(api_system), PermissionLevel.NORMAL, false);
routeManager.registerRoute('/system/graphics', 'GET', api_system.graphics.bind(api_system), PermissionLevel.NORMAL, false);
routeManager.registerRoute('/system/processes', 'GET', api_system.process.bind(api_system), PermissionLevel.NORMAL, false);


routeManager.registerRoute('/file/create-file', 'POST', api_file.createFile.bind(api_file), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/file/delete-file', 'POST', api_file.deleteFile.bind(api_file), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/file/rename-file', 'POST', api_file.renameFile.bind(api_file), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/file/create-directory', 'POST', api_file.createDirectory.bind(api_file), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/file/get-directory', 'POST', api_file.getDirectory.bind(api_file), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/file/get-file-properties', 'POST', api_file.getFileProperties.bind(api_file), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/file/get-file-content', 'POST', api_file.getFileContent.bind(api_file), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/file/write-file-content', 'POST', api_file.writeFileContent.bind(api_file), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/file/get-disk-properties', 'GET', api_file.getDiskProperties.bind(api_file), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/file/get-image-base64', 'POST', api_file.getImageBase64.bind(api_file), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/file/get-audio-url', 'POST', api_file.getAudioUrl.bind(api_file), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/file/download-file', 'POST', api_file.downloadFile.bind(api_file), PermissionLevel.NORMAL, true);

routeManager.registerRoute('/deploy/get-env-version', 'POST', api_deploy.getEnvVersion.bind(api_deploy), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/deploy/get-env-list', 'POST', api_deploy.getEnvList.bind(api_deploy), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/deploy/get-env-options', 'POST', api_deploy.getEnvOptions.bind(api_deploy), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/deploy/download', 'POST', api_deploy.downloadEnv.bind(api_deploy), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/deploy/download/query/:taskId', 'GET', api_deploy.getDownloadProgress.bind(api_deploy), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/deploy/download/all', 'GET', api_deploy.getAllDownloads.bind(api_deploy), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/deploy/install', 'POST', api_deploy.installEnv.bind(api_deploy), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/deploy/install/query/:taskId', 'GET', api_deploy.getInstallProgress.bind(api_deploy), PermissionLevel.NORMAL, true);
routeManager.registerRoute('/deploy/install/all', 'GET', api_deploy.getAllInstalls.bind(api_deploy), PermissionLevel.NORMAL, true);

routeManager.registerRoute('/node/access-test', 'GET', (_req, res, _next) => { 
  res.status(200).json({status: 200, message: "Access Test Success!", data: {}}) 
}, PermissionLevel.GUEST, false);

routeManager.registerRoute('/node/set-key', 'POST', api_node.setKey.bind(api_node), PermissionLevel.GUEST, false);
routeManager.registerRoute('/node/get-key', 'POST', api_node.getKey.bind(api_node), PermissionLevel.GUEST, false);
routeManager.registerRoute('/node/status', 'GET', api_node.status.bind(api_node), PermissionLevel.GUEST, false);

app.use('/api/', router);

const port = util.getConfig("server.back.port");
const host = util.getConfig("server.back.host");

if (port) {
  app.listen(port, host, () => {
    logging.info("Server is running on: " + port);
    dbInit.init();
  });
} else {
  logging.fatal("The port cannot be 'undefined' !")
}

export { router }