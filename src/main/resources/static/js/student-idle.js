(function () {
    'use strict';

    // 正式：2 小时无操作后提醒
    var IDLE_MS = window.STUDENT_IDLE_MS || (2 * 60 * 60 * 1000);
    var lastActivity = Date.now();
    var shown = false;
    var mask = null;
    var button = null;
    var checkTimer = null;

    function build() {
        if (mask) return;
        mask = document.createElement('div');
        mask.className = 'student-idle-mask';
        mask.setAttribute('aria-hidden', 'true');

        var card = document.createElement('div');
        card.className = 'student-idle-card';
        card.setAttribute('role', 'dialog');
        card.setAttribute('aria-modal', 'true');
        card.setAttribute('aria-label', '继续闯关');

        var emoji = document.createElement('div');
        emoji.className = 'student-idle-emoji';
        emoji.textContent = '🚀';

        var tip = document.createElement('div');
        tip.className = 'student-idle-text';
        tip.textContent = '准备好了吗？开始我们今天的闯关之旅';

        button = document.createElement('button');
        button.type = 'button';
        button.className = 'student-idle-btn';
        button.textContent = '点击我，开始闯关';
        button.addEventListener('click', function () {
            var ctx = document.body.getAttribute('data-ctx') || '/';
            if (ctx.charAt(ctx.length - 1) !== '/') ctx += '/';
            var target = ctx + 'journey';
            var path = window.location.pathname.replace(/\/+$/, '');
            if (path === target.replace(/\/+$/, '')) {
                window.location.reload();
            } else {
                window.location.href = target;
            }
        });

        card.appendChild(emoji);
        card.appendChild(tip);
        card.appendChild(button);
        mask.appendChild(card);
        document.body.appendChild(mask);
    }

    function show() {
        if (shown) return;
        shown = true;
        build();
        mask.classList.add('open');
        mask.setAttribute('aria-hidden', 'false');
        try {
            button.focus({ preventScroll: true });
        } catch (e) {
            button.focus();
        }
    }

    function markActivity() {
        if (shown) return;
        lastActivity = Date.now();
    }

    function check() {
        if (shown) return;
        if (Date.now() - lastActivity >= IDLE_MS) {
            show();
        }
    }

    function init() {
        build();
        lastActivity = Date.now();

        var events = ['pointerdown', 'pointermove', 'touchstart', 'keydown', 'click'];
        events.forEach(function (name) {
            document.addEventListener(name, markActivity, { passive: true });
        });
        document.addEventListener('scroll', markActivity, { passive: true, capture: true });
        document.addEventListener('visibilitychange', function () {
            if (!document.hidden) check();
        });
        checkTimer = setInterval(check, 1000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.addEventListener('pagehide', function () {
        if (checkTimer) {
            clearInterval(checkTimer);
            checkTimer = null;
        }
    });
    window.addEventListener('pageshow', function () {
        if (!checkTimer) {
            checkTimer = setInterval(check, 1000);
        }
        check();
    });
})();
