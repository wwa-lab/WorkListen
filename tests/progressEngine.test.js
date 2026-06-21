const test = require('node:test');
const assert = require('node:assert/strict');

const {
  addCollectedItem,
  addShadowingRecord,
  buildReviewSummary,
  calculateCompletion,
  completeExtensive,
  completeLesson,
  createInitialProgress,
  markSegmentComplete,
  toggleUnclearSegment
} = require('../miniprogram/domain/progressEngine');

test('moves from extensive listening to sentence intensive mode when segments exist', () => {
  const progress = createInitialProgress({
    lessonId: 'lesson-1',
    totalSegments: 2,
    durationSec: 180
  });

  const nextProgress = completeExtensive(progress, 125000);

  assert.equal(progress.phase, 'extensive');
  assert.equal(nextProgress.phase, 'intensive');
  assert.equal(nextProgress.listeningMs, 125000);
});

test('tracks completed and unclear segments immutably', () => {
  const progress = createInitialProgress({ lessonId: 'lesson-1', totalSegments: 2 });
  const withComplete = markSegmentComplete(progress, 's1');
  const withUnclear = toggleUnclearSegment(withComplete, 's2');

  assert.deepEqual(progress.completedSegmentIds, []);
  assert.deepEqual(withComplete.completedSegmentIds, ['s1']);
  assert.deepEqual(withUnclear.unclearSegmentIds, ['s2']);
  assert.equal(calculateCompletion(withComplete), 50);
});

test('deduplicates collected words and keeps expressions separate', () => {
  const progress = createInitialProgress({ lessonId: 'lesson-1', totalSegments: 1 });
  const withWord = addCollectedItem(progress, { text: 'handoff', kind: 'word', segmentId: 's1' });
  const duplicateWord = addCollectedItem(withWord, { text: ' Handoff ', kind: 'word', segmentId: 's1' });
  const withExpression = addCollectedItem(duplicateWord, {
    text: 'smooth handoff',
    kind: 'expression',
    segmentId: 's1'
  });

  assert.equal(withWord.collectedItems.length, 1);
  assert.equal(duplicateWord.collectedItems.length, 1);
  assert.equal(withExpression.collectedItems.length, 2);
});

test('builds a review summary with listening time, unclear sentences, and saved items', () => {
  const segments = [
    { _id: 's1', en: 'The handoff was not smooth.', zh: '交接并不顺畅。' },
    { _id: 's2', en: 'We missed one edge case.', zh: '我们漏掉了一个边界情况。' }
  ];
  const progress = completeLesson(
    addShadowingRecord(
      addCollectedItem(
        toggleUnclearSegment(
          markSegmentComplete(
            completeExtensive(createInitialProgress({ lessonId: 'lesson-1', totalSegments: 2 }), 61000),
            's1'
          ),
          's2'
        ),
        { text: 'edge case', kind: 'expression', segmentId: 's2' }
      ),
      's1'
    )
  );

  const summary = buildReviewSummary(progress, segments);

  assert.equal(summary.listeningMinutes, 2);
  assert.equal(summary.completionRate, 50);
  assert.equal(summary.unclearSegments[0].en, 'We missed one edge case.');
  assert.equal(summary.expressions[0].text, 'edge case');
  assert.equal(summary.shadowingCount, 1);
});
