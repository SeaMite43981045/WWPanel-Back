import express from 'express';
import Logging from './logging.js';
import DBInit from './database/dbInit.js';
import cookieParser from 'cookie-parser';
import Session from './common/session.js';
import cors from 'cors';
import Util from './common/util.js';
// import router from './apiRouter.js'

const app = express();
const logging = new Logging();
const dbInit = new DBInit();
const session = new Session();
const util = new Util();

logging.setListenedLevel(logging.logLevel.debug);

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
const unauthAllowedUrl = ['/node/set-key', '/node/status'];
const unloginAllowedUrl = ['/auth/login', '/auth/register'];

router.all("*splat", function (req, res, next) {
  const method = req.method;
  const path = req.path;
  const host = req.ip;
  // const cookies = req.signedCookies;

  logging.info(`${method.toUpperCase()} - ${path} ${host}`);

  logging.debug(path.split('/'));

  let uuid = req.cookies['uuid'];
  let _apiKey = req.header('Authorization');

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
  // if (!cookies.login && path.split('/')[1] != 'auth') {
  //   res.status(401).json(unauthorized)
  //   return;
  // }

  next();
})

router.post('/auth/login', api_auth.login);
router.post('/auth/register', (req, res, next) => api_auth.register(req, res, next));

router.get('/system/cpu', async (req, res, next) => await api_system.cpu(req, res, next));
router.get('/system/machine', (req, res, next) => api_system.machine(req, res, next));
router.get('/system/memory', (req, res, next) => api_system.memory(req, res, next));
router.get('/system/platform', (req, res, next) => api_system.platform(req, res, next));
router.get('/system/release', (req, res, next) => api_system.release(req, res, next));
router.get('/system/type', (req, res, next) => api_system.type(req, res, next));
router.get('/system/uptime', (req, res, next) => api_system.uptime(req, res, next));

router.post('/file/create-file', async (req, res, next) => await api_file.createFile(req, res, next));
router.post('/file/ls', async (req, res, next) => await api_file.ls(req, res, next));
router.post('/file/mkdir', async (req, res, next) => await api_file.mkdir(req, res, next));
router.post('/file/prop', async (req, res, next) => await api_file.prop(req, res, next));

router.post('/node/set-key', (req, res, next) => api_node.setKey(req, res, next));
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