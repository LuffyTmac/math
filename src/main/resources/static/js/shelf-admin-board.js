(function () {
    'use strict';

    var modal = document.getElementById('saModal');
    var modalName = document.getElementById('saModalName');
    var modalConfig = document.getElementById('saModalConfig');
    var modalShelves = document.getElementById('saModalShelves');
    var modalExpr = document.getElementById('saModalExpr');
    var modalClose = document.getElementById('saModalClose');

    var BASELINE = {
        left:  { layers: 4, cells: 27 },
        right: { layers: 6, cells: 23 }
    };

    function buildShelf(container, layers, cells, simple, baseLayers, baseCells) {
        container.innerHTML = '';
        layers = parseInt(layers, 10) || 0;
        cells = parseInt(cells, 10) || 0;
        baseLayers = parseInt(baseLayers, 10) || 0;
        baseCells = parseInt(baseCells, 10) || 0;
        var maxLayer = Math.max(layers, baseLayers);

        for (var layer = maxLayer; layer >= 1; layer--) {
            var deletedLayer = layer > layers;
            var newLayer = layer > baseLayers;
            var row = document.createElement('div');
            row.className = 'shelf-row';
            if (layer === 1) row.classList.add('layer-first');
            if (deletedLayer) row.classList.add('layer-deleted');
            if (newLayer) row.classList.add('layer-new');

            if (!simple) {
                var badge = document.createElement('span');
                badge.className = 'layer-badge';
                badge.textContent = '第' + layer + '层';
                row.appendChild(badge);
            }

            var books = document.createElement('div');
            books.className = 'books-container';
            var renderCells = deletedLayer ? baseCells : cells;

            for (var i = 0; i < renderCells; i++) {
                var cell = document.createElement('i');
                cell.className = 'cell';
                if (deletedLayer) {
                    cell.classList.add('cell-deleted');
                } else if (newLayer || i >= baseCells) {
                    cell.classList.add('cell-new');
                }
                books.appendChild(cell);
            }

            if (!deletedLayer && cells < baseCells) {
                for (var j = cells; j < baseCells; j++) {
                    var removed = document.createElement('i');
                    removed.className = 'cell cell-deleted';
                    books.appendChild(removed);
                }
            }

            if (!simple && layer === 1) {
                var wrap = document.createElement('div');
                wrap.className = 'books-with-brace';
                wrap.appendChild(books);
                var brace = document.createElement('div');
                brace.className = 'shelf-brace';
                brace.innerHTML = '<svg viewBox="0 0 100 16" preserveAspectRatio="none" aria-hidden="true">' +
                    '<path d="M2 3 C18 3 24 13 48 13 L50 16 L52 13 C76 13 82 3 98 3" fill="none" stroke="currentColor" stroke-width="2"/></svg>' +
                    '<span class="shelf-brace-count">' + books.children.length + ' 格</span>';
                wrap.appendChild(brace);
                row.appendChild(wrap);
            } else {
                row.appendChild(books);
            }
            container.appendChild(row);
        }
    }
    function configText(d) {
        return '左 ' + d.ll + ' 层×' + d.lb + ' 格 · 右 ' + d.rl + ' 层×' + d.rb + ' 格';
    }

    var cards = document.querySelectorAll('.sa-card');
    Array.prototype.forEach.call(cards, function (card) {
        var d = card.dataset;
        buildShelf(card.querySelector('.sa-left'), d.ll, d.lb, true, BASELINE.left.layers, BASELINE.left.cells);
        buildShelf(card.querySelector('.sa-right'), d.rl, d.rb, true, BASELINE.right.layers, BASELINE.right.cells);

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
                side === 'left' ? d.lb : d.rb,
                false,
                side === 'left' ? BASELINE.left.layers : BASELINE.right.layers,
                side === 'left' ? BASELINE.left.cells : BASELINE.right.cells);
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
