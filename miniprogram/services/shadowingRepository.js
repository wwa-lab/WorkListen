const {
  COLLECTIONS,
  getDb
} = require('./cloudDb');
const {
  uploadRecordingFile
} = require('./fileService');

async function saveShadowingRecord({ lessonId, segmentId, tempFilePath, duration = 0 }) {
  if (!tempFilePath) {
    throw new Error('录音文件不存在');
  }

  const uploaded = await uploadRecordingFile({
    lessonId,
    segmentId,
    tempFilePath
  });
  const db = getDb();
  const result = await db
    .collection(COLLECTIONS.shadowingRecords)
    .add({
      data: {
        lessonId,
        segmentId,
        fileID: uploaded.fileID,
        cloudPath: uploaded.cloudPath,
        duration,
        createdAt: db.serverDate()
      }
    });

  return {
    _id: result._id,
    fileID: uploaded.fileID
  };
}

module.exports = {
  saveShadowingRecord
};
