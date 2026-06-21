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

function parseSegmentsInput(input) {
  if (!input) {
    return [];
  }

  if (Array.isArray(input)) {
    return input;
  }

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) {
      return [];
    }

    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) {
      throw new Error('句子时间轴必须是数组');
    }
    return parsed;
  }

  throw new Error('句子时间轴格式不正确');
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

function normalizeLessonInput(input = {}) {
  const title = sanitizeText(input.title);
  const difficulty = DIFFICULTIES.includes(input.difficulty) ? input.difficulty : 'B1';
  const sourceType = SOURCE_TYPES.includes(input.sourceType) ? input.sourceType : 'custom';
  const audioUrl = sanitizeText(input.audioUrl);
  const audioCloudFileId = sanitizeText(input.audioCloudFileId || input.cloudFileId);
  const segments = parseSegmentsInput(input.segments).map(normalizeSegment);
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
    difficulty,
    sourceType,
    audioUrl,
    audioCloudFileId,
    durationSec: Math.max(0, toNumber(input.durationSec, 0)),
    transcript: sanitizeText(input.transcript),
    translation: sanitizeText(input.translation),
    publishDate: sanitizeText(input.publishDate),
    status: input.status === 'draft' ? 'draft' : 'published',
    hasTimeline,
    isExtensiveOnly: !hasTimeline,
    segments
  };
}

function buildLessonDocument(normalizedLesson) {
  const {
    segments,
    ...lessonDocument
  } = normalizedLesson;

  return {
    ...lessonDocument,
    segmentCount: segments.length
  };
}

function canUseSentenceLoop(lesson, segments = []) {
  return Boolean(
    lesson &&
    !lesson.isExtensiveOnly &&
    segments.some(segment => segment.endMs > segment.startMs)
  );
}

module.exports = {
  DIFFICULTIES,
  SOURCE_TYPES,
  buildLessonDocument,
  canUseSentenceLoop,
  normalizeLessonInput,
  normalizeSegment,
  parseSegmentsInput
};
