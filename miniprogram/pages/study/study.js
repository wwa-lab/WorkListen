const {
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
} = require('../../domain/progressEngine');
const {
  AudioPlayer
} = require('../../lib/audioPlayer');
const {
  resolveAudioSource
} = require('../../services/fileService');
const {
  getLessonWithSegments
} = require('../../services/lessonRepository');
const {
  saveProgress
} = require('../../services/progressRepository');
const {
  saveShadowingRecord
} = require('../../services/shadowingRepository');
const {
  addWordbookItem
} = require('../../services/wordbookRepository');

function formatMs(ms) {
  const safeMs = Math.max(0, Number(ms) || 0);
  const totalSeconds = Math.floor(safeMs / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

Page({
  data: {
    loading: true,
    lesson: null,
    segments: [],
    progress: null,
    phase: 'extensive',
    isExtensiveMode: true,
    isIntensiveMode: false,
    currentIndex: 0,
    currentSegment: null,
    completionRate: 0,
    isPlaying: false,
    loopSegment: false,
    showZh: false,
    audioReady: false,
    audioError: '',
    currentTimeText: '00:00',
    durationText: '00:00',
    wordInput: '',
    expressionInput: '',
    recording: false,
    savingRecording: false
  },

  onLoad(options) {
    this.lessonId = options.lessonId;
    this.listenClockStartedAt = null;
    this.currentRecordingSegment = null;
    this.setupRecorder();
    this.loadLesson();
  },

  onUnload() {
    if (this.player) {
      this.player.destroy();
    }
  },

  async loadLesson() {
    this.setData({ loading: true });

    const bundle = await getLessonWithSegments(this.lessonId);
    const progress = createInitialProgress({
      lessonId: bundle.lesson._id,
      totalSegments: bundle.segments.length,
      durationSec: bundle.lesson.durationSec || 0
    });

    this.player = new AudioPlayer({
      onPlay: () => this.handleAudioPlay(),
      onPause: () => this.handleAudioPause(),
      onEnded: () => this.handleAudioEnded(),
      onSegmentEnded: segment => this.handleSegmentEnded(segment),
      onTimeUpdate: event => this.handleTimeUpdate(event),
      onError: () => this.handleAudioError()
    });

    this.setData({
      lesson: bundle.lesson,
      segments: bundle.segments,
      progress,
      phase: progress.phase,
      isExtensiveMode: progress.phase === 'extensive',
      isIntensiveMode: progress.phase === 'intensive',
      currentSegment: bundle.segments[0] || null,
      completionRate: calculateCompletion(progress),
      loading: false,
      durationText: formatMs((bundle.lesson.durationSec || 0) * 1000)
    });

    try {
      const audioSource = await resolveAudioSource(bundle.lesson);
      this.player.load(audioSource);
      this.setData({
        audioReady: true,
        audioError: ''
      });
    } catch (error) {
      this.setData({
        audioReady: false,
        audioError: error.message || '音频暂不可用'
      });
    }
  },

  setupRecorder() {
    if (!wx.getRecorderManager) {
      return;
    }

    this.recorder = wx.getRecorderManager();
    this.recorder.onStop(event => this.handleRecordStop(event));
    this.recorder.onError(() => {
      this.setData({
        recording: false,
        savingRecording: false
      });
      wx.showToast({
        title: '录音失败',
        icon: 'none'
      });
    });
  },

  handleAudioPlay() {
    if (!this.listenClockStartedAt) {
      this.listenClockStartedAt = Date.now();
    }
    this.setData({ isPlaying: true });
  },

  handleAudioPause() {
    const progress = this.flushListeningTime();
    this.setProgress(progress, { isPlaying: false });
  },

  handleAudioEnded() {
    const progress = this.flushListeningTime();
    this.setProgress(progress, { isPlaying: false });
  },

  handleAudioError() {
    this.listenClockStartedAt = null;
    this.setData({
      isPlaying: false,
      audioError: '音频播放失败'
    });
  },

  handleTimeUpdate(event) {
    this.setData({
      currentTimeText: formatMs(event.currentMs),
      durationText: formatMs(event.durationMs)
    });
  },

  handleSegmentEnded(segment) {
    const progress = markSegmentComplete(this.flushListeningTime(), segment._id || segment.id);
    this.setProgress(progress, {
      isPlaying: false
    });
    this.persistProgress(progress);
  },

  flushListeningTime() {
    const progress = this.data.progress;
    if (!progress || !this.listenClockStartedAt) {
      return progress;
    }

    const deltaMs = Date.now() - this.listenClockStartedAt;
    this.listenClockStartedAt = null;
    return addListeningTime(progress, deltaMs);
  },

  setProgress(progress, extraData = {}) {
    if (!progress) {
      return;
    }

    this.setData({
      progress,
      phase: progress.phase,
      isExtensiveMode: progress.phase === 'extensive',
      isIntensiveMode: progress.phase === 'intensive',
      completionRate: calculateCompletion(progress),
      ...extraData
    });
  },

  persistProgress(progress) {
    saveProgress(progress).catch(error => {
      console.warn('学习进度保存失败', error);
    });
  },

  togglePlay() {
    if (!this.data.audioReady) {
      wx.showToast({
        title: this.data.audioError || '音频未就绪',
        icon: 'none'
      });
      return;
    }

    if (this.data.isPlaying) {
      this.player.pause();
      return;
    }

    if (this.data.phase === 'intensive' && this.data.currentSegment) {
      this.player.playSegment(this.data.currentSegment, {
        loop: this.data.loopSegment
      });
      return;
    }

    this.player.play();
  },

  completeExtensiveListening() {
    const progressWithTime = this.flushListeningTime();
    this.player.pause();
    const nextProgress = completeExtensive(progressWithTime, 0);
    this.setProgress(nextProgress, { isPlaying: false });

    if (!this.data.segments.length || this.data.lesson.isExtensiveOnly) {
      this.finishWithProgress(nextProgress);
      return;
    }

    this.persistProgress(nextProgress);
  },

  playCurrentSegment() {
    if (!this.data.currentSegment) {
      return;
    }
    if (!this.data.audioReady) {
      wx.showToast({
        title: this.data.audioError || '音频未就绪',
        icon: 'none'
      });
      return;
    }

    this.player.playSegment(this.data.currentSegment, {
      loop: this.data.loopSegment
    });
  },

  previousSegment() {
    const nextIndex = Math.max(0, this.data.currentIndex - 1);
    this.switchSegment(nextIndex);
  },

  nextSegment() {
    const currentSegment = this.data.currentSegment;
    const completedProgress = currentSegment
      ? markSegmentComplete(this.data.progress, currentSegment._id || currentSegment.id)
      : this.data.progress;
    const nextIndex = Math.min(this.data.segments.length - 1, this.data.currentIndex + 1);

    this.setProgress(completedProgress);
    this.persistProgress(completedProgress);
    this.switchSegment(nextIndex);
  },

  switchSegment(index) {
    const currentSegment = this.data.segments[index] || null;
    this.player.pause();
    this.setData({
      currentIndex: index,
      currentSegment,
      showZh: false,
      currentTimeText: formatMs(currentSegment ? currentSegment.startMs : 0)
    });
  },

  toggleLoop() {
    const loopSegment = !this.data.loopSegment;
    this.player.setLoopSegment(loopSegment);
    this.setData({ loopSegment });
  },

  toggleTranslation() {
    this.setData({
      showZh: !this.data.showZh
    });
  },

  toggleUnclear() {
    const segment = this.data.currentSegment;
    if (!segment) {
      return;
    }

    const progress = toggleUnclearSegment(this.data.progress, segment._id || segment.id);
    this.setProgress(progress);
    this.persistProgress(progress);
  },

  onWordInput(event) {
    this.setData({
      wordInput: event.detail.value
    });
  },

  onExpressionInput(event) {
    this.setData({
      expressionInput: event.detail.value
    });
  },

  collectWord() {
    this.collectItem('word', this.data.wordInput);
  },

  collectExpression() {
    this.collectItem('expression', this.data.expressionInput);
  },

  collectItem(kind, text) {
    const segment = this.data.currentSegment || {};
    const trimmedText = String(text || '').trim();

    if (!trimmedText) {
      wx.showToast({
        title: '请输入内容',
        icon: 'none'
      });
      return;
    }

    const segmentId = segment._id || segment.id || '';
    const progress = addCollectedItem(this.data.progress, {
      text: trimmedText,
      kind,
      segmentId
    });

    this.setProgress(progress, {
      wordInput: kind === 'word' ? '' : this.data.wordInput,
      expressionInput: kind === 'expression' ? '' : this.data.expressionInput
    });
    this.persistProgress(progress);

    addWordbookItem({
      lessonId: this.data.lesson._id,
      segmentId,
      text: trimmedText,
      kind,
      context: segment.en || ''
    }).catch(error => {
      console.warn('收藏保存失败', error);
    });

    wx.showToast({
      title: '已收藏',
      icon: 'success'
    });
  },

  startRecord() {
    if (!this.recorder || !this.data.currentSegment) {
      return;
    }

    this.currentRecordingSegment = this.data.currentSegment;
    this.setData({ recording: true });
    this.recorder.start({
      duration: 60000,
      sampleRate: 16000,
      numberOfChannels: 1,
      encodeBitRate: 48000,
      format: 'mp3'
    });
  },

  stopRecord() {
    if (!this.recorder || !this.data.recording) {
      return;
    }

    this.setData({
      savingRecording: true
    });
    this.recorder.stop();
  },

  async handleRecordStop(event) {
    const segment = this.currentRecordingSegment;
    this.currentRecordingSegment = null;

    if (!segment) {
      this.setData({
        recording: false,
        savingRecording: false
      });
      return;
    }

    try {
      await saveShadowingRecord({
        lessonId: this.data.lesson._id,
        segmentId: segment._id || segment.id,
        tempFilePath: event.tempFilePath,
        duration: event.duration || 0
      });
      const progress = addShadowingRecord(this.data.progress, segment._id || segment.id);
      this.setProgress(progress, {
        recording: false,
        savingRecording: false
      });
      this.persistProgress(progress);
      wx.showToast({
        title: '录音已保存',
        icon: 'success'
      });
    } catch (error) {
      console.warn('录音保存失败', error);
      this.setData({
        recording: false,
        savingRecording: false
      });
      wx.showToast({
        title: '录音保存失败',
        icon: 'none'
      });
    }
  },

  finishLesson() {
    const progressWithTime = this.flushListeningTime();
    const segment = this.data.currentSegment;
    const progressWithSegment = segment
      ? markSegmentComplete(progressWithTime, segment._id || segment.id)
      : progressWithTime;

    this.finishWithProgress(progressWithSegment);
  },

  finishWithProgress(progress) {
    this.player.pause();
    const completedProgress = completeLesson(progress);
    const summary = {
      ...buildReviewSummary(completedProgress, this.data.segments),
      lessonTitle: this.data.lesson.title
    };

    this.setProgress(completedProgress, { isPlaying: false });
    this.persistProgress(completedProgress);
    getApp().globalData.lastReviewSummary = summary;

    wx.redirectTo({
      url: `/pages/summary/summary?lessonId=${encodeURIComponent(this.data.lesson._id)}`
    });
  }
});
