(function () {
    'use strict';

    var page = document.getElementById('shelfPage');
    function initNum(name, fallback) {
        var v = page ? parseInt(page.getAttribute('data-' + name), 10) : NaN;
        return isNaN(v) ? fallback : v;
    }

    var state = {
        leftLayers: initNum('left-layers', 4),
        leftBooks: initNum('left-books', 27),
        rightLayers: initNum('right-layers', 6),
        rightBooks: initNum('right-books', 23)
    };

    var editing = null;

    // 页面初始层数/格数，取消调整时恢复
    var initial = {
        leftLayers: state.leftLayers,
        leftBooks: state.leftBooks,
        rightLayers: state.rightLayers,
        rightBooks: state.rightBooks
    };

    var cards = {
        left: document.getElementById('leftCard'),
        right: document.getElementById('rightCard')
    };
    var editButtons = {
        left: document.getElementById('leftEditBtn'),
        right: document.getElementById('rightEditBtn')
    };
    var visuals = {
        left: document.getElementById('leftShelfVisual'),
        right: document.getElementById('rightShelfVisual')
    };
    var badges = {
        left: document.getElementById('leftBadge'),
        right: document.getElementById('rightBadge')
    };
    var controls = {
        left: ['leftLayersMinus', 'leftLayersPlus', 'leftBooksMinus', 'leftBooksPlus'],
        right: ['rightLayersMinus', 'rightLayersPlus', 'rightBooksMinus', 'rightBooksPlus']
    };
    var valueEls = {
        leftLayers: document.getElementById('leftLayersVal'),
        leftBooks: document.getElementById('leftBooksVal'),
        rightLayers: document.getElementById('rightLayersVal'),
        rightBooks: document.getElementById('rightBooksVal')
    };

    var submitBtn = document.getElementById('submitBtn');
    var exprInput = document.getElementById('exprInput');
    var exprPanel = document.getElementById('exprPanel');
    var exprKeys = document.getElementById('exprKeys');
    var exprDone = document.getElementById('exprDone');
    var shelfModal = document.getElementById('shelfModal');
    var shelfModalText = document.getElementById('shelfModalText');
    var shelfModalIcon = document.getElementById('shelfModalIcon');
    var shelfModalOk = document.getElementById('shelfModalOk');
    var toast = document.getElementById('toast');
    var toastTimer = null;

    function renderShelf(side) {
        var layers = side === 'left' ? state.leftLayers : state.rightLayers;
        var cells = side === 'left' ? state.leftBooks : state.rightBooks;
        var visual = visuals[side];
        visual.innerHTML = '';
        for (var layer = layers; layer >= 1; layer--) {
            var row = document.createElement('div');
            row.className = 'shelf-row';

            var badge = document.createElement('span');
            badge.className = 'layer-badge';
            badge.textContent = '第' + layer + '层';

            var books = document.createElement('div');
            books.className = 'books-container';
            for (var i = 0; i < cells; i++) {
                var cell = document.createElement('i');
                cell.className = 'cell';
                books.appendChild(cell);
            }

            row.appendChild(badge);
            row.appendChild(books);
            visual.appendChild(row);
        }
        badges[side].textContent = layers + ' 层 · 每层 ' + cells + ' 格';
        valueEls[side + 'Layers'].textContent = layers;
        valueEls[side + 'Books'].textContent = cells;
    }

    function updateEditUI() {
        ['left', 'right'].forEach(function (side) {
            var isEditing = editing === side;
            var isDimmed = editing !== null && !isEditing;

            cards[side].classList.toggle('editing', isEditing);
            cards[side].classList.toggle('dimmed', isDimmed);

            editButtons[side].textContent = isEditing ? '✖ 取消' : '✏️ 我要调整';
            editButtons[side].disabled = isDimmed;
            editButtons[side].classList.toggle('editing', isEditing);

            controls[side].forEach(function (id) {
                var btn = document.getElementById(id);
                if (btn) btn.disabled = !isEditing;
            });
            updateStepperLimits(side);
        });
    }

    function updateStepperLimits(side) {
        var isEditing = editing === side;
        if (!isEditing) return;
        document.getElementById(side + 'LayersMinus').disabled = (side === 'left' ? state.leftLayers : state.rightLayers) <= 1;
        document.getElementById(side + 'BooksMinus').disabled = (side === 'left' ? state.leftBooks : state.rightBooks) <= 1;
        document.getElementById(side + 'LayersPlus').disabled = false;
        document.getElementById(side + 'BooksPlus').disabled = false;
    }

    function renderAll() {
        renderShelf('left');
        renderShelf('right');
        updateEditUI();
    }

    function chooseEdit(side) {
        if (editing === side) {
            // 取消：恢复这个书架最初的层数和格数
            state[side + 'Layers'] = initial[side + 'Layers'];
            state[side + 'Books'] = initial[side + 'Books'];
            editing = null;
            renderShelf(side);
        } else {
            editing = side;
        }
        updateEditUI();
    }

    editButtons.left.addEventListener('click', function () { chooseEdit('left'); });
    editButtons.right.addEventListener('click', function () { chooseEdit('right'); });

    function setupStepper(buttonId, key, delta) {
        document.getElementById(buttonId).addEventListener('click', function () {
            var side = key.indexOf('left') === 0 ? 'left' : 'right';
            if (editing !== side) return;
            var min = key.indexOf('Layers') >= 0 ? 1 : 1;
            var next = state[key] + delta;
            if (next < min) next = min;
            if (next !== state[key]) {
                state[key] = next;
                renderShelf(side);
                updateStepperLimits(side);
                updateEditUI();
            }
        });
    }

    setupStepper('leftLayersMinus', 'leftLayers', -1);
    setupStepper('leftLayersPlus', 'leftLayers', 1);
    setupStepper('leftBooksMinus', 'leftBooks', -1);
    setupStepper('leftBooksPlus', 'leftBooks', 1);
    setupStepper('rightLayersMinus', 'rightLayers', -1);
    setupStepper('rightLayersPlus', 'rightLayers', 1);
    setupStepper('rightBooksMinus', 'rightBooks', -1);
    setupStepper('rightBooksPlus', 'rightBooks', 1);

    function showToast(message, ok) {
        toast.textContent = message;
        toast.classList.toggle('bad', ok === false);
        toast.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2400);
    }

    function csrfToken() {
        var meta = document.querySelector('meta[name="_csrf"]');
        return meta ? meta.getAttribute('content') : '';
    }

    function csrfHeader() {
        var meta = document.querySelector('meta[name="_csrf_header"]');
        return meta ? meta.getAttribute('content') : 'X-CSRF-TOKEN';
    }

    function openExprPanel() {
        exprPanel.hidden = false;
        // 等面板渲染后自动滚动，连面板下方提示一起完整露出
        setTimeout(function () {
            var hint = document.querySelector('.expr-hint');
            var target = hint || exprPanel;
            var rect = target.getBoundingClientRect();
            var bottom = rect.bottom + window.pageYOffset + 18;
            var overflow = bottom - (window.pageYOffset + window.innerHeight);
            if (overflow > 0) {
                try {
                    window.scrollTo({
                        top: window.pageYOffset + overflow,
                        behavior: 'smooth'
                    });
                } catch (e) {
                    window.scrollTo(0, window.pageYOffset + overflow);
                }
            }
        }, 80);
    }

    function hideExprPanel() {
        exprPanel.hidden = true;
    }

    function openShelfModal(text, icon, okText) {
        shelfModalText.textContent = text;
        if (shelfModalIcon) shelfModalIcon.textContent = icon || '✏️';
        if (shelfModalOk) shelfModalOk.textContent = okText || '知道啦';
        shelfModal.classList.add('open');
        shelfModal.setAttribute('aria-hidden', 'false');
    }

    function closeShelfModal() {
        shelfModal.classList.remove('open');
        shelfModal.setAttribute('aria-hidden', 'true');
    }

    exprInput.addEventListener('click', openExprPanel);
    exprInput.addEventListener('focus', openExprPanel);

    if (exprDone) exprDone.addEventListener('click', hideExprPanel);

    if (exprKeys) {
        exprKeys.addEventListener('click', function (e) {
            var btn = e.target.closest ? e.target.closest('button') : null;
            if (!btn) return;
            var key = btn.getAttribute('data-key');
            var action = btn.getAttribute('data-action');
            if (action === 'clear') {
                exprInput.value = '';
            } else if (action === 'back') {
                exprInput.value = exprInput.value.slice(0, -1);
            } else if (key) {
                if (exprInput.value.length < 500) {
                    exprInput.value += key;
                }
            }
            exprInput.focus();
        });
    }

    if (shelfModalOk) shelfModalOk.addEventListener('click', closeShelfModal);
    if (shelfModal) {
        shelfModal.addEventListener('click', function (e) {
            if (e.target === shelfModal) closeShelfModal();
        });
    }
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && shelfModal.classList.contains('open')) closeShelfModal();
    });

    submitBtn.addEventListener('click', function () {
        if (submitBtn.disabled) return;
        var expression = exprInput.value.replace(/\s+/g, '').trim();
        if (!expression) {
            openShelfModal('先写出你的算式再提交吧～');
            return;
        }

        var oldLabel = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = '提交中…';

        var headers = { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' };
        headers[csrfHeader()] = csrfToken();

        var ctx = document.body.getAttribute('data-ctx') || '/';
        if (ctx.charAt(ctx.length - 1) !== '/') ctx += '/';

        var body = 'leftLayers=' + state.leftLayers
            + '&leftBooks=' + state.leftBooks
            + '&rightLayers=' + state.rightLayers
            + '&rightBooks=' + state.rightBooks
            + '&expression=' + encodeURIComponent(expression);

        fetch(ctx + 'learn/bookshelf/submit', {
            method: 'POST',
            credentials: 'same-origin',
            headers: headers,
            body: body
        }).then(function (resp) {
            return resp.json();
        }).then(function (data) {
            if (data && data.success) {
                hideExprPanel();
                // 与其他页面一致：成功提示显示在屏幕正中间
                openShelfModal('提交成功！', '🎉', '完成');
                setTimeout(function () {
                    window.location.href = ctx + 'journey';
                }, 1600);
            } else {
                showToast((data && data.message) || '提交失败，再试一次吧～', false);
            }
        }).catch(function () {
            showToast('提交失败，检查一下网络再试试吧～', false);
        }).finally(function () {
            submitBtn.disabled = false;
            submitBtn.textContent = oldLabel;
        });
    });

    renderAll();
})();
