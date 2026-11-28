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

    document.querySelectorAll('[data-zoom]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            openLightbox(btn);
        });
    });

    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    if (lightbox) {
        lightbox.addEventListener('click', function (e) {
            if (e.target === lightbox) closeLightbox();
        });
    }
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && lightbox.classList.contains('open')) closeLightbox();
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
            var values = checkedValues();
            if (!values.length) {
                showModal('😯', '先选一个你心中的答案哦～');
                return;
            }
            showModal('🎉', '你选择了：' + values.join('、') + '（演示版，暂未保存到后台）');
        });
    }

    updateSelected();
})();
