import Util from "../common/util.js";
import Logging from "../logging.js";

const util = new Util();
const logging = new Logging();

export class Node {
    setKey(req, res, _next) {
        const { key } = req.body;
        const response = {
            status: 200,
            message: "Set Key",
            data: {}
        };

        logging.debug("1: " + JSON.stringify(req.body));
        logging.debug("2: " + key);

        if (util.getConfig("api_key")) {
            res.status(400).json({});
            return;
        } else {
            util.setConfig("api_key", key);
            res.status(200).json(response);
            return;
        }
    }
    status(_req, res, _next) {
        const key = util.getConfig("api_key");
        const response = {
            status: 200,
            message: "Status",
            data: {
                has_key: key ? true : false
            }
        };
        logging.debug(JSON.stringify(response));
        res.status(200).json(response);
    }
}