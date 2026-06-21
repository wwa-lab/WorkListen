const COLLECTIONS = {
  lessons: 'lessons',
  segments: 'segments',
  userProgress: 'userProgress',
  wordbook: 'wordbook',
  shadowingRecords: 'shadowingRecords'
};

function getCloud() {
  if (typeof wx === 'undefined' || !wx.cloud) {
    throw new Error('当前环境不可用微信云开发');
  }

  return wx.cloud;
}

function getDb() {
  return getCloud().database();
}

function withoutPrivateId(document = {}) {
  const {
    _id,
    _openid,
    ...data
  } = document;

  return data;
}

module.exports = {
  COLLECTIONS,
  getCloud,
  getDb,
  withoutPrivateId
};
