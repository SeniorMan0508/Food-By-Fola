(function (global) {
    'use strict';

    const STORAGE_KEY = 'treattime_menu_items_v3';
    const PROTEINS_KEY = 'treattime_proteins_v2';
    const CART_KEY = 'treattime_cart_items_v2';

    const BRAND_CONFIG = {
        name: 'Treat Time Food',
        shortName: 'Treat Time',
        whatsappNumber: '2348168634540',
        phoneDisplay: '0816 863 4540',
        email: 'treattimefoodhub@gmail.com',
        promoCode: 'TREAT20',
        logoPath: './images/logo treat time.jpeg'
    };

    const MEAL_TYPES = [
        'Rice Dishes',
        'Swallow & Soup',
        'Breakfast & Combos',
        'Soups & Specials',
        'Sides & Snacks',
        'Drinks'
    ];

    // One sample plate + protein options so you can preview how per-plate + protein selection works
    const DEFAULT_MEALS = [
        {
            id: 'meal-sample-jollof',
            name: 'Smoky Party Jollof Rice',
            type: 'Rice Dishes',
            description: 'Rich smoky party jollof rice served hot with sweet fried plantain. Pick any protein you like below.',
            price: 2000,
            image: './images/slide-party-jollof.jpg',
            featured: true,
            allowProteins: true,
            createdAt: 1700000000000
        }
    ];

    const DEFAULT_PROTEINS = [
        { id: 'protein-chicken', name: 'Grilled Chicken', price: 1500, available: true },
        { id: 'protein-turkey', name: 'Peppered Turkey', price: 2500, available: true },
        { id: 'protein-beef', name: 'Spiced Beef', price: 1000, available: true },
        { id: 'protein-goat', name: 'Peppered Goat Meat', price: 1800, available: true },
        { id: 'protein-egg', name: 'Boiled Egg', price: 400, available: true }
    ];

    function getMeals() {
        try {
            const raw = global.localStorage.getItem(STORAGE_KEY);
            if (raw === null) {
                const seeded = DEFAULT_MEALS.map((m) => ({ ...m }));
                saveMeals(seeded);
                return seeded;
            }
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (err) {
            console.warn('Unable to read saved meals:', err);
            return DEFAULT_MEALS.map((m) => ({ ...m }));
        }
    }

    function saveMeals(meals) {
        try {
            global.localStorage.setItem(STORAGE_KEY, JSON.stringify(meals));
            return { ok: true };
        } catch (err) {
            console.error('Failed to save meals:', err);
            return {
                ok: false,
                error: 'Storage limit reached. Try uploading a smaller meal picture or removing unused dishes.'
            };
        }
    }

    function createId(prefix = 'meal') {
        return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    }

    function addMeal(mealInput) {
        const meals = getMeals();
        const newMeal = {
            id: createId('meal'),
            name: String(mealInput.name || '').trim(),
            type: String(mealInput.type || 'Chef Special').trim(),
            description: String(mealInput.description || '').trim(),
            price: Math.max(0, Number(mealInput.price) || 0),
            image: mealInput.image || '',
            featured: Boolean(mealInput.featured),
            allowProteins: mealInput.allowProteins !== false,
            createdAt: Date.now()
        };
        meals.unshift(newMeal);
        const result = saveMeals(meals);
        return result.ok ? { ok: true, meal: newMeal } : result;
    }

    function updateMeal(id, updates) {
        const meals = getMeals();
        const idx = meals.findIndex((item) => item.id === id);
        if (idx === -1) {
            return { ok: false, error: 'Meal not found.' };
        }
        meals[idx] = {
            ...meals[idx],
            ...updates,
            name: updates.name !== undefined ? String(updates.name).trim() : meals[idx].name,
            type: updates.type !== undefined ? String(updates.type).trim() : meals[idx].type,
            description:
                updates.description !== undefined
                    ? String(updates.description).trim()
                    : (meals[idx].description || ''),
            price: updates.price !== undefined ? Math.max(0, Number(updates.price) || 0) : meals[idx].price,
            allowProteins:
                updates.allowProteins !== undefined
                    ? Boolean(updates.allowProteins)
                    : (meals[idx].allowProteins !== false)
        };
        const result = saveMeals(meals);
        return result.ok ? { ok: true, meal: meals[idx] } : result;
    }

    function deleteMeal(id) {
        const meals = getMeals().filter((item) => item.id !== id);
        return saveMeals(meals);
    }

    function clearAllMeals() {
        const result = saveMeals([]);
        return result.ok ? { ok: true, meals: [] } : result;
    }

    // ============ PROTEINS STORE ============
    function getProteins() {
        try {
            const raw = global.localStorage.getItem(PROTEINS_KEY);
            if (raw === null) {
                const seeded = DEFAULT_PROTEINS.map((p) => ({ ...p }));
                saveProteins(seeded);
                return seeded;
            }
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (err) {
            console.warn('Unable to read saved proteins:', err);
            return DEFAULT_PROTEINS.map((p) => ({ ...p }));
        }
    }

    function saveProteins(proteins) {
        try {
            global.localStorage.setItem(PROTEINS_KEY, JSON.stringify(proteins));
            return { ok: true };
        } catch (err) {
            console.error('Failed to save proteins:', err);
            return { ok: false, error: 'Unable to save proteins.' };
        }
    }

    function addProtein(proteinInput) {
        const proteins = getProteins();
        const newProtein = {
            id: createId('protein'),
            name: String(proteinInput.name || '').trim(),
            price: Math.max(0, Number(proteinInput.price) || 0),
            available: proteinInput.available !== false,
            createdAt: Date.now()
        };
        proteins.push(newProtein);
        const result = saveProteins(proteins);
        return result.ok ? { ok: true, protein: newProtein } : result;
    }

    function updateProtein(id, updates) {
        const proteins = getProteins();
        const idx = proteins.findIndex((item) => item.id === id);
        if (idx === -1) {
            return { ok: false, error: 'Protein not found.' };
        }
        proteins[idx] = {
            ...proteins[idx],
            ...updates,
            name: updates.name !== undefined ? String(updates.name).trim() : proteins[idx].name,
            price: updates.price !== undefined ? Math.max(0, Number(updates.price) || 0) : proteins[idx].price,
            available: updates.available !== undefined ? Boolean(updates.available) : proteins[idx].available
        };
        const result = saveProteins(proteins);
        return result.ok ? { ok: true, protein: proteins[idx] } : result;
    }

    function deleteProtein(id) {
        const proteins = getProteins().filter((item) => item.id !== id);
        return saveProteins(proteins);
    }

    function clearAllProteins() {
        const result = saveProteins([]);
        return result.ok ? { ok: true, proteins: [] } : result;
    }

    function getCart() {
        try {
            const raw = global.localStorage.getItem(CART_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    function saveCart(cart) {
        try {
            global.localStorage.setItem(CART_KEY, JSON.stringify(cart));
        } catch {
            // Ignore storage errors for cart
        }
    }

    function formatNaira(amount) {
        const num = Number(amount) || 0;
        return '₦' + num.toLocaleString('en-NG');
    }

    function compressImageFile(file, maxWidth = 640, quality = 0.78) {
        return new Promise((resolve, reject) => {
            if (!file) {
                reject(new Error('No image file selected.'));
                return;
            }
            const reader = new FileReader();
            reader.onerror = () => reject(new Error('Could not read image file.'));
            reader.onload = (event) => {
                const img = new Image();
                img.onerror = () => reject(new Error('Invalid image file.'));
                img.onload = () => {
                    let width = img.width;
                    let height = img.height;
                    if (width > maxWidth) {
                        height = Math.round((height * maxWidth) / width);
                        width = maxWidth;
                    }
                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);
                    const dataUrl = canvas.toDataURL('image/jpeg', quality);
                    resolve(dataUrl);
                };
                img.src = event.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    global.TreatTimeStore = {
        STORAGE_KEY,
        PROTEINS_KEY,
        CART_KEY,
        BRAND_CONFIG,
        MEAL_TYPES,
        DEFAULT_MEALS,
        getMeals,
        saveMeals,
        addMeal,
        updateMeal,
        deleteMeal,
        clearAllMeals,
        getProteins,
        saveProteins,
        addProtein,
        updateProtein,
        deleteProtein,
        clearAllProteins,
        getCart,
        saveCart,
        formatNaira,
        compressImageFile
    };
})(window);
