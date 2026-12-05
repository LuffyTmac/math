(function () {
    'use strict';

    function pad(n) {
        return n < 10 ? '0' + n : String(n);
    }

    document.querySelectorAll('[data-countdown-minutes], [data-countdown-seconds]').forEach(function (el) {
        var minutes = parseInt(el.getAttribute('data-countdown-minutes'), 10);
        var seconds = parseInt(el.getAttribute('data-countdown-seconds'), 10);
        var remaining = seconds > 0 ? seconds : (minutes > 0 ? minutes * 60 : 0);
        if (remaining <= 0) return;

        var timer = null;

        function render() {
            if (remaining <= 0) {
                el.textContent = '时间到啦~';
                el.classList.add('done');
                if (timer) {
                    clearInterval(timer);
                    timer = null;
                }
                return;
            }
            el.textContent = '倒计时 ' + pad(Math.floor(remaining / 60)) + ':' + pad(remaining % 60);
            remaining--;
        }

        render();
        timer = setInterval(render, 1000);
    });
})();
