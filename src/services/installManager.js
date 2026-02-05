class InstallManager {
    constructor() {
        this.installs = new Map();
    }

    createInstallTask(version, type) {
        const taskId = `install_${type}_${version}_${Date.now()}`;

        this.installs.set(taskId, {
            id: taskId,
            version: version,
            type: type,
            status: 'installing',
            startTime: Date.now(),
            endTime: null,
            error: null
        });

        return taskId;
    }

    completeInstall(taskId) {
        const task = this.installs.get(taskId);
        if (task) {
            task.status = 'completed';
            task.endTime = Date.now();
        }
    }

    failinstall(taskId, error) {
        const task = this.installs.get(taskId);
        if (task) {
            task.status = 'failed';
            task.error = error.message || error;
            task.endTime = Date.now();
        }
    }

    getProgress(taskId) {
        return this.installs.get(taskId) || null;
    }

    cleanupOldTasks(maxAge = 3600000) {
        const now = Date.now();
        for (const [taskId, task] of this.installs) {
            if (task.endTime && (now - task.endTime) > maxAge) {
                this.installs.delete(taskId);
            }
        }
    }
}

export default new InstallManager();