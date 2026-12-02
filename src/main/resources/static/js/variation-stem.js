(function () {
    'use strict';

    function appendParts(container, text) {
        var parts = text.split(/□|（\s*）|\(\s*\)/);
        parts.forEach(function (part, i) {
            if (part) {
                container.appendChild(document.createTextNode(part));
            }
            if (i < parts.length - 1) {
                var box = document.createElement('span');
                box.className = 'stem-blank';
                container.appendChild(box);
            }
        });
    }

    document.querySelectorAll('[data-stem]').forEach(function (el) {
        var content = el.getAttribute('data-stem') || '';
        el.textContent = '';
        var lines = content.split('\n');
        if (lines.length <= 1) {
            // 单行题保持原布局，避免影响原本的字号和自适应
            el.classList.remove('vb-stem-multi');
            appendParts(el, content);
            return;
        }

        el.classList.add('vb-stem-multi');
        lines.forEach(function (lineText, index) {
            var row = document.createElement('span');
            row.className = 'vb-stem-line' + (index > 0 ? ' vb-stem-sub' : '');
            appendParts(row, lineText);
            el.appendChild(row);
        });
    });
})();
