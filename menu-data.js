(function (global) {
    'use strict';

    // Fresh v2 storage key so previous template dishes are cleared completely
    const STORAGE_KEY = 'treattime_menu_items_v2';
    const CART_KEY = 'treattime_cart_items_v2';

    const BRAND_CONFIG = {
        name: 'Treat Time Food',
        shortName: 'Treat Time',
        whatsappNumber: '2348168634540',
        phoneDisplay: '0816 863 4540',
        email: 'treattimefoodhub@gmail.com',
        promoCode: 'TREAT20',
        logoPath: './images/TreatTimeFood_Logo.png'
    };

    const MEAL_TYPES = [
        'Rice Dishes',
        'Swallow & Soup',
        'Proteins & Grills',
        'Breakfast & Combos',
        'Soups & Specials',
        'Sides & Snacks',
        'Drinks'
    ];

    // Menu starts empty; the admin publishes each meal's picture, price, and description
    const DEFAULT_MEALS = [];

    function getMeals() {
        try {
            const raw = global.localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                return [];
            }
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (err) {
            console.warn('Unable to read saved meals:', err);
            return [];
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

    function createId() {
        return 'meal-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    }

    function addMeal(mealInput) {
        const meals = getMeals();
        const newMeal = {
            id: createId(),
            name: String(mealInput.name || '').trim(),
            type: String(mealInput.type || 'Chef Special').trim(),
            description: String(mealInput.description || '').trim(),
            price: Math.max(0, Number(mealInput.price) || 0),
            image: mealInput.image || '',
            featured: Boolean(mealInput.featured),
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
            price: updates.price !== undefined ? Math.max(0, Number(updates.price) || 0) : meals[idx].price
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
    }0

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
        getCart,
        saveCart,
        formatNaira,
        compressImageFile
    };
})(window);
