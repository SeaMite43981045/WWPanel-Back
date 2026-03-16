import DBUser from "../database/dbUser.js";
import { Routes } from "../services/routeManager.js";
import Logging from "../logging.js";
import { apiKeyInvalidResponse } from '../services/routeManager.js'
import Util from "../common/util.js";
import jwt from 'jsonwebtoken';

const dbUser = new DBUser()
const logging = new Logging();
const util = new Util()

export class User {    
    async getUserByUuid(req, res, next) {
        try {
            const { uuid } = req.body;
            
            if (!uuid) {
                res.json({
                    status: 400,
                    message: "UUID不能为空",
                    data: null
                });
                return;
            }
            
            const user = dbUser.getUserByUUID(uuid);
            
            if (!user) {
                res.json({
                    status: 404,
                    message: "用户不存在",
                    data: null
                });
                return;
            }
            
            const { password, ...userData } = user;
            
            res.json({
                status: 200,
                message: "获取用户信息成功",
                data: {
                    user: userData
                }
            });
        } catch (error) {
            res.json({
                status: 500,
                message: "获取用户信息失败: " + error.message,
                data: null
            });
        }
    }

    async getUserById(req, res, next) {
        try {
            const { id } = req.body;
            
            if (!id) {
                res.json({
                    status: 400,
                    message: "用户ID不能为空",
                    data: null
                });
                return;
            }
            
            const user = dbUser.getUserById(id);
            
            if (!user) {
                res.json({
                    status: 404,
                    message: "用户不存在",
                    data: null
                });
                return;
            }
            
            const { password, ...userData } = user;
            
            res.json({
                status: 200,
                message: "获取用户信息成功",
                data: {
                    user: userData
                }
            });
        } catch (error) {
            res.json({
                status: 500,
                message: "获取用户信息失败: " + error.message,
                data: null
            });
        }
    }

    async getUserByName(req, res, next) {
        try {
            const { username } = req.body;
            
            if (!username) {
                res.json({
                    status: 400,
                    message: "用户名不能为空",
                    data: null
                });
                return;
            }
            
            const user = dbUser.getUserByName(username);
            
            if (!user) {
                res.json({
                    status: 404,
                    message: "用户不存在",
                    data: null
                });
                return;
            }
            
            const { password, ...userData } = user;
            
            res.json({
                status: 200,
                message: "获取用户信息成功",
                data: {
                    user: userData
                }
            });
        } catch (error) {
            res.json({
                status: 500,
                message: "获取用户信息失败: " + error.message,
                data: null
            });
        }
    }

    async getUserByEmail(req, res, next) {
        try {
            const { email } = req.body;
            
            if (!email) {
                res.json({
                    status: 400,
                    message: "邮箱不能为空",
                    data: null
                });
                return;
            }
            
            const user = dbUser.getUserByEmail(email);
            
            if (!user) {
                res.json({
                    status: 404,
                    message: "用户不存在",
                    data: null
                });
                return;
            }
            
            const { password, ...userData } = user;
            
            res.json({
                status: 200,
                message: "获取用户信息成功",
                data: {
                    user: userData
                }
            });
        } catch (error) {
            res.json({
                status: 500,
                message: "获取用户信息失败: " + error.message,
                data: null
            });
        }
    }

    async getAllUsers(req, res, next) {
        try {
            const { limit = 100, offset = 0 } = req.body;
            
            const users = dbUser.getAllUsers(parseInt(limit), parseInt(offset));
            
            const safeUsers = users.map(user => {
                const { password, ...userData } = user;
                return userData;
            });
            
            const totalUsers = dbUser.getUserCount();
            const enabledUsers = dbUser.getEnabledUserCount();
            
            res.json({
                status: 200,
                message: "获取用户列表成功",
                data: {
                    users: safeUsers,
                    pagination: {
                        total: totalUsers,
                        enabled: enabledUsers,
                        limit: parseInt(limit),
                        offset: parseInt(offset)
                    }
                }
            });
        } catch (error) {
            res.json({
                status: 500,
                message: "获取用户列表失败: " + error.message,
                data: null
            });
        }
    }
    
    async addUser(req, res, next) {
        try {
            const { username, password, email, enable, priority } = req.body;
            
            if (!username || !password) {
                res.json({
                    status: 400,
                    message: "用户名和密码不能为空",
                    data: null
                });
                return;
            }
            
            if (dbUser.existsUserByName(username)) {
                res.json({
                    status: 409,
                    message: "用户名已存在",
                    data: null
                });
                return;
            }
            
            if (email && dbUser.existsUserByEmail(email)) {
                res.json({
                    status: 409,
                    message: "邮箱已被注册",
                    data: null
                });
                return;
            }
            
            const success = dbUser.addUser(
                username,
                password,
                email || '',
                enable !== undefined ? (enable ? 1 : 0) : 1,
                priority !== undefined ? parseInt(priority) : null
            );
            
            if (success) {
                const newUser = dbUser.getUserByName(username);
                const { password, ...userData } = newUser;
                
                res.json({
                    status: 201,
                    message: "用户创建成功",
                    data: {
                        user: userData
                    }
                });
            } else {
                res.json({
                    status: 500,
                    message: "用户创建失败",
                    data: null
                });
            }
        } catch (error) {
            res.json({
                status: 500,
                message: "创建用户失败: " + error.message,
                data: null
            });
        }
    }

