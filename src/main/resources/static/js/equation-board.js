(function () {
    'use strict';

    var stage = document.getElementById('stage');
    var btn = document.getElementById('btnOrganize');
    var btnGen = document.getElementById('btnGenerate');
    var totalEl = document.getElementById('eqTotal');
    if (!stage || !btn) return;

    var ctx = document.body.getAttribute('data-ctx') || '/';
    if (ctx.charAt(ctx.length - 1) !== '/') ctx += '/';

    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var bubbles = [];
    var raf = null;
    var organized = false;
    var maxId = Number(stage.getAttribute('data-max-id') || 0);
    var pollTimer = null;
    var streamTimer = null;

    var lanesEl = null;
    var laneBodies = [];
    var laneCounts = [];
    var dbTotal = totalEl ? (parseInt(totalEl.textContent, 10) || 0) : 0;
    var generatedCount = 0;

    function rand(min, max) {
        return min + Math.random() * (max - min);
    }
    function clamp(v, min, max) {
        return Math.min(max, Math.max(min, v));
    }
    function randomInt(min, max) {
        return Math.floor(min + Math.random() * (max - min + 1));
    }

    function paint(b) {
        b.el.style.left = b.x.toFixed(2) + '%';
        b.el.style.top = b.y.toFixed(2) + '%';
    }

    function tick() {
        bubbles.forEach(function (b) {
            b.x += b.vx;
            b.y += b.vy;
            if (b.x < 6 || b.x > 94) {
                b.vx *= -1;
                b.x = clamp(b.x, 6, 94);
            }
            if (b.y < 9 || b.y > 91) {
                b.vy *= -1;
                b.y = clamp(b.y, 9, 91);
            }
            paint(b);
        });
        raf = requestAnimationFrame(tick);
    }

    function start() {
        if (reduced || raf) return;
        raf = requestAnimationFrame(tick);
    }
    function stop() {
        if (raf) {
            cancelAnimationFrame(raf);
            raf = null;
        }
    }

    function createBubbleEl(item) {
        var el = document.createElement('div');
        el.className = 'eq-bubble ' + (item.generated ? 'generated' : (item.correct ? 'ok' : 'bad'));
        el.setAttribute('data-expr', item.expression || '');
        var expr = document.createElement('span');
        expr.className = 'eq-b-expr';
        expr.textContent = item.expression;
        var who = document.createElement('span');
        who.className = 'eq-b-who';
        who.textContent = item.generated ? '' : (item.studentName || '学生');
        el.appendChild(expr);
        el.appendChild(who);
        return el;
    }

    function addBubble(el, isNew) {
        if (organized) {
            appendToLane(el);
            return null;
        }
        stage.appendChild(el);
        var b = {
            el: el,
            x: rand(8, 92),
            y: rand(12, 88),
            vx: rand(-0.06, 0.06),
            vy: rand(-0.05, 0.05)
        };
        paint(b);
        bubbles.push(b);

        if (isNew) {
            el.classList.add('is-new');
            setTimeout(function () {
                el.classList.remove('is-new');
            }, 1600);
            start();
        }
        return b;
    }

    // 1 = a×(b+c)=a×b+a×c；2 = (b+c)×a=b×a+c×a；0 = 其他
    function bubbleType(expression) {
        var s = (expression || '').replace(/\s+/g, '').replace(/[xX*]/g, '×');
        var m = s.match(/^(\d+)×\((\d+)\+(\d+)\)=(\d+)×(\d+)\+(\d+)×(\d+)$/);
        if (m && m[1] === m[4] && m[2] === m[5] && m[3] === m[7]) {
            return 1;
        }
        var n = s.match(/^\((\d+)\+(\d+)\)×(\d+)=(\d+)×(\d+)\+(\d+)×(\d+)$/);
        if (n && n[1] === n[4] && n[2] === n[6] && n[3] === n[5] && n[5] === n[7]) {
            return 2;
        }
        return 0;
    }

    var LANE_META = [
        { label: '' },
        { label: '' },
        { label: '' }
    ];

    function ensureLanes() {
        if (lanesEl) return;
        lanesEl = document.createElement('div');
        lanesEl.className = 'eq-lanes';
        LANE_META.forEach(function (meta, i) {
            var lane = document.createElement('section');
            lane.className = 'eq-lane';
            var head = document.createElement('div');
            head.className = 'eq-lane-head';
            var count = document.createElement('span');
            count.className = 'eq-lane-count';
            count.textContent = '0';
            if (meta.label) {
                var title = document.createElement('span');
                title.textContent = meta.label;
                head.appendChild(title);
            }
            head.appendChild(count);
            var body = document.createElement('div');
            body.className = 'eq-lane-body';
            lane.appendChild(head);
            lane.appendChild(body);
            lanesEl.appendChild(lane);
            laneBodies.push(body);
            laneCounts.push(count);
        });
        stage.appendChild(lanesEl);
    }

    function updateLaneCounts() {
        laneBodies.forEach(function (body, i) {
            laneCounts[i].textContent = String(body.children.length);
        });
    }

    function renderTotal() {
        if (totalEl) totalEl.textContent = String(dbTotal + generatedCount);
    }

    function appendToLane(el) {
        ensureLanes();
        var type = bubbleType(el.getAttribute('data-expr') || (el.querySelector('.eq-b-expr') || {}).textContent);
        var index = type === 1 ? 0 : (type === 2 ? 1 : 2);
        var isGenerated = el.classList.contains('generated');
        el.classList.remove('eq-bubble', 'is-new');
        el.classList.add('lane-bubble');
        el.style.left = '';
        el.style.top = '';
        laneBodies[index].appendChild(el);
        if (isGenerated && index === 0) {
            var body = laneBodies[0];
            var bodyRect = body.getBoundingClientRect();
            var elRect = el.getBoundingClientRect();
            var rise = Math.max(80, Math.round(bodyRect.bottom - elRect.top + 24));
            var sway = Math.round(-70 + Math.random() * 140);
            var rot = (Math.random() * 8 - 4).toFixed(1);
            var dur = (0.9 + Math.random() * 0.6).toFixed(2);
            el.style.setProperty('--rise', rise + 'px');
            el.style.setProperty('--sway', sway + 'px');
            el.style.setProperty('--rot', rot + 'deg');
            el.style.animationDuration = dur + 's';
            el.classList.add('lane-rise');
            setTimeout(function () {
                el.classList.remove('lane-rise');
                el.style.removeProperty('--rise');
                el.style.removeProperty('--sway');
                el.style.removeProperty('--rot');
                el.style.animationDuration = '';
            }, 1600);
            body.scrollTop = body.scrollHeight;
        } else {
            el.classList.add('lane-pop');
            setTimeout(function () { el.classList.remove('lane-pop'); }, 450);
        }
        updateLaneCounts();
    }

    function organize() {
        organized = true;
        stop();
        stage.classList.add('laned');
        ensureLanes();
        bubbles.forEach(function (b) {
            appendToLane(b.el);
        });
        bubbles = [];
        btn.textContent = '🧩 重新整理';
        renderTotal();
    }

    function scatter() {
        var laneEls = Array.prototype.slice.call(stage.querySelectorAll('.lane-bubble'));
        laneEls.forEach(function (el) {
            el.classList.remove('lane-bubble', 'lane-rise', 'lane-pop');
            el.classList.add('eq-bubble');
            stage.appendChild(el);
        });
        if (lanesEl && lanesEl.parentNode) {
            lanesEl.parentNode.removeChild(lanesEl);
        }
        lanesEl = null;
        laneBodies = [];
        laneCounts = [];
        stage.classList.remove('laned');
        organized = false;
        bubbles = [];
        laneEls.forEach(function (el) {
            var b = {
                el: el,
                x: rand(8, 92),
                y: rand(12, 88),
                vx: rand(-0.06, 0.06),
                vy: rand(-0.05, 0.05)
            };
            paint(b);
            bubbles.push(b);
        });
        btn.textContent = '🧩 开始整理';
        renderTotal();
        start();
    }

    function randomExpression() {
        var a = randomInt(1, 100);
        var b = randomInt(1, 100);
        var c = randomInt(1, 100);
        return a + '×(' + b + '+' + c + ')=' + a + '×' + b + '+' + a + '×' + c;
    }

    function generateOne(pop) {
        var expr = randomExpression();
        var el = createBubbleEl({ expression: expr, generated: true, correct: true });
        generatedCount++;
        if (organized) {
            appendToLane(el);
        } else {
            addBubble(el, true);
        }
        renderTotal();
        if (pop) {
            el.classList.add('is-new');
            setTimeout(function () { el.classList.remove('is-new'); }, 1200);
        }
    }

    function startStream() {
        if (streamTimer) return;
        streamTimer = setInterval(function () {
            if (document.hidden) return;
            generateOne(true);
        }, 800);
    }

    function stopStream() {
        if (streamTimer) {
            clearInterval(streamTimer);
            streamTimer = null;
        }
    }

    var generating = false;
    var everGenerated = false;

    function updateGenButton() {
        if (!btnGen) return;
        if (generating) {
            btnGen.textContent = '⏹ 火速生成中，停止生成';
        } else if (everGenerated) {
            btnGen.textContent = '▶ 继续生成';
        } else {
            btnGen.textContent = '✨ 等式生成';
        }
    }

    // 初始化已有气泡
    Array.prototype.forEach.call(stage.querySelectorAll('.eq-bubble'), function (el) {
        var expr = el.querySelector('.eq-b-expr');
        el.setAttribute('data-expr', expr ? expr.textContent : '');
        addBubble(el, false);
    });
    start();
    renderTotal();

    btn.addEventListener('click', function () {
        if (organized) {
            scatter();
        } else {
            organize();
        }
    });

    if (btnGen) {
        btnGen.addEventListener('click', function () {
            if (generating) {
                stopStream();
                generating = false;
                updateGenButton();
                return;
            }
            if (!everGenerated) {
                everGenerated = true;
                for (var i = 0; i < 24; i++) {
                    generateOne(false);
                }
            } else {
                generateOne(true);
            }
            generating = true;
            startStream();
            updateGenButton();
        });
        updateGenButton();
    }

    // ---------- 自动拉取新提交 ----------
    function poll() {
        if (document.hidden) return;
        fetch(ctx + 'equation/admin/answers?sinceId=' + maxId, {
            credentials: 'same-origin',
            headers: { 'Accept': 'application/json' }
        }).then(function (r) {
            return r.json();
        }).then(function (data) {
            if (!data || !data.success) return;
            maxId = data.maxId || maxId;
            dbTotal = Number(data.total) || dbTotal;

            var items = data.items || [];
            items.forEach(function (item) {
                var el = createBubbleEl(item);
                if (organized) {
                    el.setAttribute('data-expr', item.expression || '');
                    appendToLane(el);
                } else {
                    addBubble(el, true);
                }
            });
            renderTotal();
        }).catch(function () {
            // 轮询失败忽略，下一轮再试
        });
    }

    pollTimer = setInterval(poll, 15000);

    document.addEventListener('visibilitychange', function () {
        if (!document.hidden) poll();
    });

    window.addEventListener('beforeunload', function () {
        if (pollTimer) clearInterval(pollTimer);
        if (streamTimer) clearInterval(streamTimer);
    });
})();
