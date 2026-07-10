/**
 * 音效模块(对标 lichess 的走子/将军/将杀音效)
 * 用 Web Audio API 合成,零音频文件依赖
 * 用法:Sound.play('move') / Sound.play('capture') / Sound.play('check') / Sound.play('mate')
 */
var Sound = (function () {
  var ctx = null;
  var enabled = true;
  try { enabled = localStorage.getItem('chess_sound') !== 'off'; } catch (e) {}

  function getCtx() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    }
    return ctx;
  }

  // 合成一个短促音:frequency 频率,duration 时长,type 波形
  function tone(freq, duration, type, volume) {
    var c = getCtx();
    if (!c) return;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.value = 0;
    gain.gain.setValueAtTime(0, c.currentTime);
    gain.gain.linearRampToValueAtTime(volume || 0.15, c.currentTime + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(c.currentTime);
    osc.stop(c.currentTime + duration);
  }

  var sounds = {
    // 走子:清脆短音
    move: function () { tone(440, 0.08, 'sine', 0.12); },
    // 吃子:稍低沉
    capture: function () { tone(330, 0.1, 'triangle', 0.15); },
    // 将军:警示音
    check: function () { tone(660, 0.12, 'square', 0.1); },
    // 将杀:下行音
    mate: function () {
      tone(440, 0.1, 'sawtooth', 0.12);
      setTimeout(function () { tone(330, 0.1, 'sawtooth', 0.12); }, 100);
      setTimeout(function () { tone(220, 0.2, 'sawtooth', 0.15); }, 200);
    },
    // 选择棋子
    select: function () { tone(880, 0.04, 'sine', 0.06); }
  };

  function play(name) {
    if (!enabled) return;
    if (sounds[name]) {
      try { sounds[name](); } catch (e) {}
    }
  }

  function toggle() {
    enabled = !enabled;
    try { localStorage.setItem('chess_sound', enabled ? 'on' : 'off'); } catch (e) {}
    return enabled;
  }
  function isEnabled() { return enabled; }

  return { play: play, toggle: toggle, isEnabled: isEnabled };
})();
