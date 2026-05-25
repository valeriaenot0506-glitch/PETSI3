// js/admin.js
let editingProductId = null;

async function checkAdminAccess() {
    const user = await getCurrentUser();
    if (!user || user.role !== 'admin') {
        const notAdminMsg = document.getElementById('notAdminMsg');
        const adminContent = document.getElementById('adminContent');
        if (notAdminMsg) notAdminMsg.style.display = 'block';
        if (adminContent) adminContent.style.display = 'none';
        return false;
    }
    const notAdminMsg = document.getElementById('notAdminMsg');
    const adminContent = document.getElementById('adminContent');
    if (notAdminMsg) notAdminMsg.style.display = 'none';
    if (adminContent) adminContent.style.display = 'block';
    return true;
}

function showAdminSection(section) {
    const dashboard = document.getElementById('dashboardSection');
    const products = document.getElementById('productsSection');
    const addProduct = document.getElementById('addProductSection');
    const orders = document.getElementById('ordersSection');
    const users = document.getElementById('usersSection');
    
    if (dashboard) dashboard.style.display = 'none';
    if (products) products.style.display = 'none';
    if (addProduct) addProduct.style.display = 'none';
    if (orders) orders.style.display = 'none';
    if (users) users.style.display = 'none';
    
    const navLinks = document.querySelectorAll('.admin-sidebar a');
    navLinks.forEach(a => a.classList.remove('active'));
    
    if (section === 'dashboard') {
        if (dashboard) dashboard.style.display = 'block';
        const nav = document.getElementById('navDashboard');
        if (nav) nav.classList.add('active');
        renderDashboard();
    } else if (section === 'products') {
        if (products) products.style.display = 'block';
        const nav = document.getElementById('navProducts');
        if (nav) nav.classList.add('active');
        renderProductsTable();
    } else if (section === 'addProduct') {
        if (addProduct) addProduct.style.display = 'block';
        const nav = document.getElementById('navAddProduct');
        if (nav) nav.classList.add('active');
    } else if (section === 'orders') {
        if (orders) orders.style.display = 'block';
        const nav = document.getElementById('navOrders');
        if (nav) nav.classList.add('active');
        renderOrdersTable();
    } else if (section === 'users') {
        if (users) users.style.display = 'block';
        const nav = document.getElementById('navUsers');
        if (nav) nav.classList.add('active');
        renderUsersTable();
    }
}

async function renderDashboard() {
    try {
        const stats = await getStatsFromDB();
        const statsGrid = document.getElementById('statsGrid');
        if (statsGrid) {
            statsGrid.innerHTML = `
                <div class="stat-card"><h3>📦 Товаров</h3><div class="value">${stats.productsCount}</div></div>
                <div class="stat-card"><h3>💰 Выручка</h3><div class="value">${stats.totalRevenue.toLocaleString()} ₽</div></div>
                <div class="stat-card"><h3>📋 Заказов</h3><div class="value">${stats.ordersCount}</div></div>
                <div class="stat-card"><h3>👥 Пользователей</h3><div class="value">${stats.usersCount}</div></div>
            `;
        }
    } catch(e) { console.error('Ошибка дашборда:', e); }
}

