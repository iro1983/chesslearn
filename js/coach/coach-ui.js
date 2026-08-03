/**
 * 思考教练 · UI 组件
 *
 * 分析面板、复盘面板、质量颜色编码、UI 工具函数
 * 依赖：CoachCore
 */
window.CoachUI = (function () {

  var C = CoachCore;

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ======== 质量颜色编码 ========
  var QUALITY_COLORS = {};
  QUALITY_COLORS[C.MoveQuality.BEST] = '#16a34a';        // 绿
  QUALITY_COLORS[C.MoveQuality.GOOD] = '#2563eb';        // 蓝
  QUALITY_COLORS[C.MoveQuality.INACCURACY] = '#eab308';  // 黄
  QUALITY_COLORS[C.MoveQuality.MISTAKE] = '#f97316';     // 橙
  QUALITY_COLORS[C.MoveQuality.BLUNDER] = '#dc2626';     // 红

  var QUALITY_BG_COLORS = {};
  QUALITY_BG_COLORS[C.MoveQuality.BEST] = '#dcfce7';
  QUALITY_BG_COLORS[C.MoveQuality.GOOD] = '#dbeafe';
  QUALITY_BG_COLORS[C.MoveQuality.INACCURACY] = '#fef9c3';
  QUALITY_BG_COLORS[C.MoveQuality.MISTAKE] = '#ffedd5';
  QUALITY_BG_COLORS[C.MoveQuality.BLUNDER] = '#fee2e2';

  // ======== 战术标签颜色 ========
  var TAG_COLORS = {};
  TAG_COLORS[C.TacticalTag.CHECK] = '#dc2626';
  TAG_COLORS[C.TacticalTag.CAPTURE] = '#7c3aed';
  TAG_COLORS[C.TacticalTag.THREAT] = '#ea580c';
  TAG_COLORS[C.TacticalTag.EXCHANGE] = '#0891b2';
  TAG_COLORS[C.TacticalTag.LOSE_PIECE] = '#dc2626';
  TAG_COLORS[C.TacticalTag.WIN_PIECE] = '#16a34a';
  TAG_COLORS[C.TacticalTag.MATE_THREAT] = '#dc2626';
  TAG_COLORS[C.TacticalTag.FORCED_MATE] = '#991b1b';
  TAG_COLORS[C.TacticalTag.DEVELOP] = '#2563eb';

  // ======== 质量徽章HTML ========
  function qualityBadge(quality, label) {
    var color = QUALITY_COLORS[quality] || '#666';
    var bg = QUALITY_BG_COLORS[quality] || '#f0f0f0';
    var text = label || C.QUALITY_LABELS[quality] || quality;
    return '<span class="coach-badge" style="background:' + bg + ';color:' + color + ';border:1px solid ' + color + '">' + text + '</span>';
  }

  // ======== 战术标签徽章HTML ========
  function tagBadge(tag) {
    var color = TAG_COLORS[tag] || '#666';
    var label = C.TACTICAL_TAG_LABELS[tag] || tag;
    return '<span class="coach-tag" style="color:' + color + ';border:1px solid ' + color + '">' + label + '</span>';
  }

  // ======== 评分显示 ========
  function scoreDisplay(scoreCp, mate) {
    if (mate != null) {
      return '#' + mate;
    }
    if (scoreCp == null) return '-';
    var prefix = scoreCp > 0 ? '+' : '';
    return prefix + (scoreCp / 100).toFixed(2);
  }

  // ======== 失分显示 ========
  function lossDisplay(scoreLoss) {
    if (scoreLoss == null) return '-';
    return (scoreLoss / 100).toFixed(2);
  }

  // ======== 渲染棋子分析结果 ========
  function renderPieceAnalysis(pieceAnalysis) {
    if (!pieceAnalysis) return '<div class="coach-empty">暂无分析结果</div>';

    var html = '';

    // 推理文本
    if (pieceAnalysis.reason) {
      html += '<div class="coach-reason">' + pieceAnalysis.reason + '</div>';
    }

    // 最佳走法
    if (pieceAnalysis.bestMove) {
      var bm = pieceAnalysis.bestMove;
      html += '<div class="coach-section-title">最佳走法</div>';
      html += '<div class="coach-best-move">';
      html += '<span class="coach-move-notation">' + bm.notation + '</span> ';
      html += qualityBadge(bm.moveQuality);
      if (bm.tags && bm.tags.length > 0) {
        html += ' ' + bm.tags.map(function (t) { return tagBadge(t); }).join(' ');
      }
      html += '<div class="coach-score">评分: ' + scoreDisplay(bm.scoreCp, bm.scoreMate) + ' | 失分: ' + lossDisplay(bm.scoreLoss) + '</div>';
      html += '</div>';
    }

    // 所有走法列表
    if (pieceAnalysis.moves && pieceAnalysis.moves.length > 0) {
      html += '<div class="coach-section-title">所有走法</div>';
      html += '<div class="coach-move-list">';
      for (var i = 0; i < pieceAnalysis.moves.length; i++) {
        var m = pieceAnalysis.moves[i];
        var isBest = pieceAnalysis.bestMove && m.move === pieceAnalysis.bestMove.move;
        html += '<div class="coach-move-item' + (isBest ? ' coach-best' : '') + '" data-uci="' + m.move + '">';
        html += '<span class="coach-move-notation">' + m.notation + '</span> ';
        html += qualityBadge(m.moveQuality);
        if (m.tags && m.tags.length > 0) {
          html += ' ' + m.tags.map(function (t) { return tagBadge(t); }).join(' ');
        }
        html += '<span class="coach-score-val">' + scoreDisplay(m.scoreCp, m.scoreMate) + '</span>';
        html += '<span class="coach-loss-val">失分' + lossDisplay(m.scoreLoss) + '</span>';
        html += '</div>';
      }
      html += '</div>';
    }

    // 全局最佳走法
    if (pieceAnalysis.globalBest && pieceAnalysis.globalBest.length > 0) {
      html += '<div class="coach-section-title">全局最佳</div>';
      html += '<div class="coach-global-best">';
      for (var gi = 0; gi < pieceAnalysis.globalBest.length; gi++) {
        var gb = pieceAnalysis.globalBest[gi];
        html += '<div class="coach-global-item">' + gb.notation + ' (' + gb.fromPiece + ') ' + scoreDisplay(gb.scoreCp, gb.scoreMate) + '</div>';
      }
      html += '</div>';
    }

    return html;
  }

  // ======== 渲染候选着法分析结果 ========
  function renderCandidateAnalysis(candidateAnalysis) {
    if (!candidateAnalysis) return '<div class="coach-empty">暂无分析结果</div>';

    var html = '';
    var ca = candidateAnalysis;

    // 摘要
    if (ca.summary) {
      html += '<div class="coach-summary-title">' + ca.summary.title + '</div>';
      if (ca.summary.riskTags && ca.summary.riskTags.length > 0) {
        html += '<div class="coach-risk-tags">' + ca.summary.riskTags.map(function (t) { return tagBadge(t); }).join(' ') + '</div>';
      }
    }

    // 走法信息
    html += '<div class="coach-candidate-info">';
    html += '<span class="coach-move-notation">' + ca.candidateNotation + '</span> ';
    html += qualityBadge(ca.moveQuality);
    html += ' 失分: ' + lossDisplay(ca.scoreLoss);
    html += '</div>';

    // 变化分支
    if (ca.variations && ca.variations.length > 0) {
      html += '<div class="coach-section-title">对手应对</div>';
      html += '<div class="coach-variations">';
      for (var vi = 0; vi < ca.variations.length; vi++) {
        var v = ca.variations[vi];
        html += '<div class="coach-variation" data-rank="' + v.rank + '">';
        html += '<div class="coach-var-header">';
        html += '<span class="coach-var-label">' + v.label + '</span> ';
        html += '<span class="coach-var-score">' + scoreDisplay(v.score, v.mate) + '</span>';
        html += '</div>';
        html += '<div class="coach-var-moves">';
        for (var mi = 0; mi < v.moves.length; mi++) {
          var am = v.moves[mi];
          html += '<span class="coach-var-move">' + am.notation + '</span> ';
          if (am.tags && am.tags.length > 0) {
            html += am.tags.map(function (t) { return tagBadge(t); }).join(' ');
          }
          html += ' ';
        }
        html += '</div>';
        html += '</div>';
      }
      html += '</div>';
    }

    return html;
  }

  // ======== 渲染复盘结果 ========
  function renderReviewMoves(reviewMoves, summary) {
    var html = '';

    // 总结
    if (summary) {
      html += '<div class="coach-review-summary">' + summary + '</div>';
    }

    // 走法列表
    if (reviewMoves && reviewMoves.length > 0) {
      html += '<div class="coach-section-title">逐着分析</div>';
      html += '<div class="coach-review-list">';
      for (var i = 0; i < reviewMoves.length; i++) {
        var rm = reviewMoves[i];
        var color = QUALITY_COLORS[rm.moveQuality] || '#666';
        var bg = QUALITY_BG_COLORS[rm.moveQuality] || '#f0f0f0';
        var isUser = rm.side === 'w' ? (i % 2 === 0) : (i % 2 !== 0);
        html += '<div class="coach-review-item" style="border-left:3px solid ' + color + ';background:' + bg + '" data-ply="' + rm.ply + '">';
        html += '<span class="coach-review-ply">' + rm.ply + '.</span> ';
        html += '<span class="coach-review-notation">' + rm.notation + '</span> ';
        html += qualityBadge(rm.moveQuality);
        html += '<span class="coach-review-score">' + scoreDisplay(rm.scoreBefore, null) + '→' + scoreDisplay(rm.scoreAfter, null) + '</span>';
        html += '<span class="coach-review-loss">失分' + lossDisplay(rm.scoreLoss) + '</span>';
        if (rm.bestMove && rm.move !== rm.bestMove) {
          html += '<span class="coach-review-best">最佳: ' + rm.bestMove + '</span>';
        }
        html += '</div>';
      }
      html += '</div>';
    }

    return html;
  }

  // ======== 渲染状态指示器 ========
  function renderStateIndicator(uiState) {
    var label = C.UI_STATE_LABELS[uiState] || uiState;
    var icon = '🔄';
    switch (uiState) {
      case C.CoachUiState.USER_TURN_IDLE: icon = '👆'; break;
      case C.CoachUiState.PIECE_SELECTED: icon = '🎯'; break;
      case C.CoachUiState.ANALYZING_PIECE: icon = '🔍'; break;
      case C.CoachUiState.ANALYZING_CANDIDATE: icon = '🔎'; break;
      case C.CoachUiState.CANDIDATE_PREVIEW: icon = '✅'; break;
      case C.CoachUiState.BROWSING_VARIATION: icon = '📖'; break;
      case C.CoachUiState.WAITING_AI: icon = '🤔'; break;
      case C.CoachUiState.GAME_OVER: icon = '🏁'; break;
      case C.CoachUiState.REVIEWING: icon = '🔍'; break;
      case C.CoachUiState.REVIEW_READY: icon = '✅'; break;
      case C.CoachUiState.ERROR: icon = '⚠️'; break;
      case C.CoachUiState.INITIALIZING: icon = '⏳'; break;
    }
    return '<div class="coach-state-indicator">' + icon + ' ' + label + '</div>';
  }

  // ======== 渲染AI讲解文本 ========
  function renderLecture(lectureText, streaming) {
    if (!lectureText) return '';
    var html = '<div class="coach-lecture">';
    html += '<div class="coach-lecture-title">' + (streaming ? '💬 AI 讲解中…' : '💬 AI 讲解') + '</div>';
    html += '<div class="coach-lecture-text">' + escapeHtml(lectureText).replace(/\n/g, '<br>') + '</div>';
    html += '</div>';
    return html;
  }

  // ======== 渲染空状态 ========
  function renderEmpty(message) {
    return '<div class="coach-empty">' + (message || '点击棋子开始分析') + '</div>';
  }

  // ======== 渲染加载状态 ========
  function renderLoading(message) {
    return '<div class="coach-loading"><span class="coach-spinner"></span> ' + (message || '分析中…') + '</div>';
  }

  // ======== 公开接口 ========
  return {
    QUALITY_COLORS: QUALITY_COLORS,
    QUALITY_BG_COLORS: QUALITY_BG_COLORS,
    TAG_COLORS: TAG_COLORS,
    qualityBadge: qualityBadge,
    tagBadge: tagBadge,
    scoreDisplay: scoreDisplay,
    lossDisplay: lossDisplay,
    renderPieceAnalysis: renderPieceAnalysis,
    renderCandidateAnalysis: renderCandidateAnalysis,
    renderReviewMoves: renderReviewMoves,
    renderStateIndicator: renderStateIndicator,
    renderLecture: renderLecture,
    renderEmpty: renderEmpty,
    renderLoading: renderLoading
  };
})();
