class DownloadManager {
    constructor() {
        this.downloads = new Map();
    }

    createDownloadTask(version, type = 'python') {
        const taskId = `download_${type}_${version}_${Date.now()}`;
        
        this.downloads.set(taskId, {
            id: taskId,
            version: version,
            type: type,
            status: 'pending',
            progress: 0,
            totalSize: 0,
            downloadedSize: 0,
            startTime: Date.now(),
            endTime: null,
            filePath: '',
            error: null
        });

        return taskId;
    }

    updateProgress(taskId, progress, totalSize, downloadedSize) {
        const task = this.downloads.get(taskId);
        if (task) {
            task.progress = progress;
            task.totalSize = totalSize;
            task.downloadedSize = downloadedSize;
            task.status = 'downloading';
        }
    }

    completeDownload(taskId, filePath) {
        const task = this.downloads.get(taskId);
        if (task) {
            task.status = 'completed';
            task.progress = 100;
            task.endTime = Date.now();
            task.filePath = filePath;
        }
    }

    failDownload(taskId, error) {
        const task = this.downloads.get(taskId);
        if (task) {
            task.status = 'failed';
            task.error = error.message || error;
            task.endTime = Date.now();
        }
    }

    getProgress(taskId) {
        return this.downloads.get(taskId) || null;
    }

    cleanupOldTasks(maxAge = 3600000) {
        const now = Date.now();
        for (const [taskId, task] of this.downloads) {
            if (task.endTime && (now - task.endTime) > maxAge) {
                this.downloads.delete(taskId);
            }
        }
    }
}

export default new DownloadManager();