async function renderProductsTable() {
    try {
        const products = await getProducts();
        const container = document.getElementById('productsList');
        if (!container) {
            console.error('productsList не найден');
            return;
        }
        
        if (!products || products.length === 0) {
            container.innerHTML = '<p style="text-align:center;padding:2rem;">📦 Нет товаров. Добавьте первый товар.</p>';
            return;
        }
        
        let html = '<table style="width:100%;border-collapse:collapse;"><thead><tr><th>ID</th><th>Изображение</th><th>Название</th><th>Цена</th><th>Остаток</th><th>Тип</th><th>Действия</th></tr></thead><tbody>';
        
        for (const p of products) {
            // Получаем ID как строку (Firestore возвращает id как строку)
            const productId = String(p.id);
            const shortId = productId.length > 6 ? productId.slice(-6) : productId;
            
            const imgHtml = p.imageUrl ? `<img src="${p.imageUrl}" style="width:50px;height:50px;object-fit:cover;border-radius:8px;" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22%2394a3b8%22%3E%3Cpath d=%22M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15h-2v-2h2v2zm0-4h-2V7h2v6z%22/%3E%3C/svg%3E')">` : '<span style="font-size:1.5rem;">🐾</span>';
            
            html += `<tr>
                <td style="font-size:0.8rem;">${shortId}</td>
                <td style="text-align:center;">${imgHtml}</td>
                <td>${escapeHtml(p.name)}</td>
                <td>${p.price.toLocaleString()} ₽</td>
                <td>${p.stock}</td>
                <td>${p.petType}</td>
                <td>
                    <button class="btn-edit" onclick="window.openEditModal('${productId}')" style="background:#eab308; border:none; padding:4px 10px; border-radius:6px; cursor:pointer; margin-right:5px;">✏️ Редактировать</button>
                    <button class="btn-delete" onclick="window.deleteProductHandler('${productId}')" style="background:#ef4444; color:white; border:none; padding:4px 10px; border-radius:6px; cursor:pointer;">🗑️ Удалить</button>
                </td>
            </tr>`;
        }
        html += '</tbody></table>';
        container.innerHTML = html;
        console.log('✅ Таблица товаров отрисована, количество:', products.length);
    } catch(e) { 
        console.error('Ошибка загрузки товаров:', e);
        const container = document.getElementById('productsList');
        if (container) container.innerHTML = '<p style="color:#dc2626;text-align:center;padding:2rem;">❌ Ошибка загрузки товаров</p>';
    }
}

function openEditModal(id) {
    console.log('✏️ Редактирование товара:', id);
    editingProductId = id;
    loadProductToEdit(id);
    const modal = document.getElementById('editProductModal');
    if (modal) modal.classList.add('active');
}

function closeEditModal() {
    const modal = document.getElementById('editProductModal');
    if (modal) modal.classList.remove('active');
    editingProductId = null;
}

async function loadProductToEdit(id) {
    try {
        const p = await getProductById(id);
        if (!p) {
            console.error('Товар не найден:', id);
            return;
        }
        
        const nameInput = document.getElementById('editProductName');
        const priceInput = document.getElementById('editProductPrice');
        const stockInput = document.getElementById('editProductStock');
        const petTypeSelect = document.getElementById('editProductPetType');
        const brandInput = document.getElementById('editProductBrand');
        const imageInput = document.getElementById('editProductImage');
        const descTextarea = document.getElementById('editProductDescription');
        const isPopularSelect = document.getElementById('editProductIsPopular');
        const preview = document.getElementById('editImagePreview');
        
        if (nameInput) nameInput.value = p.name || '';
        if (priceInput) priceInput.value = p.price || 0;
        if (stockInput) stockInput.value = p.stock || 0;
        if (petTypeSelect) petTypeSelect.value = p.petType || 'cat';
        if (brandInput) brandInput.value = p.brand || '';
        if (imageInput) imageInput.value = p.imageUrl || '';
        if (descTextarea) descTextarea.value = p.description || '';
        if (isPopularSelect) isPopularSelect.value = p.isPopular ? 'true' : 'false';
        
        if (preview) {
            preview.innerHTML = p.imageUrl ? `<img src="${p.imageUrl}" style="width:100%;height:100%;object-fit:cover;" onerror="this.parentElement.innerHTML='<span>🖼️</span>'">` : '<span>🖼️</span>';
        }
        console.log('✅ Товар загружен для редактирования:', p.name);
    } catch(e) { 
        console.error('Ошибка загрузки товара для редактирования:', e);
        alert('Ошибка загрузки товара');
    }
}

async function saveEditedProduct() {
    if (!editingProductId) return;
    try {
        const nameInput = document.getElementById('editProductName');
        const priceInput = document.getElementById('editProductPrice');
        const stockInput = document.getElementById('editProductStock');
        const petTypeSelect = document.getElementById('editProductPetType');
        const brandInput = document.getElementById('editProductBrand');
        const imageInput = document.getElementById('editProductImage');
        const descTextarea = document.getElementById('editProductDescription');
        const isPopularSelect = document.getElementById('editProductIsPopular');
        
        const updatedProduct = {
            name: nameInput ? nameInput.value : '',
            price: parseInt(priceInput ? priceInput.value : 0),
            stock: parseInt(stockInput ? stockInput.value : 0),
            petType: petTypeSelect ? petTypeSelect.value : 'cat',
            brand: brandInput ? brandInput.value : '',
            imageUrl: imageInput ? imageInput.value || null : null,
            description: descTextarea ? descTextarea.value : '',
            isPopular: isPopularSelect ? isPopularSelect.value === 'true' : false
        };
        
        if (!updatedProduct.name || !updatedProduct.price) {
            alert('Заполните название и цену!');
            return;
        }
        
        await updateProduct(editingProductId, updatedProduct);
        closeEditModal();
        await renderProductsTable();
        await renderDashboard();
        alert('✅ Товар обновлён!');
    } catch(e) { 
        console.error('Ошибка сохранения:', e); 
        alert('❌ Ошибка при сохранении товара');
    }
}

