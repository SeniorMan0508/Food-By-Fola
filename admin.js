(function initAdminPage() {
    const store = window.TreatTimeStore;
    if (!store) return;

    const mealForm = document.getElementById('mealForm');
    const editingMealIdInput = document.getElementById('editingMealId');
    const formHeading = document.getElementById('formHeading');
    const cancelEditBtn = document.getElementById('cancelEditBtn');
    const submitMealBtn = document.getElementById('submitMealBtn');

    const mealImageInput = document.getElementById('mealImageInput');
    const dropZone = document.getElementById('dropZone');
    const imagePreview = document.getElementById('imagePreview');
    const dropPlaceholder = document.getElementById('dropPlaceholder');

    const mealNameInput = document.getElementById('mealNameInput');
    const mealTypeSelect = document.getElementById('mealTypeSelect');
    const customTypeGroup = document.getElementById('customTypeGroup');
    const customMealTypeInput = document.getElementById('customMealTypeInput');
    const mealPriceInput = document.getElementById('mealPriceInput');
    const mealDescriptionInput = document.getElementById('mealDescriptionInput');
    const mealFeaturedInput = document.getElementById('mealFeaturedInput');

    const adminAlert = document.getElementById('adminAlert');
    const adminMealsGrid = document.getElementById('adminMealsGrid');
    const adminSearchInput = document.getElementById('adminSearchInput');
    const adminTypeFilter = document.getElementById('adminTypeFilter');

    const statTotalMeals = document.getElementById('statTotalMeals');
    const statCategories = document.getElementById('statCategories');
    const statFeatured = document.getElementById('statFeatured');

    const exportMenuBtn = document.getElementById('exportMenuBtn');
    const importMenuInput = document.getElementById('importMenuInput');
    const clearMenuBtn = document.getElementById('clearMenuBtn');

    let currentImageDataUrl = '';

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function showAlert(message, type = 'success') {
        adminAlert.textContent = message;
        adminAlert.className = `admin-alert ${type}`;
        adminAlert.hidden = false;
        clearTimeout(showAlert._timer);
        showAlert._timer = setTimeout(() => {
            adminAlert.hidden = true;
        }, 4000);
    }

    function populateTypeSelect() {
        const options = store.MEAL_TYPES.map(
            (type) => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`
        );
        options.push('<option value="__custom__">+ Other (Custom Meal Type)</option>');
        mealTypeSelect.innerHTML = options.join('');
    }

    function setPreviewImage(src) {
        currentImageDataUrl = src || '';
        if (currentImageDataUrl) {
            imagePreview.src = currentImageDataUrl;
            imagePreview.hidden = false;
            dropPlaceholder.hidden = true;
        } else {
            imagePreview.removeAttribute('src');
            imagePreview.hidden = true;
            dropPlaceholder.hidden = false;
        }
    }

    async function handleImageSelection(file) {
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            showAlert('Please select a valid image file (JPG, PNG, or WEBP).', 'error');
            return;
        }
        try {
            const compressed = await store.compressImageFile(file, 640, 0.78);
            setPreviewImage(compressed);
        } catch (err) {
            showAlert(err.message || 'Could not process image.', 'error');
        }
    }

    function resetFormState() {
        mealForm.reset();
        editingMealIdInput.value = '';
        formHeading.textContent = 'Upload New Meal';
        submitMealBtn.textContent = 'Publish Meal to Menu';
        cancelEditBtn.hidden = true;
        customTypeGroup.hidden = true;
        customMealTypeInput.required = false;
        setPreviewImage('');
    }

    function populateFilterDropdown(meals) {
        const currentVal = adminTypeFilter.value || 'All';
        const types = Array.from(new Set(meals.map((m) => m.type).filter(Boolean)));
        adminTypeFilter.innerHTML = [
            '<option value="All">All Meal Types</option>',
            ...types.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`)
        ].join('');
        adminTypeFilter.value = types.includes(currentVal) ? currentVal : 'All';
    }

    function updateStats(meals) {
        const types = new Set(meals.map((m) => m.type).filter(Boolean));
        const featuredCount = meals.filter((m) => m.featured).length;
        statTotalMeals.textContent = meals.length;
        statCategories.textContent = types.size;
        statFeatured.textContent = featuredCount;
    }

    function renderMealsList() {
        const meals = store.getMeals();
        updateStats(meals);
        populateFilterDropdown(meals);

        const q = (adminSearchInput.value || '').trim().toLowerCase();
        const typeFilter = adminTypeFilter.value || 'All';

        const filtered = meals.filter((meal) => {
            const matchesType = typeFilter === 'All' || meal.type === typeFilter;
            const matchesQuery =
                !q ||
                meal.name.toLowerCase().includes(q) ||
                (meal.type && meal.type.toLowerCase().includes(q));
            return matchesType && matchesQuery;
        });

        if (filtered.length === 0) {
            const msg = meals.length === 0
                ? 'No dishes published yet. Use the form on the left to upload your first food picture, price, and description!'
                : 'No meals match your search or category filter.';
            adminMealsGrid.innerHTML = `<p class="empty-admin-msg">${msg}</p>`;
            return;
        }

        adminMealsGrid.innerHTML = filtered
            .map((meal) => {
                const safeId = escapeHtml(meal.id);
                const safeName = escapeHtml(meal.name);
                const safeType = escapeHtml(meal.type || 'Chef Special');
                const safeDesc = escapeHtml(meal.description || '');
                return `
                    <article class="admin-meal-card">
                        <img src="${meal.image}" alt="${safeName}">
                        <div class="admin-meal-body">
                            <div class="meal-card-top">
                                <span class="type-pill">${safeType}</span>
                                ${meal.featured ? '<span class="featured-pill">★ Popular</span>' : ''}
                            </div>
                            <h3>${safeName}</h3>
                            ${safeDesc ? `<p class="admin-meal-desc">${safeDesc}</p>` : ''}
                            <div class="admin-meal-price">${store.formatNaira(meal.price)}</div>
                            <div class="admin-card-actions">
                                <button type="button" class="card-btn edit" data-id="${safeId}">Edit</button>
                                <button type="button" class="card-btn delete" data-id="${safeId}">Delete</button>
                            </div>
                        </div>
                    </article>
                `;
            })
            .join('');

        adminMealsGrid.querySelectorAll('.card-btn.edit').forEach((btn) => {
            btn.addEventListener('click', () => startEditingMeal(btn.dataset.id));
        });

        adminMealsGrid.querySelectorAll('.card-btn.delete').forEach((btn) => {
            btn.addEventListener('click', () => {
                const meal = meals.find((m) => m.id === btn.dataset.id);
                if (!meal) return;
                if (!confirm(`Delete "${meal.name}" from the menu?`)) return;
                store.deleteMeal(meal.id);
                if (editingMealIdInput.value === meal.id) {
                    resetFormState();
                }
                showAlert(`Deleted "${meal.name}" from the menu.`);
                renderMealsList();
            });
        });
    }

    function startEditingMeal(id) {
        const meal = store.getMeals().find((m) => m.id === id);
        if (!meal) return;

        editingMealIdInput.value = meal.id;
        mealNameInput.value = meal.name;
        mealPriceInput.value = meal.price;
        mealDescriptionInput.value = meal.description || '';
        mealFeaturedInput.checked = Boolean(meal.featured);

        const knownType = store.MEAL_TYPES.includes(meal.type);
        if (knownType) {
            mealTypeSelect.value = meal.type;
            customTypeGroup.hidden = true;
            customMealTypeInput.required = false;
            customMealTypeInput.value = '';
        } else {
            mealTypeSelect.value = '__custom__';
            customTypeGroup.hidden = false;
            customMealTypeInput.required = true;
            customMealTypeInput.value = meal.type || '';
        }

        setPreviewImage(meal.image);
        formHeading.textContent = 'Edit Meal';
        submitMealBtn.textContent = 'Save Changes';
        cancelEditBtn.hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    mealTypeSelect.addEventListener('change', () => {
        const isCustom = mealTypeSelect.value === '__custom__';
        customTypeGroup.hidden = !isCustom;
        customMealTypeInput.required = isCustom;
        if (isCustom) customMealTypeInput.focus();
    });

    mealImageInput.addEventListener('change', (event) => {
        const file = event.target.files && event.target.files[0];
        handleImageSelection(file);
    });

    dropZone.addEventListener('dragover', (event) => {
        event.preventDefault();
        dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', (event) => {
        event.preventDefault();
        dropZone.classList.remove('drag-over');
        const file = event.dataTransfer.files && event.dataTransfer.files[0];
        handleImageSelection(file);
    });

    cancelEditBtn.addEventListener('click', resetFormState);

    mealForm.addEventListener('submit', (event) => {
        event.preventDefault();

        const name = mealNameInput.value.trim();
        const type =
            mealTypeSelect.value === '__custom__'
                ? customMealTypeInput.value.trim()
                : mealTypeSelect.value;
        const price = Number(mealPriceInput.value);
        const description = mealDescriptionInput.value.trim();
        const featured = mealFeaturedInput.checked;

        if (!currentImageDataUrl) {
            showAlert('Please upload a meal picture before publishing.', 'error');
            return;
        }
        if (!name || !type || !description || Number.isNaN(price) || price < 0) {
            showAlert('Please fill in meal name, type, price, and food description.', 'error');
            return;
        }

        const editingId = editingMealIdInput.value;
        if (editingId) {
            const res = store.updateMeal(editingId, {
                name,
                type,
                price,
                description,
                image: currentImageDataUrl,
                featured
            });
            if (!res.ok) {
                showAlert(res.error, 'error');
                return;
            }
            showAlert(`Updated "${name}" on the Treat Time Food menu!`);
        } else {
            const res = store.addMeal({
                name,
                type,
                price,
                description,
                image: currentImageDataUrl,
                featured
            });
            if (!res.ok) {
                showAlert(res.error, 'error');
                return;
            }
            showAlert(`Published "${name}" (${store.formatNaira(price)}) to the live menu!`);
        }

        resetFormState();
        renderMealsList();
    });

    adminSearchInput.addEventListener('input', renderMealsList);
    adminTypeFilter.addEventListener('change', renderMealsList);

    exportMenuBtn.addEventListener('click', () => {
        const meals = store.getMeals();
        const blob = new Blob([JSON.stringify(meals, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'treattimefood-menu-backup.json';
        a.click();
        URL.revokeObjectURL(url);
    });

    importMenuInput.addEventListener('change', (event) => {
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(reader.result);
                if (!Array.isArray(parsed)) throw new Error('Invalid JSON format.');
                const res = store.saveMeals(parsed);
                if (!res.ok) {
                    showAlert(res.error, 'error');
                    return;
                }
                showAlert(`Imported ${parsed.length} meals successfully.`);
                renderMealsList();
            } catch (err) {
                showAlert('Could not import file: ' + err.message, 'error');
            }
        };
        reader.readAsText(file);
        importMenuInput.value = '';
    });

    clearMenuBtn.addEventListener('click', () => {
        if (!confirm('Remove all published meals from the menu?')) {
            return;
        }
        store.clearAllMeals();
        resetFormState();
        showAlert('All meals removed. Publish new dishes whenever you are ready.');
        renderMealsList();
    });

    populateTypeSelect();
    renderMealsList();
})();

