/* 
===============================================
EcoMarket Central Dashboard - JavaScript
Funcionalidades para el dashboard central
===============================================
*/

// Configuración global de la aplicación
const CONFIG = {
    centralAPI: 'http://localhost:8000',
    defaultBranch: 'http://localhost:8001',
    updateInterval: 5000,
    animationDelay: 300
};

// Variables globales
let selectedBranch = CONFIG.defaultBranch;
let inventoryData = [];
let branchInventoryData = [];
let salesData = [];
let currentEditingId = null;

// Variables de paginación
const ITEMS_PER_PAGE = 5; // Máximo 5 productos por página
let centralCurrentPage = 1;
let branchCurrentPage = 1;
let filteredCentralData = [];
let filteredBranchData = [];
// Variables para controlar si hay filtros activos
let isCentralFiltered = false;
let isBranchFiltered = false;

// Utilidades generales
const Utils = {
    // Formatear precio con símbolo de moneda
    formatPrice: (price) => `$${parseFloat(price).toFixed(2)}`,
    
    // Formatear fecha
    formatDate: (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('es-ES', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },
    
    // Mostrar mensaje de alerta
    showAlert: (containerId, message, type = 'success') => {
        const container = document.getElementById(containerId);
        const alertClass = type === 'success' ? 'alert-success' : 'alert-danger';
        container.innerHTML = `<div class="alert ${alertClass} alert-dismissible fade show" role="alert">
            <i class="bi bi-${type === 'success' ? 'check-circle' : 'exclamation-triangle'} me-2"></i>
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>`;
        
        // Auto-eliminar después de 5 segundos
        setTimeout(() => {
            const alert = container.querySelector('.alert');
            if (alert) alert.remove();
        }, 5000);
    },
    
    // Mostrar indicador de carga
    showLoading: (containerId, message = 'Cargando...') => {
        const container = document.getElementById(containerId);
        container.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted">
                    <i class="bi bi-hourglass-split me-2"></i>${message}
                </td>
            </tr>`;
    },
    
    // Validar campos del formulario
    validateForm: (formData) => {
        const errors = [];
        if (!formData.id || formData.id <= 0) {
            errors.push('El ID debe ser un número positivo');
        }
        if (!formData.name || formData.name.trim().length < 2) {
            errors.push('El nombre debe tener al menos 2 caracteres');
        }
        if (!formData.price || formData.price <= 0) {
            errors.push('El precio debe ser mayor que 0');
        }
        if (!formData.stock || formData.stock < 0) {
            errors.push('El stock no puede ser negativo');
        }
        return errors;
    }
};

// Funciones para manejo del inventario central
const InventoryManager = {
    // Obtener inventario del servidor central
    fetchInventory: async () => {
        try {
            const response = await fetch(`${CONFIG.centralAPI}/products`);
            if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
            
            const data = await response.json();
            inventoryData = Array.isArray(data) ? data : [];
            InventoryManager.renderInventory();
            StatsManager.updateStats();
        } catch (error) {
            console.error('Error fetching inventory:', error);
            Utils.showAlert('formMsg', 'Error al cargar el inventario central', 'danger');
            inventoryData = [];
        }
    },
    
    // Renderizar tabla de inventario central
    renderInventory: () => {
        const tbody = document.getElementById('inventoryBody');
        if (!tbody) return;
        
        // Usar datos filtrados si hay filtro activo, sino usar todos los datos
        const dataToShow = isCentralFiltered ? filteredCentralData : inventoryData;
        
        if (dataToShow.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center text-muted">
                        <i class="bi bi-inbox me-2"></i>No hay productos en el inventario
                    </td>
                </tr>`;
            // Ocultar paginación si no hay datos
            const infoElement = document.getElementById('centralPaginationInfo');
            const navElement = document.getElementById('centralPagination');
            if (infoElement) infoElement.innerHTML = 'No hay productos';
            if (navElement) navElement.style.display = 'none';
            return;
        }
        
        // Calcular paginación
        const startIndex = (centralCurrentPage - 1) * ITEMS_PER_PAGE;
        const endIndex = startIndex + ITEMS_PER_PAGE;
        const paginatedData = dataToShow.slice(startIndex, endIndex);
        const totalPages = Math.ceil(dataToShow.length / ITEMS_PER_PAGE);
        
        // Renderizar productos paginados
        tbody.innerHTML = paginatedData.map(product => `
            <tr class="inventory-row" data-id="${product.id}">
                <td><strong>${product.id}</strong></td>
                <td>${product.name}</td>
                <td>${Utils.formatPrice(product.price)}</td>
                <td>
                    <span class="badge ${product.stock < 10 ? 'bg-warning text-dark' : product.stock < 5 ? 'bg-danger' : 'bg-success'}">
                        ${product.stock}
                    </span>
                </td>
                <td>
                    <div class="btn-group btn-group-sm" role="group">
                        <button class="btn btn-outline-primary" onclick="InventoryManager.editProduct(${product.id})" title="Editar">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-outline-danger" onclick="InventoryManager.deleteProduct(${product.id})" title="Eliminar">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
        
        // Actualizar información de paginación
        CentralPagination.updatePaginationInfo(dataToShow.length);
    },
    
    // Agregar nuevo producto
    addProduct: async (formData) => {
        try {
            const response = await fetch(`${CONFIG.centralAPI}/products`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            
            if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
            
            Utils.showAlert('formMsg', 'Producto agregado exitosamente', 'success');
            FormManager.resetForm();
            await InventoryManager.fetchInventory();
        } catch (error) {
            console.error('Error adding product:', error);
            Utils.showAlert('formMsg', 'Error al agregar el producto', 'danger');
        }
    },
    
    // Editar producto existente
    editProduct: async (id) => {
        try {
            const response = await fetch(`${CONFIG.centralAPI}/products/${id}`);
            if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
            
            const product = await response.json();
            
            // Llenar el modal con los datos del producto
            document.getElementById('centralProductId').value = product.id;
            document.getElementById('centralProductName').value = product.name;
            document.getElementById('centralProductPrice').value = product.price;
            document.getElementById('centralProductStock').value = product.stock;
            document.getElementById('centralFormMsg').innerHTML = '';
            
            // Mostrar modal
            const modal = new bootstrap.Modal(document.getElementById('editCentralModal'));
            modal.show();
        } catch (error) {
            console.error('Error fetching product:', error);
            Utils.showAlert('formMsg', 'Error al cargar los datos del producto', 'danger');
        }
    },
    
    // Actualizar producto existente
    updateProduct: async (id, formData) => {
        try {
            const response = await fetch(`${CONFIG.centralAPI}/products/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            
            if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
            
            Utils.showAlert('centralFormMsg', 'Producto actualizado exitosamente', 'success');
            await InventoryManager.fetchInventory();
        } catch (error) {
            console.error('Error updating product:', error);
            Utils.showAlert('centralFormMsg', 'Error al actualizar el producto', 'danger');
        }
    },
    
    // Eliminar producto
    deleteProduct: async (id) => {
        if (!confirm('¿Está seguro que desea eliminar este producto? Esta acción no se puede deshacer.')) {
            return;
        }
        
        try {
            const response = await fetch(`${CONFIG.centralAPI}/products/${id}`, {
                method: 'DELETE'
            });
            
            if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
            
            Utils.showAlert('formMsg', 'Producto eliminado exitosamente', 'success');
            await InventoryManager.fetchInventory();
        } catch (error) {
            console.error('Error deleting product:', error);
            Utils.showAlert('formMsg', 'Error al eliminar el producto', 'danger');
        }
    }
};

