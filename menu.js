const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('navLinks');

if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
        navLinks.classList.toggle('active');
    });
}

(function initMenuPage() {
    const store = window.TreatTimeStore;
    if (!store) return;

    const menuGrid = document.getElementById('menuGrid');
    const categoryTabs = document.getElementById('categoryTabs');
    const searchInput = document.getElementById('menuSearch');
    const cartCountBtn = document.getElementById('cartCount');
    const cartBadge = document.getElementById('cartBadge');
    const menuToast = document.getElementById('menuToast');

    const cartModal = document.getElementById('cartModal');
    const closeCartModal = document.getElementById('closeCartModal');
    const cartItemsList = document.getElementById('cartItemsList');
    const cartTotalValue = document.getElementById('cartTotalValue');
    const clearCartBtn = document.getElementById('clearCartBtn');
    const checkoutWhatsappBtn = document.getElementById('checkoutWhatsappBtn');
    const customerNameInput = document.getElementById('customerName');
    const customerPhoneInput = document.getElementById('customerPhone');
    const deliveryAddressInput = document.getElementById('deliveryAddress');
    const cartCheckoutError = document.getElementById('cartCheckoutError');

    let activeCategory = 'All';
    let searchQuery = '';
    let cart = store.getCart();

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function showToast(message) {
        if (!menuToast) return;
        menuToast.textContent = message;
        menuToast.hidden = false;
        clearTimeout(showToast._timer);
        showToast._timer = setTimeout(() => {
            menuToast.hidden = true;
        }, 2600);
    }

    function updateCartCount(animate = false) {
        if (cartBadge) {
            cartBadge.textContent = String(cart.length);
        } else if (cartCountBtn) {
            cartCountBtn.textContent = `Cart (${cart.length})`;
        }
        if (animate && cartCountBtn) {
            cartCountBtn.classList.remove('is-bumping');
            void cartCountBtn.offsetWidth;
            cartCountBtn.classList.add('is-bumping');
        }
    }

    function renderCategories(meals) {
        const types = Array.from(new Set(meals.map((m) => m.type).filter(Boolean)));
        const tabs = ['All', ...types];
        if (!tabs.includes(activeCategory)) {
            activeCategory = 'All';
        }

        categoryTabs.innerHTML = tabs
            .map((cat) => {
                const isActive = cat === activeCategory;
                return `<button type="button" class="cat-tab ${isActive ? 'active' : ''}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`;
            })
            .join('');

        categoryTabs.querySelectorAll('.cat-tab').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeCategory = btn.dataset.category;
                renderMenu();
            });
        });
    }

    function getSelectedProteinsForCard(card, availableProteins) {
        const checkedInputs = Array.from(card.querySelectorAll('.protein-checkbox:checked'));
        return checkedInputs
            .map((input) => availableProteins.find((p) => p.id === input.value))
            .filter(Boolean);
    }

    function updateCardLivePrice(card, basePrice, availableProteins) {
        const selected = getSelectedProteinsForCard(card, availableProteins);
        const proteinSum = selected.reduce((sum, p) => sum + (Number(p.price) || 0), 0);
        const totalPlatePrice = (Number(basePrice) || 0) + proteinSum;
        const priceEl = card.querySelector('.meal-price');
        if (priceEl) {
            priceEl.innerHTML = `${store.formatNaira(totalPlatePrice)} <small>/ plate</small>`;
        }
    }

    function renderMenu() {
        const meals = store.getMeals().filter((m) => m.available !== false);
        const availableProteins = store.getProteins().filter((p) => p.available !== false);
        renderCategories(meals);

        const filtered = meals.filter((meal) => {
            const matchesCategory = activeCategory === 'All' || meal.type === activeCategory;
            const q = searchQuery.trim().toLowerCase();
            const matchesSearch =
                !q ||
                meal.name.toLowerCase().includes(q) ||
                (meal.type && meal.type.toLowerCase().includes(q));
            return matchesCategory && matchesSearch;
        });

        if (filtered.length === 0) {
            const emptyHeading = meals.length === 0 ? 'No dishes published yet' : 'No meals match your search';
            const emptyBody = meals.length === 0
                ? 'Our chef will publish fresh dishes with pictures, prices, and descriptions soon.'
                : 'Try another category or search term to find what you are craving.';
            menuGrid.innerHTML = `
                <div class="empty-menu-state">
                    <h3>${emptyHeading}</h3>
                    <p>${emptyBody}</p>
                </div>
            `;
            return;
        }

        menuGrid.innerHTML = filtered
            .map((meal) => {
                const safeId = escapeHtml(meal.id);
                const safeName = escapeHtml(meal.name);
                const safeType = escapeHtml(meal.type || 'Chef Special');
                const safeDesc = escapeHtml(meal.description || '');
                const basePrice = Number(meal.price) || 0;
                const priceText = store.formatNaira(basePrice);
                const showsProteins = meal.allowProteins !== false && availableProteins.length > 0;

                const proteinOptionsHtml = showsProteins
                    ? `
                        <div class="protein-picker">
                            <span class="protein-picker-label">Pick Protein(s) (Optional):</span>
                            <div class="protein-options">
                                ${availableProteins
                                    .map((protein) => `
                                        <label class="protein-option">
                                            <input type="checkbox" class="protein-checkbox" value="${escapeHtml(protein.id)}">
                                            <span>${escapeHtml(protein.name)} (+${store.formatNaira(protein.price)})</span>
                                        </label>
                                    `)
                                    .join('')}
                            </div>
                        </div>
                    `
                    : '';

                return `
                    <div class="menu1" data-meal-id="${safeId}">
                        <span class="meal-type-badge">${safeType}</span>
                        <img src="${meal.image}" alt="${safeName}">
                        <h3>${safeName}</h3>
                        ${safeDesc ? `<p class="meal-desc">${safeDesc}</p>` : ''}
                        ${proteinOptionsHtml}
                        <p class="meal-price">${priceText} <small>/ plate</small></p>
                        <button type="button" class="add-to-cart-btn" data-id="${safeId}">Add Plate To Cart</button>
                    </div>
                `;
            })
            .join('');

        menuGrid.querySelectorAll('.menu1').forEach((card) => {
            const meal = meals.find((m) => m.id === card.dataset.mealId);
            if (!meal) return;

            card.querySelectorAll('.protein-checkbox').forEach((checkbox) => {
                checkbox.addEventListener('change', () => {
                    updateCardLivePrice(card, meal.price, availableProteins);
                });
            });

            const addBtn = card.querySelector('.add-to-cart-btn');
            if (addBtn) {
                addBtn.addEventListener('click', () => {
                    const selectedProteins = meal.allowProteins !== false
                        ? getSelectedProteinsForCard(card, availableProteins)
                        : [];

                    const proteinNames = selectedProteins.map((p) => p.name).sort();
                    const proteinSignature = proteinNames.length > 0 ? proteinNames.join(', ') : 'No Protein';
                    const proteinTotal = selectedProteins.reduce((sum, p) => sum + (Number(p.price) || 0), 0);
                    const unitPrice = (Number(meal.price) || 0) + proteinTotal;
                    const cartKey = `${meal.id}::${proteinSignature}`;

                    cart.push({
                        key: cartKey,
                        id: meal.id,
                        name: meal.name,
                        type: meal.type,
                        basePrice: Number(meal.price) || 0,
                        proteins: selectedProteins.map((p) => ({
                            id: p.id,
                            name: p.name,
                            price: Number(p.price) || 0
                        })),
                        proteinLabel: proteinSignature,
                        price: unitPrice
                    });

                    store.saveCart(cart);
                    updateCartCount(true);
                    const suffix = proteinNames.length > 0 ? ` with ${proteinNames.join(' & ')}` : '';
                    showToast(`Added "${meal.name}" plate${suffix} to cart!`);
                });
            }
        });
    }

    async function loadLiveMenu(showLoadingIfEmpty = false) {
        if (showLoadingIfEmpty && store.getMeals().length === 0) {
            menuGrid.innerHTML = `
                <div class="empty-menu-state">
                    <h3>Loading fresh menu...</h3>
                    <p>Fetching today's plates and protein options.</p>
                </div>
            `;
        } else if (store.getMeals().length > 0) {
            renderMenu();
        }

        const [mealsRes] = await Promise.all([
            store.fetchMeals(),
            store.fetchProteins()
        ]);

        if (!mealsRes.ok && store.getMeals().length === 0) {
            menuGrid.innerHTML = `
                <div class="empty-menu-state">
                    <h3>Could not load menu</h3>
                    <p>Please check your internet connection and try again.</p>
                    <button type="button" class="menu-retry-btn" id="retryLoadMenuBtn">Retry</button>
                </div>
            `;
            const retryBtn = document.getElementById('retryLoadMenuBtn');
            if (retryBtn) {
                retryBtn.addEventListener('click', () => loadLiveMenu(true));
            }
            return;
        }

        renderMenu();
    }

    function getGroupedCart() {
        const map = new Map();
        cart.forEach((item) => {
            const key = item.key || item.id || item.name;
            if (!map.has(key)) {
                map.set(key, { ...item, key, qty: 1 });
            } else {
                map.get(key).qty += 1;
            }
        });
        return Array.from(map.values());
    }

    function renderCartModal() {
        const grouped = getGroupedCart();
        const total = cart.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
        cartTotalValue.textContent = store.formatNaira(total);

        if (grouped.length === 0) {
            cartItemsList.innerHTML = '<p class="cart-empty-msg">Your cart is empty. Add a plate from the menu!</p>';
            return;
        }

        cartItemsList.innerHTML = grouped
            .map((item) => {
                const key = escapeHtml(item.key);
                const proteinText = item.proteinLabel && item.proteinLabel !== 'No Protein'
                    ? `Protein: ${escapeHtml(item.proteinLabel)}`
                    : 'Base plate (no extra protein)';
                return `
                    <div class="cart-item-row">
                        <div class="cart-item-info">
                            <strong>${escapeHtml(item.name)}</strong>
                            <span class="cart-protein-meta">${proteinText}</span>
                            <span>${store.formatNaira(item.price)} / plate</span>
                        </div>
                        <div class="cart-item-qty">
                            <button type="button" class="qty-btn" data-action="dec" data-key="${key}">−</button>
                            <span>${item.qty}</span>
                            <button type="button" class="qty-btn" data-action="inc" data-key="${key}">+</button>
                        </div>
                    </div>
                `;
            })
            .join('');

        cartItemsList.querySelectorAll('.qty-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const key = btn.dataset.key;
                const action = btn.dataset.action;
                if (action === 'inc') {
                    const existing = cart.find((c) => (c.key || c.id || c.name) === key);
                    if (existing) cart.push({ ...existing });
                } else if (action === 'dec') {
                    const idx = cart.findIndex((c) => (c.key || c.id || c.name) === key);
                    if (idx !== -1) cart.splice(idx, 1);
                }
                store.saveCart(cart);
                updateCartCount();
                renderCartModal();
            });
        });
    }

    function buildWhatsAppLink() {
        const grouped = getGroupedCart();
        const lines = grouped.map((item) => {
            const plateWord = item.qty === 1 ? 'plate' : 'plates';
            const lineTotal = store.formatNaira(item.price * item.qty);
            const proteinNote = item.proteinLabel && item.proteinLabel !== 'No Protein'
                ? `\n  Protein: ${item.proteinLabel}`
                : '\n  Protein: None';
            return `- ${item.name} (${item.qty} ${plateWord} @ ${store.formatNaira(item.price)}/plate = ${lineTotal})${proteinNote}`;
        });
        const total = cart.reduce((sum, item) => sum + (Number(item.price) || 0), 0);

        const customerName = customerNameInput ? customerNameInput.value.trim() : '';
        const customerPhone = customerPhoneInput ? customerPhoneInput.value.trim() : '';
        const address = deliveryAddressInput ? deliveryAddressInput.value.trim() : '';

        const parts = [`Hello ${store.BRAND_CONFIG.name}! New Plate Order:`];
        if (customerName) parts.push(`Customer: ${customerName}`);
        if (customerPhone) parts.push(`Calling Number (For Rider): ${customerPhone}`);
        if (address) parts.push(`Delivery / Note: ${address}`);
        parts.push('', ...lines, '', `Total: ${store.formatNaira(total)}`);

        const encodedMessage = encodeURIComponent(parts.join('\n'));
        return `https://wa.me/${store.BRAND_CONFIG.whatsappNumber}?text=${encodedMessage}`;
    }

    cartCountBtn.addEventListener('click', () => {
        renderCartModal();
        cartModal.hidden = false;
    });

    closeCartModal.addEventListener('click', () => {
        cartModal.hidden = true;
    });

    cartModal.addEventListener('click', (event) => {
        if (event.target === cartModal) {
            cartModal.hidden = true;
        }
    });

    clearCartBtn.addEventListener('click', () => {
        cart = [];
        store.saveCart(cart);
        updateCartCount();
        renderCartModal();
    });

    checkoutWhatsappBtn.addEventListener('click', () => {
        if (cartCheckoutError) {
            cartCheckoutError.hidden = true;
            cartCheckoutError.textContent = '';
        }
        if (cart.length === 0) {
            alert('Your cart is empty. Add a plate before checking out.');
            return;
        }
        const phoneVal = customerPhoneInput ? customerPhoneInput.value.trim() : '';
        const digitsOnly = phoneVal.replace(/\D/g, '');
        if (digitsOnly.length < 7) {
            if (cartCheckoutError) {
                cartCheckoutError.textContent = 'Please enter a valid active calling number so our delivery rider can reach you.';
                cartCheckoutError.hidden = false;
            }
            if (customerPhoneInput) customerPhoneInput.focus();
            return;
        }
        window.open(buildWhatsAppLink(), '_blank', 'noopener');
    });

    if (customerPhoneInput && cartCheckoutError) {
        customerPhoneInput.addEventListener('input', () => {
            cartCheckoutError.hidden = true;
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', (event) => {
            searchQuery = event.target.value;
            renderMenu();
        });
    }

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            loadLiveMenu(false);
        }
    });

    updateCartCount();
    loadLiveMenu(true);
})();
