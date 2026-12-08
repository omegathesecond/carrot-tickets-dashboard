export const MAX_VIDEO_DURATION_SECONDS = 60;
export const VIDEO_DURATION_ERROR = 'Video must be 1 minute or shorter.';

export function validateVideoDuration(file: Blob): Promise<void> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    const timer = setTimeout(() => finish('Could not read this video. Please choose another file.'), 5000);
    function finish(error?: string) {
      clearTimeout(timer);
      video.onloadedmetadata = null;
      video.onerror = null;
      URL.revokeObjectURL(url);
      if (error) reject(new Error(error)); else resolve();
    }
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const duration = video.duration;
      finish(!Number.isFinite(duration) || duration <= 0 ? 'Could not read this video. Please choose another file.' : duration > MAX_VIDEO_DURATION_SECONDS ? VIDEO_DURATION_ERROR : undefined);
    };
    video.onerror = () => finish('Could not read this video. Please choose another file.');
    video.src = url;
  });
}
