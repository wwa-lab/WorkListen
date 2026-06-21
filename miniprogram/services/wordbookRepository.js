const {
  COLLECTIONS,
  getDb
} = require('./cloudDb');

async function addWordbookItem(item) {
  const text = String(item.text || '').trim();

  if (!text) {
    throw new Error('收藏内容不能为空');
  }

  const db = getDb();
  const result = await db
    .collection(COLLECTIONS.wordbook)
    .add({
      data: {
        lessonId: item.lessonId,
        segmentId: item.segmentId || '',
        text,
        kind: item.kind === 'expression' ? 'expression' : 'word',
        context: item.context || '',
        createdAt: db.serverDate()
      }
    });

  return result._id;
}

module.exports = {
  addWordbookItem
};
