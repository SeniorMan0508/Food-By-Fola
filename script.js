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

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Hydrate Today's Published Menu section from shared store
    const dishGrid = document.getElementById('homeDishGrid');
    if (dishGrid) {
        const allMeals = store.getMeals();
        const featuredMeals = allMeals.filter((meal) => meal.featured);
        const displayMeals = (featuredMeals.length > 0 ? featuredMeals : allMeals).slice(0, 4);

        if (displayMeals.length === 0) {
            dishGrid.innerHTML = `
                <div class="dish-empty-state">
                    <h3>Menu Coming Soon</h3>
                    <p>Our chef is curating today's fresh dishes. Publish meals with pictures, prices, and descriptions.</p>
                </div>
            `;
        } else {
            dishGrid.innerHTML = displayMeals
                .map((meal) => {
                    const safeName = escapeHtml(meal.name);
                    const safeType = escapeHtml(meal.type || 'Chef Special');
                    const safeDesc = escapeHtml(meal.description || 'Freshly prepared with love.');
                    const priceText = store.formatNaira(meal.price);
                    return `
                        <div class="dish-card">
                            <img src="${meal.image}" alt="${safeName}">
                            <div class="dish-body">
                                <span class="dish-type-pill">${safeType}</span>
                                <h4>${safeName}</h4>
                                <p class="dish-desc">${safeDesc}</p>
                                <div class="dish-meta">
                                    <span class="rating">Freshly Made</span>
                                    <span class="price">${priceText}</span>
                                </div>
                                <button type="button" class="btn btn-primary btn-block home-order-btn" data-id="${escapeHtml(meal.id)}">Order From Menu</button>
                            </div>
                        </div>
                    `;
                })
                .join('');

            dishGrid.querySelectorAll('.home-order-btn').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const meal = allMeals.find((m) => m.id === btn.dataset.id);
                    if (meal) {
                        const cart = store.getCart();
                        cart.push({
                            id: meal.id,
                            name: meal.name,
                            type: meal.type,
                            price: meal.price
                        });
                        store.saveCart(cart);
                    }
                    window.location.href = 'menu.html?added=1';
                });
            });
        }
    }

    // Concierge Order / Inquiry form -> WhatsApp message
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

            const message = [
                `Hello ${store.BRAND_CONFIG.name}!`,
                `New Order / Package Inquiry:`,
                `Name: ${name}`,
                `Email: ${email}`,
                `Phone: ${phone || 'Not provided'}`,
                `Service: ${service}`,
                `Date: ${date}`,
                `Time: ${time}`,
                `Notes: ${notes}`
            ].join('\n');

            const waUrl = `https://wa.me/${store.BRAND_CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
            window.open(waUrl, '_blank', 'noopener');

            let statusEl = bookForm.querySelector('.form-status-msg');
            if (!statusEl) {
                statusEl = document.createElement('div');
                statusEl.className = 'form-status-msg';
                bookForm.appendChild(statusEl);
            }
            statusEl.textContent = `Opening WhatsApp to send your request to ${store.BRAND_CONFIG.name} (${store.BRAND_CONFIG.phoneDisplay})!`;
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

    // Sliding food showcase: merge admin-published meals (if any), clone once for seamless loop, and wire Play/Pause
    const sliderViewport = document.getElementById('foodSliderViewport');
    const sliderTrack = document.getElementById('foodSliderTrack');
    const toggleBtn = document.getElementById('showcaseToggleBtn');

    if (sliderViewport && sliderTrack) {
        const publishedMeals = store.getMeals().filter((m) => m.image);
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
            sliderTrack.innerHTML = dynamicCards + sliderTrack.innerHTML;
        }

        // Duplicate track contents once so translate3d(-50%) loops seamlessly
        sliderTrack.innerHTML += sliderTrack.innerHTML;

        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                const paused = sliderViewport.classList.toggle('is-paused');
                toggleBtn.setAttribute('aria-pressed', String(paused));
                toggleBtn.textContent = paused ? 'Play Slide' : 'Pause Slide';
            });
        }
    }
})();
