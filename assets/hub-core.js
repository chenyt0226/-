/* ==========================================================================
   hub-core.js — 定制中心的唯一实现
   --------------------------------------------------------------------------
   以前这套东西有两份：一份在 global-settings.js（前段：首页 / 爱心墙 / …），
   一份内联在圣诞页（后段：圣诞树 / 卡牌 / 蛋糕 / …）。两份各自维护标签、
   顺序、说明文案和预览，改一边忘一边，就会出现「前面有、后面没有」。

   现在只留这一份：
     · 分区注册表（顺序 / 名称 / 圆点色 / 底部说明）—— 只有这一个数组
     · 标签渲染、内容渲染、预览挂载 —— 只有这一个实现
     · 面板内容本身仍由两个模块提供（首页/爱心墙/抽卡首页在 global-settings，
       后五个分区在 hub-sections），但都通过本文件的 buildSection() 统一分发

   用法：
     HubCore.mount({ wrap, tabsEl, bodyEl, noteEl, closeBtn, scrim, resetBtn,
                     tabClass: 'gs-tab' | 'hub-tab', onOpen, onClose })
     返回 { open(id), close(), current(), refresh() }
   ========================================================================== */
(function () {
  'use strict';

  /* 顺序＝观演顺序；note 就是底部那行灰字，两个页面共用同一句 */
  var SECTIONS = [
    { id: 'home',  name: '首页',       dot: '#ffb0d0', note: '开场文字与弹窗文案 · 全站共用', api: false },
    { id: 'wall',  name: '照片爱心墙', dot: '#8fd8ff', note: '默认占位图 · 换成自己的照片后自动铺满', api: false },
    { id: 'tree',  name: '圣诞树',     dot: '#8fe3a8', note: '修改即时生效', api: false },
    { id: 'stage', name: '抽卡首页',   dot: '#ffc9a0', note: '标题即时生效 · 中文自动翻成英文', api: false },
    { id: 'card',  name: '卡牌',       dot: '#ffd27a', note: '文字与图片即时同步到礼物', api: true },
    { id: 'fire',  name: '抽卡烟花',   dot: '#88baff', note: '撕开第一张卡时生效', api: true },
    { id: 'cake',  name: '蛋糕',       dot: '#ff9cc6', note: '配色 / 基础信息需重新载入', api: true },
    { id: 'end',   name: '结束页',     dot: '#c9a8ff', note: '蛋糕虚化后生效', api: true }
  ];

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  /* ---------------- 预览数据：一处算，两边共用 ---------------- */
  function previewFor(id) {
    var GS = window.GlobalSettings;
    if (id === 'home') {
      if (!GS) return null;
      var v = GS.get();
      return { en: v.home.en, zh: v.home.zh, sub: v.home.btnT + ' · ' + v.home.btnS };
    }
    if (id === 'wall') {
      if (!GS) return null;
      var w = GS.get();
      var n = w.photos.length;
      var ph = GS.isPlaceholder ? GS.isPlaceholder(w.photos) : false;
      var packDefault = GS.isPackDefault ? GS.isPackDefault(w.photos) : false;
      return {
        en: ph ? '870 PLACEHOLDER' : n + ' PHOTOS',
        zh: ph ? '默认占位图' : (packDefault ? '内容包照片' : '当前自定义照片'),
        sub: '重复铺满 870 张 · 每张都能放大'
      };
    }
    if (id === 'stage') {
      var t = (window.StageTitle && window.StageTitle.get()) || {};
      return { en: t.en || '', zh: t.zh || '' };
    }
    if (window.HubSections && window.HubSections.previewFor) return window.HubSections.previewFor(id);
    return null;
  }

  /* 只保留「当前这一页」的画笔，避免每次重建都往 window 上堆监听 */
  var painters = [];

  function paintAll() {
    for (var i = 0; i < painters.length; i++) {
      try { painters[i](); } catch (e) { /* 忽略 */ }
    }
  }
  ['anniv:settings', 'anniv:stage-title', 'anniv:custom'].forEach(function (ev) {
    window.addEventListener(ev, function () { setTimeout(paintAll, 60); });
  });

  function appendPreview(pane, id) {
    var data = previewFor(id);
    if (!data) return null;
    var box = el('div', 'gs-stage-prev');
    box.innerHTML =
      '<div class="en"></div><div class="zh"></div><div class="sub"></div>' +
      '<div class="tag">PREVIEW · 实时</div>';
    var en = box.querySelector('.en');
    var zh = box.querySelector('.zh');
    var sub = box.querySelector('.sub');
    function paint() {
      var d = previewFor(id) || {};
      en.textContent = d.en || '';
      zh.textContent = d.zh || '';
      sub.textContent = d.sub || '';
      en.style.display = d.en ? '' : 'none';
      sub.style.display = d.sub ? '' : 'none';
    }
    paint();
    painters.push(paint);
    // 字段有 160~180ms 防抖，抢在写入前读会是旧值
    pane.oninput = function () { setTimeout(paint, 240); };
    pane.appendChild(box);
    return box;
  }

  /* ---------------- 内容分发 ---------------- */
  function buildSection(id, pane) {
    var GS = window.GlobalSettings;
    if (id === 'home' && GS && GS.buildHomePane) return GS.buildHomePane(pane);
    if (id === 'wall' && GS && GS.buildWallPane) return GS.buildWallPane(pane);
    if (id === 'stage' && GS && GS.buildStagePane) return GS.buildStagePane(pane);
    if (window.HubSections) return window.HubSections.build(id, pane);
    return false;
  }

  function resetSection(id) {
    var GS = window.GlobalSettings;
    if ((id === 'home' || id === 'wall' || id === 'stage') && GS && GS.resetSection) {
      return GS.resetSection(id);
    }
    if (window.HubSections) return window.HubSections.reset(id);
    return false;
  }

  function mount(o) {
    o = o || {};
    var wrap = o.wrap || null;
    var tabsEl = o.tabsEl || null;
    var bodyEl = o.bodyEl || null;
    var noteEl = o.noteEl || null;
    var tabClass = o.tabClass || 'gs-tab';
    var current = SECTIONS[0];

    function renderTabs() {
      if (!tabsEl) return;
      tabsEl.innerHTML = '';
      SECTIONS.forEach(function (s) {
        var b = el('button', tabClass + (s === current ? ' on' : ''),
          '<i style="--dot:' + s.dot + '"></i>' + s.name);
        b.type = 'button';
        b.dataset.hubTab = s.id;
        b.addEventListener('click', function () {
          current = s;
          renderTabs();
          renderBody();
          if (o.onTab) o.onTab(s.id);
        });
        tabsEl.appendChild(b);
      });
    }

    function renderBody() {
      if (!bodyEl) return;
      bodyEl.innerHTML = '';
      bodyEl.oninput = null;
      painters.length = 0;
      if (noteEl) noteEl.textContent = current.note;
      buildSection(current.id, bodyEl);
      appendPreview(bodyEl, current.id);
      bodyEl.scrollTop = 0;
    }

    function open(id) {
      if (id) {
        var s = SECTIONS.filter(function (x) { return x.id === id; })[0];
        if (s) current = s;
      }
      if (wrap) wrap.hidden = false;
      renderTabs();
      renderBody();
      if (o.onOpen) o.onOpen(current.id);
      return true;
    }

    function close() {
      if (wrap) wrap.hidden = true;
      if (o.onClose) o.onClose();
    }

    if (o.closeBtn) o.closeBtn.addEventListener('click', close);
    if (o.scrim) o.scrim.addEventListener('click', close);
    if (o.resetBtn) {
      o.resetBtn.addEventListener('click', function () {
        var ok = o.confirmReset
          ? o.confirmReset(current.name)
          : window.confirm('恢复「' + current.name + '」分区的全部默认内容？');
        if (!ok) return;
        resetSection(current.id);
        renderBody();
        if (o.onReset) o.onReset(current.id);
      });
    }

    window.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (wrap && !wrap.hidden) {
        close();
        e.stopPropagation();
      } else if (o.onEscape) {
        o.onEscape();
      }
    });

    // 卡包页就绪后，需要 API 才能渲染的分区重新画一遍（否则是空壳）
    ['cake-ready', 'cake-reload-start'].forEach(function (ev) {
      window.addEventListener(ev, function () {
        if (wrap && !wrap.hidden && current.api) renderBody();
      });
    });

    return {
      open: open,
      close: close,
      current: function () { return current; },
      refresh: renderBody,
      sections: SECTIONS
    };
  }

  window.HubCore = {
    SECTIONS: SECTIONS,
    mount: mount,
    buildSection: buildSection,
    resetSection: resetSection,
    previewFor: previewFor
  };
})();
