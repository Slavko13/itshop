/* Single Distribution Scripts */

document.addEventListener('DOMContentLoaded', () => {
    const initGallery = () => {
        const thumbsElement = document.querySelector('.distrib-card__gallery .product-gallery__thumbs');
        const mainElement = document.querySelector('.distrib-card__gallery .product-gallery__main');

        if (!thumbsElement || !mainElement) return;

        const thumbsSwiper = new Swiper(thumbsElement, {
            direction: 'vertical',
            slidesPerView: 4,
            spaceBetween: 14,
            watchOverflow: true,
            watchSlidesProgress: true,
            freeMode: true,
            navigation: {
                nextEl: '.product-gallery__thumbs .swiper-button-next',
                prevEl: '.product-gallery__thumbs .swiper-button-prev',
            },
            breakpoints: {
                0: { slidesPerView: 3, direction: 'horizontal' },
                480: { slidesPerView: 4, direction: 'horizontal' },
                768: { slidesPerView: 5, direction: 'vertical' }
            }
        });

        const mainSwiper = new Swiper(mainElement, {
            spaceBetween: 10,
            thumbs: {
                swiper: thumbsSwiper
            }
        });

        if (typeof Fancybox !== 'undefined') {
            Fancybox.bind('[data-fancybox="product"]', {
                // Fancybox options
            });
        }
    };

    initGallery();

    const picker = document.querySelector('[data-distribution-picker]');
    if (picker) {
        let files = [];
        try {
            files = JSON.parse(picker.dataset.files || '[]');
        } catch (error) {
            files = [];
        }

        const groups = [...picker.querySelectorAll('[data-picker-group]')];
        const state = {};
        const summary = picker.querySelector('[data-picker-summary]');
        const source = picker.querySelector('[data-picker-source]');
        const format = picker.querySelector('[data-picker-format]');
        const download = picker.querySelector('[data-picker-download]');
        const protectedCopy = picker.querySelector('[data-picker-protected]');

        const choose = (group, value) => {
            state[group.dataset.pickerGroup] = value;
            group.querySelectorAll('[data-picker-value]').forEach((button) => {
                const active = button.dataset.pickerValue === value;
                button.classList.toggle('is-active', active);
                button.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
        };

        const render = () => {
            const selected = files.find((file) => Object.entries(state).every(([key, value]) => !value || file[key] === value)) || files[0];
            if (!selected) return;
            const parts = [selected.language, selected.architecture, selected.format].filter(Boolean);
            if (summary) summary.textContent = parts.join(' · ');
            if (source) source.textContent = selected.source || 'Проверенный источник';
            if (format) format.textContent = selected.format || '';
            if (download) {
                download.hidden = selected.protected || !selected.url;
                download.href = selected.url || '#';
            }
            if (protectedCopy) protectedCopy.hidden = !(selected.protected || !selected.url);
        };

        groups.forEach((group) => {
            const first = group.querySelector('[data-picker-value]');
            if (!first) return;
            choose(group, first.dataset.pickerValue || '');
            group.addEventListener('click', (event) => {
                const button = event.target.closest('[data-picker-value]');
                if (!button) return;
                choose(group, button.dataset.pickerValue || '');
                render();
            });
        });
        render();
    }
});
