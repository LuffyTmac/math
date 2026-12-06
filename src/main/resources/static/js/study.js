(function () {
    'use strict';

    var body = document.body;
    var ctx = body.getAttribute('data-ctx') || '/';
    if (ctx.charAt(ctx.length - 1) !== '/') ctx += '/';
    var page = body.getAttribute('data-study-page') || '';
    var KEY = 'math-study-progress-v1';
    var toastEl = document.getElementById('studyToast');
    var toastTimer = null;

    function readProgress() {
        var p = { learn: false, fill: false, judge: false };
        try {
            var raw = sessionStorage.getItem(KEY);
            if (raw) {
                var saved = JSON.parse(raw);
                p.learn = !!saved.learn;
                p.fill = !!saved.fill;
                p.judge = !!saved.judge;
            }
        } catch (e) { /* 忽略 */ }
        return p;
    }

    function saveProgress(p) {
        try {
            sessionStorage.setItem(KEY, JSON.stringify(p));
        } catch (e) { /* 忽略 */ }
    }

    function markDone(step) {
        var p = readProgress();
        p[step] = true;
        saveProgress(p);
        return p;
    }

    function toast(message) {
        if (!toastEl) return;
        clearTimeout(toastTimer);
        toastEl.textContent = message;
        toastEl.classList.add('show');
        toastTimer = setTimeout(function () {
            toastEl.classList.remove('show');
        }, 1800);
    }

    function showSuccess(message, next, delay) {
        var mask = document.getElementById('studySuccess');
        var text = document.getElementById('studySuccessText');
        if (text) text.textContent = message || '提交成功';
        if (mask) {
            mask.classList.add('open');
            mask.setAttribute('aria-hidden', 'false');
        }
        setTimeout(function () {
            window.location.href = next;
        }, delay || 1300);
    }

    function showAlert(message) {
        var mask = document.getElementById('studyAlert');
        var text = document.getElementById('studyAlertText');
        var ok = document.getElementById('studyAlertOk');
        if (!mask) return;
        if (text) text.textContent = message || '请检查填写内容～';
        mask.classList.add('open');
        mask.setAttribute('aria-hidden', 'false');
        if (ok) {
            ok.onclick = function () {
                mask.classList.remove('open');
                mask.setAttribute('aria-hidden', 'true');
            };
            try { ok.focus({ preventScroll: true }); } catch (e) { ok.focus(); }
        }
    }
    function setError(message) {
        var el = document.getElementById('studyError');
        if (el) el.textContent = message || '';
    }

    function guard(required) {
        var p = readProgress();
        if (!p[required]) {
            window.location.replace(ctx + 'study');
            return false;
        }
        return true;
    }

    /* ---------- 我的学习首页 ---------- */
    function initHome() {
        var p = readProgress();
        var cards = document.querySelectorAll('.study-step[data-step]');

        cards.forEach(function (card) {
            var step = card.getAttribute('data-step');
            var done = !!p[step];
            var unlocked = step === 'learn'
                || (step === 'fill' && p.learn)
                || (step === 'judge' && p.learn && p.fill);
            var status = card.querySelector('.study-step-status');
            var link = card.querySelector('.study-step-link');

            card.classList.toggle('done', done);
            card.classList.toggle('locked', !unlocked);

            if (done) {
                if (status) status.textContent = '已完成 ✓';
                if (link) {
                    link.removeAttribute('href');
                    link.textContent = '已完成';
                    link.classList.add('disabled');
                    link.addEventListener('click', function (e) {
                        e.preventDefault();
                        toast('这一步已经完成啦，点击「重做一遍」可以重新开始');
                    });
                }
            } else if (unlocked) {
                if (status) status.textContent = '开始练习';
            } else {
                if (status) status.textContent = step === 'fill'
                    ? '完成学一学后解锁'
                    : '完成填一填后解锁';
            }

            if (link && !unlocked) {
                link.addEventListener('click', function (e) {
                    e.preventDefault();
                    fetch(ctx + 'student-nav/status', {
                        credentials: 'same-origin',
                        headers: { 'Accept': 'application/json' }
                    }).then(function (r) {
                        return r.json();
                    }).then(function (data) {
                        if (data && data.studyVisible) {
                            toast('先完成前一步哦～');
                            return;
                        }
                        window.location.href = data && data.journeyVisible
                            ? ctx + 'journey'
                            : ctx + 'waiting';
                    }).catch(function () {
                        toast('请稍后再试～');
                    });
                });
            }
        });

        if (p.learn && p.fill && p.judge) {
            var done = document.getElementById('studyComplete');
            if (done) done.hidden = false;
            var redo = document.getElementById('studyRedo');
            if (redo) {
                redo.addEventListener('click', function () {
                    try { sessionStorage.removeItem(KEY); } catch (e) { /* 忽略 */ }
                    window.location.reload();
                });
            }
        }
    }

    /* ---------- 学一学：四个小步骤 ---------- */
    function initLearn() {
        if (readProgress().learn) {
            window.location.replace(ctx + 'study');
            return;
        }
        var steps = Array.prototype.slice.call(document.querySelectorAll('.study-learn-step'));
        var nextBtn = document.getElementById('studyLearnNext');
        var keypad = document.getElementById('studyKeypad');
        var progress = document.getElementById('studyLearnProgress');
        var current = 0;
        var active = null;

        function stepInputs(step) {
            return Array.prototype.slice.call(step.querySelectorAll('.study-letter'));
        }

        function setActive(input) {
            if (!input) return;
            active = input;
            steps.forEach(function (step) {
                step.querySelectorAll('.study-letter').forEach(function (box) {
                    box.classList.toggle('active', box === input);
                });
            });
        }

        function firstInput(step) {
            return step.querySelector('.study-letter');
        }

        function showStep(index) {
            current = Math.max(0, Math.min(steps.length - 1, index));
            steps.forEach(function (step, i) {
                step.hidden = i !== current;
            });
            if (progress) progress.textContent = '第 ' + (current + 1) + ' 小步 / 共 4 小步';
            setActive(firstInput(steps[current]));
            if (nextBtn) nextBtn.textContent = current === steps.length - 1 ? '完成学一学' : '下一步';
            setError('');
        }

        steps.forEach(function (step) {
            step.querySelectorAll('.study-letter').forEach(function (box) {
                box.addEventListener('click', function () { setActive(box); });
            });
        });

        if (keypad) {
            keypad.addEventListener('click', function (e) {
                var btn = e.target.closest ? e.target.closest('button[data-key]') : null;
                if (!btn) return;
                var key = btn.getAttribute('data-key');
                var step = steps[current];
                if (key === 'clear') {
                    stepInputs(step).forEach(function (box) { box.value = ''; });
                    setActive(firstInput(step));
                    setError('');
                    return;
                }
                if (!active) return;
                if (key === 'back') {
                    var stepBoxes = stepInputs(step);
                    if (active.value) {
                        active.value = '';
                    } else {
                        var backIdx = stepBoxes.indexOf(active);
                        if (backIdx > 0) {
                            var prev = stepBoxes[backIdx - 1];
                            prev.value = '';
                            setActive(prev);
                        }
                    }
                    setError('');
                    return;
                }
                if (!/^[abc]$/.test(key)) return;
                active.value = key;
                setError('');
                var inputs = stepInputs(step);
                var idx = inputs.indexOf(active);
                if (idx >= 0 && idx < inputs.length - 1) {
                    setActive(inputs[idx + 1]);
                }
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', function () {
                var step = steps[current];
                var missing = stepInputs(step).some(function (box) { return !box.value; });
                if (missing) {
                    var empty = stepInputs(step).filter(function (box) { return !box.value; })[0];
                    setActive(empty);
                    showAlert('请把这一小步的方框都填完整哦～');
                    return;
                }
                if (current < steps.length - 1) {
                    showStep(current + 1);
                } else {
                    markDone('learn');
                    showSuccess('完成得真棒！进入填一填', ctx + 'study/fill', 1300);
                }
            });
        }

        showStep(0);
    }

    /* ---------- 填一填：每题独立提交 ---------- */
    function initFill() {
        if (!guard('learn')) return;
        if (readProgress().fill) {
            window.location.replace(ctx + 'study');
            return;
        }
        var questions = Array.prototype.slice.call(document.querySelectorAll('.var-card[data-fill-question]'));
        var inputs = Array.prototype.slice.call(document.querySelectorAll('.blank'));
        var keypad = document.getElementById('studyKeypad');
        var keypadMask = document.getElementById('studyKeypadMask');
        var kpClose = document.getElementById('studyKpClose');
        var kpDismiss = document.getElementById('studyKpDismiss');
        var kpDisplay = document.getElementById('studyKpDisplay');
        var guide = document.getElementById('studyFillGuide');
        var active = inputs[0] || null;

        function placeGuide() {
            if (!guide || !active || !guide.parentNode) return;
            var r = active.getBoundingClientRect();
            guide.style.left = (r.left + r.width / 2) + 'px';
            guide.style.top = Math.max(8, r.top - 6) + 'px';
            guide.hidden = false;
        }

        function setActive(input) {
            if (!input) return;
            active = input;
            inputs.forEach(function (box) {
                box.classList.toggle('active', box === input);
            });
            if (guide && guide.parentNode) {
                placeGuide();
            }
            updateDisplay();
        }

        function updateDisplay() {
            if (kpDisplay) kpDisplay.textContent = active ? (active.value || '') : '';
        }

        function hideGuide() {
            if (!guide) return;
            if (guide.parentNode) guide.parentNode.removeChild(guide);
            if (active) active.classList.remove('fill-guide-target');
        }

        function openKeypad() {
            if (!keypadMask) return;
            keypadMask.classList.add('open');
            keypadMask.setAttribute('aria-hidden', 'false');
            document.body.classList.add('keypad-open');
            hideGuide();
        }

        function closeKeypad() {
            if (!keypadMask) return;
            keypadMask.classList.remove('open');
            keypadMask.setAttribute('aria-hidden', 'true');
            document.body.classList.remove('keypad-open');
        }

        function allSubmitted() {
            return questions.every(function (q) { return q.getAttribute('data-submitted') === 'true'; });
        }

        function firstUnsubmittedInput() {
            for (var i = 0; i < questions.length; i++) {
                if (questions[i].getAttribute('data-submitted') !== 'true') {
                    return questions[i].querySelector('.blank');
                }
            }
            return null;
        }

        inputs.forEach(function (box) {
            box.addEventListener('click', function () {
                var q = box.closest ? box.closest('.var-card') : null;
                if (q && q.getAttribute('data-submitted') === 'true') return;
                setActive(box);
                openKeypad();
            });
        });

        if (keypad) {
            keypad.addEventListener('click', function (e) {
                var btn = e.target.closest ? e.target.closest('button[data-key]') : null;
                if (!btn || !active) return;
                var q = active.closest ? active.closest('.var-card') : null;
                if (q && q.getAttribute('data-submitted') === 'true') return;
                var key = btn.getAttribute('data-key');
                if (key === 'clear') {
                    var qInputs = q ? q.querySelectorAll('.blank') : inputs;
                    Array.prototype.forEach.call(qInputs, function (box) { box.value = ''; });
                    setActive(qInputs[0] || inputs[0]);
                    return;
                }
                if (key === 'back') {
                    if (active.value) {
                        active.value = active.value.slice(0, -1);
                    } else {
                        var allBoxes = q ? q.querySelectorAll('.blank') : inputs;
                        var backIdx = Array.prototype.indexOf.call(allBoxes, active);
                        if (backIdx > 0) {
                            setActive(allBoxes[backIdx - 1]);
                            active.value = (active.value || '').slice(0, -1);
                        }
                    }
                    updateDisplay();
                    return;
                }
                if (!/^[0-9]$/.test(key)) return;
                var maxLen = parseInt(active.getAttribute('data-length'), 10) || 3;
                if ((active.value || '').length >= maxLen) return;
                active.value += key;
                updateDisplay();
                var all = q ? q.querySelectorAll('.blank') : inputs;
                var idx = Array.prototype.indexOf.call(all, active);
                if ((active.value || '').length >= maxLen && idx >= 0 && idx < all.length - 1) {
                    setActive(all[idx + 1]);
                }
            });
        }

        if (kpClose) kpClose.addEventListener('click', closeKeypad);
        if (kpDismiss) kpDismiss.addEventListener('click', closeKeypad);
        if (keypadMask) {
            keypadMask.addEventListener('click', function (e) {
                if (e.target === keypadMask) closeKeypad();
            });
        }

        if (guide && active) {
            active.classList.add('fill-guide-target');
            requestAnimationFrame(placeGuide);
            setTimeout(placeGuide, 300);
            window.addEventListener('resize', placeGuide);
        }

        questions.forEach(function (question) {
            var btn = question.querySelector('[data-submit]');
            if (!btn) return;
            btn.addEventListener('click', function () {
                var qInputs = Array.prototype.slice.call(question.querySelectorAll('.blank'));
                var firstEmpty = null;
                qInputs.forEach(function (box) {
                    if (!firstEmpty && !box.value) firstEmpty = box;
                });
                if (firstEmpty) {
                    showAlert('还有空没有填写哦，请把本题的空都填完整～');
                    setActive(firstEmpty);
                    openKeypad();
                    return;
                }
                question.setAttribute('data-submitted', 'true');
                question.classList.add('submitted');
                btn.disabled = true;
                btn.textContent = '已提交';
                btn.classList.add('submitted');
                qInputs.forEach(function (box) { box.readOnly = true; });
                closeKeypad();

                if (allSubmitted()) {
                    markDone('fill');
                    showSuccess('全部提交成功，进入判一判', ctx + 'study/judge', 1300);
                } else {
                    showAlert('提交成功，继续完成下一题吧');
                    var next = firstUnsubmittedInput();
                    if (next) setActive(next);
                }
            });
        });
    }
    /* ---------- 判一判：每题独立提交 ---------- */
    function initJudge() {
        if (!guard('fill')) return;
        if (readProgress().judge) {
            window.location.replace(ctx + 'study');
            return;
        }
        var questions = Array.prototype.slice.call(document.querySelectorAll('.var-card[data-judge]'));

        function allSubmitted() {
            return questions.every(function (q) { return q.getAttribute('data-submitted') === 'true'; });
        }

        questions.forEach(function (question) {
            var buttons = Array.prototype.slice.call(question.querySelectorAll('.judge-btn'));
            buttons.forEach(function (btn) {
                btn.addEventListener('click', function () {
                    if (question.getAttribute('data-submitted') === 'true') return;
                    buttons.forEach(function (b) { b.classList.remove('active'); });
                    btn.classList.add('active');
                    question.setAttribute('data-answer', btn.getAttribute('data-answer'));
                });
            });

            var submit = question.querySelector('[data-submit]');
            if (!submit) return;
            submit.addEventListener('click', function () {
                if (!question.getAttribute('data-answer')) {
                    showAlert('请先选择正确或错误哦～');
                    return;
                }
                question.setAttribute('data-submitted', 'true');
                question.classList.add('submitted');
                submit.disabled = true;
                submit.textContent = '已提交';
                submit.classList.add('submitted');
                buttons.forEach(function (b) { b.disabled = true; });

                if (allSubmitted()) {
                    markDone('judge');
                    showSuccess('太棒了，全部完成！', ctx + 'study', 1400);
                } else {
                    showAlert('提交成功，继续完成下一题吧');
                }
            });
        });
    }
    if (page === 'home') initHome();
    else if (page === 'learn') initLearn();
    else if (page === 'fill') initFill();
    else if (page === 'judge') initJudge();
})();
