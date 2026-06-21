const seedLesson = {
  _id: 'seed-standup-retro',
  title: 'A Short Stand-up Retrospective',
  difficulty: 'B1',
  sourceType: 'builtin',
  durationSec: 182,
  audioUrl: '',
  audioCloudFileId: 'cloud://replace-with-your-env/lessons/standup-retro.mp3',
  transcript: [
    'Today I want to review what happened during our sprint.',
    'The feature was delivered on time, but the handoff was not smooth.',
    'We missed one edge case because the acceptance criteria were too brief.',
    'Next time, I will confirm the risky scenarios before implementation starts.',
    'I also need to communicate blockers earlier instead of waiting for the daily meeting.'
  ].join(' '),
  translation: [
    '今天我想复盘一下这次冲刺中发生的事情。',
    '功能按时交付了，但交接并不顺畅。',
    '我们漏掉了一个边界情况，因为验收标准写得太简略。',
    '下次我会在开发开始前确认高风险场景。',
    '我也需要更早沟通阻塞点，而不是等到每日站会。'
  ].join(' '),
  publishDate: '2026-06-21',
  status: 'published'
};

const seedSegments = [
  {
    _id: 'seed-standup-retro-001',
    lessonId: seedLesson._id,
    order: 0,
    startMs: 0,
    endMs: 9300,
    en: 'Today I want to review what happened during our sprint.',
    zh: '今天我想复盘一下这次冲刺中发生的事情。',
    keywords: ['review', 'sprint']
  },
  {
    _id: 'seed-standup-retro-002',
    lessonId: seedLesson._id,
    order: 1,
    startMs: 9300,
    endMs: 20500,
    en: 'The feature was delivered on time, but the handoff was not smooth.',
    zh: '功能按时交付了，但交接并不顺畅。',
    keywords: ['delivered on time', 'handoff']
  },
  {
    _id: 'seed-standup-retro-003',
    lessonId: seedLesson._id,
    order: 2,
    startMs: 20500,
    endMs: 32500,
    en: 'We missed one edge case because the acceptance criteria were too brief.',
    zh: '我们漏掉了一个边界情况，因为验收标准写得太简略。',
    keywords: ['edge case', 'acceptance criteria']
  },
  {
    _id: 'seed-standup-retro-004',
    lessonId: seedLesson._id,
    order: 3,
    startMs: 32500,
    endMs: 44500,
    en: 'Next time, I will confirm the risky scenarios before implementation starts.',
    zh: '下次我会在开发开始前确认高风险场景。',
    keywords: ['risky scenarios', 'implementation']
  },
  {
    _id: 'seed-standup-retro-005',
    lessonId: seedLesson._id,
    order: 4,
    startMs: 44500,
    endMs: 58500,
    en: 'I also need to communicate blockers earlier instead of waiting for the daily meeting.',
    zh: '我也需要更早沟通阻塞点，而不是等到每日站会。',
    keywords: ['communicate blockers', 'daily meeting']
  }
];

module.exports = {
  seedLesson,
  seedSegments
};
