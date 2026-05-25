// js/auth.js

async function getCurrentUser() {
    return new Promise((resolve) => {
        const unsubscribe = auth.onAuthStateChanged(async (user) => {
            unsubscribe();
            if (user) {
                try {
                    const userDoc = await db.collection('users').doc(user.uid).get();
                    let userData = userDoc.data();
                    if (!userData) {
                        userData = {
                            email: user.email,
                            name: user.email === 'admin@petshop.ru' ? 'Администратор' : user.email.split('@')[0],
                            role: user.email === 'admin@petshop.ru' ? 'admin' : 'user',
                            phone: '',
                            address: '',
                            createdAt: new Date().toISOString()
                        };
                        await db.collection('users').doc(user.uid).set(userData);
                    }
                    resolve({
                        id: user.uid,
                        email: user.email,
                        name: userData.name || '',
                        role: userData.role || 'user',
                        phone: userData.phone || '',
                        address: userData.address || ''
                    });
                } catch (error) {
                    resolve(null);
                }
            } else {
                resolve(null);
            }
        });
    });
}

async function login(email, password) {
    try {
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        const user = userCredential.user;
        const userDoc = await db.collection('users').doc(user.uid).get();
        let userData = userDoc.data();
        
        if (!userData) {
            userData = {
                email: email,
                name: email === 'admin@petshop.ru' ? 'Администратор' : email.split('@')[0],
                role: email === 'admin@petshop.ru' ? 'admin' : 'user',
                phone: '',
                address: '',
                createdAt: new Date().toISOString()
            };
            await db.collection('users').doc(user.uid).set(userData);
        }
        
        const safeUser = {
            id: user.uid,
            email: user.email,
            name: userData.name,
            role: userData.role,
            phone: userData.phone || '',
            address: userData.address || ''
        };
        
        localStorage.setItem('petshop_current_user', JSON.stringify(safeUser));
        updateAuthUI();
        return { success: true, user: safeUser };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

async function register(name, email, password, phone, address) {
    try {
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        await db.collection('users').doc(user.uid).set({
            email: email,
            name: name,
            phone: phone || '',
            address: address || '',
            role: email === 'admin@petshop.ru' ? 'admin' : 'user',
            createdAt: new Date().toISOString()
        });
        
        const safeUser = {
            id: user.uid,
            email: email,
            name: name,
            role: email === 'admin@petshop.ru' ? 'admin' : 'user',
            phone: phone || '',
            address: address || ''
        };
        
        localStorage.setItem('petshop_current_user', JSON.stringify(safeUser));
        updateAuthUI();
        return { success: true, user: safeUser };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

function logout() {
    auth.signOut();
    localStorage.removeItem('petshop_current_user');
    updateAuthUI();
    window.location.href = 'index.html';
}

function updateAuthUI() {
    const user = JSON.parse(localStorage.getItem('petshop_current_user'));
    const profileLink = document.getElementById('profileLink');
    const loginLink = document.getElementById('loginLink');
    const logoutBtn = document.getElementById('logoutBtn');
    const adminLink = document.getElementById('adminLink');
    
    if (user) {
        if (profileLink) profileLink.style.display = 'inline-flex';
        if (loginLink) loginLink.style.display = 'none';
        if (logoutBtn) {
            logoutBtn.style.display = 'inline-flex';
            logoutBtn.onclick = (e) => {
                e.preventDefault();
                logout();
            };
        }
        if (adminLink) {
            adminLink.style.display = user.role === 'admin' ? 'inline-flex' : 'none';
        }
    } else {
        if (profileLink) profileLink.style.display = 'none';
        if (loginLink) loginLink.style.display = 'inline-flex';
        if (logoutBtn) logoutBtn.style.display = 'none';
        if (adminLink) adminLink.style.display = 'none';
    }
}

window.getCurrentUser = getCurrentUser;
window.login = login;
window.register = register;
window.logout = logout;
window.updateAuthUI = updateAuthUI;

document.addEventListener('DOMContentLoaded', updateAuthUI);