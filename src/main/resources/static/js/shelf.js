        (function(){
            const initEl = document.getElementById('shelfPage');
            function initNum(name, fallback) {
                const v = initEl ? parseInt(initEl.getAttribute('data-' + name), 10) : NaN;
                return isNaN(v) ? fallback : v;
            }

            const editButtons = {
                left: document.getElementById('leftEditBtn'),
                right: document.getElementById('rightEditBtn')
            };
            const controlCards = {
                left: document.querySelector('.left-control'),
                right: document.querySelector('.right-control')
            };
            const sideControls = {
                left: ['leftLayersMinus', 'leftLayersPlus', 'leftBooksMinus', 'leftBooksPlus'],
                right: ['rightLayersMinus', 'rightLayersPlus', 'rightBooksMinus', 'rightBooksPlus']
            };
            let editing = null;

            const state = {
                leftLayers: initNum('left-layers', 4),
                leftBooks: initNum('left-books', 27),
                rightLayers: initNum('right-layers', 6),
                rightBooks: initNum('right-books', 23)
            };

            const LIMITS = {
                layers: { min: 1, max: 10 },
                books: { min: 1, max: 27 }
            };

            const leftLayersVal = document.getElementById('leftLayersVal');
            const leftBooksVal = document.getElementById('leftBooksVal');
            const rightLayersVal = document.getElementById('rightLayersVal');
            const rightBooksVal = document.getElementById('rightBooksVal');

            const leftShelfVisual = document.getElementById('leftShelfVisual');
            const rightShelfVisual = document.getElementById('rightShelfVisual');
            const leftBadge = document.getElementById('leftBadge');
            const rightBadge = document.getElementById('rightBadge');

            const submitBtn = document.getElementById('submitBtn');
            const toast = document.getElementById('toast');
            let toastTimer = null;

            function clamp(value, min, max) {
                return Math.min(max, Math.max(min, value));
            }

            function updateEditingUI() {
                ['left', 'right'].forEach(function (side) {
                    const locked = editing !== null && editing !== side;
                    const editable = editing === side;
                    if (controlCards[side]) controlCards[side].classList.toggle('locked', !editable);
                    sideControls[side].forEach(function (id) {
                        const el = document.getElementById(id);
                        if (el) el.disabled = !editable;
                    });
                    if (editButtons[side]) {
                        editButtons[side].disabled = locked || editable;
                        editButtons[side].textContent = editable ? '调整中' : '我要调整';
                    }
                });
                updateButtons();
            }

            function chooseEdit(side) {
                if (editing !== null) return;
                editing = side;
                updateEditingUI();
            }

            function updateButtons() {
                document.getElementById('leftLayersMinus').disabled = state.leftLayers <= LIMITS.layers.min;
                document.getElementById('leftLayersPlus').disabled = state.leftLayers >= LIMITS.layers.max;
                document.getElementById('rightLayersMinus').disabled = state.rightLayers <= LIMITS.layers.min;
                document.getElementById('rightLayersPlus').disabled = state.rightLayers >= LIMITS.layers.max;

                document.getElementById('leftBooksMinus').disabled = state.leftBooks <= LIMITS.books.min;
                document.getElementById('leftBooksPlus').disabled = state.leftBooks >= LIMITS.books.max;
                document.getElementById('rightBooksMinus').disabled = state.rightBooks <= LIMITS.books.min;
                document.getElementById('rightBooksPlus').disabled = state.rightBooks >= LIMITS.books.max;

                // 只有被选中的书架可以调整
                ['left', 'right'].forEach(function (side) {
                    var editable = editing === side;
                    sideControls[side].forEach(function (id) {
                        var el = document.getElementById(id);
                        if (el && !editable) el.disabled = true;
                    });
                });
            }

            function updateValueDisplays() {
                leftLayersVal.textContent = state.leftLayers;
                leftBooksVal.textContent = state.leftBooks;
                rightLayersVal.textContent = state.rightLayers;
                rightBooksVal.textContent = state.rightBooks;
            }

            function generateCellsHTML(cellCount) {
                if (cellCount <= 0) return '<span class="empty-message">📭 这一层没有格子</span>';
                let cellsHtml = '';
                for (let i = 0; i < cellCount; i++) {
                    cellsHtml += `<div class="cell" title="一个格子"></div>`;
                }
                return cellsHtml;
            }

            function renderShelf(container, layers, cellsPerLayer, badgeEl) {
                container.innerHTML = '';
                container.style.setProperty('--cells', cellsPerLayer);
                // 从上往下渲染：层数增加时新的一层出现在最上面
                for (let layer = layers; layer >= 1; layer--) {
                    const rowDiv = document.createElement('div');
                    rowDiv.className = 'shelf-row';

                    // 层数标记
                    const layerBadge = document.createElement('span');
                    layerBadge.className = 'layer-badge';
                    layerBadge.textContent = `第${layer}层`;

                    const cellsContainer = document.createElement('div');
                    cellsContainer.className = 'books-container';
                    cellsContainer.innerHTML = generateCellsHTML(cellsPerLayer);

                    rowDiv.appendChild(layerBadge);
                    rowDiv.appendChild(cellsContainer);
                    container.appendChild(rowDiv);
                }
                badgeEl.textContent = `${layers}层 · 每层${cellsPerLayer}格`;
            }

            function renderAll() {
                updateValueDisplays();
                updateButtons();
                renderShelf(leftShelfVisual, state.leftLayers, state.leftBooks, leftBadge);
                renderShelf(rightShelfVisual, state.rightLayers, state.rightBooks, rightBadge);
            }

            function setupStepper(buttonId, targetKey, delta) {
                const btn = document.getElementById(buttonId);
                btn.addEventListener('click', function() {
                    const isLayers = targetKey.includes('Layers');
                    const limit = isLayers ? LIMITS.layers : LIMITS.books;
                    const newVal = clamp(state[targetKey] + delta, limit.min, limit.max);
                    if (newVal !== state[targetKey]) {
                        state[targetKey] = newVal;
                        renderAll();
                    }
                });
            }

            function showToast(message, ok) {
                toast.textContent = message;
                toast.classList.toggle('ok', ok !== false);
                toast.classList.toggle('bad', ok === false);
                toast.classList.add('show');
                if (toastTimer) clearTimeout(toastTimer);
                toastTimer = setTimeout(() => {
                    toast.classList.remove('show');
                }, 2400);
            }

            function csrfToken() {
                const meta = document.querySelector('meta[name="_csrf"]');
                return meta ? meta.getAttribute('content') : '';
            }

            function csrfHeader() {
                const meta = document.querySelector('meta[name="_csrf_header"]');
                return meta ? meta.getAttribute('content') : 'X-CSRF-TOKEN';
            }

            // 提交按钮：把左右书架配置保存到后台
            submitBtn.addEventListener('click', function () {
                if (submitBtn.disabled) return;
                const oldLabel = submitBtn.textContent;
                submitBtn.disabled = true;
                submitBtn.classList.add('loading');
                submitBtn.textContent = '提交中…';

                const headers = { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' };
                headers[csrfHeader()] = csrfToken();

                let ctx = document.body.getAttribute('data-ctx') || '/';
                if (ctx.charAt(ctx.length - 1) !== '/') ctx += '/';

                const body = 'leftLayers=' + state.leftLayers
                    + '&leftBooks=' + state.leftBooks
                    + '&rightLayers=' + state.rightLayers
                    + '&rightBooks=' + state.rightBooks;

                fetch(ctx + 'learn/bookshelf/submit', {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: headers,
                    body: body
                }).then(function (resp) {
                    return resp.json();
                }).then(function (data) {
                    if (data && data.success) {
                        showToast(data.message || '✅ 配置已提交！', true);
                        const countEl = document.getElementById('shelfCount');
                        if (countEl) countEl.textContent = String((parseInt(countEl.textContent, 10) || 0) + 1);
                        const latestEl = document.getElementById('shelfLatest');
                        if (latestEl) {
                            let detail = document.getElementById('shelfLatestDetail');
                            if (!detail) {
                                detail = document.createElement('span');
                                detail.id = 'shelfLatestDetail';
                                latestEl.appendChild(detail);
                            }
                            detail.textContent = ' · 最近一次：左 ' + state.leftLayers + '层×' + state.leftBooks
                                + '格，右 ' + state.rightLayers + '层×' + state.rightBooks + '格';
                        }
                        setTimeout(function () {
                            window.location.href = ctx + 'journey';
                        }, 1200);
                    } else {
                        showToast((data && data.message) || '提交失败，再试一次吧～', false);
                    }
                }).catch(function () {
                    showToast('提交没成功，检查一下网络再试试～', false);
                }).finally(function () {
                    submitBtn.disabled = false;
                    submitBtn.classList.remove('loading');
                    submitBtn.textContent = oldLabel;
                });
            });

            editButtons.left.addEventListener('click', function () { chooseEdit('left'); });
            editButtons.right.addEventListener('click', function () { chooseEdit('right'); });

            setupStepper('leftLayersMinus', 'leftLayers', -1);
            setupStepper('leftLayersPlus', 'leftLayers', 1);
            setupStepper('leftBooksMinus', 'leftBooks', -1);
            setupStepper('leftBooksPlus', 'leftBooks', 1);
            setupStepper('rightLayersMinus', 'rightLayers', -1);
            setupStepper('rightLayersPlus', 'rightLayers', 1);
            setupStepper('rightBooksMinus', 'rightBooks', -1);
            setupStepper('rightBooksPlus', 'rightBooks', 1);

            renderAll();
            updateEditingUI();
        })();