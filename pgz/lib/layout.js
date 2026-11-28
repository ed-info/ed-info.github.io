// Макет у стилі IDE (issue #73): бокова панель зі смугою активностей, консоль,
// плаваюче вікно гри.
(function () {
  const $ = (id) => document.getElementById(id);

  // CodeMirror треба перемалювати після зміни розміру редактора
  function refreshEditor() {
    requestAnimationFrame(() => window.PythonIDE && PythonIDE.editor && PythonIDE.editor.refresh());
  }

  // Ctrl+<клавіша>. Беремо e.code, щоб працювало й в українській розкладці.
  function hotkey(code, fn) {
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey && !e.shiftKey && !e.altKey && e.code === code) {
        e.preventDefault();
        fn();
      }
    });
  }

  // Перетягування з pointer capture: інакше iframe посібника перехоплює
  // відпускання миші, і елемент далі рухається за курсором.
  function drag(handle, onStart, onMove, onEnd) {
    handle.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button')) return;
      e.preventDefault();
      handle.setPointerCapture(e.pointerId);
      document.body.classList.add('is-dragging');
      onStart(e);
      const end = () => {
        document.body.classList.remove('is-dragging');
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', end);
        handle.removeEventListener('pointercancel', end);
        if (onEnd) onEnd();
      };
      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', end);
      handle.addEventListener('pointercancel', end);
    });
  }

  // ---------- бокова панель ----------
  function initSidebar() {
    const panel = $('rightBar');
    const bar = $('activityBar');
    const toggleButton = $('btn_toggle_panel');
    let tab = 'images';

    const isOpen = () => !panel.classList.contains('is-closed');

    function update() {
      bar.querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', isOpen() && b.dataset.tab === tab));
      toggleButton.classList.toggle('is-on', isOpen());
      refreshEditor();
    }

    function open(id) {
      tab = id;
      panel.classList.remove('is-closed');
      $('panelTitle').textContent = bar.querySelector(`[data-tab="${id}"] span`).textContent;
      panel.querySelectorAll('[data-tab]').forEach((el) => (el.hidden = el.dataset.tab !== id));
      $('resourceGallery').hidden = id === 'handbook';
      if (id !== 'handbook') initializeAssetsGallery();
      update();
    }

    function close() {
      panel.classList.add('is-closed');
      update();
    }

    const toggle = () => (isOpen() ? close() : open(tab));

    bar.querySelectorAll('button').forEach((b) => {
      b.onclick = () => (isOpen() && tab === b.dataset.tab ? close() : open(b.dataset.tab));
    });
    $('btn_panel_close').onclick = close;
    toggleButton.onclick = toggle;
    hotkey('KeyB', toggle);

    // ширина панелі змінюється перетягуванням лівого краю
    let startX, startWidth;
    drag($('panelResizer'), (e) => {
      startX = e.clientX;
      startWidth = panel.getBoundingClientRect().width;
    }, (e) => {
      const width = Math.min(Math.max(startWidth + startX - e.clientX, 260), innerWidth * 0.7);
      panel.style.flexBasis = width + 'px';
    }, refreshEditor);

    // після імпорту зображень галерея показує щойно додані файли
    window.showGallery = () => open(tab === 'handbook' ? 'images' : tab);
  }

  // ---------- консоль ----------
  function initConsole() {
    const panel = $('consolePanel');
    const box = $('consoleContainer');
    const output = $('output');
    const toggleButton = $('btn_toggle_console');

    function show(visible) {
      panel.hidden = !visible;
      toggleButton.classList.toggle('is-on', visible);
      refreshEditor();
    }
    const toggle = () => show(panel.hidden);

    toggleButton.onclick = toggle;
    $('btn_console_close').onclick = () => show(false);
    hotkey('KeyJ', toggle);

    // Очищення лишає службові елементи, які lib.js створює під час запуску
    // (таблиця змінних, кнопка REPL).
    const SERVICE = '#consoleOut, #watch, #btn_showREPL';
    $('btn_console_clear').onclick = () => {
      [...output.childNodes]
        .filter((n) => !(n.matches && (n.matches(SERVICE) || n.querySelector(SERVICE))))
        .forEach((n) => n.remove());
    };

    // висота змінюється перетягуванням заголовка
    let startY, startHeight;
    drag($('consoleHead'), (e) => {
      startY = e.clientY;
      startHeight = parseFloat(getComputedStyle(box).height);
    }, (e) => {
      const height = Math.min(Math.max(startHeight + startY - e.clientY, 60), innerHeight * 0.7);
      box.style.height = height + 'px';
    }, refreshEditor);

    // Консоль відкривається сама при першому виводі за запуск. Якщо учень її
    // закрив, вона не відкривається знову, навіть коли програма друкує щокадру.
    let shownThisRun = false;
    document.addEventListener('pgz:run', () => (shownThisRun = false));
    document.addEventListener('pgz:output', () => {
      if (!shownThisRun) {
        shownThisRun = true;
        show(true);
      }
    });
    document.addEventListener('pgz:error', () => show(true));
  }

  // ---------- вікно гри ----------
  // Перетягується за заголовок, але не за межі вікна браузера:
  // на заголовку кнопка закриття гри.
  function initGameWindow() {
    const win = $('gameWindow');
    const header = $('gameHeader');
    const KEEP_VISIBLE = 80; // px заголовка, що завжди лишаються на екрані
    const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
    let dx, dy;
    drag(header, (e) => {
      const r = win.getBoundingClientRect();
      dx = e.clientX - r.left;
      dy = e.clientY - r.top;
      win.style.position = 'absolute';
    }, (e) => {
      win.style.left = clamp(e.clientX - dx, KEEP_VISIBLE - win.offsetWidth, innerWidth - KEEP_VISIBLE) + 'px';
      win.style.top = clamp(e.clientY - dy, 0, innerHeight - header.offsetHeight) + 'px';
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initSidebar();
    initConsole();
    initGameWindow();
  });
})();
