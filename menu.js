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
    const menuToast = document.getElementById('menuToast');

    const cartModal = document.getElementById('cartModal');
    const closeCartModal = document.getElementById('closeCartModal');
    const cartItemsList = document.getElementById('cartItemsList');
    const cartTotalValue = document.getElementById('cartTotalValue');
    const clearCartBtn = document.getElementById('clearCartBtn');
    const checkoutWhatsappBtn = document.getElementById('checkoutWhatsappBtn');
    const customerNameInput = document.getElementById('customerName');
    const deliveryAddressInput = document.getElementById('deliveryAddress');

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

    function updateCartCount() {
        cartCountBtn.textContent = `Cart (${cart.length})`;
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

    function renderMenu() {
        const meals = store.getMeals();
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
                ? 'Our chef will publish fresh dishes with pictures, prices, and descriptions soon. Owners can add meals in the <a href="admin.html">Admin Portal</a>.'
                : 'Try another category or search term, or publish new meals in the <a href="admin.html">Admin Portal</a>.';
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
                const safeName = escapeHtml(meal.name);
                const safeType = escapeHtml(meal.type || 'Chef Special');
                const safeDesc = escapeHtml(meal.description || '');
                const priceText = store.formatNaira(meal.price);
                return `
                    <div class="menu1">
                        <span class="meal-type-badge">${safeType}</span>
                        <img src="${meal.image}" alt="${safeName}">
                        <h3>${safeName}</h3>
                        ${safeDesc ? `<p class="meal-desc">${safeDesc}</p>` : ''}
                        <p class="meal-price">${priceText}</p>
                        <button type="button" class="add-to-cart-btn" data-id="${escapeHtml(meal.id)}">Add To Cart</button>
                    </div>
                `;
            })
            .join('');

        menuGrid.querySelectorAll('.add-to-cart-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const meal = meals.find((m) => m.id === btn.dataset.id);
                if (!meal) return;
                cart.push({
                    id: meal.id,
                    name: meal.name,
                    type: meal.type,
                    price: meal.price
                });
                store.saveCart(cart);
                updateCartCount();
                showToast(`Added "${meal.name}" to your cart!`);
            });
        });
    }

    function getGroupedCart() {
        const map = new Map();
        cart.forEach((item) => {
            const key = item.id || item.name;
            if (!map.has(key)) {
                map.set(key, { ...item, qty: 1 });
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
            cartItemsList.innerHTML = '<p class="cart-empty-msg">Your cart is empty. Add a meal from the menu!</p>';
            return;
        }

        cartItemsList.innerHTML = grouped
            .map((item) => {
                const key = escapeHtml(item.id || item.name);
                return `
                    <div class="cart-item-row">
                        <div class="cart-item-info">
                            <strong>${escapeHtml(item.name)}</strong>
                            <span>${store.formatNaira(item.price)} each</span>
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
                    const existing = cart.find((c) => (c.id || c.name) === key);
                    if (existing) cart.push({ ...existing });
                } else if (action === 'dec') {
                    const idx = cart.findIndex((c) => (c.id || c.name) === key);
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
        const lines = grouped.map(
            (item) => `- ${item.name} x${item.qty} (${store.formatNaira(item.price * item.qty)})`
        );
        const total = cart.reduce((sum, item) => sum + (Number(item.price) || 0), 0);

        const customerName = customerNameInput ? customerNameInput.value.trim() : '';
        const address = deliveryAddressInput ? deliveryAddressInput.value.trim() : '';

        const parts = [`Hello ${store.BRAND_CONFIG.name}! New Order:`];
        if (customerName) parts.push(`Customer: ${customerName}`);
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
        if (cart.length === 0) {
            alert('Your cart is empty. Add a dish before checking out.');
            return;
        }
        window.open(buildWhatsAppLink(), '_blank', 'noopener');
    });

    if (searchInput) {
        searchInput.addEventListener('input', (event) => {
            searchQuery = event.target.value;
            renderMenu();
        });
    }

    // Refresh if admin updates menu in another tab
    window.addEventListener('storage', (event) => {
        if (event.key === store.STORAGE_KEY) {
            renderMenu();
        }
        if (event.key === store.CART_KEY) {
            cart = store.getCart();
            updateCartCount();
        }
    });

    updateCartCount();
    renderMenu();

    if (new URLSearchParams(window.location.search).get('added') === '1') {
        showToast('Meal added to your cart! Click Cart to checkout on WhatsApp.');
    }
})();
