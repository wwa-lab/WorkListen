const test = require('node:test');
const assert = require('node:assert/strict');

const {
  buildLessonDocument,
  canUseSentenceLoop,
  normalizeLessonInput
} = require('../miniprogram/domain/lessonModel');

test('normalizes an admin uploaded lesson with timeline segments', () => {
  const lesson = normalizeLessonInput({
    title: ' Sprint Review ',
    difficulty: 'B2',
    sourceType: 'work-review',
    audioCloudFileId: 'cloud://env/lessons/sprint.mp3',
    segments: JSON.stringify([
      {
        startMs: 0,
        endMs: 3200,
        en: 'We shipped the dashboard on Friday.',
        zh: '我们周五发布了仪表盘。',
        keywords: 'shipped, dashboard'
      }
    ])
  });

  assert.equal(lesson.title, 'Sprint Review');
  assert.equal(lesson.hasTimeline, true);
  assert.equal(lesson.isExtensiveOnly, false);
  assert.deepEqual(lesson.segments[0].keywords, ['shipped', 'dashboard']);
  assert.equal(canUseSentenceLoop(lesson, lesson.segments), true);
});

test('allows NotebookLM imports without a sentence timeline as extensive-only material', () => {
  const lesson = normalizeLessonInput({
    title: 'NotebookLM Project Audio',
    sourceType: 'notebooklm',
    difficulty: 'B1',
    audioUrl: 'https://example.com/notebooklm-audio.mp3'
  });

  assert.equal(lesson.hasTimeline, false);
  assert.equal(lesson.isExtensiveOnly, true);
  assert.equal(canUseSentenceLoop(lesson, lesson.segments), false);
});

test('builds a lesson document without embedding segment documents', () => {
  const lesson = normalizeLessonInput({
    title: 'Architecture Retro',
    audioCloudFileId: 'cloud://env/lessons/architecture.mp3',
    segments: [
      {
        startMs: 0,
        endMs: 2000,
        en: 'The cache reduced load time.',
        zh: '缓存减少了加载时间。'
      }
    ]
  });

  const document = buildLessonDocument(lesson);

  assert.equal(document.segmentCount, 1);
  assert.equal(Object.hasOwn(document, 'segments'), false);
});

test('rejects lessons without an external audio source', () => {
  assert.throws(
    () => normalizeLessonInput({ title: 'Missing Audio' }),
    /音频 URL 或云存储文件 ID/
  );
});
