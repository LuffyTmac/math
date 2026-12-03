(function () {
    'use strict';

    function pad(n) {
        return n < 10 ? '0' + n : String(n);
    }

    document.querySelectorAll('[data-countdown-minutes]').forEach(function (el) {
        var minutes = parseInt(el.getAttribute('data-countdown-minutes'), 10);
        if (!minutes || minutes <= 0) return;

        var remaining = minutes * 60;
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