// Funciones para manejo del inventario de sucursal
const BranchManager = {
    // Obtener inventario de sucursal
    fetchBranchInventory: async () => {
        try {
            const response = await fetch(`${selectedBranch}/remote-inventory`);
            if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
            
            const data = await response.json();
            branchInventoryData = Array.isArray(data) ? data : [];
            BranchManager.renderBranchInventory();
        } catch (error) {
            console.error('Error fetching branch inventory:', error);
            const tbody = document.getElementById('branchInventoryBody');
            if (tbody) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="5" class="text-center text-danger">
                            <i class="bi bi-exclamation-triangle me-2"></i>Error al conectar con la sucursal
                        </td>
                    </tr>`;
            }
            branchInventoryData = [];
        }
    },
    
    // Renderizar tabla de inventario de sucursal
    renderBranchInventory: () => {
        const tbody = document.getElementById('branchInventoryBody');
        if (!tbody) return;
        
        // Usar datos filtrados si hay filtro activo, sino usar todos los datos
        const dataToShow = isBranchFiltered ? filteredBranchData : branchInventoryData;
        
        if (dataToShow.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center text-muted">
                        <i class="bi bi-inbox me-2"></i>No hay productos en la sucursal
                    </td>
                </tr>`;
            // Ocultar paginación si no hay datos
            const infoElement = document.getElementById('branchPaginationInfo');
            const navElement = document.getElementById('branchPagination');
            if (infoElement) infoElement.innerHTML = 'No hay productos';
            if (navElement) navElement.style.display = 'none';
            return;
        }
        
        // Calcular paginación
        const startIndex = (branchCurrentPage - 1) * ITEMS_PER_PAGE;
        const endIndex = startIndex + ITEMS_PER_PAGE;
        const paginatedData = dataToShow.slice(startIndex, endIndex);
        const totalPages = Math.ceil(dataToShow.length / ITEMS_PER_PAGE);
        
        // Renderizar productos paginados
        tbody.innerHTML = paginatedData.map(product => `
            <tr class="inventory-row branch-row" data-id="${product.id}">
                <td><strong>${product.id}</strong></td>
                <td>${product.name}</td>
                <td>${Utils.formatPrice(product.price)}</td>
                <td>
                    <span class="badge ${product.stock < 10 ? 'bg-warning text-dark' : product.stock < 5 ? 'bg-danger' : 'bg-success'}">
                        ${product.stock}
                    </span>
                </td>
                <td>
                    <button class="btn btn-outline-primary btn-sm" onclick="BranchManager.editBranchProduct(${product.id})" title="Editar">
                        <i class="bi bi-pencil"></i>
                    </button>
                </td>
            </tr>
        `).join('');
        
        // Actualizar información de paginación
        BranchPagination.updatePaginationInfo(dataToShow.length);
    },
    
    // Editar producto de sucursal
    editBranchProduct: async (id) => {
        const product = branchInventoryData.find(p => p.id === id);
        if (!product) {
            Utils.showAlert('formMsg', 'Producto no encontrado', 'danger');
            return;
        }
        
        // Llenar el modal con los datos del producto
        document.getElementById('branchProductId').value = product.id;
        document.getElementById('branchProductName').value = product.name;
        document.getElementById('branchProductPrice').value = product.price;
        document.getElementById('branchProductStock').value = product.stock;
        document.getElementById('branchFormMsg').innerHTML = '';
        
        // Mostrar modal
        const modal = new bootstrap.Modal(document.getElementById('editBranchModal'));
        modal.show();
    },
    
    // Actualizar producto de sucursal
    updateBranchProduct: async (id, formData) => {
        try {
            const response = await fetch(`${selectedBranch}/remote-inventory/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            
            if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
            
            Utils.showAlert('branchFormMsg', 'Producto actualizado exitosamente', 'success');
            await BranchManager.fetchBranchInventory();
        } catch (error) {
            console.error('Error updating branch product:', error);
            Utils.showAlert('branchFormMsg', 'Error al actualizar el producto', 'danger');
        }
    }
};

// Funciones para manejo de ventas
const SalesManager = {
    // Obtener ventas recientes
    fetchSales: async () => {
        try {
            const response = await fetch(`${CONFIG.centralAPI}/sales/recent`);
            if (!response.ok) {
                // Si no hay endpoint de ventas, mostrar datos simulados
                salesData = [];
                SalesManager.renderSales();
                return;
            }
            
            const data = await response.json();
            salesData = Array.isArray(data) ? data : [];
            SalesManager.renderSales();
        } catch (error) {
            console.error('Error fetching sales:', error);
            // Mostrar datos simulados en caso de error
            salesData = [];
            SalesManager.renderSales();
        }
    },
    
    // Renderizar tabla de ventas
    renderSales: () => {
        const tbody = document.getElementById('salesBody');
        if (!tbody) return;
        
        if (salesData.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center text-muted">
                        <i class="bi bi-graph-down me-2"></i>No hay ventas recientes
                    </td>
                </tr>`;
            return;
        }
        
        tbody.innerHTML = salesData.map(sale => `
            <tr>
                <td>
                    <span class="badge bg-secondary">${sale.branch_id || 'Sucursal 001'}</span>
                </td>
                <td><strong>${sale.product_id}</strong></td>
                <td>
                    <span class="badge bg-info text-dark">${sale.quantity_sold}</span>
                </td>
                <td>${Utils.formatPrice(sale.sale_price)}</td>
                <td class="text-muted small">${Utils.formatDate(sale.timestamp)}</td>
            </tr>
        `).join('');
    }
};

// Funciones para manejo de estadísticas
const StatsManager = {
    // Actualizar estadísticas del dashboard
    updateStats: () => {
        const totalProducts = inventoryData.length;
        const totalStock = inventoryData.reduce((sum, product) => sum + product.stock, 0);
        
        // Actualizar elementos del DOM
        const totalProductsElement = document.getElementById('totalProducts');
        const totalStockElement = document.getElementById('totalStock');
        
        if (totalProductsElement) {
            totalProductsElement.textContent = totalProducts;
            totalProductsElement.classList.add('animate__animated', 'animate__pulse');
        }
        
        if (totalStockElement) {
            totalStockElement.textContent = totalStock;
            totalStockElement.classList.add('animate__animated', 'animate__pulse');
        }
    }
};

// Funciones para manejo de formularios
const FormManager = {
    // Resetear formulario principal
    resetForm: () => {
        const form = document.getElementById('productForm');
        if (form) {
            form.reset();
            document.getElementById('formMsg').innerHTML = '';
        }
    },
    
    // Obtener datos del formulario principal
    getFormData: () => {
        return {
            id: parseInt(document.getElementById('productId').value),
            name: document.getElementById('productName').value.trim(),
            price: parseFloat(document.getElementById('productPrice').value),
            stock: parseInt(document.getElementById('productStock').value)
        };
    },
    
    // Obtener datos del modal de edición central
    getCentralModalData: () => {
        return {
            id: parseInt(document.getElementById('centralProductId').value),
            name: document.getElementById('centralProductName').value.trim(),
            price: parseFloat(document.getElementById('centralProductPrice').value),
            stock: parseInt(document.getElementById('centralProductStock').value)
        };
    },
    
    // Obtener datos del modal de edición de sucursal
    getBranchModalData: () => {
        return {
            id: parseInt(document.getElementById('branchProductId').value),
            name: document.getElementById('branchProductName').value.trim(),
            price: parseFloat(document.getElementById('branchProductPrice').value),
            stock: parseInt(document.getElementById('branchProductStock').value)
        };
    }
};

// Funciones para búsqueda y filtrado
const SearchManager = {
    // Filtrar inventario central por término de búsqueda
    filterCentralInventory: (searchTerm) => {
        if (!searchTerm || searchTerm.trim() === '') {
            // Si no hay término de búsqueda, limpiar filtros
            filteredCentralData = [];
            isCentralFiltered = false;
            centralCurrentPage = 1;
            InventoryManager.renderInventory();
            return;
        }
        
        // Filtrar datos
        const term = searchTerm.toLowerCase().trim();
        filteredCentralData = inventoryData.filter(product => {
            return product.name.toLowerCase().includes(term) || 
                   product.id.toString().includes(term);
        });
        
        // Activar filtro y resetear a la primera página
        isCentralFiltered = true;
        centralCurrentPage = 1;
        
        // Re-renderizar con datos filtrados
        InventoryManager.renderInventory();
    },

    // Filtrar inventario de sucursal por término de búsqueda  
    filterBranchInventory: (searchTerm) => {
        if (!searchTerm || searchTerm.trim() === '') {
            // Si no hay término de búsqueda, limpiar filtros
            filteredBranchData = [];
            isBranchFiltered = false;
            branchCurrentPage = 1;
            BranchManager.renderBranchInventory();
            return;
        }
        
        // Filtrar datos
        const term = searchTerm.toLowerCase().trim();
        filteredBranchData = branchInventoryData.filter(product => {
            return product.name.toLowerCase().includes(term) || 
                   product.id.toString().includes(term);
        });
        
        // Activar filtro y resetear a la primera página
        isBranchFiltered = true;
        branchCurrentPage = 1;
        
        // Re-renderizar con datos filtrados
        BranchManager.renderBranchInventory();
    },
    
    // Configurar búsqueda en tiempo real para inventario de sucursal
    setupSearch: () => {
        // Búsqueda para inventario de sucursal
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                // CORREGIDO: Ahora busca en el inventario de SUCURSAL
                SearchManager.filterBranchInventory(e.target.value);
            });
        }

        // Búsqueda para inventario central
        const centralSearchInput = document.getElementById('centralSearchInput');
        if (centralSearchInput) {
            centralSearchInput.addEventListener('input', (e) => {
                // Busca en el inventario CENTRAL
                SearchManager.filterCentralInventory(e.target.value);
            });
        }
    }
};

