import { router } from "../exts.js";
import DBUser from "../database/dbUser.js";
import Util from "../common/util.js";
import jwt from 'jsonwebtoken';
import Logging from "../logging.js";

const dbUser = new DBUser();
const util = new Util();
const logging = new Logging();

const PermissionLevel = {
    GUEST: 0,
    NORMAL: 1,
    OPERATOR: 2,
    ADMINISTRATOR: 3
}

const unauthAllowedUrl = ['/api/node/set-key', '/api/node/status', '/api/node/get-key'];
const unloginAllowedUrl = ['/api/auth/login', '/api/auth/register', '/api/user/get-current-user-info'];

const apiKeyInvalidResponse = {
    status: 401,
    message: 'Unauthorized',
    data: {}
};

const forbiddenResponse = {
    status: 403,
    message: 'Permission Denied',
    data: {
        error: "你没有权限执行此操作！"
    }
};

const Routes = {};

class RouteManager {
    registerRoute(path, method, handler, permissionLevel = PermissionLevel.NORMAL, async = false) {
        Routes[path] = {
            method: method.toUpperCase(),
            permissionLevel: permissionLevel
        };

        if (async) {
            switch (method.toUpperCase()) {
                case 'GET':
                    router.get(path, async (req, res, next) => await handler(req, res, next));
                    break;
                case 'POST':
                    router.post(path, async (req, res, next) => await handler(req, res, next));
                    break;
                case 'PUT':
                    router.put(path, async (req, res, next) => await handler(req, res, next));
                    break;
                case 'DELETE':
                    router.delete(path, async (req, res, next) => await handler(req, res, next));
                    break;
                case 'PATCH':
                    router.patch(path, async (req, res, next) => await handler(req, res, next));
                    break;
            }
        } else {
            switch (method.toUpperCase()) {
                case 'GET':
                    router.get(path, (req, res, next) => handler(req, res, next));
                    break;
                case 'POST':
                    router.post(path, (req, res, next) => handler(req, res, next));
                    break;
                case 'PUT':
                    router.put(path, (req, res, next) => handler(req, res, next));
                    break;
                case 'DELETE':
                    router.delete(path, (req, res, next) => handler(req, res, next));
                    break;
                case 'PATCH':
                    router.patch(path, (req, res, next) => handler(req, res, next));
                    break;
            }
        }
    }

    permissionCheck(req, res, next) {
        const path = req.path;
        const route = Routes[path];
        
        if (unauthAllowedUrl.includes(path)) {
            next();
            return;
        }
        
        const _apiKey = req.header('Api-Key');
        if (!_apiKey) {
            res.status(401).json(apiKeyInvalidResponse);
            return;
        }
        
        const apiKey = util.getConfig('api_key');
        if (_apiKey !== apiKey) {
            res.status(401).json(apiKeyInvalidResponse);
            return;
        }
        
        if (unloginAllowedUrl.includes(path)) {
            return next();
        }
        
        const authHeader = req.header('Authorization');
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json(apiKeyInvalidResponse);
            return;
        }
        
        const token = authHeader.split(' ')[1];
        if (!token) {
            res.status(401).json(apiKeyInvalidResponse);
            return;
        }
        
        try {
            const decoded = jwt.verify(token, apiKey);
            
            if (decoded.exp < Date.now() / 1000) {
                res.status(401).json(apiKeyInvalidResponse);
                return;
            }
            
            req.user = {
                userId: decoded.userId,
                username: decoded.username,
                role: decoded.role
            };
            
            if (route) {
                const user = dbUser.getUserByName(req.user.username);
                if (!user) {
                    res.status(403).json(forbiddenResponse);
                    return;
                }
                
                const userPriority = user.priority || 0;
                
                if (userPriority >= route.permissionLevel) {
                    next();
                } else {
                    res.status(403).json(forbiddenResponse);
                    return;
                }
            } else {
                next();
            }
            
        } catch (err) {
            logging.error('JWT验证失败:', err.message);
            res.status(401).json(apiKeyInvalidResponse);
            return;
        }
    }

    getRoutes() {
        return Routes;
    }

    checkUserPermission(userPriority, requiredPermission) {
        return userPriority >= requiredPermission;
    }
}

export { PermissionLevel, Routes, unauthAllowedUrl, apiKeyInvalidResponse, unloginAllowedUrl }
export default RouteManager;