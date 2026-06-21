const { getCloud } = require('./cloudDb');

function hasConfiguredCloudFile(fileId) {
  return Boolean(fileId && !fileId.includes('replace-with-your-env'));
}

async function resolveAudioSource(lesson) {
  if (lesson.audioUrl) {
    return lesson.audioUrl;
  }

  if (!hasConfiguredCloudFile(lesson.audioCloudFileId)) {
    throw new Error('请先在云存储中配置课程音频');
  }

  const result = await getCloud().getTempFileURL({
    fileList: [lesson.audioCloudFileId]
  });
  const file = result.fileList && result.fileList[0];

  if (!file || !file.tempFileURL) {
    throw new Error('课程音频临时链接获取失败');
  }

  return file.tempFileURL;
}

async function uploadRecordingFile({ lessonId, segmentId, tempFilePath }) {
  const safeSegmentId = String(segmentId || 'extensive').replace(/[^\w-]/g, '');
  const safeLessonId = String(lessonId || 'lesson').replace(/[^\w-]/g, '');
  const cloudPath = `shadowingRecords/${safeLessonId}/${safeSegmentId}-${Date.now()}.mp3`;

  const result = await getCloud().uploadFile({
    cloudPath,
    filePath: tempFilePath
  });

  return {
    cloudPath,
    fileID: result.fileID
  };
}

module.exports = {
  resolveAudioSource,
  uploadRecordingFile
};
