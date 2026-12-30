(function (global) {
    'use strict';

    const SUPABASE_CONFIG = {
        url: 'https://psujmmrvbesxbogsrilh.supabase.co',
        publishableKey: 'sb_publishable_8t6QhW6fsuKVq0QDZT5Njw_-QVW3wau',
        bucket: 'meal-images'
    };

    const CART_KEY = 'treattime_cart_items_v2';
    const CACHE_MEALS_KEY = 'treattime_cache_meals_v1';
    const CACHE_PROTEINS_KEY = 'treattime_cache_proteins_v1';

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

    const supabaseClient =
        global.supabase && typeof global.supabase.createClient === 'function'
            ? global.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.publishableKey)
            : null;

    let mealsCache = readCache(CACHE_MEALS_KEY);
    let proteinsCache = readCache(CACHE_PROTEINS_KEY);

    function readCache(key) {
        try {
            const raw = global.localStorage.getItem(key);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    function writeCache(key, value) {
        try {
            global.localStorage.setItem(key, JSON.stringify(value));
        } catch {
            // Cache is optional; ignore quota errors
        }
    }

    function mapMealFromDb(row) {
        return {
            id: String(row.id),
            name: String(row.name || ''),
            type: String(row.type || 'Chef Special'),
            description: String(row.description || ''),
            price: Number(row.price) || 0,
            image: String(row.image_url || ''),
            imagePath: row.image_path || null,
            featured: Boolean(row.featured),
            allowProteins: row.allow_proteins !== false,
            available: row.available !== false,
            createdAt: row.created_at
        };
    }

    function mapProteinFromDb(row) {
        return {
            id: String(row.id),
            name: String(row.name || ''),
            price: Number(row.price) || 0,
            available: row.available !== false,
            createdAt: row.created_at
        };
    }

    function ensureClient() {
        if (!supabaseClient) {
            throw new Error('Could not connect to database client. Please refresh the page and check your internet connection.');
        }
        return supabaseClient;
    }

    // ============ AUTH ============
    async function getSession() {
        const client = ensureClient();
        const { data, error } = await client.auth.getSession();
        if (error) return null;
        return data.session || null;
    }

    async function signIn(email, password) {
        try {
            const client = ensureClient();
            const { data, error } = await client.auth.signInWithPassword({
                email: String(email || '').trim().toLowerCase(),
                password: String(password || '')
            });
            if (error) return { ok: false, error: error.message };
            return { ok: true, session: data.session, user: data.user };
        } catch (err) {
            return { ok: false, error: err.message || 'Sign in failed.' };
        }
    }

    async function signUpOwner(email, password) {
        try {
            const client = ensureClient();
            const { data, error } = await client.auth.signUp({
                email: String(email || '').trim().toLowerCase(),
                password: String(password || ''),
                options: {
                    emailRedirectTo: global.location.origin + global.location.pathname
                }
            });
            if (error) return { ok: false, error: error.message };
            return { ok: true, user: data.user, session: data.session };
        } catch (err) {
            return { ok: false, error: err.message || 'Could not create owner account.' };
        }
    }

    async function resetPassword(email) {
        try {
            const client = ensureClient();
            const { error } = await client.auth.resetPasswordForEmail(
                String(email || '').trim().toLowerCase(),
                { redirectTo: global.location.origin + global.location.pathname }
            );
            if (error) return { ok: false, error: error.message };
            return { ok: true };
        } catch (err) {
            return { ok: false, error: err.message || 'Could not send reset email.' };
        }
    }

    async function signOut() {
        try {
            const client = ensureClient();
            await client.auth.signOut();
            return { ok: true };
        } catch (err) {
            return { ok: false, error: err.message || 'Sign out failed.' };
        }
    }

    async function checkIsAdmin(userId) {
        if (!userId) return false;
        try {
            const client = ensureClient();
            const { data, error } = await client
                .from('admin_users')
                .select('user_id')
                .eq('user_id', userId)
                .maybeSingle();
            if (error) return false;
            return Boolean(data && data.user_id);
        } catch {
            return false;
        }
    }

    function onAuthStateChange(callback) {
        if (!supabaseClient) return null;
        const { data } = supabaseClient.auth.onAuthStateChange((event, session) => {
            callback(event, session);
        });
        return data.subscription;
    }

    // ============ STORAGE ============
    async function uploadMealImageBlob(blob) {
        const client = ensureClient();
        const fileName = `meals/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.jpg`;
        const { error: uploadError } = await client.storage
            .from(SUPABASE_CONFIG.bucket)
            .upload(fileName, blob, {
                contentType: 'image/jpeg',
                cacheControl: '3600',
                upsert: false
            });
        if (uploadError) {
            return { ok: false, error: uploadError.message || 'Image upload failed.' };
        }
        const { data } = client.storage
            .from(SUPABASE_CONFIG.bucket)
            .getPublicUrl(fileName);
        return {
            ok: true,
            publicUrl: data.publicUrl,
            path: fileName
        };
    }

    async function removeMealImage(imagePath) {
        if (!imagePath || !supabaseClient) return;
        try {
            await supabaseClient.storage.from(SUPABASE_CONFIG.bucket).remove([imagePath]);
        } catch {
            // Best-effort cleanup
        }
    }

    async function dataUrlToBlob(dataUrl) {
        const res = await fetch(dataUrl);
        return res.blob();
    }

    // ============ MEALS (PLATES) ============
    function getMeals() {
        return mealsCache;
    }

    async function fetchMeals() {
        try {
            const client = ensureClient();
            const { data, error } = await client
                .from('meals')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            mealsCache = Array.isArray(data) ? data.map(mapMealFromDb) : [];
            writeCache(CACHE_MEALS_KEY, mealsCache);
            return { ok: true, meals: mealsCache };
        } catch (err) {
            console.error('Failed to load meals from Supabase:', err);
            return { ok: false, error: err.message || 'Unable to load menu.', meals: mealsCache };
        }
    }

    async function addMeal(mealInput) {
        try {
            const client = ensureClient();
            let imageUrl = mealInput.image || '';
            let imagePath = mealInput.imagePath || null;

            if (mealInput.imageBlob) {
                const upload = await uploadMealImageBlob(mealInput.imageBlob);
                if (!upload.ok) return upload;
                imageUrl = upload.publicUrl;
                imagePath = upload.path;
            } else if (imageUrl.startsWith('data:image/')) {
                const blob = await dataUrlToBlob(imageUrl);
                const upload = await uploadMealImageBlob(blob);
                if (!upload.ok) return upload;
                imageUrl = upload.publicUrl;
                imagePath = upload.path;
            }

            const payload = {
                name: String(mealInput.name || '').trim(),
                type: String(mealInput.type || 'Chef Special').trim(),
                description: String(mealInput.description || '').trim(),
                price: Math.max(0, Number(mealInput.price) || 0),
                image_url: imageUrl,
                image_path: imagePath,
                featured: Boolean(mealInput.featured),
                allow_proteins: mealInput.allowProteins !== false,
                available: mealInput.available !== false
            };

            const { data, error } = await client
                .from('meals')
                .insert(payload)
                .select('*')
                .single();

            if (error) {
                if (imagePath && mealInput.imageBlob) {
                    await removeMealImage(imagePath);
                }
                return { ok: false, error: error.message || 'Could not publish plate.' };
            }

            const mapped = mapMealFromDb(data);
            mealsCache = [mapped, ...mealsCache.filter((m) => m.id !== mapped.id)];
            writeCache(CACHE_MEALS_KEY, mealsCache);
            return { ok: true, meal: mapped };
        } catch (err) {
            return { ok: false, error: err.message || 'Could not publish plate.' };
        }
    }

    async function updateMeal(id, updates) {
        try {
            const client = ensureClient();
            const existing = mealsCache.find((m) => m.id === id);
            let nextImageUrl = updates.image !== undefined ? updates.image : existing?.image;
            let nextImagePath = existing?.imagePath || null;
            let oldImagePathToDelete = null;

            if (updates.imageBlob) {
                const upload = await uploadMealImageBlob(updates.imageBlob);
                if (!upload.ok) return upload;
                oldImagePathToDelete = existing?.imagePath || null;
                nextImageUrl = upload.publicUrl;
                nextImagePath = upload.path;
            }

            const payload = {};
            if (updates.name !== undefined) payload.name = String(updates.name).trim();
            if (updates.type !== undefined) payload.type = String(updates.type).trim();
            if (updates.description !== undefined) payload.description = String(updates.description).trim();
            if (updates.price !== undefined) payload.price = Math.max(0, Number(updates.price) || 0);
            if (updates.featured !== undefined) payload.featured = Boolean(updates.featured);
            if (updates.allowProteins !== undefined) payload.allow_proteins = Boolean(updates.allowProteins);
            if (updates.available !== undefined) payload.available = Boolean(updates.available);
            if (nextImageUrl !== undefined) payload.image_url = nextImageUrl;
            if (updates.imageBlob) payload.image_path = nextImagePath;

            const { data, error } = await client
                .from('meals')
                .update(payload)
                .eq('id', id)
                .select('*')
                .single();

            if (error) {
                if (updates.imageBlob && nextImagePath) {
                    await removeMealImage(nextImagePath);
                }
                return { ok: false, error: error.message || 'Could not update plate.' };
            }

            if (oldImagePathToDelete) {
                await removeMealImage(oldImagePathToDelete);
            }

            const mapped = mapMealFromDb(data);
            mealsCache = mealsCache.map((m) => (m.id === id ? mapped : m));
            writeCache(CACHE_MEALS_KEY, mealsCache);
            return { ok: true, meal: mapped };
        } catch (err) {
            return { ok: false, error: err.message || 'Could not update plate.' };
        }
    }

    async function deleteMeal(id) {
        try {
            const client = ensureClient();
            const existing = mealsCache.find((m) => m.id === id);
            const { error } = await client.from('meals').delete().eq('id', id);
            if (error) return { ok: false, error: error.message || 'Could not delete plate.' };
            if (existing?.imagePath) {
                await removeMealImage(existing.imagePath);
            }
            mealsCache = mealsCache.filter((m) => m.id !== id);
            writeCache(CACHE_MEALS_KEY, mealsCache);
            return { ok: true };
        } catch (err) {
            return { ok: false, error: err.message || 'Could not delete plate.' };
        }
    }

    async function clearAllMeals() {
        try {
            const client = ensureClient();
            const paths = mealsCache.map((m) => m.imagePath).filter(Boolean);
            const ids = mealsCache.map((m) => m.id);
            if (ids.length === 0) return { ok: true, meals: [] };
            const { error } = await client.from('meals').delete().in('id', ids);
            if (error) return { ok: false, error: error.message || 'Could not clear plates.' };
            if (paths.length > 0) {
                await client.storage.from(SUPABASE_CONFIG.bucket).remove(paths).catch(() => {});
            }
            mealsCache = [];
            writeCache(CACHE_MEALS_KEY, mealsCache);
            return { ok: true, meals: [] };
        } catch (err) {
            return { ok: false, error: err.message || 'Could not clear plates.' };
        }
    }

    // ============ PROTEINS ============
    function getProteins() {
        return proteinsCache;
    }

    async function fetchProteins() {
        try {
            const client = ensureClient();
            const { data, error } = await client
                .from('proteins')
                .select('*')
                .order('created_at', { ascending: true });
            if (error) throw error;
            proteinsCache = Array.isArray(data) ? data.map(mapProteinFromDb) : [];
            writeCache(CACHE_PROTEINS_KEY, proteinsCache);
            return { ok: true, proteins: proteinsCache };
        } catch (err) {
            console.error('Failed to load proteins from Supabase:', err);
            return { ok: false, error: err.message || 'Unable to load proteins.', proteins: proteinsCache };
        }
    }

    async function addProtein(proteinInput) {
        try {
            const client = ensureClient();
            const payload = {
                name: String(proteinInput.name || '').trim(),
                price: Math.max(0, Number(proteinInput.price) || 0),
                available: proteinInput.available !== false
            };
            const { data, error } = await client
                .from('proteins')
                .insert(payload)
                .select('*')
                .single();
            if (error) return { ok: false, error: error.message || 'Could not add protein.' };
            const mapped = mapProteinFromDb(data);
            proteinsCache = [...proteinsCache, mapped];
            writeCache(CACHE_PROTEINS_KEY, proteinsCache);
            return { ok: true, protein: mapped };
        } catch (err) {
            return { ok: false, error: err.message || 'Could not add protein.' };
        }
    }

    async function updateProtein(id, updates) {
        try {
            const client = ensureClient();
            const payload = {};
            if (updates.name !== undefined) payload.name = String(updates.name).trim();
            if (updates.price !== undefined) payload.price = Math.max(0, Number(updates.price) || 0);
            if (updates.available !== undefined) payload.available = Boolean(updates.available);

            const { data, error } = await client
                .from('proteins')
                .update(payload)
                .eq('id', id)
                .select('*')
                .single();
            if (error) return { ok: false, error: error.message || 'Could not update protein.' };
            const mapped = mapProteinFromDb(data);
            proteinsCache = proteinsCache.map((p) => (p.id === id ? mapped : p));
            writeCache(CACHE_PROTEINS_KEY, proteinsCache);
            return { ok: true, protein: mapped };
        } catch (err) {
            return { ok: false, error: err.message || 'Could not update protein.' };
        }
    }

    async function deleteProtein(id) {
        try {
            const client = ensureClient();
            const { error } = await client.from('proteins').delete().eq('id', id);
            if (error) return { ok: false, error: error.message || 'Could not delete protein.' };
            proteinsCache = proteinsCache.filter((p) => p.id !== id);
            writeCache(CACHE_PROTEINS_KEY, proteinsCache);
            return { ok: true };
        } catch (err) {
            return { ok: false, error: err.message || 'Could not delete protein.' };
        }
    }

    // ============ CART (per customer device) ============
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

    function compressImageToBlob(file, maxWidth = 800, quality = 0.82) {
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
                    canvas.toBlob(
                        (blob) => {
                            if (!blob) {
                                reject(new Error('Could not compress image.'));
                                return;
                            }
                            resolve({
                                blob,
                                previewUrl: URL.createObjectURL(blob)
                            });
                        },
                        'image/jpeg',
                        quality
                    );
                };
                img.src = event.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    global.TreatTimeStore = {
        SUPABASE_CONFIG,
        CART_KEY,
        BRAND_CONFIG,
        MEAL_TYPES,
        getSession,
        signIn,
        signUpOwner,
        resetPassword,
        signOut,
        checkIsAdmin,
        onAuthStateChange,
        getMeals,
        fetchMeals,
        addMeal,
        updateMeal,
        deleteMeal,
        clearAllMeals,
        getProteins,
        fetchProteins,
        addProtein,
        updateProtein,
        deleteProtein,
        getCart,
        saveCart,
        formatNaira,
        compressImageToBlob
    };
})(window);
