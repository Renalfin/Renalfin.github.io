const UI = {
            views: ['main', 'drinks', 'desserts'],
            activeMainView: 'main',
            isPageTurning: false,
            swipeStart: null,
            
            toggleLang: () => document.getElementById('lang-dropdown').classList.toggle('is-open'),
            
            setLang: (code, iconId) => {
                document.getElementById('lang-text').innerText = code;
                const langIcon = document.getElementById('lang-icon-use');
                langIcon.setAttribute('href', `#${iconId}`);
                langIcon.setAttributeNS('http://www.w3.org/1999/xlink', 'href', `#${iconId}`);
                UI.toggleLang();
            },

            switchMainView: function(target) {
                if (this.isPageTurning || target === this.activeMainView) return;

                const current = this.activeMainView;
                const currentEl = document.getElementById(`view-${current}`);
                const nextEl = document.getElementById(`view-${target}`);
                const direction = this.views.indexOf(target) > this.views.indexOf(current) ? 'forward' : 'back';

                this.setMainNavState(target);
                this.animatePageTurn(currentEl, nextEl, direction, () => {
                    this.activeMainView = target;
                });
            },

            switchSubView: function(parentView, targetSubViewId) {
                const parentEl = document.getElementById(`view-${parentView}`);
                const currentSubView = parentEl.querySelector('.subview:not(.hidden)');
                if (this.isPageTurning || !currentSubView || currentSubView.id === targetSubViewId) return;
                
                const navContainer = document.getElementById(`nav-${parentView}-tabs`);
                const chips = navContainer.querySelectorAll('.subnav__btn');
                const chipList = Array.from(chips);
                const currentIndex = chipList.findIndex(chip => chip.dataset.target === currentSubView.id);
                const targetIndex = chipList.findIndex(chip => chip.dataset.target === targetSubViewId);
                const direction = targetIndex > currentIndex ? 'forward' : 'back';

                chips.forEach(chip => {
                    if (chip.dataset.target === targetSubViewId) {
                        chip.classList.add('subnav__btn--active');
                    } else {
                        chip.classList.remove('subnav__btn--active');
                    }
                });

                this.animatePageTurn(currentSubView, document.getElementById(targetSubViewId), direction);
            },

            setMainNavState: function(target) {
                this.views.forEach(view => {
                    const btn = document.getElementById(`nav-btn-${view}`);
                    const icon = btn.querySelector('.material-symbols-outlined');

                    if (view === target) {
                        btn.classList.add('bottom-nav__btn--active');
                        icon.style.fontVariationSettings = "'FILL' 1";
                    } else {
                        btn.classList.remove('bottom-nav__btn--active');
                        icon.style.fontVariationSettings = "'FILL' 0";
                    }
                });
            },

            animatePageTurn: function(currentEl, nextEl, direction, onComplete) {
                if (!currentEl || !nextEl) return;

                const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                const outClass = direction === 'forward' ? 'page-turn-out-forward' : 'page-turn-out-back';
                const inClass = direction === 'forward' ? 'page-turn-in-forward' : 'page-turn-in-back';

                if (reduceMotion) {
                    currentEl.classList.add('hidden');
                    nextEl.classList.remove('hidden');
                    if (typeof onComplete === 'function') onComplete();
                    return;
                }

                this.isPageTurning = true;
                document.body.classList.add('page-turn-lock');

                nextEl.classList.remove('hidden');
                currentEl.classList.add('page-turn-animating', 'page-turn-current', outClass);
                nextEl.classList.add('page-turn-animating', 'page-turn-next', inClass);

                window.setTimeout(() => {
                    currentEl.classList.add('hidden');
                    currentEl.classList.remove('page-turn-animating', 'page-turn-current', outClass);
                    nextEl.classList.remove('page-turn-animating', 'page-turn-next', inClass);

                    requestAnimationFrame(() => {
                        document.body.classList.remove('page-turn-lock');
                        this.isPageTurning = false;

                        if (typeof onComplete === 'function') onComplete();
                    });
                }, 1020);
            },

            initSwipeNavigation: function() {
                const container = document.querySelector('.container');
                if (!container) return;

                container.addEventListener('touchstart', (e) => {
                    if (this.isPageTurning || e.touches.length !== 1) return;
                    if (e.target.closest('button, a, .subnav, .lightbox, .welcome-popup')) return;

                    const touch = e.touches[0];
                    this.swipeStart = {
                        x: touch.clientX,
                        y: touch.clientY,
                        time: Date.now()
                    };
                }, { passive: true });

                container.addEventListener('touchend', (e) => {
                    if (!this.swipeStart || e.changedTouches.length !== 1) return;

                    const touch = e.changedTouches[0];
                    const deltaX = touch.clientX - this.swipeStart.x;
                    const deltaY = touch.clientY - this.swipeStart.y;
                    const elapsed = Date.now() - this.swipeStart.time;
                    this.swipeStart = null;

                    const minDistance = 56;
                    const maxDuration = 700;
                    const horizontalIntent = Math.abs(deltaX) > Math.abs(deltaY) * 1.35;

                    if (Math.abs(deltaX) < minDistance || elapsed > maxDuration || !horizontalIntent) return;

                    this.handleHorizontalSwipe(deltaX < 0 ? 'forward' : 'back');
                }, { passive: true });
            },

            handleHorizontalSwipe: function(direction) {
                if (this.isPageTurning) return;

                const activeView = this.activeMainView;
                const navContainer = document.getElementById(`nav-${activeView}-tabs`);
                if (!navContainer) {
                    this.switchAdjacentMainView(direction);
                    return;
                }

                const chips = Array.from(navContainer.querySelectorAll('.subnav__btn'));
                const parentEl = document.getElementById(`view-${activeView}`);
                const currentSubView = parentEl ? parentEl.querySelector('.subview:not(.hidden)') : null;
                const currentIndex = currentSubView
                    ? chips.findIndex(chip => chip.dataset.target === currentSubView.id)
                    : -1;

                if (currentIndex === -1) return;

                const targetIndex = direction === 'forward' ? currentIndex + 1 : currentIndex - 1;
                const targetChip = chips[targetIndex];

                if (targetChip) {
                    this.switchSubView(activeView, targetChip.dataset.target);
                    targetChip.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
                    return;
                }

                this.switchAdjacentMainView(direction);
            },

            switchAdjacentMainView: function(direction) {
                const currentIndex = this.views.indexOf(this.activeMainView);
                const targetIndex = direction === 'forward' ? currentIndex + 1 : currentIndex - 1;
                const targetView = this.views[targetIndex];

                if (targetView) {
                    this.switchMainView(targetView);
                }
            },

            openLightbox: (src) => {
                document.getElementById('lightbox-img').src = src;
                document.getElementById('lightbox').classList.add('is-active');
            },
            
            closeLightbox: (e) => {
                if (e.target.id === 'lightbox' || e.target.closest('.lightbox__close')) {
                    document.getElementById('lightbox').classList.remove('is-active');
                }
            },

            openWelcome: () => {
                document.getElementById('welcome-popup').classList.add('is-active');
            },

            closeWelcome: () => {
                document.getElementById('welcome-popup').classList.remove('is-active');
            }
        };

        document.addEventListener('DOMContentLoaded', () => {
            document.querySelectorAll('use[href]').forEach(icon => {
                icon.setAttributeNS('http://www.w3.org/1999/xlink', 'href', icon.getAttribute('href'));
            });
            UI.openWelcome();
            UI.initSwipeNavigation();
        });

        document.getElementById('welcome-popup').addEventListener('click', (e) => {
            if (e.target.id === 'welcome-popup') {
                UI.closeWelcome();
            }
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            const btn = document.getElementById('lang-btn');
            const dropdown = document.getElementById('lang-dropdown');
            if (!btn.contains(e.target) && !dropdown.contains(e.target)) {
                dropdown.classList.remove('is-open');
            }
        });