// Event Listeners para formularios y modales
const EventManager = {
    // Configurar todos los event listeners
    setup: () => {
        // Formulario principal de agregar producto
        const productForm = document.getElementById('productForm');
        if (productForm) {
            productForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                
                const formData = FormManager.getFormData();
                const errors = Utils.validateForm(formData);
                
                if (errors.length > 0) {
                    Utils.showAlert('formMsg', errors.join('<br>'), 'danger');
                    return;
                }
                
                await InventoryManager.addProduct(formData);
            });
        }
        
        // Modal de edición del inventario central
        const editCentralForm = document.getElementById('editCentralForm');
        if (editCentralForm) {
            editCentralForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                
                const formData = FormManager.getCentralModalData();
                const errors = Utils.validateForm(formData);
                
                if (errors.length > 0) {
                    Utils.showAlert('centralFormMsg', errors.join('<br>'), 'danger');
                    return;
                }
                
                await InventoryManager.updateProduct(formData.id, formData);
            });
        }
        
        // Modal de edición del inventario de sucursal
        const editBranchForm = document.getElementById('editBranchForm');
        if (editBranchForm) {
            editBranchForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                
                const formData = FormManager.getBranchModalData();
                const errors = Utils.validateForm(formData);
                
                if (errors.length > 0) {
                    Utils.showAlert('branchFormMsg', errors.join('<br>'), 'danger');
                    return;
                }
                
                await BranchManager.updateBranchProduct(formData.id, formData);
            });
        }
        
        // Selector de sucursal
        const branchSelect = document.getElementById('branchSelect');
        if (branchSelect) {
            branchSelect.addEventListener('change', (e) => {
                selectedBranch = e.target.value;
                BranchManager.fetchBranchInventory();
            });
        }
        
        // Configurar búsqueda
        SearchManager.setupSearch();
        
        // Limpiar modales al cerrarlos
        EventManager.setupModalEvents();
    },
    
    // Configurar eventos de modales
    setupModalEvents: () => {
        const modals = ['editCentralModal', 'editBranchModal'];
        
        modals.forEach(modalId => {
            const modalElement = document.getElementById(modalId);
            if (modalElement) {
                modalElement.addEventListener('hidden.bs.modal', () => {
                    // Limpiar mensajes de error
                    const msgContainer = modalElement.querySelector('[id$="FormMsg"]');
                    if (msgContainer) {
                        msgContainer.innerHTML = '';
                    }
                });
            }
        });
    }
};

