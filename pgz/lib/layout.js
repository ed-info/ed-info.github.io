// Макет у стилі IDE (issue #73): бокова панель зі смугою активностей.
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

  document.addEventListener('DOMContentLoaded', () => {
    initSidebar();
  });
})();
