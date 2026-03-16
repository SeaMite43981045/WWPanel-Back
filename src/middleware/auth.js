import jwt from 'jsonwebtoken';
import { unauthAllowedUrl, unloginAllowedUrl, apiKeyInvalidResponse } from '../services/routeManager.js';

export const authMiddleware = (util, logging) => {
    return (req, res, next) => {
        const path = req.path;
        const _apiKey = req.header('Api-Key');
        const authHeader = req.header('Authorization');
        const token = authHeader && authHeader.split(' ')[1];
        const systemApiKey = util.getConfig('api_key');

        if (unauthAllowedUrl.includes(path)) {
            return next();
        }

        if (!_apiKey) {
            logging.warning(`Api-Key is null! (${req.ip}: ${req.port} on ${path})`);
            return res.status(401).json(apiKeyInvalidResponse);
        }

        if (_apiKey !== systemApiKey) {
            logging.warning(`Invalid Api-Key attempt from: ${req.ip} on ${path}`);
            return res.status(401).json(apiKeyInvalidResponse);
        }

        if (unloginAllowedUrl.includes(path)) {
            return next();
        }

        if (!token) {
            return res.status(401).json(apiKeyInvalidResponse);
        }

        try {
            const decoded = jwt.verify(token, systemApiKey);

            req.user = {
                userId: decoded.userId,
                username: decoded.username,
                role: decoded.role
            };
            
            next();
        } catch (err) {
            logging.warning(`JWT Verification Failed: ${err.message}`);
            return res.status(401).json(apiKeyInvalidResponse);
        }
    };
};