// Manager de paginación central
const CentralPagination = {
    goToPage: (page) => {
        const dataToShow = isCentralFiltered ? filteredCentralData : inventoryData;
        const totalPages = Math.ceil(dataToShow.length / ITEMS_PER_PAGE);
        
        if (page >= 1 && page <= totalPages) {
            centralCurrentPage = page;
            InventoryManager.renderInventory();
        }
    },
    
    nextPage: () => {
        const dataToShow = isCentralFiltered ? filteredCentralData : inventoryData;
        const totalPages = Math.ceil(dataToShow.length / ITEMS_PER_PAGE);
        if (centralCurrentPage < totalPages) {
            CentralPagination.goToPage(centralCurrentPage + 1);
        }
    },
    
    previousPage: () => {
        if (centralCurrentPage > 1) {
            CentralPagination.goToPage(centralCurrentPage - 1);
        }
    },
    
    updatePaginationInfo: (totalItems) => {
        const infoElement = document.getElementById('centralPaginationInfo');
        const navElement = document.getElementById('centralPagination');
        
        if (!infoElement || !navElement) {
            return;
        }
        
        // Calcular totalPages basado en totalItems
        const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
        
        // Información de paginación
        const startItem = (centralCurrentPage - 1) * ITEMS_PER_PAGE + 1;
        const endItem = Math.min(centralCurrentPage * ITEMS_PER_PAGE, totalItems);
        infoElement.innerHTML = `Mostrando ${startItem}-${endItem} de ${totalItems} productos`;
        
        // Navegación de paginación - versión simplificada
        if (totalPages <= 1) {
            // Ocultar navegación si solo hay 1 página o menos
            navElement.style.display = 'none';
        } else {
            navElement.style.display = 'flex';  // Usar flex en lugar de block
            
            // Buscar elementos específicos por posición en lugar de onclick
            const pageItems = navElement.querySelectorAll('.page-item');
            
            if (pageItems.length >= 3) {
                // Primer item: botón anterior
                const prevItem = pageItems[0];
                if (centralCurrentPage === 1) {
                    prevItem.classList.add('disabled');
                } else {
                    prevItem.classList.remove('disabled');
                }
                
                // Segundo item: número de página
                const pageItem = pageItems[1];
                const pageSpan = pageItem.querySelector('.page-link');
                if (pageSpan) {
                    pageSpan.textContent = centralCurrentPage;
                }
                pageItem.classList.add('active');
                
                // Tercer item: botón siguiente
                const nextItem = pageItems[2];
                if (centralCurrentPage === totalPages) {
                    nextItem.classList.add('disabled');
                } else {
                    nextItem.classList.remove('disabled');
                }
            }
        }
    }
};