async function addProductToFirestore() {
    try {
        const name = document.getElementById('productName')?.value;
        const price = parseInt(document.getElementById('productPrice')?.value);
        const stock = parseInt(document.getElementById('productStock')?.value);
        const petType = document.getElementById('productPetType')?.value;
        const brand = document.getElementById('productBrand')?.value;
        const imageUrl = document.getElementById('productImage')?.value || null;
        const description = document.getElementById('productDescription')?.value;
        const isPopular = document.getElementById('productIsPopular')?.value === 'true';
        
        if (!name || !price) {
            alert('Заполните название и цену!');
            return;
        }
        
        const newProduct = {
            name: name,
            price: price,
            oldPrice: null,
            stock: stock,
            petType: petType || 'cat',
            brand: brand || '',
            imageUrl: imageUrl,
            description: description || '',
            isPopular: isPopular,
            isActive: true,
            rating: 0,
            reviewsCount: 0
        };
        
        await addProductToDB(newProduct);
        alert('✅ Товар добавлен!');
        
        const productName = document.getElementById('productName');
        const productPrice = document.getElementById('productPrice');
        const productStock = document.getElementById('productStock');
        const productBrand = document.getElementById('productBrand');
        const productImage = document.getElementById('productImage');
        const productDescription = document.getElementById('productDescription');
        
        if (productName) productName.value = '';
        if (productPrice) productPrice.value = '';
        if (productStock) productStock.value = '';
        if (productBrand) productBrand.value = '';
        if (productImage) productImage.value = '';
        if (productDescription) productDescription.value = '';
        
        const preview = document.getElementById('imagePreview');
        if (preview) preview.innerHTML = '<span>🖼️</span>';
        
        await renderProductsTable();
        await renderDashboard();
        showAdminSection('products');
    } catch(e) {
        console.error('Ошибка добавления:', e);
        alert('❌ Ошибка при добавлении товара');
    }
}

async function deleteProductHandler(id) {
    if (confirm('Удалить товар?')) {
        try {
            await deleteProductFromDB(id);
            await renderProductsTable();
            await renderDashboard();
            alert('✅ Товар удалён');
        } catch(e) { 
            console.error(e); 
            alert('❌ Ошибка при удалении');
        }
    }
}

async function renderOrdersTable() {
    try {
        const orders = await getAllOrdersFromDB();
        const container = document.getElementById('ordersList');
        if (!container) return;
        
        if (!orders.length) {
            container.innerHTML = '<p style="text-align:center;padding:2rem;">Нет заказов</p>';
            return;
        }
        
        let html = '<table style="width:100%;border-collapse:collapse;"><thead><tr><th>№</th><th>Дата</th><th>Клиент</th><th>Сумма</th><th>Статус</th><th>Действия</th></tr></thead><tbody>';
        for (const o of orders) {
            const orderId = String(o.id);
            const shortId = orderId.length > 6 ? orderId.slice(-6) : orderId;
            
            html += `<tr>
                <td>#${shortId}</td>
                <td>${new Date(o.createdAt).toLocaleString()}</td>
                <td>${escapeHtml(o.fullName)}</td>
                <td>${o.total.toLocaleString()} ₽</td>
                <td>
                    <select onchange="window.updateOrderStatusHandler('${orderId}', this.value)" style="padding:4px 8px;border-radius:20px;">
                        <option value="new" ${o.status === 'new' ? 'selected' : ''}>🆕 Новый</option>
                        <option value="paid" ${o.status === 'paid' ? 'selected' : ''}>💳 Оплачен</option>
                        <option value="shipped" ${o.status === 'shipped' ? 'selected' : ''}>🚚 Доставка</option>
                        <option value="completed" ${o.status === 'completed' ? 'selected' : ''}>✅ Выполнен</option>
                        <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>❌ Отменён</option>
                    </select>
                </td>
                <td><button class="btn-delete" onclick="window.deleteOrderHandler('${orderId}')" style="background:#ef4444;color:white;border:none;padding:4px 10px;border-radius:6px;cursor:pointer;">🗑️</button></td>
            </tr>`;
        }
        html += '</tbody></table>';
        container.innerHTML = html;
    } catch(e) { console.error(e); }
}

