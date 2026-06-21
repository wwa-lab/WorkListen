const {
  buildReviewSummary
} = require('../../domain/progressEngine');
const {
  getLessonWithSegments
} = require('../../services/lessonRepository');
const {
  getProgress
} = require('../../services/progressRepository');

Page({
  data: {
    loading: true,
    summary: null,
    error: ''
  },

  onLoad(options) {
    this.lessonId = options.lessonId;
    this.loadSummary();
  },

  async loadSummary() {
    const cachedSummary = getApp().globalData.lastReviewSummary;

    if (cachedSummary && cachedSummary.lessonId === this.lessonId) {
      this.setData({
        summary: cachedSummary,
        loading: false
      });
      return;
    }

    try {
      const progress = await getProgress(this.lessonId);
      const bundle = await getLessonWithSegments(this.lessonId);
      const summary = progress
        ? {
          ...buildReviewSummary(progress, bundle.segments),
          lessonTitle: bundle.lesson.title
        }
        : null;

      this.setData({
        summary,
        loading: false
      });
    } catch (error) {
      this.setData({
        error: error.message || '复盘加载失败',
        loading: false
      });
    }
  },

  backHome() {
    wx.reLaunch({
      url: '/pages/index/index'
    });
  }
});
