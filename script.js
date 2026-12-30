const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('main-nav');

if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
        navLinks.classList.toggle('active');
    });
}

(function initHomePage() {
    const store = window.TreatTimeStore;
    if (!store) return;

    const dishGrid = document.getElementById('homeDishGrid');
    const sliderViewport = document.getElementById('foodSliderViewport');
    const sliderTrack = document.getElementById('foodSliderTrack');
    const toggleBtn = document.getElementById('showcaseToggleBtn');
    const baseSliderHtml = sliderTrack ? sliderTrack.innerHTML : '';

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function renderPublishedDishes() {
        if (!dishGrid) return;
        const allMeals = store.getMeals().filter((m) => m.available !== false);
        const featuredMeals = allMeals.filter((meal) => meal.featured);
        const displayMeals = (featuredMeals.length > 0 ? featuredMeals : allMeals).slice(0, 4);

        if (displayMeals.length === 0) {
            dishGrid.innerHTML = `
                <div class="dish-empty-state">
                    <h3>Menu Coming Soon</h3>
                    <p>Our chef is curating today's fresh dishes. Check back shortly or message us on WhatsApp to order.</p>
                </div>
            `;
        } else {
            dishGrid.innerHTML = displayMeals
                .map((meal) => {
                    const safeName = escapeHtml(meal.name);
                    const safeType = escapeHtml(meal.type || 'Chef Special');
                    const safeDesc = escapeHtml(meal.description || 'Freshly prepared with love.');
                    const priceText = store.formatNaira(meal.price);
                    const proteinHint = meal.allowProteins !== false ? 'Pick your protein' : 'Per plate';
                    return `
                        <div class="dish-card">
                            <img src="${meal.image}" alt="${safeName}">
                            <div class="dish-body">
                                <span class="dish-type-pill">${safeType}</span>
                                <h4>${safeName}</h4>
                                <p class="dish-desc">${safeDesc}</p>
                                <div class="dish-meta">
                                    <span class="rating">${proteinHint}</span>
                                    <span class="price">${priceText} <small>/ plate</small></span>
                                </div>
                                <a href="menu.html" class="btn btn-primary btn-block">Pick Protein &amp; Order</a>
                            </div>
                        </div>
                    `;
                })
                .join('');
        }
    }

    function renderFoodShowcase() {
        if (!sliderTrack) return;
        const publishedMeals = store.getMeals().filter((m) => m.image && m.available !== false);
        let combined = baseSliderHtml;
        if (publishedMeals.length > 0) {
            const dynamicCards = publishedMeals.slice(0, 8).map((meal) => {
                const safeName = escapeHtml(meal.name);
                const safeType = escapeHtml(meal.type || 'Published Dish');
                return `
                    <figure class="food-slide-card">
                        <img src="${meal.image}" alt="${safeName}">
                        <figcaption><span>${safeType}</span><strong>${safeName}</strong></figcaption>
                    </figure>
                `;
            }).join('');
            combined = dynamicCards + baseSliderHtml;
        }
        // Duplicate track contents once so translate3d(-50%) loops seamlessly
        sliderTrack.innerHTML = combined + combined;
    }

    async function loadLiveHomeData() {
        if (store.getMeals().length > 0) {
            renderPublishedDishes();
            renderFoodShowcase();
        }
        await store.fetchMeals();
        renderPublishedDishes();
        renderFoodShowcase();
    }

    if (sliderViewport && toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            const paused = sliderViewport.classList.toggle('is-paused');
            toggleBtn.setAttribute('aria-pressed', String(paused));
            toggleBtn.textContent = paused ? 'Play Slide' : 'Pause Slide';
        });
    }

    // Concierge Catering Inquiry form -> Mail (mailto)
    const bookForm = document.querySelector('.book-form');
    if (bookForm) {
        bookForm.addEventListener('submit', (event) => {
            event.preventDefault();
            const inputs = bookForm.querySelectorAll('input, select, textarea');
            const name = inputs[0]?.value.trim() || '';
            const email = inputs[1]?.value.trim() || '';
            const phone = inputs[2]?.value.trim() || '';
            const service = inputs[3]?.value || 'Not specified';
            const date = inputs[4]?.value || 'Not specified';
            const time = inputs[5]?.value || 'Not specified';
            const notes = inputs[6]?.value.trim() || 'None';

            const subject = `Small Chops / Event Catering Inquiry - ${name || 'New Client'}`;
            const body = [
                `Hello ${store.BRAND_CONFIG.name},`,
                '',
                `Small Chops / Event Catering Inquiry:`,
                `Name: ${name}`,
                `Email: ${email}`,
                `Phone: ${phone || 'Not provided'}`,
                `Catering Service: ${service}`,
                `Event Date: ${date}`,
                `Event Time: ${time}`,
                `Event Details: ${notes}`
            ].join('\n');

            const mailtoUrl = `mailto:${store.BRAND_CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
            window.location.href = mailtoUrl;

            let statusEl = bookForm.querySelector('.form-status-msg');
            if (!statusEl) {
                statusEl = document.createElement('div');
                statusEl.className = 'form-status-msg';
                bookForm.appendChild(statusEl);
            }
            statusEl.textContent = `Opening your email app to send this inquiry to ${store.BRAND_CONFIG.email}!`;
            bookForm.reset();
        });
    }

    // Newsletter form feedback
    const newsletterForm = document.querySelector('.newsletter-form');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', (event) => {
            event.preventDefault();
            const emailInput = newsletterForm.querySelector('input[type="email"]');
            const emailVal = emailInput ? emailInput.value.trim() : '';
            if (!emailVal) return;

            let msg = newsletterForm.parentElement.querySelector('.newsletter-msg');
            if (!msg) {
                msg = document.createElement('p');
                msg.className = 'newsletter-msg';
                msg.style.marginTop = '8px';
                msg.style.color = '#E9B44C';
                msg.style.fontSize = '13px';
                newsletterForm.parentElement.appendChild(msg);
            }
            msg.textContent = `Thanks for subscribing to ${store.BRAND_CONFIG.name} updates!`;
            newsletterForm.reset();
        });
    }

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            loadLiveHomeData();
        }
    });

    loadLiveHomeData();
})();
