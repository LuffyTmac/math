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
    var streamStartTimer = null;
    var genAutoStopTimer = null;

    var lanesEl = null;
    var laneBodies = [];
    var laneCounts = [];
    var dbTotal = totalEl ? (parseInt(totalEl.textContent, 10) || 0) : 0;
    var generatedCount = 0;

    var EXPLODE_COUNT = 100;
    var STREAM_COUNT = 4;
    var STREAM_INTERVAL = 1500;
    var MAX_GENERATED = 5000;

    var generating = false;
    var everGenerated = false;
    var streamLaneCursor = 0;
    var dbItems = [];
    var activeBoom = null;
    var dealToken = 0;

    function rand(min, max) {
        return min + Math.random() * (max - min);
    }
    function clamp(v, min, max) {
        return Math.min(max, Math.max(min, v));
    }
    function randomInt(min, max) {
        return Math.floor(min + Math.random() * (max - min + 1));
    }

    function floatSpeedFactor() {
        return document.body.classList.contains('bigscreen-mode') ? 2 : 1;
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
        if (item.generated) {
            el.classList.add('gc-' + (typeof item.color === 'number' ? item.color : 0));
        }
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
        if (!el.classList.contains('generated')) {
            el.style.animationDelay = (-Math.random() * 5).toFixed(2) + 's';
            el.style.animationDuration = (4.8 + Math.random() * 1.8).toFixed(2) + 's';
        }
        var emptyEl = stage.querySelector('.eq-board-empty');
        if (emptyEl) emptyEl.remove();
        var b = {
            el: el,
            x: rand(8, 92),
            y: rand(12, 88),
            vx: rand(-0.10, 0.10) * floatSpeedFactor(),
            vy: rand(-0.08, 0.08) * floatSpeedFactor()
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

    var LANE_META = [{}, {}, {}];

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
        if (totalEl) {
            totalEl.textContent = String(stage.querySelectorAll('.eq-bubble, .lane-bubble').length);
        }
    }

    function scrollLaneToBottom(body) {
        if (document.body.classList.contains('gen-paused')) return;
        // 目标持续更新，动画循环只保留一个；新算式到来时不会重新开始，
        // 而是让 scrollTop 按阻尼曲线连续追赶目标，避免一顿一顿。
        body._laneScrollTarget = Math.max(0, body.scrollHeight - body.clientHeight);
        if (body._laneScrollRaf) return;

        function step() {
            if (!body.isConnected) {
                body._laneScrollRaf = null;
                return;
            }
            var target = body._laneScrollTarget || 0;
            var current = body.scrollTop;
            var diff = target - current;
            if (Math.abs(diff) < 0.6) {
                body.scrollTop = target;
                body._laneScrollRaf = null;
                return;
            }
            var move = diff * 0.10;
            var maxStep = 8;
            if (move > maxStep) move = maxStep;
            if (move < -maxStep) move = -maxStep;
            body.scrollTop = current + move;
            body._laneScrollRaf = requestAnimationFrame(step);
        }
        body._laneScrollRaf = requestAnimationFrame(step);
    }
    function snapLaneToBottom(body) {
        if (!body) return;
        if (body._laneScrollRaf) {
            cancelAnimationFrame(body._laneScrollRaf);
            body._laneScrollRaf = null;
        }
        body.scrollTop = Math.max(0, body.scrollHeight - body.clientHeight);
        body._laneScrollTarget = body.scrollTop;
    }
    function appendToLane(el, targetLane, noRise, atBottom) {
        ensureLanes();
        var index;
        if (typeof targetLane === 'number') {
            index = Math.max(0, Math.min(2, targetLane));
        } else {
            var type = bubbleType(el.getAttribute('data-expr') || (el.querySelector('.eq-b-expr') || {}).textContent);
            index = type === 1 ? 0 : (type === 2 ? 1 : 2);
        }
        var body = laneBodies[index];
        var isGenerated = el.classList.contains('generated');
        el.classList.remove('eq-bubble', 'is-new');
        el.classList.add('lane-bubble');
        el.style.left = '';
        el.style.top = '';

        if (atBottom) {
            body.appendChild(el);
            requestAnimationFrame(function () { scrollLaneToBottom(body); });
            updateLaneCounts();
            renderTotal();
            return;
        }

        if (isGenerated) {
            body.insertBefore(el, body.firstChild);
            if (!noRise) {
                var rise = 40;
                el.style.setProperty('--lane-rise', rise + 'px');
                el.classList.add('lane-rise-up');
                setTimeout(function () { el.classList.remove('lane-rise-up'); }, 700);
            } else {
                el.classList.add('lane-pop');
                setTimeout(function () { el.classList.remove('lane-pop'); }, 400);
            }
            body.scrollTop = 0;
        } else {
            body.appendChild(el);
            el.classList.add('lane-pop');
            setTimeout(function () { el.classList.remove('lane-pop'); }, 450);
        }
        updateLaneCounts();
        renderTotal();
    }

    function setSpecialLaneRow(laneIndex, rowIndex, expression, correct) {
        var body = laneBodies[laneIndex];
        if (!body) return;
        var el = createBubbleEl({ expression: expression, generated: true, correct: correct });
        el.className = 'lane-bubble ' + (correct ? 'ok' : 'bad');
        el.setAttribute('data-expr', expression);
        if (body.children[rowIndex]) {
            body.replaceChild(el, body.children[rowIndex]);
        } else {
            body.appendChild(el);
        }
    }
    function organize() {
        organized = true;
        stop();
        stage.classList.add('laned');
        ensureLanes();

        // 如果正好在爆炸过程中点击整理，直接把这些算式收进甬道
        if (activeBoom) {
            var ab = activeBoom;
            activeBoom = null;
            ab.cancelled = true;
            if (ab.layer && ab.layer.parentNode) ab.layer.parentNode.removeChild(ab.layer);
            fillLanes(ab.entries, true);
        }

        var cursor = 0;
        var dbCursor = 0;
        bubbles.forEach(function (b) {
            if (b.el.classList.contains('generated')) {
                appendToLane(b.el, cursor % 3, true);
                cursor++;
            } else {
                // 数据库中的算式不再按类型分甬道，平均分配到三条甬道
                appendToLane(b.el, dbCursor % 3);
                dbCursor++;
            }
        });
        bubbles = [];
        setSpecialLaneRow(1, 2, '48×(4+6)=48×4+6', false);
        setSpecialLaneRow(2, 3, '12×(4+3)=12×4+12×3', true);
        btn.textContent = '🧩 重新整理';
        updateLaneCounts();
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
                vx: rand(-0.10, 0.10) * floatSpeedFactor(),
                vy: rand(-0.08, 0.08) * floatSpeedFactor()
            };
            paint(b);
            bubbles.push(b);
        });
        btn.textContent = '🧩 开始整理';
        renderTotal();
        start();
    }

    function randomType1() {
        var a = randomInt(1, 100);
        var b = randomInt(1, 100);
        var c = randomInt(1, 100);
        return a + '×(' + b + '+' + c + ')=' + a + '×' + b + '+' + a + '×' + c;
    }
    function randomType2() {
        var a = randomInt(1, 100);
        var b = randomInt(1, 100);
        var c = randomInt(1, 100);
        return '(' + b + '+' + c + ')×' + a + '=' + b + '×' + a + '+' + c + '×' + a;
    }
    function randomType3() {
        var a = randomInt(1, 100);
        var b = randomInt(1, 100);
        var c = randomInt(1, 100);
        var d = randomInt(1, 100);
        var forms = [
            a + '×' + b + '=' + (a * b),
            a + '×' + b + '+' + c + '×' + d + '=' + (a * b + c * d),
            a + '+' + b + '×' + c + '=' + (a + b * c),
            a + '×(' + b + '−' + c + ')=' + a + '×' + b + '−' + a + '×' + c
        ];
        return forms[Math.floor(Math.random() * forms.length)];
    }

    function makeItem() {
        // 生成统一使用 a×(b+c)=a×b+a×c 类型，并随机分配颜色
        return {
            expression: randomType1(),
            generated: true,
            correct: true,
            color: randomInt(0, 5)
        };
    }

    function makeItems(count, forceTypeA) {
        var items = [];
        for (var i = 0; i < count; i++) {
            items.push(makeItem(forceTypeA));
        }
        return items;
    }

    /* ==================== 爆炸动画 ==================== */
    function boom(items) {
        var layer = document.createElement('div');
        layer.className = 'eq-boom-layer';
        stage.appendChild(layer);

        var flash = document.createElement('div');
        flash.className = 'eq-boom-flash';
        layer.appendChild(flash);

        var ring = document.createElement('div');
        ring.className = 'eq-boom-ring';
        layer.appendChild(ring);

        stage.classList.add('boom-shake');
        setTimeout(function () { stage.classList.remove('boom-shake'); }, 700);

        var rect = stage.getBoundingClientRect();
        var w = Math.max(1, rect.width);
        var h = Math.max(1, rect.height);
        var state = { layer: layer, entries: [], cancelled: false, w: w, h: h };
        activeBoom = state;

        items.forEach(function (item, index) {
            var el = document.createElement('div');
            el.className = 'boom-chip';
            if (typeof item.color === 'number') {
                el.classList.add('gc-' + item.color);
            }
            el.setAttribute('data-expr', item.expression || '');
            el.textContent = item.expression;
            layer.appendChild(el);

            var dx = (Math.random() * 2 - 1) * w * 0.46;
            var dy = (Math.random() * 2 - 1) * h * 0.43;
            var rot = (Math.random() * 30 - 15).toFixed(1);
            var dur = 650 + Math.random() * 400;
            el.animate([
                { transform: 'translate(-50%, -50%) scale(.15) rotate(' + rot + 'deg)', opacity: 0 },
                { transform: 'translate(calc(-50% + ' + (dx * 0.7) + 'px), calc(-50% + ' + (dy * 0.7) + 'px)) scale(1.1) rotate(0deg)', opacity: 1, offset: 0.6 },
                { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(1) rotate(0deg)', opacity: 1 }
            ], { duration: dur, easing: 'cubic-bezier(.16,.84,.32,1)', fill: 'forwards' });

            state.entries.push({ el: el, item: item, dx: dx, dy: dy, targetLane: index % 3 });
        });

        setTimeout(function () {
            if (state.cancelled) return;
            state.cancelled = true;
            if (activeBoom === state) activeBoom = null;

            if (organized) {
                dealToLanes(state.entries, state.layer);
            } else {
                landFloating(state);
            }
        }, 650);
    }

    function landFloating(state) {
        var w = state.w;
        var h = state.h;
        state.entries.forEach(function (e) {
            var el = e.el;
            if (el.getAnimations) {
                el.getAnimations().forEach(function (a) { a.cancel(); });
            }
            el.className = 'eq-bubble generated gc-' + (typeof e.item.color === 'number' ? e.item.color : 0);
            el.textContent = '';
            var expr = document.createElement('span');
            expr.className = 'eq-b-expr';
            expr.textContent = e.item.expression;
            el.appendChild(expr);

            var x = clamp(50 + (e.dx / w) * 100, 6, 94);
            var y = clamp(50 + (e.dy / h) * 100, 9, 91);
            el.style.left = x.toFixed(2) + '%';
            el.style.top = y.toFixed(2) + '%';
            el.style.transform = '';
            stage.appendChild(el);
            bubbles.push({
                el: el,
                x: x,
                y: y,
                vx: rand(-0.10, 0.10) * floatSpeedFactor(),
                vy: rand(-0.08, 0.08) * floatSpeedFactor()
            });
            generatedCount++;
        });
        if (state.layer.parentNode) state.layer.parentNode.removeChild(state.layer);
        renderTotal();
        start();
    }

    // 爆炸后均匀飘进三个甬道，落到顶部后成为甬道里的最新一条
    function dealToLanes(entries, layer) {
        var rect = stage.getBoundingClientRect();
        var token = ++dealToken;

        // 先把爆炸到四周的算式定住，然后像发牌一样依次飞进三条甬道
        entries.forEach(function (e) {
            if (e.el.getAnimations) {
                e.el.getAnimations().forEach(function (a) { a.cancel(); });
            }
            e.el.style.transform = 'translate(calc(-50% + ' + e.dx + 'px), calc(-50% + ' + e.dy + 'px)) scale(1)';
        });

        var step = 25;
        entries.forEach(function (e, i) {
            setTimeout(function () {
                if (token !== dealToken) return;
                var body = laneBodies[e.targetLane];
                if (!body) return;

                var br = body.getBoundingClientRect();
                var targetX = br.left - rect.left + br.width * (0.22 + Math.random() * 0.56);
                var targetY = br.bottom - rect.top - 18 - Math.random() * 26;
                var tdx = targetX - rect.width / 2;
                var tdy = targetY - rect.height / 2;

                e.el.animate([
                    { transform: 'translate(calc(-50% + ' + e.dx + 'px), calc(-50% + ' + e.dy + 'px)) scale(1)', opacity: 1 },
                    { transform: 'translate(calc(-50% + ' + tdx + 'px), calc(-50% + ' + tdy + 'px)) scale(.9) rotate(-2deg)', opacity: .95 }
                ], { duration: 380, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });

                setTimeout(function () {
                    if (token !== dealToken) return;
                    if (e.el.parentNode) e.el.parentNode.removeChild(e.el);
                    appendItemToLane(e.item, e.targetLane, true, true);
                    snapLaneToBottom(laneBodies[e.targetLane]);
                }, 400);
            }, i * step);
        });

        setTimeout(function () {
            if (token !== dealToken) return;
            if (layer.parentNode) layer.parentNode.removeChild(layer);
            renderTotal();
        }, entries.length * step + 600);
    }
    function dealStreamBatch(items) {
        // 生成流不再从顶部飞出/放大；直接追加到各甬道最底部，
        // 通过甬道滚动让已有算式缓慢上移。
        var token = dealToken;
        items.forEach(function (item, i) {
            var lane = i % 3;
            setTimeout(function () {
                if (token !== dealToken) return;
                appendItemToLane(item, lane, true, true);
            }, i * 70);
        });
    }
    function fillLanes(entries) {
        // 整理模式下统一生成 a×(b+c) 类型，平均填满三条甬道
        var queues = [[], [], []];
        entries.forEach(function (e, i) {
            queues[i % 3].push(e.item);
        });

        var index = [0, 0, 0];
        function flush() {
            var appended = false;
            for (var lane = 0; lane < 3; lane++) {
                for (var n = 0; n < 32 && index[lane] < queues[lane].length; n++) {
                    appendItemToLane(queues[lane][index[lane]], lane, true);
                    index[lane]++;
                    appended = true;
                }
            }
            updateLaneCounts();
            renderTotal();
            if (index[0] < queues[0].length || index[1] < queues[1].length || index[2] < queues[2].length) {
                setTimeout(flush, appended ? 16 : 0);
            }
        }
        flush();
    }

    function appendItemToLane(item, laneIndex, noRise, atBottom) {
        var el = createBubbleEl(item);
        appendToLane(el, laneIndex, noRise, atBottom);
        generatedCount++;
    }

    function clearLane(index) {
        if (!laneBodies[index]) return;
        laneBodies[index].innerHTML = '';
        generatedCount = stage.querySelectorAll('.generated').length;
        updateLaneCounts();
        renderTotal();
    }

    /* ==================== 生成控制 ==================== */
    function startStream() {
        if (streamTimer) return;
        // 初始爆炸/发牌结束后，甬道先落到最底部；
        // 后续只处理新增算式带来的小幅上移，避免从顶部长途追赶。
        laneBodies.forEach(function (body) {
            body.scrollTop = Math.max(0, body.scrollHeight - body.clientHeight);
            body._laneScrollTarget = body.scrollTop;
        });
        streamTimer = setInterval(function () {
            if (document.hidden) return;
            if (generatedCount >= MAX_GENERATED) {
                stopStream();
                generating = false;
                updateGenButton();
                return;
            }

            if (organized) {
                // 每条甬道新增一批，统一从屏幕中心发牌过去
                dealStreamBatch(makeItems(STREAM_COUNT * 3));
            } else {
                // 漂浮状态：整页每秒新增 5 条
                for (var i = 0; i < STREAM_COUNT; i++) {
                    var el = createBubbleEl(makeItem());
                    generatedCount++;
                    addBubble(el, true);
                }
                renderTotal();
            }
        }, STREAM_INTERVAL);
    }
    function stopStream() {
        if (streamTimer) {
            clearInterval(streamTimer);
            streamTimer = null;
        }
        if (streamStartTimer) {
            clearTimeout(streamStartTimer);
            streamStartTimer = null;
        }
        if (genAutoStopTimer) {
            clearTimeout(genAutoStopTimer);
            genAutoStopTimer = null;
        }
    }
    function stopAllMotion() {
        stopStream();
        dealToken++;
        if (activeBoom) {
            activeBoom.cancelled = true;
            if (activeBoom.layer && activeBoom.layer.parentNode) {
                activeBoom.layer.parentNode.removeChild(activeBoom.layer);
            }
            activeBoom = null;
        }
        stage.classList.remove('boom-shake');
        stage.querySelectorAll('.eq-boom-layer').forEach(function (layer) {
            if (layer.parentNode) layer.parentNode.removeChild(layer);
        });
        laneBodies.forEach(function (body) {
            if (body && body._laneScrollRaf) {
                cancelAnimationFrame(body._laneScrollRaf);
                body._laneScrollRaf = null;
            }
        });
        stop();
        document.body.classList.add('gen-paused');
    }

    function updateGenButton() {
        if (!btnGen) return;
        if (generating) {
            btnGen.textContent = '停止生成';
        } else if (everGenerated) {
            btnGen.textContent = '▶ 继续生成';
        } else {
            btnGen.textContent = '✨ 等式生成';
        }
    }

    var burstTimer = null;

    function queueLaneBurst(items) {
        if (burstTimer) {
            clearTimeout(burstTimer);
            burstTimer = null;
        }
        var queues = [[], [], []];
        items.forEach(function (item, i) {
            queues[i % 3].push(item);
        });
        var index = [0, 0, 0];

        function drip() {
            var appended = false;
            for (var lane = 0; lane < 3; lane++) {
                for (var n = 0; n < 4 && index[lane] < queues[lane].length; n++) {
                    appendItemToLane(queues[lane][index[lane]], lane, false);
                    index[lane]++;
                    appended = true;
                }
            }
            updateLaneCounts();
            renderTotal();
            if (index[0] < queues[0].length
                    || index[1] < queues[1].length
                    || index[2] < queues[2].length) {
                burstTimer = setTimeout(drip, 180);
            } else {
                burstTimer = null;
            }
        }
        drip();
    }

    function startExplosion() {
        document.body.classList.remove('gen-paused');
        stage.classList.add('has-generated');
        // 100 条先全部从屏幕中心炸开；整理状态会在爆炸后发牌进三条甬道
        boom(makeItems(EXPLODE_COUNT));
    }

    function resetBoard() {
        stopStream();
        document.body.classList.remove('gen-paused');
        generating = false;
        everGenerated = false;
        generatedCount = 0;
        streamLaneCursor = 0;

        if (activeBoom) {
            activeBoom.cancelled = true;
            if (activeBoom.layer && activeBoom.layer.parentNode) {
                activeBoom.layer.parentNode.removeChild(activeBoom.layer);
            }
            activeBoom = null;
        }
        if (burstTimer) {
            clearTimeout(burstTimer);
            burstTimer = null;
        }

        dealToken++;
        stop();
        stage.classList.remove('has-generated');
        stage.innerHTML = '';
        lanesEl = null;
        laneBodies = [];
        laneCounts = [];
        organized = false;
        stage.classList.remove('laned');
        bubbles = [];

        // 只恢复数据库中的算式
        dbItems.forEach(function (item) {
            var el = createBubbleEl(item);
            addBubble(el, false);
        });
        if (!dbItems.length) {
            var empty = document.createElement('div');
            empty.className = 'eq-board-empty';
            empty.textContent = '还没有学生提交等式～';
            stage.appendChild(empty);
        }

        btn.textContent = '🧩 开始整理';
        updateGenButton();
        renderTotal();
        start();
    }

    // 初始化已有气泡（同时记录数据库算式，供「重新整理」还原）
    Array.prototype.forEach.call(stage.querySelectorAll('.eq-bubble'), function (el) {
        var expr = el.querySelector('.eq-b-expr');
        var whoEl = el.querySelector('.eq-b-who');
        dbItems.push({
            expression: expr ? expr.textContent : '',
            studentName: whoEl ? whoEl.textContent : '',
            correct: el.classList.contains('ok')
        });
        el.setAttribute('data-expr', expr ? expr.textContent : '');
        addBubble(el, false);
    });
    start();
    renderTotal();

    // ---------- 点击任意算式放大展示（不暂停背景动画） ----------
    var zoomMask = document.getElementById('eqZoom');
    var zoomExpr = document.getElementById('eqZoomExpr');
    var zoomClose = document.getElementById('eqZoomClose');
    var zoomHelp = document.getElementById('eqZoomHelp');
    var zoomTip = document.getElementById('eqZoomTip');
    var zoomGroup = document.querySelector('.eq-zoom-group');
    var zoomCountdown = document.getElementById('eqZoomCountdown');
    var zoomStartBtn = document.getElementById('eqZoomStartDiscuss');
    var zoomCountdownTimer = null;

    function stopZoomCountdown() {
        if (zoomCountdownTimer) {
            clearInterval(zoomCountdownTimer);
            zoomCountdownTimer = null;
        }
    }

    function resetZoomCountdown() {
        stopZoomCountdown();
        if (zoomCountdown) {
            zoomCountdown.textContent = '倒计时 03:00';
            zoomCountdown.classList.remove('done');
            zoomCountdown.hidden = true;
            zoomCountdown.style.display = "none";
        }
        if (zoomStartBtn) {
            zoomStartBtn.disabled = false;
            zoomStartBtn.textContent = '开始讨论';
        }
    }

    function startZoomCountdown() {
        if (!zoomCountdown || zoomCountdownTimer) return;
        if (zoomCountdown) { zoomCountdown.hidden = false; zoomCountdown.style.display = "inline-flex"; }
        if (zoomStartBtn) {
            zoomStartBtn.disabled = true;
            zoomStartBtn.textContent = '讨论中…';
        }
        var remaining = 3 * 60;
        function render() {
            if (remaining <= 0) {
                zoomCountdown.textContent = '时间到啦~';
                zoomCountdown.classList.add('done');
                stopZoomCountdown();
                if (zoomStartBtn) {
                    zoomStartBtn.disabled = false;
                    zoomStartBtn.textContent = '重新开始讨论';
                }
                return;
            }
            var m = Math.floor(remaining / 60);
            var sec = remaining % 60;
            zoomCountdown.textContent = '倒计时 ' + (m < 10 ? '0' + m : m) + ':' + (sec < 10 ? '0' + sec : sec);
            zoomCountdown.classList.remove('done');
            remaining--;
        }
        render();
        zoomCountdownTimer = setInterval(render, 1000);
    }

    function closeZoom() {
        if (!zoomMask) return;
        zoomMask.classList.remove('open');
        zoomMask.setAttribute('aria-hidden', 'true');
        if (zoomTip) zoomTip.classList.remove('open');
        if (zoomHelp) zoomHelp.setAttribute('aria-expanded', 'false');
        if (zoomGroup) zoomGroup.hidden = true;
        stopZoomCountdown();
    }

    if (stage) {
        stage.addEventListener('click', function (e) {
            var bubble = e.target && e.target.closest
                ? e.target.closest('.eq-bubble, .lane-bubble')
                : null;
            if (!bubble || !zoomMask) return;
            var expr = bubble.getAttribute('data-expr');
            if (!expr) {
                var exprEl = bubble.querySelector('.eq-b-expr');
                expr = exprEl ? exprEl.textContent : '';
            }
            if (!expr) return;
            zoomExpr.textContent = expr;
            if (zoomTip) zoomTip.classList.remove('open');
            if (zoomHelp) zoomHelp.setAttribute('aria-expanded', 'false');
            if (zoomGroup) zoomGroup.hidden = true;
            resetZoomCountdown();
            zoomMask.classList.add('open');
            zoomMask.setAttribute('aria-hidden', 'false');
        });
    }
    if (zoomStartBtn) zoomStartBtn.addEventListener('click', startZoomCountdown);
    if (zoomClose) zoomClose.addEventListener('click', closeZoom);
    if (zoomHelp && zoomTip) {
        zoomHelp.addEventListener('click', function () {
            var open = zoomTip.classList.toggle('open');
            zoomHelp.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (zoomGroup) zoomGroup.hidden = !open;
            if (!open) resetZoomCountdown();
        });
    }
    if (zoomMask) {
        zoomMask.addEventListener('click', function (e) {
            if (e.target === zoomMask) closeZoom();
        });
    }
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && zoomMask && zoomMask.classList.contains('open')) closeZoom();
    });
    btn.addEventListener('click', function () {
        if (organized) {
            resetBoard();
        } else {
            organize();
        }
    });

    if (btnGen) {
        btnGen.addEventListener('click', function () {
            if (generating) {
                stopAllMotion();
                generating = false;
                updateGenButton();
                return;
            }
            everGenerated = true;
            generating = true;
            startExplosion();
            if (streamStartTimer) clearTimeout(streamStartTimer);
            streamStartTimer = setTimeout(function () {
                streamStartTimer = null;
                if (!generating || streamTimer) return;
                if (organized) {
                    if (genAutoStopTimer) clearTimeout(genAutoStopTimer);
                    genAutoStopTimer = setTimeout(function () {
                        genAutoStopTimer = null;
                        if (!generating) return;
                        stopAllMotion();
                        generating = false;
                        updateGenButton();
                    }, 5000);
                }
                startStream();
            }, 3700);
            updateGenButton();
        });
        updateGenButton();
    }

    // ---------- 自动拉取新提交 ----------
    // 管理员停留在页面 10 秒后，自动生成 10 个 30 以内的正确等式（仅前端展示，不写数据库）
    var autoFilled = false;
    var AUTO_CORRECT_EXPRESSIONS = [
        '18×(2+1)=18×2+18×1',
        '21×(1+2)=21×1+21×2',
        '24×(1+1)=24×1+24×1',
        '17×(2+2)=17×2+17×2',
        '16×(3+1)=16×3+16×1',
        '14×(2+3)=14×2+14×3',
        '13×(3+2)=13×3+13×2',
        '12×(3+4)=12×3+12×4',
        '27×(1+1)=27×1+27×1',
        '23×(2+1)=23×2+23×1'
    ];
    setTimeout(function () {
        if (autoFilled) return;
        autoFilled = true;
        var autoIndex = 0;

        function emitOne() {
            if (autoIndex >= AUTO_CORRECT_EXPRESSIONS.length) {
                renderTotal();
                return;
            }
            var expr = AUTO_CORRECT_EXPRESSIONS[autoIndex++];
            var el = createBubbleEl({ expression: expr, generated: true, correct: true });
            addBubble(el, true);
            renderTotal();
            if (autoIndex < AUTO_CORRECT_EXPRESSIONS.length) {
                // 每条间隔 1~2 秒，带一点随机性
                setTimeout(emitOne, 1000 + Math.random() * 1000);
            }
        }

        emitOne();
    }, 10000);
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
                dbItems.push(item);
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