    async updateUser(req, res, next) {
        try {
            const { id, updates } = req.body;
            
            if (!id) {
                res.json({
                    status: 400,
                    message: "用户ID不能为空",
                    data: null
                });
                return;
            }
            
            if (!updates || Object.keys(updates).length === 0) {
                res.json({
                    status: 400,
                    message: "更新内容不能为空",
                    data: null
                });
                return;
            }
            
            if (!dbUser.existsUserById(id)) {
                res.json({
                    status: 404,
                    message: "用户不存在",
                    data: null
                });
                return;
            }
            
            if (updates.username && updates.username !== '') {
                const existingUser = dbUser.getUserByName(updates.username);
                if (existingUser && existingUser.id !== parseInt(id)) {
                    res.json({
                        status: 409,
                        message: "用户名已存在",
                        data: null
                    });
                    return;
                }
            }
            
            if (updates.email && updates.email !== '') {
                const existingUser = dbUser.getUserByEmail(updates.email);
                if (existingUser && existingUser.id !== parseInt(id)) {
                    res.json({
                        status: 409,
                        message: "邮箱已被注册",
                        data: null
                    });
                    return;
                }
            }
            
            const success = dbUser.updateUser(id, updates);
            
            if (success) {
                const updatedUser = dbUser.getUserById(id);
                const { password, ...userData } = updatedUser;
                
                res.json({
                    status: 200,
                    message: "用户更新成功",
                    data: {
                        user: userData
                    }
                });
            } else {
                res.json({
                    status: 500,
                    message: "用户更新失败",
                    data: null
                });
            }
        } catch (error) {
            res.json({
                status: 500,
                message: "更新用户失败: " + error.message,
                data: null
            });
        }
    }

    async deleteUser(req, res, next) {
        try {
            const { id } = req.body;
            
            if (!id) {
                res.json({
                    status: 400,
                    message: "用户ID不能为空",
                    data: null
                });
                return;
            }
            
            if (!dbUser.existsUserById(id)) {
                res.json({
                    status: 404,
                    message: "用户不存在",
                    data: null
                });
                return;
            }
            
            const success = dbUser.deleteUser(id);
            
            if (success) {
                res.json({
                    status: 200,
                    message: "用户删除成功",
                    data: null
                });
            } else {
                res.json({
                    status: 500,
                    message: "用户删除失败",
                    data: null
                });
            }
        } catch (error) {
            res.json({
                status: 500,
                message: "删除用户失败: " + error.message,
                data: null
            });
        }
    }
    
    async enableUser(req, res, next) {
        try {
            const { id, enable } = req.body;
            
            if (!id || enable === undefined) {
                res.json({
                    status: 400,
                    message: "用户ID和启用状态不能为空",
                    data: null
                });
                return;
            }
            
            if (!dbUser.existsUserById(id)) {
                res.json({
                    status: 404,
                    message: "用户不存在",
                    data: null
                });
                return;
            }
            
            const success = dbUser.updateEnable(id, enable);
            
            if (success) {
                const user = dbUser.getUserById(id);
                const { password, ...userData } = user;
                
                res.json({
                    status: 200,
                    message: enable ? "用户已启用" : "用户已禁用",
                    data: {
                        user: userData
                    }
                });
            } else {
                res.json({
                    status: 500,
                    message: "更新用户状态失败",
                    data: null
                });
            }
        } catch (error) {
            res.json({
                status: 500,
                message: "更新用户状态失败: " + error.message,
                data: null
            });
        }
    }
    
    async validateUser(req, res, next) {
        try {
            const { username, password } = req.body;
            
            if (!username || !password) {
                res.json({
                    status: 400,
                    message: "用户名和密码不能为空",
                    data: null
                });
                return;
            }
            
            const validationResult = dbUser.validateUserCredentials(username, password);
            
            if (validationResult.success) {
                res.json({
                    status: 200,
                    message: "用户验证成功",
                    data: {
                        user: validationResult.user,
                        token: validationResult.token || null
                    }
                });
            } else {
                res.json({
                    status: 401,
                    message: validationResult.message,
                    data: null
                });
            }
        } catch (error) {
            res.json({
                status: 500,
                message: "用户验证失败: " + error.message,
                data: null
            });
        }
    }

    async checkPassword(req, res, next) {
        try {
            const { username, password } = req.body;
            
            if (!username || !password) {
                res.json({
                    status: 400,
                    message: "用户名和密码不能为空",
                    data: null
                });
                return;
            }
            
            const isValid = dbUser.checkPassword(username, password);
            
            res.json({
                status: 200,
                message: "密码验证完成",
                data: {
                    isValid: isValid
                }
            });
        } catch (error) {
            res.json({
                status: 500,
                message: "密码验证失败: " + error.message,
                data: null
            });
        }
    }
    
