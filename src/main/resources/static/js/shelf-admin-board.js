(function () {
    'use strict';

    var modal = document.getElementById('saModal');
    var modalName = document.getElementById('saModalName');
    var modalConfig = document.getElementById('saModalConfig');
    var modalShelves = document.getElementById('saModalShelves');
    var modalExpr = document.getElementById('saModalExpr');
    var modalClose = document.getElementById('saModalClose');

    function buildShelf(container, layers, cells, simple) {
        container.innerHTML = '';
        layers = parseInt(layers, 10) || 0;
        cells = parseInt(cells, 10) || 0;
        for (var layer = layers; layer >= 1; layer--) {
            var row = document.createElement('div');
            row.className = 'shelf-row';

            if (!simple) {
                var badge = document.createElement('span');
                badge.className = 'layer-badge';
                badge.textContent = '第' + layer + '层';
                row.appendChild(badge);
            }

            var books = document.createElement('div');
            books.className = 'books-container';
            for (var i = 0; i < cells; i++) {
                var cell = document.createElement('i');
                cell.className = 'cell';
                books.appendChild(cell);
            }

            row.appendChild(books);
            container.appendChild(row);
        }
    }

    function configText(d) {
        return '左 ' + d.ll + ' 层×' + d.lb + ' 格 · 右 ' + d.rl + ' 层×' + d.rb + ' 格';
    }

    var cards = document.querySelectorAll('.sa-card');
    Array.prototype.forEach.call(cards, function (card) {
        var d = card.dataset;
        buildShelf(card.querySelector('.sa-left'), d.ll, d.lb, true);
        buildShelf(card.querySelector('.sa-right'), d.rl, d.rb, true);

        card.addEventListener('click', function () {
            openModal(d);
        });
    });

    function openModal(d) {
        if (!modal) return;
        modalName.textContent = d.name || '学生';
        modalConfig.textContent = configText(d);
        modalShelves.innerHTML = '';

        ['left', 'right'].forEach(function (side) {
            var wrap = document.createElement('div');
            wrap.className = 'sa-modal-shelf';
            var label = document.createElement('span');
            label.className = 'sa-modal-side-label';
            label.textContent = side === 'left' ? '左书架' : '右书架';
            var visual = document.createElement('div');
            visual.className = 'sa-modal-visual';
            buildShelf(visual,
                side === 'left' ? d.ll : d.rl,
                side === 'left' ? d.lb : d.rb);
            wrap.appendChild(label);
            wrap.appendChild(visual);
            modalShelves.appendChild(wrap);
        });

        modalExpr.textContent = d.expr || '未填写算式';
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
    }

    function closeModal() {
        if (!modal) return;
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
    }

    if (modalClose) modalClose.addEventListener('click', closeModal);
    if (modal) {
        modal.addEventListener('click', function (e) {
            if (e.target === modal) closeModal();
        });
    }
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && modal && modal.classList.contains('open')) {
            closeModal();
        }
    });
})();