async function updateOrderStatusHandler(id, status) {
    try {
        await updateOrderStatusInDB(id, status);
        await renderOrdersTable();
        await renderDashboard();
        alert('✅ Статус обновлён');
    } catch(e) { console.error(e); alert('❌ Ошибка'); }
}

async function deleteOrderHandler(id) {
    if (confirm('Удалить заказ?')) {
        try {
            await deleteOrderFromDB(id);
            await renderOrdersTable();
            await renderDashboard();
            alert('✅ Заказ удалён');
        } catch(e) { console.error(e); alert('❌ Ошибка'); }
    }
}

async function renderUsersTable() {
    try {
        const users = await getUsersFromDB();
        const container = document.getElementById('usersList');
        if (!container) return;
        
        let html = '<table style="width:100%;border-collapse:collapse;"><thead><tr><th>ID</th><th>Имя</th><th>Email</th><th>Телефон</th><th>Роль</th><th>Действия</th></tr></thead><tbody>';
        for (const u of users) {
            const userId = String(u.id);
            const shortId = userId.length > 6 ? userId.slice(-6) : userId;
            
            html += `<tr>
                <td>${shortId}</td>
                <td>${escapeHtml(u.name || '-')}</td>
                <td>${escapeHtml(u.email)}</td>
                <td>${escapeHtml(u.phone || '-')}</td>
                <td>${u.role === 'admin' ? '👑 Админ' : '👤 Пользователь'}</td>
                <td>${u.role !== 'admin' ? `<button class="btn-delete" onclick="window.deleteUserHandler('${userId}')" style="background:#ef4444;color:white;border:none;padding:4px 10px;border-radius:6px;cursor:pointer;">🗑️</button>` : '-'}</td>
            </tr>`;
        }
        html += '</tbody></table>';
        container.innerHTML = html;
    } catch(e) { console.error(e); }
}

async function deleteUserHandler(id) {
    if (confirm('Удалить пользователя?')) {
        try {
            await deleteUserFromDB(id);
            await renderUsersTable();
            await renderDashboard();
            alert('✅ Пользователь удалён');
        } catch(e) { console.error(e); alert('❌ Ошибка'); }
    }
}

function escapeHtml(text) {
    if (!text) return '';
    return text.replace(/[&<>]/g, m => m === '&' ? '&amp;' : m === '<' ? '&lt;' : '&gt;');
}

// Глобальные функции для вызова из HTML
window.showAdminSection = showAdminSection;
window.openEditModal = openEditModal;
window.closeEditModal = closeEditModal;
window.saveEditedProduct = saveEditedProduct;
window.addProduct = addProductToFirestore;
window.deleteProductHandler = deleteProductHandler;
window.updateOrderStatusHandler = updateOrderStatusHandler;
window.deleteOrderHandler = deleteOrderHandler;
window.deleteUserHandler = deleteUserHandler;

// Предпросмотр изображений
document.addEventListener('DOMContentLoaded', () => {
    const productImage = document.getElementById('productImage');
    if (productImage) {
        productImage.addEventListener('input', (e) => {
            const preview = document.getElementById('imagePreview');
            if (preview) {
                const url = e.target.value;
                preview.innerHTML = url ? `<img src="${url}" style="width:100%;height:100%;object-fit:cover;" onerror="this.parentElement.innerHTML='<span>🖼️</span>'">` : '<span>🖼️</span>';
            }
        });
    }
    
    const editProductImage = document.getElementById('editProductImage');
    if (editProductImage) {
        editProductImage.addEventListener('input', (e) => {
            const preview = document.getElementById('editImagePreview');
            if (preview) {
                const url = e.target.value;
                preview.innerHTML = url ? `<img src="${url}" style="width:100%;height:100%;object-fit:cover;" onerror="this.parentElement.innerHTML='<span>🖼️</span>'">` : '<span>🖼️</span>';
            }
        });
    }
    
    if (window.location.pathname.includes('admin.html')) {
        checkAdminAccess().then(ok => { 
            if (ok) {
                console.log('✅ Админ доступ разрешён');
                showAdminSection('dashboard');
            } else {
                console.log('❌ Админ доступ запрещён');
            }
        });
    }
});