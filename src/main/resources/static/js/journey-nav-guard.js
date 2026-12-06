(function () {
    'use strict';

    var ctx = document.body.getAttribute('data-ctx') || '/';
    if (ctx.charAt(ctx.length - 1) !== '/') ctx += '/';
    var lastJourneyVisible = true;
    var lastStudyVisible = true;
    var checking = false;

    function redirectNow() {
        window.location.replace(lastStudyVisible ? ctx + 'study' : ctx + 'waiting');
    }

    function check() {
        if (checking) return;
        checking = true;
        fetch(ctx + 'student-nav/status', { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
            .then(function (r) { return r.json(); })
            .then(function (data) {
                if (!data) return;
                lastJourneyVisible = data.journeyVisible !== false;
                lastStudyVisible = data.studyVisible !== false;
                if (!lastJourneyVisible) {
                    redirectNow();
                }
            })
            .catch(function () { /* 忽略 */ })
            .then(function () { checking = false; });
    }

    // 点击旅程步骤时，如果已知旅程被隐藏，立即跳转，避免进入步骤页。
    document.addEventListener('click', function (e) {
        var step = e.target && e.target.closest ? e.target.closest('.jstep') : null;
        if (!step) return;
        if (lastJourneyVisible === false) {
            e.preventDefault();
            e.stopPropagation();
            redirectNow();
        }
    }, true);

    check();
    setInterval(check, 2000);
    document.addEventListener('visibilitychange', function () {
        if (!document.hidden) check();
    });
})();
