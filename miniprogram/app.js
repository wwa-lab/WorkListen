const { CLOUD_ENV_ID } = require('./config/env');

App({
  globalData: {
    lastReviewSummary: null
  },

  onLaunch() {
    if (!wx.cloud) {
      console.warn('当前基础库不支持云能力，请使用 2.2.3 或以上基础库');
      return;
    }

    wx.cloud.init({
      env: CLOUD_ENV_ID || undefined,
      traceUser: true
    });
  }
});
