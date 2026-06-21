const {
  buildLessonDocument,
  normalizeLessonInput
} = require('../domain/lessonModel');
const {
  seedLesson,
  seedSegments
} = require('../data/seedLessons');
const {
  COLLECTIONS,
  getCloud,
  getDb
} = require('./cloudDb');
const {
  ALLOW_CLIENT_ADMIN_WRITE
} = require('../config/env');

function withDisplayFields(lesson) {
  const minutes = Math.max(1, Math.ceil((lesson.durationSec || 0) / 60));
  return {
    ...lesson,
    durationText: `${minutes} 分钟`,
    sourceText: {
      builtin: '内置材料',
      'work-review': '工作复盘',
      'project-review': '项目复盘',
      'tech-review': '技术复盘',
      notebooklm: 'NotebookLM',
      custom: '自定义'
    }[lesson.sourceType] || '自定义'
  };
}

function getSeedLessonBundle() {
  return {
    lesson: withDisplayFields({
      ...seedLesson,
      hasTimeline: true,
      isExtensiveOnly: false,
      segmentCount: seedSegments.length
    }),
    segments: seedSegments.map(segment => ({ ...segment }))
  };
}

async function getTodayLesson() {
  try {
    const db = getDb();
    const result = await db
      .collection(COLLECTIONS.lessons)
      .where({ status: 'published' })
      .orderBy('publishDate', 'desc')
      .limit(1)
      .get();

    if (result.data && result.data[0]) {
      return withDisplayFields(result.data[0]);
    }
  } catch (error) {
    console.warn('使用内置 lesson 作为今日精听', error);
  }

  return getSeedLessonBundle().lesson;
}

async function getLessonWithSegments(lessonId) {
  if (!lessonId || lessonId === seedLesson._id) {
    return getSeedLessonBundle();
  }

  try {
    const db = getDb();
    const lessonResult = await db
      .collection(COLLECTIONS.lessons)
      .doc(lessonId)
      .get();
    const segmentsResult = await db
      .collection(COLLECTIONS.segments)
      .where({ lessonId })
      .orderBy('order', 'asc')
      .get();

    return {
      lesson: withDisplayFields(lessonResult.data),
      segments: (segmentsResult.data || []).map(segment => ({ ...segment }))
    };
  } catch (error) {
    console.warn('课程读取失败，回退到内置 lesson', error);
    return getSeedLessonBundle();
  }
}

async function createLesson(input) {
  const normalizedLesson = normalizeLessonInput(input);
  const cloud = getCloud();

  try {
    const result = await cloud.callFunction({
      name: 'adminCreateLesson',
      data: {
        lesson: normalizedLesson
      }
    });
    const payload = result.result || {};

    if (!payload.success) {
      throw new Error(payload.error || '上传失败');
    }

    return {
      lessonId: payload.lessonId,
      lesson: payload.lesson
    };
  } catch (error) {
    if (!ALLOW_CLIENT_ADMIN_WRITE) {
      throw error;
    }
    console.warn('云函数上传失败，已启用客户端直写回退', error);
  }

  const db = getDb();
  const now = db.serverDate();
  const lessonDocument = {
    ...buildLessonDocument(normalizedLesson),
    createdAt: now,
    updatedAt: now
  };

  const lessonResult = await db
    .collection(COLLECTIONS.lessons)
    .add({ data: lessonDocument });
  const lessonId = lessonResult._id;

  await Promise.all(normalizedLesson.segments.map(segment => db
    .collection(COLLECTIONS.segments)
    .add({
      data: {
        ...segment,
        lessonId,
        createdAt: now,
        updatedAt: now
      }
    })));

  return {
    lessonId,
    lesson: {
      ...lessonDocument,
      _id: lessonId
    }
  };
}

module.exports = {
  createLesson,
  getLessonWithSegments,
  getSeedLessonBundle,
  getTodayLesson,
  withDisplayFields
};
