class AudioPlayer {
  constructor(options = {}) {
    this.options = options;
    this.context = wx.createInnerAudioContext();
    this.context.obeyMuteSwitch = false;
    this.segment = null;
    this.loopSegment = false;
    this.loadedSource = '';

    this.context.onPlay(() => {
      this.options.onPlay && this.options.onPlay();
    });
    this.context.onPause(() => {
      this.options.onPause && this.options.onPause();
    });
    this.context.onStop(() => {
      this.options.onPause && this.options.onPause();
    });
    this.context.onEnded(() => {
      this.segment = null;
      this.options.onEnded && this.options.onEnded();
    });
    this.context.onTimeUpdate(() => {
      this.handleTimeUpdate();
    });
    this.context.onError(error => {
      this.options.onError && this.options.onError(error);
    });
  }

  load(source) {
    this.loadedSource = source;
    this.context.src = source;
  }

  play() {
    this.segment = null;
    this.context.play();
  }

  pause() {
    this.context.pause();
  }

  stop() {
    this.segment = null;
    this.context.stop();
  }

  seek(ms) {
    this.context.seek(Math.max(0, ms) / 1000);
  }

  playSegment(segment, options = {}) {
    if (!segment) {
      return;
    }

    this.segment = { ...segment };
    this.loopSegment = Boolean(options.loop);
    this.seek(segment.startMs || 0);
    this.context.play();
  }

  setLoopSegment(loopSegment) {
    this.loopSegment = Boolean(loopSegment);
  }

  destroy() {
    this.context.destroy();
  }

  handleTimeUpdate() {
    const currentMs = Math.round(this.context.currentTime * 1000);
    const durationMs = Math.round(this.context.duration * 1000);

    this.options.onTimeUpdate && this.options.onTimeUpdate({
      currentMs,
      durationMs
    });

    if (!this.segment || !this.segment.endMs) {
      return;
    }

    if (currentMs < this.segment.endMs - 120) {
      return;
    }

    if (this.loopSegment) {
      this.seek(this.segment.startMs || 0);
      this.context.play();
      return;
    }

    const endedSegment = { ...this.segment };
    this.segment = null;
    this.context.pause();
    this.options.onSegmentEnded && this.options.onSegmentEnded(endedSegment);
  }
}

module.exports = {
  AudioPlayer
};
