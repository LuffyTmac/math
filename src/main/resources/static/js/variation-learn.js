(function () {
    'use strict';

    var body = document.body;
    var ctx = body.getAttribute('data-ctx') || '/';
    if (ctx.charAt(ctx.length - 1) !== '/') ctx += '/';

    function csrfToken() {
        var m = document.querySelector('meta[name="_csrf"]');
        return m ? m.getAttribute('content') : '';
    }
    function csrfHeader() {
        var m = document.querySelector('meta[name="_csrf_header"]');
        return m ? m.getAttribute('content') : 'X-CSRF-TOKEN';
    }

    /* ==================== 居中提示 ==================== */
    var mask = document.getElementById('varMask');
    var modalEmoji = document.getElementById('varModalEmoji');
    var modalText = document.getElementById('varModalText');
    var modalOk = document.getElementById('varModalOk');
    var modalTimer = null;

    function showModal(emoji, text) {
        if (!mask) return;
        modalEmoji.textContent = emoji || '🎉';
        modalText.textContent = text;
        mask.classList.add('open');
        mask.setAttribute('aria-hidden', 'false');
        clearTimeout(modalTimer);
        modalTimer = setTimeout(hideModal, 2400);
    }
    function hideModal() {
        if (!mask) return;
        mask.classList.remove('open');
        mask.setAttribute('aria-hidden', 'true');
        clearTimeout(modalTimer);
    }
    if (modalOk) modalOk.addEventListener('click', hideModal);
    if (mask) {
        mask.addEventListener('click', function (e) {
            if (e.target === mask) hideModal();
        });
    }
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && mask && mask.classList.contains('open')) hideModal();
    });

    /* ==================== 答题键盘 ==================== */
    var kpMask = document.getElementById('kpMask');
    var kpDisplay = document.getElementById('kpDisplay');
    var kpGrid = document.getElementById('kpGrid');
    var kpClose = document.getElementById('kpClose');
    var activeInput = null;
    var submitting = false;

    function setActiveInput(input) {
        document.querySelectorAll('.blank.active').forEach(function (b) {
            b.classList.remove('active');
        });
        activeInput = input;
        if (input) {
            input.classList.add('active');
            try {
                input.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            } catch (e) { /* 忽略 */ }
        }
        if (kpDisplay) kpDisplay.textContent = (input && input.value) ? input.value : '';
        document.dispatchEvent(new CustomEvent('fillActive', { detail: { input: input } }));
    }

    function openKeypad(input) {
        setActiveInput(input);
        if (kpMask) {
            kpMask.classList.add('open');
            kpMask.setAttribute('aria-hidden', 'false');
            document.body.classList.add('keypad-open');
        }
        updateKpAction();
    }
    function closeKeypad() {
        if (kpMask) {
            kpMask.classList.remove('open');
            kpMask.setAttribute('aria-hidden', 'true');
        }
        document.body.classList.remove('keypad-open');
        document.querySelectorAll('.blank.active').forEach(function (b) {
            b.classList.remove('active');
        });
        activeInput = null;
    }
    function activeCardInputs() {
        if (!activeInput) return [];
        var card = activeInput.closest ? activeInput.closest('.var-card') : null;
        return card ? Array.prototype.slice.call(card.querySelectorAll('.blank')) : [];
    }

    function allInputsFilled(inputs) {
        return inputs.length > 0 && inputs.every(function (i) {
            return (i.value || '').trim() !== '';
        });
    }

    function updateKpAction() {
        if (!kpClose) return;
        var inputs = activeCardInputs();
        if (!inputs.length) {
            kpClose.textContent = '完成';
            return;
        }
        if (inputs.length === 1) {
            kpClose.textContent = '提交答案';
            return;
        }
        kpClose.textContent = allInputsFilled(inputs) ? '提交答案' : '完成';
    }

    function submitActiveCard() {
        if (!activeInput) return;
        var card = activeInput.closest ? activeInput.closest('.var-card') : null;
        if (!card) return;
        var btn = card.querySelector('.var-submit');
        closeKeypad();
        if (btn) btn.click();
    }

    function handleKpAction() {
        var inputs = activeCardInputs();
        if (!inputs.length) {
            closeKeypad();
            return;
        }

        // 单空：直接提交
        if (inputs.length === 1) {
            submitActiveCard();
            return;
        }

        // 多空且还有空未填：跳到下一个空
        if (!allInputsFilled(inputs)) {
            var idx = inputs.indexOf(activeInput);
            var next = null;
            for (var i = idx + 1; i < inputs.length; i++) {
                if (!(inputs[i].value || '').trim()) { next = inputs[i]; break; }
            }
            if (!next) {
                for (var j = 0; j < inputs.length; j++) {
                    if (!(inputs[j].value || '').trim()) { next = inputs[j]; break; }
                }
            }
            if (next) {
                setActiveInput(next);
            } else if (kpDisplay) {
                kpDisplay.textContent = activeInput && activeInput.value ? activeInput.value : '';
            }
            updateKpAction();
            return;
        }

        // 全部填完：提交
        submitActiveCard();
    }

    if (kpClose) kpClose.addEventListener('click', handleKpAction);
    var kpDismiss = document.getElementById('kpDismiss');
    if (kpDismiss) kpDismiss.addEventListener('click', closeKeypad);
    if (kpMask) {
        kpMask.addEventListener('click', function (e) {
            if (e.target === kpMask) closeKeypad();
        });
    }
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && kpMask && kpMask.classList.contains('open')) closeKeypad();
    });
    if (kpGrid) {
        kpGrid.addEventListener('click', function (e) {
            var btn = e.target.closest ? e.target.closest('button') : null;
            if (!btn || !activeInput) return;
            var key = btn.getAttribute('data-key');
            if (key === 'back') {
                activeInput.value = activeInput.value.slice(0, -1);
            } else if (key === 'clear') {
                activeInput.value = '';
            } else if (activeInput.value.length < 6) {
                activeInput.value += key;
            }
            if (kpDisplay) kpDisplay.textContent = activeInput.value || '';
            updateKpAction();
        });
    }

    /* ==================== 题干渲染 ==================== */
    var cards = document.querySelectorAll('.var-card');

    // 把题干里的 □ 渲染成输入框（含开头/结尾的空）
    cards.forEach(function (card) {
        var line = card.querySelector('.fill-line');
        if (!line) return;
        var content = line.getAttribute('data-content') || '';
        var lines = content.split('\n');
        line.innerHTML = '';
        line.classList.toggle('fill-line-multi', lines.length > 1);
        lines.forEach(function (lineText, lineIndex) {
            var row = document.createElement('div');
            row.className = 'fill-line-row' + (lineIndex > 0 ? ' fill-line-sub' : '');
            var parts = lineText.split(/□|（\s*）|\(\s*\)/);
            parts.forEach(function (part, i) {
                row.appendChild(document.createTextNode(part));
                if (i < parts.length - 1) {
                    var input = document.createElement('input');
                    input.type = 'text';
                    input.className = 'blank';
                    input.maxLength = 6;
                    input.setAttribute('autocomplete', 'off');
                    input.setAttribute('inputmode', 'none');
                    input.readOnly = true;
                    input.addEventListener('click', function () { openKeypad(input); });
                    input.addEventListener('focus', function () { openKeypad(input); });
                    row.appendChild(input);
                }
            });
            line.appendChild(row);
        });
    });
    /* ==================== 首次进入：引导点击输入框 ==================== */
    // 填一填第一题：第二行的关键文字标红
    (function highlightFirstFillKeywords() {
        var panel = document.querySelector('.var-panel[data-panel="FILL"]');
        if (!panel) return;
        var firstCard = panel.querySelector('.var-card');
        if (!firstCard) return;
        var rows = firstCard.querySelectorAll('.fill-line-row');
        if (rows.length < 2) return;
        var row = rows[1];
        if (!row.textContent || row.textContent.indexOf('101个19') === -1) return;

        function wrapNode(node, regex) {
            if (!node || node.nodeType !== 3) return;
            var match = node.nodeValue.match(regex);
            if (!match || match.index == null) return;
            var text = node.nodeValue;
            var before = text.slice(0, match.index);
            var hit = match[0];
            var after = text.slice(match.index + hit.length);
            var parent = node.parentNode;
            if (before) parent.insertBefore(document.createTextNode(before), node);
            var mark = document.createElement('span');
            mark.className = 'fill-red-key';
            mark.textContent = hit;
            parent.insertBefore(mark, node);
            if (after) parent.insertBefore(document.createTextNode(after), node);
            parent.removeChild(node);
        }

        var textNodes = Array.prototype.filter.call(row.childNodes, function (n) {
            return n.nodeType === 3;
        });
        textNodes.forEach(function (node) {
            if (node.nodeValue.indexOf('101个19') !== -1) {
                wrapNode(node, /101个19/);
            } else if (/个\s*19/.test(node.nodeValue)) {
                wrapNode(node, /个\s*19/);
            }
        });
    })();
    function initFillGuide() {
        var panel = document.querySelector('.var-panel[data-panel="FILL"]');
        if (!panel) return;
        var first = null;
        panel.querySelectorAll('.var-card').forEach(function (card) {
            if (first) return;
            if (card.getAttribute('data-submitted') === 'true') return;
            first = card.querySelector('.blank');
        });
        if (!first) return;

        var firstLine = first.closest('.var-card') ? first.closest('.var-card').querySelector('.fill-line') : null;
        var multiLine = firstLine && firstLine.classList.contains('fill-line-multi');
        var tip = document.createElement('div');
        tip.className = 'fill-guide' + (multiLine ? ' fill-guide-no-arrow' : '');
        tip.innerHTML = '<div class="fill-guide-bubble">点一下框框<br>就可以输入啦！</div>' +
            (multiLine ? '' : '<div class="fill-guide-arrow">⬇</div>');
        document.body.appendChild(tip);;

        var current = null;

        function place() {
            if (!current || !document.body.contains(current)) return;
            var r = current.getBoundingClientRect();
            tip.style.left = (r.left + r.width / 2) + 'px';
            tip.style.top = Math.max(8, r.top - 6) + 'px';
        }

        function setTarget(input) {
            if (!input || !input.classList || !input.classList.contains('blank')) return;
            var card = input.closest('.var-card');
            if (card && card.getAttribute('data-submitted') === 'true') return;
            if (current && current !== input) current.classList.remove('fill-guide-target');
            current = input;
            current.classList.add('fill-guide-target');
            place();
            setTimeout(place, 120);
        }

        setTarget(first);
        requestAnimationFrame(place);
        setTimeout(place, 300);

        function dismiss() {
            if (current) current.classList.remove('fill-guide-target');
            if (tip.parentNode) tip.parentNode.removeChild(tip);
            window.removeEventListener('scroll', place);
            window.removeEventListener('resize', place);
            document.removeEventListener('fillActive', onActive);
            document.removeEventListener('fillCardSubmitted', onSubmitted);
            try { localStorage.setItem('math-fill-guide-seen-v2', '1'); } catch (e) { /* 忽略 */ }
        }

        function onActive(e) {
            setTarget(e.detail && e.detail.input);
        }

        function nextUnsubmittedBlank() {
            var cards = panel.querySelectorAll('.var-card');
            for (var i = 0; i < cards.length; i++) {
                if (cards[i].getAttribute('data-submitted') === 'true') continue;
                var b = cards[i].querySelector('.blank');
                if (b) return b;
            }
            return null;
        }

        function onSubmitted() {
            var next = nextUnsubmittedBlank();
            if (next) {
                setTarget(next);
                try { next.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (err) { /* 忽略 */ }
            } else {
                dismiss();
            }
        }

        window.addEventListener('scroll', place, { passive: true });
        window.addEventListener('resize', place);
        document.addEventListener('fillActive', onActive);
        document.addEventListener('fillCardSubmitted', onSubmitted);
    }
    cards.forEach(function (card) {
        if (card.getAttribute('data-submitted') === 'true') lockFillCard(card);
    });
    initFillGuide();
    /* ==================== 页签切换 ==================== */
    var tabs = document.querySelectorAll('.var-tab');
    var panels = document.querySelectorAll('.var-panel');
    var judgeTab = document.querySelector('.var-tab[data-tab="JUDGE"]');
    var judgePanel = document.querySelector('.var-panel[data-panel="JUDGE"]');

    function switchTab(name) {
        tabs.forEach(function (tab) {
            tab.classList.toggle('active', tab.getAttribute('data-tab') === name);
        });
        panels.forEach(function (panel) {
            panel.hidden = panel.getAttribute('data-panel') !== name;
        });
    }
    tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            switchTab(tab.getAttribute('data-tab'));
        });
    });
    // 支持从旅程直接打开「辨一辨」
    try {
        var params = new URLSearchParams(window.location.search);
        if (params.get('tab') === 'JUDGE' && judgeTab
                && judgeTab.getAttribute('data-locked') !== 'true') {
            switchTab('JUDGE');
        }
    } catch (e) { /* 忽略 */ }

    if (judgePanel) {
        judgePanel.addEventListener('click', function () {
            if (judgePanel.classList.contains('locked')) {
                showModal('😯', '先完成上面的填空题，判断题就会解锁哦～');
            }
        });
    }

    function unlockJudgeIfReady() {
        if (!judgeTab || judgeTab.getAttribute('data-locked') !== 'true') return false;
        var fills = document.querySelectorAll('.var-panel[data-panel="FILL"] .var-card');
        if (!fills.length) return false;
        var allDone = true;
        fills.forEach(function (c) { if (!isSubmitted(c)) allDone = false; });
        if (!allDone) return false;

        judgeTab.setAttribute('data-locked', 'false');
        judgeTab.classList.remove('locked');
        var lockIcon = judgeTab.querySelector('.vt-lock');
        if (lockIcon) lockIcon.remove();
        if (judgePanel) judgePanel.classList.remove('locked');
        var tip = document.querySelector('.var-lock-tip');
        if (tip) tip.remove();
        return true;
    }
    /* ==================== 提交 ==================== */
    function setOtherSubmitsLocked(locked, currentBtn) {
        document.querySelectorAll('.var-submit').forEach(function (b) {
            if (b === currentBtn) return;
            if (locked) {
                b.setAttribute('data-was-disabled', b.disabled ? '1' : '0');
                b.disabled = true;
                b.classList.add('locked-wait');
            } else {
                b.disabled = b.getAttribute('data-was-disabled') === '1';
                b.removeAttribute('data-was-disabled');
                b.classList.remove('locked-wait');
            }
        });
    }

    function isSubmitted(card) {
        return card.getAttribute('data-submitted') === 'true';
    }
    function lockFillCard(card) {
        card.querySelectorAll('.blank').forEach(function (b) {
            b.readOnly = true;
            b.disabled = true;
            b.tabIndex = -1;
            b.classList.add('blank-locked');
        });
    }

    function markSubmitted(card, btn) {
        card.setAttribute('data-submitted', 'true');
        lockFillCard(card);
        if (btn) {
            btn.textContent = '已提交答案';
            btn.classList.add('submitted');
        }
        document.dispatchEvent(new CustomEvent('fillCardSubmitted', { detail: { card: card } }));
    }

    cards.forEach(function (card) {
        var qid = Number(card.getAttribute('data-qid'));
        var type = card.getAttribute('data-type');
        var submitBtn = card.querySelector('.var-submit');
        if (submitBtn && isSubmitted(card)) {
            markSubmitted(card, submitBtn);
        }

        if (type === 'JUDGE') {
            var buttons = card.querySelectorAll('.judge-btn');
            buttons.forEach(function (btn) {
                btn.addEventListener('click', function () {
                    buttons.forEach(function (b) { b.classList.remove('active'); });
                    btn.classList.add('active');
                });
            });
        }



        if (!submitBtn) return;

        submitBtn.addEventListener('click', function () {
            if (isSubmitted(card)) {
                showModal('😯', '你已经提交过这道题啦～');
                return;
            }
            if (submitBtn.disabled || submitting) return;

            var payload = { questionId: qid };

            if (type === 'FILL') {
                var inputs = card.querySelectorAll('.blank');
                var answers = [];
                var empty = false;
                inputs.forEach(function (input) {
                    var v = input.value.replace(/\s+/g, '');
                    if (!v) empty = true;
                    answers.push(v);
                });
                if (empty) {
                    showModal('😯', '把空都填完再提交哦～');
                    return;
                }
                payload.answers = answers;
            } else {
                var active = card.querySelector('.judge-btn.active');
                if (!active) {
                    showModal('😯', '先选「正确」或「错误」哦～');
                    return;
                }
                payload.judgeAnswer = active.getAttribute('data-answer');
            }

            submitting = true;
            setOtherSubmitsLocked(true, submitBtn);
            var oldLabel = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.classList.add('loading');
            submitBtn.textContent = '提交中…';

            var headers = { 'Content-Type': 'application/json;charset=UTF-8' };
            headers[csrfHeader()] = csrfToken();

            fetch(ctx + 'variation/submit', {
                method: 'POST',
                credentials: 'same-origin',
                headers: headers,
                body: JSON.stringify(payload)
            }).then(function (r) {
                return r.json();
            }).then(function (data) {
                if (data && data.success) {
                    markSubmitted(card, submitBtn);
                    var justUnlocked = unlockJudgeIfReady();
                    showModal('🎉', justUnlocked ? '填空题全部完成，判断题解锁啦！' : (data.message || '提交成功！'));

                    var allCards = document.querySelectorAll('.var-card');
                    var allSubmitted = allCards.length > 0;
                    Array.prototype.forEach.call(allCards, function (c) {
                        if (!isSubmitted(c)) allSubmitted = false;
                    });
                    if (allSubmitted) {
                        setTimeout(function () {
                            window.location.href = ctx + 'journey';
                        }, 1500);
                    }
                } else {
                    showModal('😯', (data && data.message) || '提交失败，再试一次吧～');
                }
            }).catch(function () {
                showModal('😯', '提交失败，检查网络后再试～');
            }).finally(function () {
                submitting = false;
                setOtherSubmitsLocked(false, submitBtn);
                submitBtn.disabled = false;
                submitBtn.classList.remove('loading');
                // 已提交的题保持「已提交答案」，不要被恢复成「提交答案」
                submitBtn.textContent = isSubmitted(card) ? '已提交答案' : oldLabel;
            });
        });
    });
})();
