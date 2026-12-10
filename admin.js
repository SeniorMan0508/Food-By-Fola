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
    const mealAllowProteinsInput = document.getElementById('mealAllowProteinsInput');
    const mealFeaturedInput = document.getElementById('mealFeaturedInput');

    const proteinForm = document.getElementById('proteinForm');
    const editingProteinIdInput = document.getElementById('editingProteinId');
    const proteinFormHeading = document.getElementById('proteinFormHeading');
    const cancelProteinEditBtn = document.getElementById('cancelProteinEditBtn');
    const proteinNameInput = document.getElementById('proteinNameInput');
    const proteinPriceInput = document.getElementById('proteinPriceInput');
    const submitProteinBtn = document.getElementById('submitProteinBtn');
    const adminProteinsList = document.getElementById('adminProteinsList');

    const adminAlert = document.getElementById('adminAlert');
    const adminMealsGrid = document.getElementById('adminMealsGrid');
    const adminSearchInput = document.getElementById('adminSearchInput');
    const adminTypeFilter = document.getElementById('adminTypeFilter');

    const statTotalMeals = document.getElementById('statTotalMeals');
    const statProteins = document.getElementById('statProteins');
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
        submitMealBtn.textContent = 'Publish Plate to Menu';
        cancelEditBtn.hidden = true;
        customTypeGroup.hidden = true;
        customMealTypeInput.required = false;
        mealAllowProteinsInput.checked = true;
        setPreviewImage('');
    }

    function resetProteinFormState() {
        proteinForm.reset();
        editingProteinIdInput.value = '';
        proteinFormHeading.textContent = 'Protein Options';
        submitProteinBtn.textContent = 'Add Protein';
        cancelProteinEditBtn.hidden = true;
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

    function updateStats(meals, proteins) {
        const types = new Set(meals.map((m) => m.type).filter(Boolean));
        const featuredCount = meals.filter((m) => m.featured).length;
        statTotalMeals.textContent = meals.length;
        if (statProteins) statProteins.textContent = proteins.length;
        statCategories.textContent = types.size;
        statFeatured.textContent = featuredCount;
    }

    function renderProteinsList() {
        const proteins = store.getProteins();
        updateStats(store.getMeals(), proteins);

        if (proteins.length === 0) {
            adminProteinsList.innerHTML = '<p class="panel-sub">No proteins added yet. Add options like Chicken, Turkey, Beef, Goat Meat, Fish, or Egg above.</p>';
            return;
        }

        adminProteinsList.innerHTML = proteins
            .map((protein) => {
                const safeId = escapeHtml(protein.id);
                const safeName = escapeHtml(protein.name);
                const isAvail = protein.available !== false;
                return `
                    <div class="protein-chip ${isAvail ? '' : 'is-off'}">
                        <span>${safeName} • <strong>${store.formatNaira(protein.price)}</strong></span>
                        <div class="protein-chip-actions">
                            <button type="button" class="chip-btn toggle" data-id="${safeId}">${isAvail ? 'In Stock' : 'Out'}</button>
                            <button type="button" class="chip-btn edit" data-id="${safeId}">Edit</button>
                            <button type="button" class="chip-btn delete" data-id="${safeId}">×</button>
                        </div>
                    </div>
                `;
            })
            .join('');

        adminProteinsList.querySelectorAll('.chip-btn.toggle').forEach((btn) => {
            btn.addEventListener('click', () => {
                const protein = store.getProteins().find((p) => p.id === btn.dataset.id);
                if (!protein) return;
                store.updateProtein(protein.id, { available: protein.available === false });
                renderProteinsList();
            });
        });

        adminProteinsList.querySelectorAll('.chip-btn.edit').forEach((btn) => {
            btn.addEventListener('click', () => {
                const protein = store.getProteins().find((p) => p.id === btn.dataset.id);
                if (!protein) return;
                editingProteinIdInput.value = protein.id;
                proteinNameInput.value = protein.name;
                proteinPriceInput.value = protein.price;
                proteinFormHeading.textContent = 'Edit Protein';
                submitProteinBtn.textContent = 'Save Protein';
                cancelProteinEditBtn.hidden = false;
                proteinNameInput.focus();
            });
        });

        adminProteinsList.querySelectorAll('.chip-btn.delete').forEach((btn) => {
            btn.addEventListener('click', () => {
                const protein = store.getProteins().find((p) => p.id === btn.dataset.id);
                if (!protein) return;
                if (!confirm(`Delete "${protein.name}" from protein options?`)) return;
                store.deleteProtein(protein.id);
                if (editingProteinIdInput.value === protein.id) {
                    resetProteinFormState();
                }
                showAlert(`Removed protein "${protein.name}".`);
                renderProteinsList();
            });
        });
    }

    function renderMealsList() {
        const meals = store.getMeals();
        const proteins = store.getProteins();
        updateStats(meals, proteins);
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
                ? 'No dishes published yet. Use the form on the left to publish your first food picture, price per plate, and description!'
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
                const allowsProteins = meal.allowProteins !== false;
                return `
                    <article class="admin-meal-card">
                        <img src="${meal.image}" alt="${safeName}">
                        <div class="admin-meal-body">
                            <div class="meal-card-top">
                                <span class="type-pill">${safeType}</span>
                                ${meal.featured ? '<span class="featured-pill">★ Featured</span>' : ''}
                            </div>
                            <h3>${safeName}</h3>
                            ${safeDesc ? `<p class="admin-meal-desc">${safeDesc}</p>` : ''}
                            <div class="admin-meal-price">${store.formatNaira(meal.price)} <small>/ plate</small></div>
                            <span class="admin-meal-desc">${allowsProteins ? '✓ Custom protein picker enabled' : '• Standalone item (no protein picker)'}</span>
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
        mealAllowProteinsInput.checked = meal.allowProteins !== false;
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
        formHeading.textContent = 'Edit Plate';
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
    cancelProteinEditBtn.addEventListener('click', resetProteinFormState);

    proteinForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const name = proteinNameInput.value.trim();
        const price = Number(proteinPriceInput.value);
        if (!name || Number.isNaN(price) || price < 0) {
            showAlert('Enter a valid protein name and price.', 'error');
            return;
        }

        const editingId = editingProteinIdInput.value;
        if (editingId) {
            const res = store.updateProtein(editingId, { name, price });
            if (!res.ok) {
                showAlert(res.error, 'error');
                return;
            }
            showAlert(`Updated protein "${name}" (${store.formatNaira(price)}).`);
        } else {
            const res = store.addProtein({ name, price });
            if (!res.ok) {
                showAlert(res.error, 'error');
                return;
            }
            showAlert(`Added protein "${name}" (${store.formatNaira(price)})!`);
        }

        resetProteinFormState();
        renderProteinsList();
    });

    mealForm.addEventListener('submit', (event) => {
        event.preventDefault();

        const name = mealNameInput.value.trim();
        const type =
            mealTypeSelect.value === '__custom__'
                ? customMealTypeInput.value.trim()
                : mealTypeSelect.value;
        const price = Number(mealPriceInput.value);
        const description = mealDescriptionInput.value.trim();
        const allowProteins = mealAllowProteinsInput.checked;
        const featured = mealFeaturedInput.checked;

        if (!currentImageDataUrl) {
            showAlert('Please upload a meal picture before publishing.', 'error');
            return;
        }
        if (!name || !type || !description || Number.isNaN(price) || price < 0) {
            showAlert('Please fill in meal name, type, price per plate, and food description.', 'error');
            return;
        }

        const editingId = editingMealIdInput.value;
        if (editingId) {
            const res = store.updateMeal(editingId, {
                name,
                type,
                price,
                description,
                allowProteins,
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
                allowProteins,
                image: currentImageDataUrl,
                featured
            });
            if (!res.ok) {
                showAlert(res.error, 'error');
                return;
            }
            showAlert(`Published "${name}" (${store.formatNaira(price)} / plate) to the live menu!`);
        }

        resetFormState();
        renderMealsList();
    });

    adminSearchInput.addEventListener('input', renderMealsList);
    adminTypeFilter.addEventListener('change', renderMealsList);

    exportMenuBtn.addEventListener('click', () => {
        const payload = {
            meals: store.getMeals(),
            proteins: store.getProteins()
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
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
                if (Array.isArray(parsed)) {
                    const res = store.saveMeals(parsed);
                    if (!res.ok) {
                        showAlert(res.error, 'error');
                        return;
                    }
                    showAlert(`Imported ${parsed.length} plates successfully.`);
                } else if (parsed && Array.isArray(parsed.meals)) {
                    const res = store.saveMeals(parsed.meals);
                    if (!res.ok) {
                        showAlert(res.error, 'error');
                        return;
                    }
                    if (Array.isArray(parsed.proteins)) {
                        store.saveProteins(parsed.proteins);
                    }
                    showAlert(`Imported ${parsed.meals.length} plates and ${(parsed.proteins || []).length} proteins successfully.`);
                } else {
                    throw new Error('Invalid JSON format.');
                }
                renderProteinsList();
                renderMealsList();
            } catch (err) {
                showAlert('Could not import file: ' + err.message, 'error');
            }
        };
        reader.readAsText(file);
        importMenuInput.value = '';
    });

    clearMenuBtn.addEventListener('click', () => {
        if (!confirm('Remove all published plates from the menu?')) {
            return;
        }
        store.clearAllMeals();
        resetFormState();
        showAlert('All plates removed. Publish new dishes whenever you are ready.');
        renderMealsList();
    });

    populateTypeSelect();
    renderProteinsList();
    renderMealsList();
})();
