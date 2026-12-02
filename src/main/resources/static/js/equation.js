(function () {
    'use strict';

    var body = document.body;
    var ctx = body.getAttribute('data-ctx') || '/';
    if (ctx.charAt(ctx.length - 1) !== '/') {
        ctx += '/';
    }

    var composerCard = document.querySelector('.eq-card');
    var builder = document.getElementById('eqBuilder');
    var boxes = builder ? Array.prototype.slice.call(builder.querySelectorAll('.eq-box')) : [];
    var submittedCountEl = document.getElementById('eqSubmittedCount');
    var submittedCount = submittedCountEl ? (parseInt(submittedCountEl.value, 10) || 0) : 0;
    var boxValues = boxes.map(function () { return ''; });
    var activeBox = 0;
    var keypad = document.getElementById('eqKeypad');
    var btnSubmit = document.getElementById('btnEqSubmit');
    var btnClear = document.getElementById('btnEqClear');
    var resultBox = document.getElementById('eqResult');
    var list = document.getElementById('eqList');
    var empty = document.getElementById('eqEmpty');
    var countEl = document.getElementById('eqCount');
    var resultModal = document.getElementById('eqResultModal');
    var resultEmoji = document.getElementById('eqResultEmoji');
    var resultText = document.getElementById('eqResultText');
    var resultOk = document.getElementById('eqResultOk');
    var deleteModal = document.getElementById('eqDeleteModal');
    var deleteOk = document.getElementById('eqDeleteOk');
    var deleteCancel = document.getElementById('eqDeleteCancel');
    var pendingDeleteBtn = null;

    var MAX_VAR_LENGTH = 3;
    var HISTORY_LIMIT = 10;
    var submitting = false;

    function csrfToken() {
        var meta = document.querySelector('meta[name="_csrf"]');
        return meta ? meta.getAttribute('content') : '';
    }

    function csrfHeader() {
        var meta = document.querySelector('meta[name="_csrf_header"]');
        return meta ? meta.getAttribute('content') : 'X-CSRF-TOKEN';
    }

    function syncBoxes() {
        boxes.forEach(function (box, index) {
            box.value = boxValues[index] || '';
        });
    }

    function selectBox(index) {
        if (submittedCount >= 2) return;
        activeBox = index;
        boxes.forEach(function (box, i) {
            box.classList.toggle('active', i === index);
        });

        hideResult();
    }

    function appendDigit(digit) {
        if (submittedCount >= 2) return;
        if (!/^[0-9]$/.test(digit)) return;
        if ((boxValues[activeBox] || '').length >= MAX_VAR_LENGTH) return;
        boxValues[activeBox] += digit;
        syncBoxes();
        hideResult();
    }

    function backspace() {
        if (submittedCount >= 2) return;
        boxValues[activeBox] = (boxValues[activeBox] || '').slice(0, -1);
        syncBoxes();
        hideResult();
    }

    function clearAll() {
        boxValues = boxes.map(function () { return ''; });
        syncBoxes();
        hideResult();
    }

    function buildExpression() {
        if (boxValues.some(function (v) { return !v; })) return '';
        return boxValues[0] + '×(' + boxValues[1] + '+' + boxValues[2] + ')=' +
            boxValues[3] + '×' + boxValues[4] + '+' + boxValues[5] + '×' + boxValues[6];
    }
    function applyComposerLock() {
        var locked = submittedCount >= 2;
        if (composerCard) composerCard.classList.toggle('eq-composer-locked', locked);
        boxes.forEach(function (box) {
            box.disabled = locked;
            box.tabIndex = locked ? -1 : 0;
            if (locked) box.classList.remove('active');
        });
        if (keypad) {
            keypad.querySelectorAll('.eq-key').forEach(function (btn) {
                btn.disabled = locked;
            });
        }
        if (btnClear) btnClear.disabled = locked;
        if (btnSubmit) {
            btnSubmit.disabled = locked;
            btnSubmit.textContent = locked ? '✅ 已完成两个算式' : '✅ 提交等式';
        }
    }

    function closeResultModal() {
        if (!resultModal) return;
        resultModal.classList.remove('open');
        resultModal.setAttribute('aria-hidden', 'true');
    }

    function hideResult() {
        resultBox.hidden = true;
        closeResultModal();
    }

    function showResult(ok, text) {
        if (resultModal) {
            resultEmoji.textContent = ok ? '🎉' : '🤔';
            resultText.textContent = text;
            resultModal.classList.add('open');
            resultModal.setAttribute('aria-hidden', 'false');
            return;
        }
        resultBox.hidden = false;
        resultBox.className = 'eq-result ' + (ok ? 'ok' : 'bad');
        resultBox.textContent = (ok ? '🎉 ' : '🤔 ') + text;
    }

    function makeDeleteButton(id) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'eq-del';
        btn.textContent = '删除';
        if (id != null) btn.setAttribute('data-id', id);
        return btn;
    }

    function refreshHistory() {
        if (!list) return;
        var count = list.children.length;
        if (countEl) countEl.textContent = String(submittedCount);
        if (count === 0) {
            if (!empty) {
                empty = document.createElement('p');
                empty.id = 'eqEmpty';
                empty.className = 'eq-empty';
                empty.textContent = '还没有交过等式，写一个试试吧～';
                list.parentNode.appendChild(empty);
            }
            empty.style.display = '';
        } else if (empty) {
            empty.style.display = 'none';
        }
    }

    function addHistory(expression, id) {
        if (!list) {
            return;
        }
        var li = document.createElement('li');
        li.className = 'eq-item';
        if (id != null) li.setAttribute('data-id', id);

        var expr = document.createElement('span');
        expr.className = 'eq-expr';
        expr.textContent = expression;

        li.appendChild(expr);
        li.appendChild(makeDeleteButton(id));
        list.insertBefore(li, list.firstChild);
        while (list.children.length > HISTORY_LIMIT) {
            list.removeChild(list.lastChild);
        }
        refreshHistory();
    }

    function openDeleteConfirm(btn) {
        if (!deleteModal || !btn) return;
        pendingDeleteBtn = btn;
        deleteModal.classList.add('open');
        deleteModal.setAttribute('aria-hidden', 'false');
    }

    function closeDeleteConfirm() {
        if (!deleteModal) return;
        deleteModal.classList.remove('open');
        deleteModal.setAttribute('aria-hidden', 'true');
    }
    function deleteEquation(btn) {
        if (!btn || btn.disabled) return;
        var id = btn.getAttribute('data-id');
        if (!id) return;
        closeDeleteConfirm();
        pendingDeleteBtn = null;
        btn.disabled = true;

        var headers = { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' };
        headers[csrfHeader()] = csrfToken();

        fetch(ctx + 'learn/equation/delete', {
            method: 'POST',
            credentials: 'same-origin',
            headers: headers,
            body: 'id=' + encodeURIComponent(id)
        }).then(function (resp) {
            return resp.json();
        }).then(function (data) {
            if (!data || !data.success) {
                btn.disabled = false;
                showResult(false, (data && data.message) || '删除失败，稍后再试～');
                return;
            }
            var li = btn.closest ? btn.closest('.eq-item') : null;
            if (li) li.parentNode.removeChild(li);
            submittedCount = Math.max(0, submittedCount - 1);
            applyComposerLock();
            refreshHistory();
        }).catch(function () {
            btn.disabled = false;
            showResult(false, '删除失败，检查一下网络再试试吧～');
        });
    }
    function submit() {
        if (submitting) return;

        if (submittedCount >= 2) {
            showResult(false, '最多只能提交两个算式啦，去「我的旅程」看看其他关卡吧～');
            return;
        }

        var expression = buildExpression();
        if (!expression) {
            showResult(false, '请输入完整在提交哦');
            return;
        }

        submitting = true;
        btnSubmit.disabled = true;

        var headers = { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' };
        headers[csrfHeader()] = csrfToken();

        fetch(ctx + 'learn/equation/submit', {
            method: 'POST',
            credentials: 'same-origin',
            headers: headers,
            body: 'expression=' + encodeURIComponent(expression)
        }).then(function (resp) {
            if (!resp.ok) throw new Error('http ' + resp.status);
            return resp.json();
        }).then(function (data) {
            if (!data || !data.success) {
                showResult(false, (data && data.message) || '提交失败，再试一次吧～');
                return;
            }
            submittedCount = Number(data.submittedCount) || (submittedCount + 1);
            if (countEl) countEl.textContent = String(submittedCount);
            addHistory(data.expression, data.id);
            clearAll();
            applyComposerLock();
            if (submittedCount >= 2) {
                showResult(true, '两个算式都提交成功！正在带你去「我的旅程」～');
                setTimeout(function () {
                    window.location.href = ctx + 'journey';
                }, 1500);
            } else {
                showResult(true, '提交成功！还可以再写一个算式哦～');
            }
        }).catch(function () {
            showResult(false, '提交没成功，检查一下网络再试试吧～');
        }).finally(function () {
            submitting = false;
            btnSubmit.disabled = submittedCount >= 2;
        });
    }
    if (keypad) {
        keypad.addEventListener('click', function (e) {
            var btn = e.target.closest ? e.target.closest('.eq-key') : null;
            if (!btn) {
                return;
            }
            var key = btn.getAttribute('data-key');
            if (key === 'back') {
                backspace();
            } else if (key === 'clear') {
                clearAll();
            } else {
                appendDigit(key);
            }
        });
    }

    if (list) {
        list.addEventListener('click', function (e) {
            var btn = e.target.closest ? e.target.closest('.eq-del') : null;
            if (btn) openDeleteConfirm(btn);
        });
    }
    if (btnClear) {
        btnClear.addEventListener('click', clearAll);
    }
    if (btnSubmit) {
        btnSubmit.addEventListener('click', submit);
    }

    // 支持实体键盘（Pad 上也可以接键盘用）
    if (deleteOk) deleteOk.addEventListener('click', function () {
        if (pendingDeleteBtn) deleteEquation(pendingDeleteBtn);
    });
    if (deleteCancel) deleteCancel.addEventListener('click', closeDeleteConfirm);
    if (deleteModal) {
        deleteModal.addEventListener('click', function (e) {
            if (e.target === deleteModal) closeDeleteConfirm();
        });
    }
    if (resultOk) resultOk.addEventListener('click', closeResultModal);
    if (resultModal) {
        resultModal.addEventListener('click', function (e) {
            if (e.target === resultModal) closeResultModal();
        });
    }
    boxes.forEach(function (box, index) {
        box.addEventListener('click', function () {
            selectBox(index);
        });
    });
    syncBoxes();
    applyComposerLock();
    selectBox(0);
    if (countEl) countEl.textContent = String(submittedCount);
    refreshHistory();
    document.addEventListener('keydown', function (e) {
        var k = e.key;
        if (deleteModal && deleteModal.classList.contains('open')) {
            if (k === 'Escape') closeDeleteConfirm();
            return;
        }
        if (resultModal && resultModal.classList.contains('open')) {
            if (k === 'Escape') closeResultModal();
            return;
        }
        if (/^[0-9]$/.test(k)) {
            appendDigit(k);
            e.preventDefault();
        } else if (k === 'Backspace') {
            backspace();
            e.preventDefault();
        } else if (k === 'Enter') {
            submit();
            e.preventDefault();
        }
    });
})();
