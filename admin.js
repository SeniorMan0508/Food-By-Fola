(function initAdminPage() {
    const store = window.TreatTimeStore;
    if (!store) return;  

    // Auth elements
    const adminAuthSection = document.getElementById('adminAuthSection');
    const adminUnauthorizedSection = document.getElementById('adminUnauthorizedSection');
    const unauthorizedMsg = document.getElementById('unauthorizedMsg');
    const unauthorizedSignOutBtn = document.getElementById('unauthorizedSignOutBtn');
    const adminSignOutBtn = document.getElementById('adminSignOutBtn');
    const adminIntro = document.getElementById('adminIntro');
    const adminWorkspace = document.getElementById('adminWorkspace');

    const authForm = document.getElementById('authForm');
    const authEmailInput = document.getElementById('authEmailInput');
    const authPasswordInput = document.getElementById('authPasswordInput');
    const authSubmitBtn = document.getElementById('authSubmitBtn');
    const authAlert = document.getElementById('authAlert');
    const tabSignIn = document.getElementById('tabSignIn');
    const tabSignUp = document.getElementById('tabSignUp');
    const forgotPasswordBtn = document.getElementById('forgotPasswordBtn');
    const authHelperNote = document.getElementById('authHelperNote');

    // Meal form elements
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

    // Protein form elements
    const proteinForm = document.getElementById('proteinForm');
    const editingProteinIdInput = document.getElementById('editingProteinId');
    const proteinFormHeading = document.getElementById('proteinFormHeading');
    const cancelProteinEditBtn = document.getElementById('cancelProteinEditBtn');
    const proteinNameInput = document.getElementById('proteinNameInput');
    const proteinPriceInput = document.getElementById('proteinPriceInput');
    const submitProteinBtn = document.getElementById('submitProteinBtn');
    const adminProteinsList = document.getElementById('adminProteinsList');

    // Workspace elements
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

    let authMode = 'signin';
    let currentImageUrl = '';
    let pendingImageBlob = null;
    let pendingPreviewObjectUrl = null;
    let hasLoadedDashboard = false;

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function showAuthAlert(message, type = 'success') {
        authAlert.textContent = message;
        authAlert.className = `admin-alert ${type}`;
        authAlert.hidden = false;
    }

    function showAlert(message, type = 'success') {
        adminAlert.textContent = message;
        adminAlert.className = `admin-alert ${type}`;
        adminAlert.hidden = false;
        clearTimeout(showAlert._timer);
        showAlert._timer = setTimeout(() => {
            adminAlert.hidden = true;
        }, 4500);
    }

    function setAuthMode(mode) {
        authMode = mode;
        const isSignUp = mode === 'signup';
        tabSignIn.classList.toggle('active', !isSignUp);
        tabSignUp.classList.toggle('active', isSignUp);
        authSubmitBtn.textContent = isSignUp ? 'Create Owner Account' : 'Sign In';
        authPasswordInput.autocomplete = isSignUp ? 'new-password' : 'current-password';
        authAlert.hidden = true;
        if (isSignUp) {
            authHelperNote.innerHTML = 'Only <strong>treattimefoodhub@gmail.com</strong> gets admin access after clicking the confirmation link sent to Gmail.';
        } else {
            authHelperNote.innerHTML = 'First time here? Switch to <strong>First-Time Setup</strong> to create your owner password and confirm via Gmail.';
        }
    }

    tabSignIn.addEventListener('click', () => setAuthMode('signin'));
    tabSignUp.addEventListener('click', () => setAuthMode('signup'));

    function setViewState(state, userEmail = '') {
        adminAuthSection.hidden = state !== 'login';
        adminUnauthorizedSection.hidden = state !== 'unauthorized';
        adminIntro.hidden = state !== 'admin';
        adminWorkspace.hidden = state !== 'admin';
        adminSignOutBtn.hidden = state !== 'admin';
        if (state !== 'admin') {
            adminAlert.hidden = true;
            hasLoadedDashboard = false;
        }
        if (state === 'unauthorized' && userEmail) {
            unauthorizedMsg.innerHTML = `Signed in as <strong>${escapeHtml(userEmail)}</strong>, which is not authorized to edit the Treat Time Food menu. Please sign in with the verified owner email (<strong>treattimefoodhub@gmail.com</strong>).`;
        }
    }

    async function handleSession(session) {
        if (!session || !session.user) {
            setViewState('login');
            return;
        }
        const isAdmin = await store.checkIsAdmin(session.user.id);
        if (!isAdmin) {
            setViewState('unauthorized', session.user.email || '');
            return;
        }
        setViewState('admin', session.user.email || '');
        if (!hasLoadedDashboard) {
            hasLoadedDashboard = true;
            await refreshDashboard();
        }
    }

    async function refreshDashboard() {
        adminMealsGrid.innerHTML = '<p class="empty-admin-msg">Loading published plates from cloud database...</p>';
        adminProteinsList.innerHTML = '<p class="panel-sub">Loading proteins...</p>';
        const [mealsRes, proteinsRes] = await Promise.all([
            store.fetchMeals(),
            store.fetchProteins()
        ]);
        if (!mealsRes.ok) {
            showAlert(`Could not load plates: ${mealsRes.error}`, 'error');
        } else if (!proteinsRes.ok) {
            showAlert(`Could not load proteins: ${proteinsRes.error}`, 'error');
        }
        renderProteinsList();
        renderMealsList();
    }

    authForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const email = authEmailInput.value.trim().toLowerCase();
        const password = authPasswordInput.value;
        if (!email || password.length < 6) {
            showAuthAlert('Please enter your email and a password of at least 6 characters.', 'error');
            return;
        }

        authSubmitBtn.disabled = true;
        authAlert.hidden = true;

        if (authMode === 'signup') {
            authSubmitBtn.textContent = 'Creating Account...';
            const res = await store.signUpOwner(email, password);
            authSubmitBtn.disabled = false;
            authSubmitBtn.textContent = 'Create Owner Account';
            if (!res.ok) {
                showAuthAlert(res.error, 'error');
                return;
            }
            if (res.session) {
                await handleSession(res.session);
            } else {
                showAuthAlert('Account created! Open your email inbox, click the confirmation link, then return here and Sign In.', 'success');
                setAuthMode('signin');
            }
        } else {
            authSubmitBtn.textContent = 'Signing In...';
            const res = await store.signIn(email, password);
            authSubmitBtn.disabled = false;
            authSubmitBtn.textContent = 'Sign In';
            if (!res.ok) {
                showAuthAlert(res.error, 'error');
                return;
            }
            authPasswordInput.value = '';
            await handleSession(res.session);
        }
    });

    forgotPasswordBtn.addEventListener('click', async () => {
        const email = authEmailInput.value.trim().toLowerCase();
        if (!email) {
            showAuthAlert('Enter your owner email address first.', 'error');
            authEmailInput.focus();
            return;
        }
        forgotPasswordBtn.disabled = true;
        const res = await store.resetPassword(email);
        forgotPasswordBtn.disabled = false;
        if (!res.ok) {
            showAuthAlert(res.error, 'error');
            return;
        }
        showAuthAlert(`Password reset link sent to ${email}. Check your inbox.`, 'success');
    });

    async function doSignOut() {
        await store.signOut();
        setViewState('login');
        showAuthAlert('Signed out successfully.', 'success');
    }

    adminSignOutBtn.addEventListener('click', doSignOut);
    unauthorizedSignOutBtn.addEventListener('click', doSignOut);

    // ============ MEAL & PROTEIN MANAGEMENT ============
    function populateTypeSelect() {
        const options = store.MEAL_TYPES.map(
            (type) => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`
        );
        options.push('<option value="__custom__">+ Other (Custom Meal Type)</option>');
        mealTypeSelect.innerHTML = options.join('');
    }

    function clearPendingBlob() {
        if (pendingPreviewObjectUrl) {
            URL.revokeObjectURL(pendingPreviewObjectUrl);
            pendingPreviewObjectUrl = null;
        }
        pendingImageBlob = null;
    }

    function setPreviewImage(src) {
        currentImageUrl = src || '';
        if (currentImageUrl) {
            imagePreview.src = currentImageUrl;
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
            const { blob, previewUrl } = await store.compressImageToBlob(file, 800, 0.82);
            clearPendingBlob();
            pendingImageBlob = blob;
            pendingPreviewObjectUrl = previewUrl;
            setPreviewImage(previewUrl);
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
        clearPendingBlob();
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
            btn.addEventListener('click', async () => {
                const protein = store.getProteins().find((p) => p.id === btn.dataset.id);
                if (!protein) return;
                btn.disabled = true;
                const res = await store.updateProtein(protein.id, { available: protein.available === false });
                if (!res.ok) {
                    showAlert(res.error, 'error');
                }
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
            btn.addEventListener('click', async () => {
                const protein = store.getProteins().find((p) => p.id === btn.dataset.id);
                if (!protein) return;
                if (!confirm(`Delete "${protein.name}" from protein options?`)) return;
                btn.disabled = true;
                const res = await store.deleteProtein(protein.id);
                if (!res.ok) {
                    showAlert(res.error, 'error');
                    btn.disabled = false;
                    return;
                }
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
            btn.addEventListener('click', async () => {
                const meal = meals.find((m) => m.id === btn.dataset.id);
                if (!meal) return;
                if (!confirm(`Delete "${meal.name}" from the live menu for all customers?`)) return;
                btn.disabled = true;
                const res = await store.deleteMeal(meal.id);
                if (!res.ok) {
                    showAlert(res.error, 'error');
                    btn.disabled = false;
                    return;
                }
                if (editingMealIdInput.value === meal.id) {
                    resetFormState();
                }
                showAlert(`Deleted "${meal.name}" from the live menu.`);
                renderMealsList();
            });
        });
    }

    function startEditingMeal(id) {
        const meal = store.getMeals().find((m) => m.id === id);
        if (!meal) return;

        clearPendingBlob();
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

    proteinForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const name = proteinNameInput.value.trim();
        const price = Number(proteinPriceInput.value);
        if (!name || Number.isNaN(price) || price < 0) {
            showAlert('Enter a valid protein name and price.', 'error');
            return;
        }

        submitProteinBtn.disabled = true;
        const editingId = editingProteinIdInput.value;
        if (editingId) {
            submitProteinBtn.textContent = 'Saving...';
            const res = await store.updateProtein(editingId, { name, price });
            submitProteinBtn.disabled = false;
            if (!res.ok) {
                submitProteinBtn.textContent = 'Save Protein';
                showAlert(res.error, 'error');
                return;
            }
            showAlert(`Updated protein "${name}" (${store.formatNaira(price)}).`);
        } else {
            submitProteinBtn.textContent = 'Adding...';
            const res = await store.addProtein({ name, price });
            submitProteinBtn.disabled = false;
            if (!res.ok) {
                submitProteinBtn.textContent = 'Add Protein';
                showAlert(res.error, 'error');
                return;
            }
            showAlert(`Added protein "${name}" (${store.formatNaira(price)}) live for all customers!`);
        }

        resetProteinFormState();
        renderProteinsList();
    });

    mealForm.addEventListener('submit', async (event) => {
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

        if (!currentImageUrl && !pendingImageBlob) {
            showAlert('Please upload a meal picture before publishing.', 'error');
            return;
        }
        if (!name || !type || !description || Number.isNaN(price) || price < 0) {
            showAlert('Please fill in meal name, type, price per plate, and food description.', 'error');
            return;
        }

        submitMealBtn.disabled = true;
        const editingId = editingMealIdInput.value;

        if (editingId) {
            submitMealBtn.textContent = pendingImageBlob ? 'Uploading photo & saving...' : 'Saving changes...';
            const res = await store.updateMeal(editingId, {
                name,
                type,
                price,
                description,
                allowProteins,
                imageBlob: pendingImageBlob,
                featured
            });
            submitMealBtn.disabled = false;
            if (!res.ok) {
                submitMealBtn.textContent = 'Save Changes';
                showAlert(res.error, 'error');
                return;
            }
            showAlert(`Updated "${name}" live for all customers!`);
        } else {
            submitMealBtn.textContent = 'Uploading photo & publishing...';
            const res = await store.addMeal({
                name,
                type,
                price,
                description,
                allowProteins,
                imageBlob: pendingImageBlob,
                image: currentImageUrl,
                featured
            });
            submitMealBtn.disabled = false;
            if (!res.ok) {
                submitMealBtn.textContent = 'Publish Plate to Menu';
                showAlert(res.error, 'error');
                return;
            }
            showAlert(`Published "${name}" (${store.formatNaira(price)} / plate) live for all customers!`);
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
        reader.onload = async () => {
            try {
                const parsed = JSON.parse(reader.result);
                const incomingMeals = Array.isArray(parsed)
                    ? parsed
                    : (parsed && Array.isArray(parsed.meals) ? parsed.meals : null);
                const incomingProteins = parsed && Array.isArray(parsed.proteins) ? parsed.proteins : [];

                if (!incomingMeals) {
                    throw new Error('Invalid JSON format.');
                }

                showAlert(`Uploading ${incomingMeals.length} plates and ${incomingProteins.length} proteins to cloud...`, 'success');
                let importedMeals = 0;
                for (const m of incomingMeals) {
                    const res = await store.addMeal({
                        name: m.name,
                        type: m.type,
                        description: m.description || '',
                        price: m.price,
                        image: m.image || m.image_url || '',
                        featured: Boolean(m.featured),
                        allowProteins: m.allowProteins !== false
                    });
                    if (res.ok) importedMeals += 1;
                }

                let importedProteins = 0;
                for (const p of incomingProteins) {
                    const res = await store.addProtein({
                        name: p.name,
                        price: p.price,
                        available: p.available !== false
                    });
                    if (res.ok) importedProteins += 1;
                }

                renderProteinsList();
                renderMealsList();
                showAlert(`Imported ${importedMeals} plates and ${importedProteins} proteins live!`);
            } catch (err) {
                showAlert('Could not import file: ' + err.message, 'error');
            }
        };
        reader.readAsText(file);
        importMenuInput.value = '';
    });

    clearMenuBtn.addEventListener('click', async () => {
        if (!confirm('Remove ALL published plates from the live menu for all customers?')) {
            return;
        }
        clearMenuBtn.disabled = true;
        const res = await store.clearAllMeals();
        clearMenuBtn.disabled = false;
        if (!res.ok) {
            showAlert(res.error, 'error');
            return;
        }
        resetFormState();
        showAlert('All plates removed from the live menu.');
        renderMealsList();
    });

    populateTypeSelect();

    store.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT') {
            setViewState('login');
        } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
            handleSession(session);
        }
    });

    (async () => {
        const session = await store.getSession();
        await handleSession(session);
    })();
})();
