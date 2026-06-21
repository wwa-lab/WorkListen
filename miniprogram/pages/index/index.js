const {
  getTodayLesson
} = require('../../services/lessonRepository');

Page({
  data: {
    loading: true,
    lesson: null,
    error: ''
  },

  onShow() {
    this.loadTodayLesson();
  },

  async loadTodayLesson() {
    this.setData({
      loading: true,
      error: ''
    });

    try {
      const lesson = await getTodayLesson();
      this.setData({
        lesson,
        loading: false
      });
    } catch (error) {
      this.setData({
        error: error.message || '今日精听加载失败',
        loading: false
      });
    }
  },

  startToday() {
    const lesson = this.data.lesson;
    if (!lesson || !lesson._id) {
      return;
    }

    wx.navigateTo({
      url: `/pages/study/study?lessonId=${encodeURIComponent(lesson._id)}`
    });
  },

  openAdmin() {
    wx.navigateTo({
      url: '/pages/admin/upload'
    });
  }
});
