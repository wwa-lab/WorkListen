const {
  COLLECTIONS,
  getDb,
  withoutPrivateId
} = require('./cloudDb');

async function getProgress(lessonId) {
  const db = getDb();
  const result = await db
    .collection(COLLECTIONS.userProgress)
    .where({ lessonId })
    .limit(1)
    .get();

  return result.data && result.data[0] ? result.data[0] : null;
}

async function saveProgress(progress) {
  const db = getDb();
  const existing = await db
    .collection(COLLECTIONS.userProgress)
    .where({ lessonId: progress.lessonId })
    .limit(1)
    .get();
  const data = {
    ...withoutPrivateId(progress),
    updatedAt: db.serverDate()
  };

  if (existing.data && existing.data[0]) {
    await db
      .collection(COLLECTIONS.userProgress)
      .doc(existing.data[0]._id)
      .update({ data });
    return existing.data[0]._id;
  }

  const result = await db
    .collection(COLLECTIONS.userProgress)
    .add({
      data: {
        ...data,
        createdAt: db.serverDate()
      }
    });

  return result._id;
}

module.exports = {
  getProgress,
  saveProgress
};
