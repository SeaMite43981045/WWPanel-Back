import DBUser from "../database/dbUser.js";

const dbUser = new DBUser()

export class User {
    async getUser(req, res, next) {
        const { uuid } = req.body;

        let response = {
            status: 200,
            message: "Get User",
            data: {
                user: dbUser.getUserByUUID(uuid)
            }
        }
        res.json(response);
    }
}