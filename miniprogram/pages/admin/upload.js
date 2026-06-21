const {
  DIFFICULTIES,
  SOURCE_TYPES,
  normalizeLessonInput
} = require('../../domain/lessonModel');
const {
  createLesson
} = require('../../services/lessonRepository');

Page({
  data: {
    submitting: false,
    difficulties: DIFFICULTIES,
    sourceTypes: SOURCE_TYPES,
    difficultyIndex: 1,
    sourceTypeIndex: 5,
    form: {
      title: '',
      difficulty: 'B1',
      sourceType: 'custom',
      durationSec: '',
      audioUrl: '',
      audioCloudFileId: '',
      transcript: '',
      translation: '',
      segments: ''
    }
  },

  onFieldInput(event) {
    const field = event.currentTarget.dataset.field;
    this.setData({
      [`form.${field}`]: event.detail.value
    });
  },

  onDifficultyChange(event) {
    const index = Number(event.detail.value);
    this.setData({
      difficultyIndex: index,
      'form.difficulty': this.data.difficulties[index]
    });
  },

  onSourceTypeChange(event) {
    const index = Number(event.detail.value);
    this.setData({
      sourceTypeIndex: index,
      'form.sourceType': this.data.sourceTypes[index]
    });
  },

  async submitLesson() {
    let normalizedLesson;

    try {
      normalizedLesson = normalizeLessonInput({
        ...this.data.form,
        durationSec: Number(this.data.form.durationSec) || 0
      });
    } catch (error) {
      wx.showToast({
        title: error.message,
        icon: 'none'
      });
      return;
    }

    this.setData({ submitting: true });
    wx.showLoading({ title: '上传中' });

    try {
      const result = await createLesson(normalizedLesson);
      wx.hideLoading();
      wx.showToast({
        title: '已上传',
        icon: 'success'
      });
      wx.redirectTo({
        url: `/pages/study/study?lessonId=${encodeURIComponent(result.lessonId)}`
      });
    } catch (error) {
      wx.hideLoading();
      this.setData({ submitting: false });
      wx.showToast({
        title: error.message || '上传失败',
        icon: 'none'
      });
    }
  }
});
