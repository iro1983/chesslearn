/**
 * 思考教练 · 多模型 LLM 讲解
 *
 * 支持：
 *   - 商汤 SenseNova DeepSeek V4 Flash（通过固定 Cloudflare Worker 代理）
 *   - DeepSeek（OpenAI 兼容格式）
 *   - Gemini（Google Generative Language API）
 *   - OpenAI 兼容模型（可配置 Base URL）
 *   - Anthropic 兼容模型（Claude 系列）
 *
 * 依赖：CoachCore
 */
window.CoachLLM = (function () {

  var C = CoachCore;

  // ======== 提供商配置 ========
  var PROVIDERS = {
    sensenova: {
      name: '商汤 SenseNova · DeepSeek V4 Flash',
      // SenseNova 不提供可用的浏览器 OPTIONS 预检；由自有 Worker 转发。
      chatUrl: 'https://chesslearn-llm-proxy.iro19831.workers.dev/v1/chat/completions',
      model: 'deepseek-v4-flash',
      format: 'openai',
      requiresKey: true,
      fixed: true
    },
    deepseek: {
      name: 'DeepSeek',
      chatUrl: 'https://api.deepseek.com/v1/chat/completions',
      model: 'deepseek-chat',
      format: 'openai',
      requiresKey: true
    },
    openai: {
      name: 'OpenAI',
      chatUrl: 'https://api.openai.com/v1/chat/completions',
      model: 'gpt-4o-mini',
      format: 'openai',
      requiresKey: true
    },
    gemini: {
      name: 'Gemini',
      chatUrl: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
      streamUrl: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:streamGenerateContent?alt=sse',
      model: 'gemini-2.0-flash',
      format: 'gemini',
      requiresKey: true
    },
    anthropic: {
      name: 'Anthropic',
      chatUrl: 'https://api.anthropic.com/v1/messages',
      model: 'claude-3-haiku-20240307',
      format: 'anthropic',
      requiresKey: true
    },
    custom: {
      name: '自定义',
      chatUrl: '',
      model: '',
      format: 'openai',
      requiresKey: false
    }
  };

  // ======== 系统提示词 ========
  var SYSTEM_PROMPT = '你是一位国际象棋思考教练，专为业余爱好者提供中文讲解。请用中文回答，150-250字，2-3个要点。语言简洁、通俗易懂，聚焦于为什么这步棋好/不好，以及关键变化。';

  // ======== 质量映射 ========
  var QUALITY_ZH = {};
  QUALITY_ZH[C.MoveQuality.BEST] = '最佳';
  QUALITY_ZH[C.MoveQuality.GOOD] = '良好';
  QUALITY_ZH[C.MoveQuality.INACCURACY] = '略有可疑';
  QUALITY_ZH[C.MoveQuality.MISTAKE] = '失误';
  QUALITY_ZH[C.MoveQuality.BLUNDER] = '严重失误';

  // ======== LLM 配置管理 ========
  var config = {
    provider: 'sensenova',
    apiKey: '',
    baseUrl: 'https://chesslearn-llm-proxy.iro19831.workers.dev/v1/chat/completions',
    model: 'deepseek-v4-flash',
    enabled: false
  };

  function normalizeConfig() {
    var provider = PROVIDERS[config.provider];
    if (provider && provider.fixed) {
      // SenseNova 的代理端点和模型是产品固定值，避免界面或旧配置覆盖。
      config.baseUrl = provider.chatUrl;
      config.model = provider.model;
    }
    return config;
  }

  function loadConfig() {
    try {
      var saved = localStorage.getItem('chess_coach_llm');
      var sessionKey = sessionStorage.getItem('chess_coach_llm_key') || '';
      config.apiKey = sessionKey;
      if (saved) {
        var parsed = JSON.parse(saved);
        // SenseNova is the fixed provider for this build. Migrate any legacy
        // provider value so old localStorage cannot silently route requests to
        // an obsolete endpoint or model.
        var legacyProvider = Object.prototype.hasOwnProperty.call(parsed, 'provider') ? parsed.provider : 'sensenova';
        config.provider = legacyProvider === '' ? '' : 'sensenova';
        config.apiKey = sessionKey || parsed.apiKey || '';
        config.baseUrl = parsed.baseUrl || '';
        config.model = parsed.model || '';
        config.enabled = parsed.enabled || false;
        if (!sessionKey && parsed.apiKey) sessionStorage.setItem('chess_coach_llm_key', parsed.apiKey);
        // Do not leave a secret in persistent storage after migrating an old config.
        if (parsed.apiKey) {
          delete parsed.apiKey;
          localStorage.setItem('chess_coach_llm', JSON.stringify(parsed));
        }
      }
    } catch (e) {}
    return normalizeConfig();
  }

  function saveConfig(newConfig) {
    for (var k in newConfig) {
      if (newConfig.hasOwnProperty(k)) {
        config[k] = newConfig[k];
      }
    }
    normalizeConfig();
    try {
      var persisted = {
        provider: config.provider,
        baseUrl: config.baseUrl,
        model: config.model,
        enabled: config.enabled
      };
      localStorage.setItem('chess_coach_llm', JSON.stringify(persisted));
      sessionStorage.setItem('chess_coach_llm_key', config.apiKey || '');
    } catch (e) {}
  }

  function getConfig() { return config; }

  // ======== AI 讲解 ========

  /**
   * 棋子走法讲解
   * @param {string} pieceName - 棋子中文名
   * @param {string} bestNotation - 最佳走法SAN
   * @param {string} quality - 质量
   * @param {string} fen - 当前FEN
   * @param {Array} blunders - 失误/严重失误走法列表
   * @param {Function} onDelta - 流式回调
   * @returns {Promise<string>} 完整讲解文本
   */
  function explainMove(pieceName, bestNotation, quality, fen, blunders, onDelta) {
    if (!config.enabled || !config.apiKey) {
      return fallbackMoveExplain(pieceName, bestNotation, quality, blunders, onDelta);
    }

    var qualityText = QUALITY_ZH[quality] || quality;
    var blunderText = '';
    if (blunders && blunders.length > 0) {
      blunderText = '以下走法要避免：' + blunders.join('、') + '。';
    }

    var userMsg = '局面：' + fen + '\n';
    userMsg += '用户选择了棋子「' + pieceName + '」，最佳走法是「' + bestNotation + '」，质量评级为「' + qualityText + '」。' + blunderText + '\n';
    userMsg += '请用中文讲解为什么这步棋是' + qualityText + '的，以及它背后的战术思想。';

    return callLLM(userMsg, onDelta);
  }

  /**
   * 候选着法讲解
   * @param {string} notation - 走法SAN
   * @param {string} quality - 质量
   * @param {number} scoreLoss - 失分（厘兵）
   * @param {string} fen - 走法后FEN
   * @param {Array} variations - 对手应对变化
   * @param {Function} onDelta - 流式回调
   * @returns {Promise<string>} 完整讲解文本
   */
  function explainCandidate(notation, quality, scoreLoss, fen, variations, onDelta) {
    if (!config.enabled || !config.apiKey) {
      return fallbackCandidateExplain(notation, quality, scoreLoss, onDelta);
    }

    var qualityText = QUALITY_ZH[quality] || quality;
    var lossText = (scoreLoss / 100).toFixed(2);
    var varText = '';
    if (variations && variations.length > 0) {
      varText = '对手可能的应对：\n';
      for (var i = 0; i < Math.min(variations.length, 3); i++) {
        var v = variations[i];
        var moves = v.moves.map(function (m) { return m.notation; }).join(' ');
        varText += '  ' + v.label + '：' + moves + '（评分' + (v.score / 100).toFixed(2) + '）\n';
      }
    }

    var userMsg = '局面：' + fen + '\n';
    userMsg += '用户走「' + notation + '」，质量评级为「' + qualityText + '」，失分' + lossText + '。\n';
    if (varText) userMsg += varText + '\n';
    userMsg += '请用中文讲解这步棋的质量，以及为什么它' + qualityText + '，关键变化是什么。';

    return callLLM(userMsg, onDelta);
  }

  // ======== 回退方案（无 API Key 时使用模板文本） ========
  function fallbackMoveExplain(pieceName, bestNotation, quality, blunders, onDelta) {
    var qualityText = C.QUALITY_LABELS[quality] || quality;
    var text = '走「' + bestNotation + '」' + qualityText + '。';
    if (blunders && blunders.length > 0) {
      text += ' 需要避免：' + blunders.join('、') + '。';
    }
    if (onDelta) onDelta(text);
    return Promise.resolve(text);
  }

  function fallbackCandidateExplain(notation, quality, scoreLoss, onDelta) {
    var qualityText = C.QUALITY_LABELS[quality] || quality;
    var lossText = (scoreLoss / 100).toFixed(2);
    var text = '走「' + notation + '」' + qualityText + '，损失' + lossText + '分。';
    if (onDelta) onDelta(text);
    return Promise.resolve(text);
  }

  // LLM 只负责讲解，永远不能让网络请求把棋局状态卡住。
  // 商汤模型首 token 可能超过 12 秒；给网络和模型响应留出合理时间，
  // 但仍然保证讲解不会无限挂起。
  var LLM_TIMEOUT_MS = 30000;
  var TEST_TIMEOUT_MS = 30000;
  function withTimeout(task, label, timeoutMs) {
    var timer = null;
    return new Promise(function (resolve, reject) {
      timer = setTimeout(function () {
        reject(new Error((label || 'LLM') + ' timeout'));
      }, timeoutMs || LLM_TIMEOUT_MS);
      Promise.resolve().then(task).then(resolve, reject);
    }).then(function (value) {
      if (timer) clearTimeout(timer);
      return value;
    }, function (error) {
      if (timer) clearTimeout(timer);
      throw error;
    });
  }

  // ======== LLM API 调用 ========
  function callLLM(userMsg, onDelta) {
    var provider = PROVIDERS[config.provider] || PROVIDERS.sensenova;
    var baseUrl = provider.fixed ? provider.chatUrl : (config.baseUrl || (provider.format === 'gemini' ? provider.streamUrl : provider.chatUrl));
    var model = provider.fixed ? provider.model : (config.model || provider.model);

    switch (provider.format) {
      case 'openai':
        return callOpenAI(baseUrl, model, config.apiKey, userMsg, onDelta);
      case 'gemini':
        return callGemini(baseUrl || provider.streamUrl, model, config.apiKey, userMsg, onDelta);
      case 'anthropic':
        return callAnthropic(baseUrl, model, config.apiKey, userMsg, onDelta);
      default:
        return callOpenAI(baseUrl, model, config.apiKey, userMsg, onDelta);
    }
  }

  // ======== 连接测试 ========
  function checkProxy() {
    var provider = PROVIDERS.sensenova;
    var healthUrl = provider.chatUrl.replace('/v1/chat/completions', '/health');
    return withTimeout(function () { return fetch(healthUrl, {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    }); }, 'Worker health', 3000).then(function (response) {
      return response.text().then(function (text) {
        if (!response.ok) throw new Error('Worker health HTTP ' + response.status);
        return { ok: true, status: response.status, text: text };
      });
    });
  }

  // 用流式探针验证：Worker、CORS、API Key 和模型是否全部可用。
  // 只等待首个响应块，不等待整段回答结束，避免把正常的模型排队误判为超时。
  function testConnection(apiKey, onStage) {
    var provider = PROVIDERS.sensenova;
    var key = String(apiKey || config.apiKey || '').trim();
    if (!key) return Promise.reject(new Error('请先填写 API Key'));

    function probeApi() {
      return withTimeout(function () { return fetch(provider.chatUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + key,
          'Accept': 'text/event-stream'
        },
        body: JSON.stringify({
          model: provider.model,
          messages: [{ role: 'user', content: '只回复 OK' }],
          stream: true,
          max_tokens: 4
        })
      }).then(function (response) {
        if (!response.ok) {
          return response.text().then(function (text) {
            var detail = text ? '：' + text.substring(0, 180) : '';
            throw new Error('HTTP ' + response.status + detail);
          });
        }
        if (!response.body || !response.body.getReader) {
          return { ok: true, status: response.status, text: '' };
        }
        var reader = response.body.getReader();
        return reader.read().then(function (result) {
          try { reader.cancel(); } catch (e) {}
          return { ok: true, status: response.status, text: result && result.value ? result.value : '' };
        });
      });
      }, 'SenseNova test', TEST_TIMEOUT_MS);
    }

    return checkProxy().then(function (health) {
      if (onStage) onStage('proxy', health);
    }, function (error) {
      // 健康检查只是诊断信息，不能阻断真正的 API Key 请求。
      if (onStage) onStage('proxy-timeout', error);
    }).then(probeApi);
  }

  // ---- OpenAI 兼容格式（DeepSeek / OpenAI / 自定义） ----
  function callOpenAI(url, model, apiKey, userMsg, onDelta) {
    var fullUrl = url || 'https://api.deepseek.com/v1/chat/completions';
    var headers = { 'Content-Type': 'application/json' };
    // Worker 可从自己的 Secret 读取 Key；为空时不要发送无效的 Bearer 头。
    if (apiKey) headers.Authorization = 'Bearer ' + apiKey;

    return withTimeout(function () { return fetch(fullUrl, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userMsg }
        ],
        stream: true,
        max_tokens: 500
      })
    }); }, 'OpenAI').then(function (response) {
      if (!response.ok) {
        throw new Error('API 请求失败: ' + response.status);
      }
      var reader = response.body.getReader();
      var decoder = new TextDecoder();
      var fullText = '';
      var buffer = '';

      function readChunk() {
        return withTimeout(function () { return reader.read(); }, 'OpenAI stream').then(function (result) {
          if (result.done) return fullText;

          var text = decoder.decode(result.value, { stream: true });
          buffer += text;
          var lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (var i = 0; i < lines.length; i++) {
            var line = lines[i].trim();
            if (line.startsWith('data: ')) {
              var data = line.substring(6);
              if (data === '[DONE]') continue;
              try {
                var parsed = JSON.parse(data);
                var content = parsed.choices && parsed.choices[0] && parsed.choices[0].delta && parsed.choices[0].delta.content;
                if (content) {
                  fullText += content;
                  if (onDelta) onDelta(fullText);
                }
              } catch (e) {}
            }
          }

          return readChunk();
        });
      }

      return readChunk();
    }).catch(function (err) {
      console.warn('[CoachLLM] OpenAI 调用失败:', err);
      var text = '⚠️ AI 讲解请求失败：' + (err && err.message ? err.message : '未知错误') + '。棋局仍可继续。';
      if (onDelta) onDelta(text);
      return Promise.resolve(text);
    });
  }

  // ---- Gemini 格式 ----
  function callGemini(url, model, apiKey, userMsg, onDelta) {
    var endpoint = url || 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:streamGenerateContent?alt=sse';
    var fullUrl = endpoint + (endpoint.indexOf('?') >= 0 ? '&' : '?') + 'key=' + encodeURIComponent(apiKey);

    return withTimeout(function () { return fetch(fullUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: SYSTEM_PROMPT + '\n\n' + userMsg }]
        }],
        generationConfig: { maxOutputTokens: 500 }
      })
    }); }, 'Gemini').then(function (response) {
      if (!response.ok) {
        throw new Error('Gemini API 请求失败: ' + response.status);
      }
      var contentType = response.headers && response.headers.get ? (response.headers.get('content-type') || '') : '';
      if (contentType.indexOf('text/event-stream') < 0 && endpoint.indexOf('streamGenerateContent') < 0 && typeof response.json === 'function') {
        return response.json().then(function (parsed) {
          var jsonText = '';
          if (parsed && parsed.candidates && parsed.candidates[0] && parsed.candidates[0].content && parsed.candidates[0].content.parts) {
            parsed.candidates[0].content.parts.forEach(function (part) {
              if (part && part.text) jsonText += part.text;
            });
          }
          if (jsonText && onDelta) onDelta(jsonText);
          return jsonText;
        });
      }
      var reader = response.body.getReader();
      var decoder = new TextDecoder();
      var fullText = '';
      var buffer = '';

      function readChunk() {
        return withTimeout(function () { return reader.read(); }, 'Gemini stream').then(function (result) {
          if (result.done) return fullText;

          var text = decoder.decode(result.value, { stream: true });
          buffer += text;
          var lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (var i = 0; i < lines.length; i++) {
            var line = lines[i].trim();
            if (line.startsWith('data: ')) {
              var data = line.substring(6);
              try {
                var parsed = JSON.parse(data);
                if (parsed.candidates && parsed.candidates[0] && parsed.candidates[0].content) {
                  var parts = parsed.candidates[0].content.parts;
                  if (parts) {
                    for (var pi = 0; pi < parts.length; pi++) {
                      if (parts[pi].text) {
                        fullText += parts[pi].text;
                      }
                    }
                    if (onDelta) onDelta(fullText);
                  }
                }
              } catch (e) {}
            }
          }

          return readChunk();
        });
      }

      return readChunk();
    }).catch(function (err) {
      console.warn('[CoachLLM] Gemini 调用失败:', err);
      return fallbackMoveExplain('', '', C.MoveQuality.GOOD, [], onDelta);
    });
  }

  // ---- Anthropic 格式 ----
  function callAnthropic(url, model, apiKey, userMsg, onDelta) {
    var fullUrl = url || 'https://api.anthropic.com/v1/messages';

    return withTimeout(function () { return fetch(fullUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: model,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userMsg }],
        max_tokens: 500,
        stream: true
      })
    }); }, 'Anthropic').then(function (response) {
      if (!response.ok) {
        throw new Error('Anthropic API 请求失败: ' + response.status);
      }
      var reader = response.body.getReader();
      var decoder = new TextDecoder();
      var fullText = '';
      var buffer = '';

      function readChunk() {
        return withTimeout(function () { return reader.read(); }, 'Anthropic stream').then(function (result) {
          if (result.done) return fullText;

          var text = decoder.decode(result.value, { stream: true });
          buffer += text;
          var lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (var i = 0; i < lines.length; i++) {
            var line = lines[i].trim();
            if (line.startsWith('data: ')) {
              var data = line.substring(6);
              try {
                var parsed = JSON.parse(data);
                if (parsed.type === 'content_block_delta' && parsed.delta && parsed.delta.text) {
                  fullText += parsed.delta.text;
                  if (onDelta) onDelta(fullText);
                }
              } catch (e) {}
            }
          }

          return readChunk();
        });
      }

      return readChunk();
    }).catch(function (err) {
      console.warn('[CoachLLM] Anthropic 调用失败:', err);
      return fallbackMoveExplain('', '', C.MoveQuality.GOOD, [], onDelta);
    });
  }

  // ======== 公开接口 ========
  return {
    PROVIDERS: PROVIDERS,
    loadConfig: loadConfig,
    saveConfig: saveConfig,
    getConfig: getConfig,
    checkProxy: checkProxy,
    testConnection: testConnection,
    explainMove: explainMove,
    explainCandidate: explainCandidate
  };
})();