    async getUserStats(req, res, next) {
        try {
            const totalUsers = dbUser.getUserCount();
            const enabledUsers = dbUser.getEnabledUserCount();
            
            res.json({
                status: 200,
                message: "获取用户统计成功",
                data: {
                    total: totalUsers,
                    enabled: enabledUsers,
                    disabled: totalUsers - enabledUsers
                }
            });
        } catch (error) {
            res.json({
                status: 500,
                message: "获取用户统计失败: " + error.message,
                data: null
            });
        }
    }
    
    async updateUserPassword(req, res, next) {
        try {
            const { id, password } = req.body;
            
            if (!id || !password) {
                res.json({
                    status: 400,
                    message: "用户ID和新密码不能为空",
                    data: null
                });
                return;
            }
            
            if (!dbUser.existsUserById(id)) {
                res.json({
                    status: 404,
                    message: "用户不存在",
                    data: null
                });
                return;
            }
            
            const success = dbUser.updatePassword(id, password);
            
            if (success) {
                res.json({
                    status: 200,
                    message: "密码更新成功",
                    data: null
                });
            } else {
                res.json({
                    status: 500,
                    message: "密码更新失败",
                    data: null
                });
            }
        } catch (error) {
            res.json({
                status: 500,
                message: "密码更新失败: " + error.message,
                data: null
            });
        }
    }

    async updateUserEmail(req, res, next) {
        try {
            const { id, email } = req.body;
            
            if (!id || !email) {
                res.json({
                    status: 400,
                    message: "用户ID和邮箱不能为空",
                    data: null
                });
                return;
            }
            
            if (!dbUser.existsUserById(id)) {
                res.json({
                    status: 404,
                    message: "用户不存在",
                    data: null
                });
                return;
            }
            
            const existingUser = dbUser.getUserByEmail(email);
            if (existingUser && existingUser.id !== parseInt(id)) {
                res.json({
                    status: 409,
                    message: "邮箱已被其他用户注册",
                    data: null
                });
                return;
            }
            
            const success = dbUser.updateEmail(id, email);
            
            if (success) {
                const user = dbUser.getUserById(id);
                const { password, ...userData } = user;
                
                res.json({
                    status: 200,
                    message: "邮箱更新成功",
                    data: {
                        user: userData
                    }
                });
            } else {
                res.json({
                    status: 500,
                    message: "邮箱更新失败",
                    data: null
                });
            }
        } catch (error) {
            res.json({
                status: 500,
                message: "邮箱更新失败: " + error.message,
                data: null
            });
        }
    }

    async updateUserPriority(req, res, next) {
        try {
            const { id, priority } = req.body;
            
            if (!id || priority === undefined) {
                res.json({
                    status: 400,
                    message: "用户ID和优先级不能为空",
                    data: null
                });
                return;
            }
            
            if (!dbUser.existsUserById(id)) {
                res.json({
                    status: 404,
                    message: "用户不存在",
                    data: null
                });
                return;
            }
            
            const priorityValue = parseInt(priority);
            if (isNaN(priorityValue)) {
                res.json({
                    status: 400,
                    message: "优先级必须是数字",
                    data: null
                });
                return;
            }
            
            const success = dbUser.updatePriority(id, priorityValue);
            
            if (success) {
                const user = dbUser.getUserById(id);
                const { password, ...userData } = user;
                
                res.json({
                    status: 200,
                    message: "用户权限更新成功",
                    data: {
                        user: userData
                    }
                });
            } else {
                res.json({
                    status: 500,
                    message: "用户权限更新失败",
                    data: null
                });
            }
        } catch (error) {
            res.json({
                status: 500,
                message: "用户权限更新失败: " + error.message,
                data: null
            });
        }
    }

    getCurrentUserInfo(req, res, next) {
        const apiKey = util.getConfig('api_key');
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
            
            if (req.user) {
                res.status(200).json({
                    status: 200,
                    message: "获取当前用户信息成功",
                    data: {
                        user: req.user
                    }
                });
                return;
            }
        } catch (err) {
            res.status(401).json(apiKeyInvalidResponse);
            return;
        }

        
        res.status(401).json(apiKeyInvalidResponse);
    }

    checkPermission(req, res, next) {
        const { username } = req.user;
        const { priority } = req.body;

        const user = dbUser.getUserByName(username);
        if (!user) {
            res.status(404).json({
                status: 404,
                message: "用户不存在",
                data: null
            });
            return;
        }

        res.json({
            status: 200,
            message: "权限检查完成",
            data: {
                hasPermission: user.priority >= priority
            }
        });
    }

    checkUrlPermission(req, res, next) {
        const { username } = req.user;
        const { url } = req.body;
        const route = Routes[url]

        if (!route) {
            res.status(404).json({
                status: 404,
                message: "无效的路由URL",
                data: null
            });
            return;
        }

        const user = dbUser.getUserByName(username);
        if (!user) {
            res.status(404).json({
                status: 404,
                message: "用户不存在",
                data: null
            });
            return;
        }

        res.status(200).json({
            status: 200,
            message: "权限检查完成",
            data: {
                hasPermission: user.priority >= route.permissionLevel
            }
        });
    }
}