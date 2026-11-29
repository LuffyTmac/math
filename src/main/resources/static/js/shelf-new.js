(function () {
    'use strict';

    var lightbox = document.getElementById('snLightbox');
    var lightboxImg = document.getElementById('snLightboxImg');
    var lightboxLabel = document.getElementById('snLightboxLabel');
    var lightboxClose = document.getElementById('snLightboxClose');

    var modalMask = document.getElementById('snModalMask');
    var modalEmoji = document.getElementById('snModalEmoji');
    var modalText = document.getElementById('snModalText');
    var modalOk = document.getElementById('snModalOk');

    var selectedEl = document.getElementById('snSelected');
    var submitBtn = document.getElementById('snSubmit');

    function openLightbox(btn) {
        var src = btn.getAttribute('data-src');
        var label = btn.getAttribute('data-label') || '';
        if (!src) return;
        lightboxImg.src = src;
        lightboxLabel.textContent = label;
        lightbox.classList.add('open');
        lightbox.setAttribute('aria-hidden', 'false');
    }

    function closeLightbox() {
        lightbox.classList.remove('open');
        lightbox.setAttribute('aria-hidden', 'true');
    }

    // 题目大图：整屏大图
    document.querySelectorAll('.sn-main-zoom').forEach(function (btn) {
        btn.addEventListener('click', function () {
            openLightbox(btn);
        });
    });

    // 选项缩略图：只在右侧栏内放大，方便和左侧题目图对比
    var inlineZoom = document.getElementById('snInlineZoom');
    var inlineImg = document.getElementById('snInlineImg');
    var inlineLabel = document.getElementById('snInlineLabel');
    var inlineClose = document.getElementById('snInlineClose');

    function openInline(btn) {
        var src = btn.getAttribute('data-src');
        if (!src || !inlineZoom) return;
        inlineImg.src = src;
        inlineLabel.textContent = btn.getAttribute('data-label') || '';
        inlineZoom.classList.add('open');
        inlineZoom.setAttribute('aria-hidden', 'false');
    }
    function closeInline() {
        if (!inlineZoom) return;
        inlineZoom.classList.remove('open');
        inlineZoom.setAttribute('aria-hidden', 'true');
    }

    document.querySelectorAll('.sn-thumb').forEach(function (btn) {
        btn.addEventListener('click', function () {
            openInline(btn);
        });
    });
    if (inlineClose) inlineClose.addEventListener('click', closeInline);
    // 点抽屉外关闭（点另一个缩略图则切换内容，不关闭）
    document.addEventListener('pointerdown', function (e) {
        if (!inlineZoom || !inlineZoom.classList.contains('open')) return;
        if (inlineZoom.contains(e.target)) return;
        if (e.target.closest && e.target.closest('.sn-thumb')) return;
        closeInline();
    }, true);

    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    if (lightbox) {
        lightbox.addEventListener('click', function (e) {
            if (e.target === lightbox) closeLightbox();
        });
    }
    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        if (lightbox.classList.contains('open')) closeLightbox();
        closeInline();
    });

    function checkedValues() {
        return Array.prototype.map.call(
            document.querySelectorAll('.sn-check input:checked'),
            function (i) { return i.value; }
        );
    }

    function updateSelected() {
        var values = checkedValues();
        selectedEl.textContent = '已选 ' + values.length + ' 项';
    }

    document.querySelectorAll('.sn-check input').forEach(function (input) {
        input.addEventListener('change', updateSelected);
    });

    function showModal(emoji, text) {
        modalEmoji.textContent = emoji;
        modalText.textContent = text;
        modalMask.classList.add('open');
        modalMask.setAttribute('aria-hidden', 'false');
    }
    function closeModal() {
        modalMask.classList.remove('open');
        modalMask.setAttribute('aria-hidden', 'true');
    }
    if (modalOk) modalOk.addEventListener('click', closeModal);
    if (modalMask) {
        modalMask.addEventListener('click', function (e) {
            if (e.target === modalMask) closeModal();
        });
    }

    if (submitBtn) {
        submitBtn.addEventListener('click', function () {
            if (submitBtn.disabled) return;
            var values = checkedValues();
            if (!values.length) {
                showModal('😯', '先选一个你心中的答案哦～');
                return;
            }

            var ctx = document.body.getAttribute('data-ctx') || '/';
            if (ctx.charAt(ctx.length - 1) !== '/') ctx += '/';

            var oldText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = '提交中…';

            fetch(ctx + 'learn/shelf-new/submit', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json;charset=UTF-8' },
                body: JSON.stringify({ choices: values })
            }).then(function (resp) {
                return resp.json();
            }).then(function (data) {
                if (data && data.success) {
                    showModal('🎉', data.message || ('已提交：' + values.join('、')));
                } else {
                    showModal('😯', (data && data.message) || '提交失败，再试一次吧～');
                }
            }).catch(function () {
                showModal('😯', '提交没成功，检查网络后再试试～');
            }).finally(function () {
                submitBtn.disabled = false;
                submitBtn.textContent = oldText;
            });
        });
    }

    updateSelected();
})();
