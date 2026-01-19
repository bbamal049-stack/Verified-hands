
export const stopCamera = (stream: MediaStream | null) => {
    if (stream) {
        stream.getTracks().forEach(track => {
            track.stop();
            track.enabled = false;
        });
    }
};

export const stopMediaRecorder = (recorder: MediaRecorder): Promise<Blob> => {
    return new Promise((resolve) => {
        if (recorder.state === 'inactive') return resolve(new Blob([], { type: 'video/webm' }));

        let chunks: Blob[] = [];
        recorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunks.push(e.data);
        };
        recorder.onstop = () => {
            resolve(new Blob(chunks, { type: 'video/webm' }));
        };
        recorder.stop();
    });
};