// Manager de paginación de sucursal
const BranchPagination = {
    goToPage: (page) => {
        const dataToShow = isBranchFiltered ? filteredBranchData : branchInventoryData;
        const totalPages = Math.ceil(dataToShow.length / ITEMS_PER_PAGE);
        
        if (page >= 1 && page <= totalPages) {
            branchCurrentPage = page;
            BranchManager.renderBranchInventory();
        }
    },
    
    nextPage: () => {
        const dataToShow = isBranchFiltered ? filteredBranchData : branchInventoryData;
        const totalPages = Math.ceil(dataToShow.length / ITEMS_PER_PAGE);
        if (branchCurrentPage < totalPages) {
            BranchPagination.goToPage(branchCurrentPage + 1);
        }
    },
    
    previousPage: () => {
        if (branchCurrentPage > 1) {
            BranchPagination.goToPage(branchCurrentPage - 1);
        }
    },
    
    updatePaginationInfo: (totalItems) => {
        const infoElement = document.getElementById('branchPaginationInfo');
        const navElement = document.getElementById('branchPagination');
        
        if (!infoElement || !navElement) return;
        
        // Calcular totalPages basado en totalItems
        const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
        
        // Información de paginación
        const startItem = (branchCurrentPage - 1) * ITEMS_PER_PAGE + 1;
        const endItem = Math.min(branchCurrentPage * ITEMS_PER_PAGE, totalItems);
        infoElement.innerHTML = `Mostrando ${startItem}-${endItem} de ${totalItems} productos`;
        
        // Navegación de paginación - versión simplificada
        if (totalPages <= 1) {
            // Ocultar navegación si solo hay 1 página o menos
            navElement.style.display = 'none';
        } else {
            navElement.style.display = 'flex';  // Usar flex en lugar de block
            
            // Buscar elementos específicos por posición en lugar de onclick
            const pageItems = navElement.querySelectorAll('.page-item');
            
            if (pageItems.length >= 3) {
                // Primer item: botón anterior
                const prevItem = pageItems[0];
                if (branchCurrentPage === 1) {
                    prevItem.classList.add('disabled');
                } else {
                    prevItem.classList.remove('disabled');
                }
                
                // Segundo item: número de página
                const pageItem = pageItems[1];
                const pageSpan = pageItem.querySelector('.page-link');
                if (pageSpan) {
                    pageSpan.textContent = branchCurrentPage;
                }
                pageItem.classList.add('active');
                
                // Tercer item: botón siguiente
                const nextItem = pageItems[2];
                if (branchCurrentPage === totalPages) {
                    nextItem.classList.add('disabled');
                } else {
                    nextItem.classList.remove('disabled');
                }
            }
        }
    }
};

