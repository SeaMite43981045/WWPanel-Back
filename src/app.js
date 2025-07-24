import express from 'express';
import Logging from './logging.js';
import DBInit from './database/dbInit.js';
import cookieParser from 'cookie-parser';
import Session from './common/session.js';
import cors from 'cors';
import Util from './common/util.js';

const app = express();
const logging = new Logging();
const dbInit = new DBInit();
const session = new Session();
const util = new Util();

logging.setListenedLevel(logging.logLevel.info);

// configuration initial
util.initConfig();

const frontAddrs = util.getConfig("server.front");

logging.debug(frontAddrs);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser('5asd78fe61s56df'));
app.use(cors({
  origin: frontAddrs,
  credentials: true
}));

import { Auth } from './api/auth.js';
import { System } from './api/system.js';
import { File } from './api/file.js';
import { Node } from './api/node.js';

const router = express.Router();
const api_auth = new Auth();
const api_system = new System();
const api_file = new File();
const api_node = new Node();

const unauthorized = {
  status: 401,
  message: 'Unauthorized',
  data: {}
}
const unauthAllowedUrl = ['/node/set-key', '/node/status', '/node/get-key'];
const unloginAllowedUrl = ['/auth/login', '/auth/register'];

router.all("*splat", function (req, res, next) {
  const method = req.method;
  const path = req.path;
  const host = req.ip;

  logging.info(`${method.toUpperCase()} - ${path} ${host}`);

  logging.debug(path.split('/'));

  let uuid = req.header('UserUUID');
  let _apiKey = req.header('Authorization');
  logging.debug("_apiKey: " + _apiKey);

  if (unauthAllowedUrl.includes(path)) {
    next();
    return;
  }
  if (!_apiKey) {
    res.status(401).json(unauthorized);
    return;
  } else {
    const apiKey = util.getConfig('api_key');

    if (_apiKey !== apiKey) {
      res.status(401).json(unauthorized);
      return;
    }
    if (unloginAllowedUrl.includes(path)) {
      next();
      return;
    }
    if (uuid) {
      if (!session.getSession(uuid) && path.split('/')[1] != 'auth') {
        res.status(401).json(unauthorized)
        return;
      }
    } else {
      res.status(401).json(unauthorized)
      return;
    }
  }

  next();
})

router.post('/auth/login', api_auth.login);
router.post('/auth/register', (req, res, next) => api_auth.register(req, res, next));

router.get('/system/hardware', async (req, res, next) => await api_system.hardware(req, res, next));
router.get('/system/info', (req, res, next) => api_system.info(req, res, next));
router.get('/system/network', (req, res, next) => api_system.network(req, res, next));

router.post('/file/create-file', async (req, res, next) => await api_file.createFile(req, res, next));
router.post('/file/create-directory', async (req, res, next) => await api_file.createDirectory(req, res, next));
router.post('/file/get-directory', async (req, res, next) => await api_file.getDirectory(req, res, next));
router.get('/file/get-disk-properties', async (req, res, next) => api_file.getDiskProperties(req, res, next));
router.get('/file/get-properties', async (req, res, next) => await api_file.getProperties(req, res, next));

router.post('/node/set-key', (req, res, next) => api_node.setKey(req, res, next));
router.post('/node/get-key', (req, res, next) => api_node.getKey(req, res, next));
router.get('/node/status', (req, res, next) => api_node.status(req, res, next));

app.use('/api/', router);

const port = util.getConfig("server.back.port");

if (port) {
  app.listen(port, () => {
    logging.info("Server is running on: " + port);
    dbInit.init();
  });
} else {
  logging.fatal("The port cannot be 'undefined' !")
}