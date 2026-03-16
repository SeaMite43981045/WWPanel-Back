import Logging from '../logging.js';
import Util from '../common/util.js';
import DBUser from '../database/dbUser.js';
import Session from '../common/session.js';
import jwt from 'jsonwebtoken';

const logging = new Logging();
const util = new Util();
const dbUser = new DBUser();
const session = new Session();

export class Auth {
    async register(req, res, _next) {
        let { username , password } = req.body;
        let response = {
            status: 200,
            message: "",
            data: {
                errors: {}
            }
        };
        let hasError = false;
        
        if (!util.getConfig("settings").auth.register.enable) {
            response.status = 403;
            response.message = "Register Failed";
            response.data.errors.general = "注册功能已被禁用!";
            res.status(403).json(response);
            return;
        }

        if (!/^.{5,20}$/.test(username) || !username) {
            response.status = 400;
            response.message = "Register Failed";
            response.data.errors.general = "用户名的长度必须为5-20!";
            hasError = true;
        }

        if (!/^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^\sa-zA-Z0-9]).{8,}$/.test(password)) {
            response.status = 400;
            response.message = "Register Failed";
            response.data.errors.general = "密码必须由大写字母、小写字母、数字以及特殊符号组成, 且长度至少为8!";
            hasError = true;
        }

        if (!hasError) {
            if (dbUser.existsUserByName(username)) {
            response.status = 400;
            response.message = "Register Failed";
            response.data.errors.general = "用户名已存在!";
            hasError = true;
            }
        }

        if (!hasError) {
            try {
                dbUser.addUser(username, password);

                response.message = "Register Successfully";
                res.status(200).json(response);
            } catch (error) {
                logging.warning(error);
                response.status = 500;
                response.message = "Server Error";
                response.data.errors.general = "服务器错误!";
                res.status(500).json(response);
            }
        } else {
            res.status(400).json(response);
        }
    }

    async login(req, res, _next) {
        const { username , password } = req.body;
        let response = {
            status: 200,
            message: "",
            data: {
                errors: {},
            }
        };
        let hasError = false;

        if (!/^.{5,20}$/.test(username) || !username) {
            response.status = 400;
            response.message = "Login Failed";
            response.data.errors.general = "用户名的长度必须为5-20!";
            hasError = true;
        }
        if (!/^.{8,}$/.test(password) || !password) {
            response.status = 400;
            response.message = "Login Failed";
            response.data.errors.general = "密码的长度至少为8!";
            hasError = true;
        }
        if (!hasError) {
            try {
                const result = dbUser.checkPassword(username, password);
                logging.debug(result);
            if (result) {
                response.message = "Login Successfully";

                const user = dbUser.getUserByName(username);
                const uuid = user['uuid'];
                const payload = {
                    userId: uuid,
                    username: username,
                    role: user['group'],
                    iat: Math.floor(Date.now() / 1000),
                    exp: Math.floor(Date.now() / 1000) + (60 * 60)
                }

                response.data.token = jwt.sign(payload, util.getConfig("api_key"));
                                
                res.status(200).json(response);
            } else {
                response.status = 400;
                response.message = "Login Failed";
                response.data.errors.general = "用户名或密码不正确!";
                res.status(400).json(response);
            }
            } catch (error) {
                logging.warning(error);
                response.status = 500;
                response.message = "Server Error";
                response.data.errors.general = "服务器错误!";
                res.status(500).json(response);
            }
        } else {
            res.status(400).json(response);
        }
    }
}