// Funciones de inicialización
const DashboardApp = {
    // Inicializar la aplicación
    init: async () => {
        console.log('Inicializando EcoMarket Dashboard...');
        
        // Configurar event listeners
        EventManager.setup();
        
        // Cargar datos iniciales
        await DashboardApp.loadInitialData();
        
        // Configurar actualizaciones automáticas
        DashboardApp.setupAutoUpdate();
        
        console.log('Dashboard inicializado correctamente');
    },
    
    // Cargar datos iniciales
    loadInitialData: async () => {
        // Mostrar indicadores de carga
        Utils.showLoading('inventoryBody', 'Cargando inventario central...');
        Utils.showLoading('branchInventoryBody', 'Cargando inventario de sucursal...');
        Utils.showLoading('salesBody', 'Cargando ventas recientes...');
        
        // Cargar datos en paralelo
        await Promise.all([
            InventoryManager.fetchInventory(),
            BranchManager.fetchBranchInventory(),
            SalesManager.fetchSales()
        ]);
    },
    
    // Configurar actualizaciones automáticas
    setupAutoUpdate: () => {
        setInterval(async () => {
            await Promise.all([
                InventoryManager.fetchInventory(),
                BranchManager.fetchBranchInventory(),
                SalesManager.fetchSales()
            ]);
        }, CONFIG.updateInterval);
    },
    
    // Refrescar todos los datos manualmente
    refresh: async () => {
        await DashboardApp.loadInitialData();
        Utils.showAlert('formMsg', 'Datos actualizados correctamente', 'success');
    }
};

// Funciones globales para compatibilidad con HTML onclick
function resetForm() {
    FormManager.resetForm();
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    DashboardApp.init();
});

// Exportar funciones principales para uso global
window.InventoryManager = InventoryManager;
window.BranchManager = BranchManager;
window.SalesManager = SalesManager;
window.DashboardApp = DashboardApp;
window.CentralPagination = CentralPagination;
window.BranchPagination = BranchPagination;
