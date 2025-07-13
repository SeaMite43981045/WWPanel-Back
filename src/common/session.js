import Logging from "../logging.js";

const logging = new Logging();
const sessions = {}

export default class Session {
    addSession(uuid, key, val) {
        sessions[uuid] = {};
        sessions[uuid][key] = val;
    }
    getSession(uuid) {
        let session;
        try {
            session = sessions[uuid];
        } catch (ignore) {
            session == undefined;
        }
        logging.debug(session)
        return session;
    }
}