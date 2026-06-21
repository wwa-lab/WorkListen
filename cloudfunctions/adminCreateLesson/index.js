const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

const COLLECTIONS = {
  lessons: 'lessons',
  segments: 'segments'
};

const SOURCE_TYPES = [
  'builtin',
  'work-review',
  'project-review',
  'tech-review',
  'notebooklm',
  'custom'
];

const DIFFICULTIES = ['A2', 'B1', 'B2', 'C1'];

function sanitizeText(value) {
  return String(value || '').trim();
}

function toNumber(value, fallback = 0) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
}

function normalizeKeywords(keywords) {
  if (Array.isArray(keywords)) {
    return keywords.map(sanitizeText).filter(Boolean);
  }

  return sanitizeText(keywords)
    .split(/[,，]/)
    .map(sanitizeText)
    .filter(Boolean);
}

function normalizeSegment(rawSegment, index) {
  const startMs = toNumber(rawSegment.startMs ?? rawSegment.start, 0);
  const endMs = toNumber(rawSegment.endMs ?? rawSegment.end, 0);
  const en = sanitizeText(rawSegment.en || rawSegment.text || rawSegment.english);
  const zh = sanitizeText(rawSegment.zh || rawSegment.translation || rawSegment.chinese);

  if (!en) {
    throw new Error(`第 ${index + 1} 句缺少英文内容`);
  }

  if (endMs > 0 && endMs <= startMs) {
    throw new Error(`第 ${index + 1} 句结束时间必须晚于开始时间`);
  }

  return {
    order: index,
    startMs,
    endMs,
    en,
    zh,
    keywords: normalizeKeywords(rawSegment.keywords)
  };
}

function normalizeLesson(input = {}) {
  const title = sanitizeText(input.title);
  const audioUrl = sanitizeText(input.audioUrl);
  const audioCloudFileId = sanitizeText(input.audioCloudFileId || input.cloudFileId);
  const segments = Array.isArray(input.segments)
    ? input.segments.map(normalizeSegment)
    : [];
  const hasTimeline = segments.some(segment => segment.endMs > segment.startMs);

  if (!title) {
    throw new Error('请填写课程标题');
  }

  if (title.length > 80) {
    throw new Error('课程标题不能超过 80 个字符');
  }

  if (!audioUrl && !audioCloudFileId) {
    throw new Error('请提供音频 URL 或云存储文件 ID');
  }

  return {
    title,
    difficulty: DIFFICULTIES.includes(input.difficulty) ? input.difficulty : 'B1',
    sourceType: SOURCE_TYPES.includes(input.sourceType) ? input.sourceType : 'custom',
    audioUrl,
    audioCloudFileId,
    durationSec: Math.max(0, toNumber(input.durationSec, 0)),
    transcript: sanitizeText(input.transcript),
    translation: sanitizeText(input.translation),
    publishDate: sanitizeText(input.publishDate),
    status: input.status === 'draft' ? 'draft' : 'published',
    hasTimeline,
    isExtensiveOnly: !hasTimeline,
    segmentCount: segments.length,
    segments
  };
}

function getAdminOpenIds() {
  return String(process.env.ADMIN_OPENIDS || '')
    .split(',')
    .map(sanitizeText)
    .filter(Boolean);
}

exports.main = async event => {
  const wxContext = cloud.getWXContext();
  const adminOpenIds = getAdminOpenIds();

  if (!adminOpenIds.includes(wxContext.OPENID)) {
    return {
      success: false,
      error: '无上传权限'
    };
  }

  try {
    const normalizedLesson = normalizeLesson(event.lesson || {});
    const {
      segments,
      ...lessonDocument
    } = normalizedLesson;
    const now = db.serverDate();
    const lessonResult = await db.collection(COLLECTIONS.lessons).add({
      data: {
        ...lessonDocument,
        createdAt: now,
        updatedAt: now,
        createdBy: wxContext.OPENID
      }
    });
    const lessonId = lessonResult._id;

    await Promise.all(segments.map(segment => db.collection(COLLECTIONS.segments).add({
      data: {
        ...segment,
        lessonId,
        createdAt: now,
        updatedAt: now
      }
    })));

    return {
      success: true,
      lessonId,
      lesson: {
        ...lessonDocument,
        _id: lessonId
      }
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || '上传失败'
    };
  }
};
