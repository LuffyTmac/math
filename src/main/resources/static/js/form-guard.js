/**
 * 全局表单防抖：
 *  - 同一表单只允许提交一次（重复提交直接拦截）
 *  - 提交后禁用所有提交按钮，避免连点
 *  - 保留被点击按钮的 name/value（例如 saveAction=DRAFT/PUBLISH）
 *  - 支持 data-loading-text 自定义“提交中”文案
 */
(function () {
    'use strict';

    document.addEventListener('submit', function (e) {
        var form = e.target;
        if (!form || form.tagName !== 'FORM') return;
        if (e.defaultPrevented) return;

        if (form.getAttribute('data-submitting') === '1') {
            e.preventDefault();
            return;
        }
        form.setAttribute('data-submitting', '1');

        var submitter = e.submitter || null;
        if (submitter && submitter.name) {
            var hidden = document.createElement('input');
            hidden.type = 'hidden';
            hidden.name = submitter.name;
            hidden.value = submitter.value;
            form.appendChild(hidden);
        }

        var buttons = form.querySelectorAll('button[type="submit"], input[type="submit"]');
        Array.prototype.forEach.call(buttons, function (btn) {
            btn.disabled = true;
            btn.classList.add('is-submitting');
            if (btn.tagName === 'BUTTON') {
                var loadingText = btn.getAttribute('data-loading-text');
                if (loadingText) {
                    btn.textContent = loadingText;
                }
            }
        });
    });
})();
