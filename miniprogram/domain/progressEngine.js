function uniqueValues(values) {
  return Array.from(new Set(values.filter(Boolean)));
}

function createInitialProgress({ lessonId, totalSegments = 0, durationSec = 0 }) {
  return {
    lessonId,
    phase: 'extensive',
    startedAt: Date.now(),
    extensiveCompletedAt: null,
    completedAt: null,
    listeningMs: 0,
    durationSec,
    totalSegments,
    completedSegmentIds: [],
    unclearSegmentIds: [],
    collectedItems: [],
    shadowingSegmentIds: []
  };
}

function addListeningTime(progress, deltaMs) {
  return {
    ...progress,
    listeningMs: Math.max(0, progress.listeningMs + Math.max(0, Number(deltaMs) || 0))
  };
}

function completeExtensive(progress, listenedMs = 0) {
  return {
    ...addListeningTime(progress, listenedMs),
    phase: progress.totalSegments > 0 ? 'intensive' : 'summary',
    extensiveCompletedAt: Date.now()
  };
}

function markSegmentComplete(progress, segmentId) {
  return {
    ...progress,
    completedSegmentIds: uniqueValues([...progress.completedSegmentIds, segmentId])
  };
}

function toggleUnclearSegment(progress, segmentId) {
  const hasSegment = progress.unclearSegmentIds.includes(segmentId);
  return {
    ...progress,
    unclearSegmentIds: hasSegment
      ? progress.unclearSegmentIds.filter(id => id !== segmentId)
      : [...progress.unclearSegmentIds, segmentId]
  };
}

function addCollectedItem(progress, item) {
  const text = String(item.text || '').trim();
  if (!text) {
    return progress;
  }

  const nextItem = {
    id: item.id || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    lessonId: progress.lessonId,
    segmentId: item.segmentId || '',
    text,
    kind: item.kind === 'expression' ? 'expression' : 'word',
    createdAt: item.createdAt || Date.now()
  };

  const isDuplicate = progress.collectedItems.some(
    existing => existing.text.toLowerCase() === text.toLowerCase() && existing.kind === nextItem.kind
  );

  return {
    ...progress,
    collectedItems: isDuplicate ? progress.collectedItems : [...progress.collectedItems, nextItem]
  };
}

function addShadowingRecord(progress, segmentId) {
  return {
    ...progress,
    shadowingSegmentIds: uniqueValues([...progress.shadowingSegmentIds, segmentId])
  };
}

function calculateCompletion(progress) {
  if (!progress.totalSegments) {
    return progress.extensiveCompletedAt ? 100 : 0;
  }

  return Math.round((progress.completedSegmentIds.length / progress.totalSegments) * 100);
}

function completeLesson(progress) {
  return {
    ...progress,
    phase: 'summary',
    completedAt: Date.now()
  };
}

function buildReviewSummary(progress, segments = []) {
  const segmentById = segments.reduce((nextMap, segment) => ({
    ...nextMap,
    [segment._id || segment.id]: segment
  }), {});

  const unclearSegments = progress.unclearSegmentIds
    .map(segmentId => segmentById[segmentId])
    .filter(Boolean)
    .map(segment => ({
      id: segment._id || segment.id,
      en: segment.en,
      zh: segment.zh
    }));

  return {
    lessonId: progress.lessonId,
    listeningMinutes: Math.max(1, Math.ceil(progress.listeningMs / 60000)),
    completionRate: calculateCompletion(progress),
    unclearSegments,
    words: progress.collectedItems.filter(item => item.kind === 'word'),
    expressions: progress.collectedItems.filter(item => item.kind === 'expression'),
    shadowingCount: progress.shadowingSegmentIds.length,
    completedAt: progress.completedAt || Date.now()
  };
}

module.exports = {
  addCollectedItem,
  addListeningTime,
  addShadowingRecord,
  buildReviewSummary,
  calculateCompletion,
  completeExtensive,
  completeLesson,
  createInitialProgress,
  markSegmentComplete,
  toggleUnclearSegment
};
