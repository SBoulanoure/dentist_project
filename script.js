// Patient Management System
class PatientManager {
    constructor() {
        this.patients = this.loadPatients();
        this.allQueueItems = this.loadAllQueue(); // All queue history
        this.queue = this.loadQueue(); // Today's queue only
        this.currentPatientId = null;
        this.currentPage = 'patients';
        this.historyFilter = null;
        this.nextId = this.loadNextId(); // Track next available ID
        this.currentLanguage = this.loadLanguage(); // Load saved language
        this.currentTheme = this.loadTheme(); // Load saved theme
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderPatients();
        this.updateStatistics();
        this.setTodayDate();
        this.initDragScroll();
        this.applyLanguage(); // Apply saved language
        this.applyTheme(); // Apply saved theme
    }

    // Language Management
    loadLanguage() {
        return localStorage.getItem('language') || 'en';
    }

    saveLanguage() {
        localStorage.setItem('language', this.currentLanguage);
    }

    toggleLanguage() {
        this.currentLanguage = this.currentLanguage === 'en' ? 'fr' : 'en';
        this.saveLanguage();
        this.applyLanguage();
        this.showToast(
            this.currentLanguage === 'en' ? 'Language changed to English' : 'Langue changée en Français',
            'success'
        );
    }

    applyLanguage() {
        const lang = this.currentLanguage;
        document.getElementById('currentLang').textContent = lang.toUpperCase();
        
        // Update all elements with data-en and data-fr attributes
        const elements = document.querySelectorAll('[data-en][data-fr]');
        elements.forEach(el => {
            const text = el.getAttribute(`data-${lang}`);
            if (text) {
                if (el.tagName === 'INPUT') {
                    // For inputs, update placeholder
                    const placeholder = el.getAttribute(`data-${lang}-placeholder`);
                    if (placeholder) el.placeholder = placeholder;
                } else if (el.tagName === 'OPTION') {
                    // For option elements, update text content
                    el.textContent = text;
                } else {
                    // For other elements, update text content
                    el.textContent = text;
                }
            }
        });
    }

    // Theme Management
    loadTheme() {
        return localStorage.getItem('theme') || 'light';
    }

    saveTheme() {
        localStorage.setItem('theme', this.currentTheme);
    }

    toggleTheme() {
        this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.saveTheme();
        this.applyTheme();
        const message = this.currentLanguage === 'en' 
            ? `${this.currentTheme === 'dark' ? 'Dark' : 'Light'} mode enabled`
            : `Mode ${this.currentTheme === 'dark' ? 'sombre' : 'clair'} activé`;
        this.showToast(message, 'success');
    }

    applyTheme() {
        const themeIcon = document.getElementById('themeIcon');
        if (this.currentTheme === 'dark') {
            document.body.classList.add('dark-mode');
            themeIcon.textContent = '☀️';
        } else {
            document.body.classList.remove('dark-mode');
            themeIcon.textContent = '🌙';
        }
    }

    setTodayDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('visitDate').value = today;
        document.getElementById('paymentDate').value = today;
    }

    setupEventListeners() {
        // Patient form
        document.getElementById('patientForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addPatient();
        });

        // Visit form
        document.getElementById('visitForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addVisit();
        });

        // Payment form
        document.getElementById('paymentForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addPayment();
        });

        // Search and filter
        document.getElementById('searchInput').addEventListener('input', () => {
            this.renderPatients();
        });

        document.getElementById('filterStatus').addEventListener('change', () => {
            this.renderPatients();
        });

        // Modal close buttons
        document.querySelector('.close').addEventListener('click', () => {
            document.getElementById('patientModal').style.display = 'none';
        });

        document.querySelector('.close-visit').addEventListener('click', () => {
            document.getElementById('visitModal').style.display = 'none';
        });

        document.querySelector('.close-payment').addEventListener('click', () => {
            document.getElementById('paymentModal').style.display = 'none';
        });

        document.querySelector('.close-treatment').addEventListener('click', () => {
            document.getElementById('treatmentModal').style.display = 'none';
        });

        document.querySelector('.close-queue').addEventListener('click', () => {
            document.getElementById('addToQueueModal').style.display = 'none';
        });

        // Treatment form
        document.getElementById('treatmentForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTreatment();
        });

        // Add to queue form
        document.getElementById('addToQueueForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addToQueue();
        });

        // History filter
        document.getElementById('filterDate').addEventListener('change', (e) => {
            this.historyFilter = e.target.value || null;
            this.renderHistory();
            this.updateHistoryStats();
        });

        // Close modals when clicking outside
        window.addEventListener('click', (e) => {
            const patientModal = document.getElementById('patientModal');
            const visitModal = document.getElementById('visitModal');
            const paymentModal = document.getElementById('paymentModal');
            const treatmentModal = document.getElementById('treatmentModal');
            const addToQueueModal = document.getElementById('addToQueueModal');
            
            if (e.target === patientModal) {
                patientModal.style.display = 'none';
            }
            if (e.target === visitModal) {
                visitModal.style.display = 'none';
            }
            if (e.target === paymentModal) {
                paymentModal.style.display = 'none';
            }
            if (e.target === treatmentModal) {
                treatmentModal.style.display = 'none';
            }
            if (e.target === addToQueueModal) {
                addToQueueModal.style.display = 'none';
            }
        });
    }

    loadPatients() {
        const data = localStorage.getItem('dentistPatients');
        return data ? JSON.parse(data) : [];
    }

    savePatients() {
        localStorage.setItem('dentistPatients', JSON.stringify(this.patients));
        this.saveNextId(); // Save ID counter
        this.createAutoBackup(); // Auto-backup on every save
    }

    loadNextId() {
        // Load the next available ID or calculate from existing data
        const savedId = localStorage.getItem('dentistNextId');
        if (savedId) {
            return parseInt(savedId);
        }
        
        // Calculate from existing data
        let maxId = 0;
        
        // Check patient IDs
        this.patients.forEach(patient => {
            if (patient.id > maxId) maxId = patient.id;
            // Check visit IDs
            if (patient.visits) {
                patient.visits.forEach(visit => {
                    if (visit.id > maxId) maxId = visit.id;
                });
            }
            // Check payment IDs
            if (patient.payments) {
                patient.payments.forEach(payment => {
                    if (payment.id > maxId) maxId = payment.id;
                });
            }
        });
        
        // Check queue IDs
        if (this.allQueueItems) {
            this.allQueueItems.forEach(item => {
                if (item.id > maxId) maxId = item.id;
            });
        }
        
        return maxId + 1;
    }

    saveNextId() {
        localStorage.setItem('dentistNextId', this.nextId.toString());
    }

    getNextId() {
        const id = this.nextId;
        this.nextId++;
        this.saveNextId();
        return id;
    }

    loadAllQueue() {
        const data = localStorage.getItem('dentistQueue');
        return data ? JSON.parse(data) : [];
    }

    loadQueue() {
        // Filter only today's queue from all queue items
        const today = new Date().toISOString().split('T')[0];
        return this.allQueueItems.filter(q => q.date === today);
    }

    saveQueue() {
        // Update allQueueItems with current queue
        const today = new Date().toISOString().split('T')[0];
        
        // Remove today's items from allQueueItems
        this.allQueueItems = this.allQueueItems.filter(q => q.date !== today);
        
        // Add current queue items
        this.allQueueItems = [...this.allQueueItems, ...this.queue];
        
        // Save to localStorage
        localStorage.setItem('dentistQueue', JSON.stringify(this.allQueueItems));
        this.createAutoBackup(); // Auto-backup on every save
    }

    addPatient() {
        const fullName = document.getElementById('fullName').value.trim();
        const cin = document.getElementById('cin').value.trim();
        const totalAmount = parseFloat(document.getElementById('totalAmount').value);
        const paidAmount = parseFloat(document.getElementById('paidAmount').value) || 0;

        if (!fullName || !cin || isNaN(totalAmount) || totalAmount < 0) {
            this.showToast('Please fill in all required fields correctly.', 'error');
            return;
        }

        if (paidAmount > totalAmount) {
            this.showToast('Paid amount cannot exceed total amount.', 'error');
            return;
        }

        // Check if CIN already exists
        if (this.patients.some(p => p.cin.toLowerCase() === cin.toLowerCase())) {
            this.showToast('A patient with this CIN already exists.', 'warning');
            return;
        }

        const today = new Date().toISOString().split('T')[0];
        const timestamp = Date.now();
        
        const patient = {
            id: this.getNextId(),
            fullName,
            cin,
            totalAmount,
            paidAmount,
            leftAmount: totalAmount - paidAmount,
            visits: [{
                id: this.getNextId(),
                date: today,
                notes: 'Initial registration - First visit',
                timestamp: timestamp
            }],
            payments: paidAmount > 0 ? [{
                amount: paidAmount,
                date: today,
                timestamp: timestamp
            }] : [],
            createdAt: timestamp
        };

        this.patients.push(patient);
        this.savePatients();
        this.renderPatients();
        this.updateStatistics();
        this.initDragScroll();

        // Reset form
        document.getElementById('patientForm').reset();
        
        this.showToast(`Patient ${fullName} added successfully with first visit recorded!`, 'success');
    }

    addVisit() {
        const visitDate = document.getElementById('visitDate').value;
        const visitNotes = document.getElementById('visitNotes').value.trim();
        const paymentAmount = parseFloat(document.getElementById('visitPaymentAmount').value) || 0;

        if (!visitDate) {
            this.showToast('Please select a visit date.', 'warning');
            return;
        }

        const patient = this.patients.find(p => p.id === this.currentPatientId);
        if (!patient) return;

        // Validate payment amount
        if (paymentAmount < 0) {
            this.showToast('Payment amount cannot be negative.', 'error');
            return;
        }

        if (paymentAmount > patient.leftAmount) {
            this.showToast(`Payment amount cannot exceed the remaining balance of ${patient.leftAmount.toFixed(2)} DH`, 'error');
            return;
        }

        // Add visit
        const timestamp = Date.now();
        const visit = {
            id: this.getNextId(),
            date: visitDate,
            notes: visitNotes || 'No notes',
            timestamp: timestamp
        };
        patient.visits.push(visit);

        // Add payment if amount > 0
        if (paymentAmount > 0) {
            const payment = {
                id: this.getNextId(),
                amount: paymentAmount,
                date: visitDate,
                timestamp: timestamp
            };
            patient.payments.push(payment);
            patient.paidAmount += paymentAmount;
            patient.leftAmount = patient.totalAmount - patient.paidAmount;
        }

        this.savePatients();
        this.renderPatients();
        this.updateStatistics();
        this.initDragScroll();

        // Close modal and reset form
        document.getElementById('visitModal').style.display = 'none';
        document.getElementById('visitForm').reset();
        document.getElementById('visitPaymentAmount').value = '0';
        this.setTodayDate();
        
        this.showToast(`Visit ${paymentAmount > 0 ? 'and payment ' : ''}added successfully!`, 'success');
    }

    addPayment() {
        const paymentAmount = parseFloat(document.getElementById('paymentAmount').value);
        const paymentDate = document.getElementById('paymentDate').value;

        if (!paymentAmount || paymentAmount <= 0 || !paymentDate) {
            this.showToast('Please enter a valid payment amount and date.', 'warning');
            return;
        }

        const patient = this.patients.find(p => p.id === this.currentPatientId);
        if (!patient) return;

        if (paymentAmount > patient.leftAmount) {
            this.showToast(`Payment amount cannot exceed the remaining balance of ${patient.leftAmount.toFixed(2)} DH`, 'error');
            return;
        }

        const timestamp = Date.now();
        const payment = {
            id: this.getNextId(),
            amount: paymentAmount,
            date: paymentDate,
            timestamp: timestamp
        };

        patient.payments.push(payment);
        patient.paidAmount += paymentAmount;
        patient.leftAmount = patient.totalAmount - patient.paidAmount;

        this.savePatients();
        this.renderPatients();
        this.updateStatistics();

        // Close modal and reset form
        document.getElementById('paymentModal').style.display = 'none';
        document.getElementById('paymentForm').reset();
        this.setTodayDate();
        
        // this.showNotification('Payment recorded successfully!', 'success');
    }

    deletePatient(id) {
        const patient = this.patients.find(p => p.id === id);
        if (!patient) return;

        this.showConfirmDialog(
            'Delete Patient?',
            `Are you sure you want to delete <strong>${patient.fullName}</strong>?<br><br>
            <span style="color: #f44336;">⚠️ This will permanently delete:</span><br>
            • All patient information<br>
            • ${patient.visits.length} visit record${patient.visits.length !== 1 ? 's' : ''}<br>
            • ${patient.payments.length} payment record${patient.payments.length !== 1 ? 's' : ''}<br><br>
            <strong>This action cannot be undone!</strong>`,
            () => {
                this.patients = this.patients.filter(p => p.id !== id);
                this.savePatients();
                this.renderPatients();
                this.updateStatistics();
                this.initDragScroll();
                this.showToast('Patient deleted successfully!', 'success');
            }
        );
    }

    showConfirmDialog(title, message, onConfirm) {
        const modal = document.getElementById('confirmModal');
        const titleEl = document.getElementById('confirmTitle');
        const messageEl = document.getElementById('confirmMessage');
        const cancelBtn = document.getElementById('confirmCancel');
        const deleteBtn = document.getElementById('confirmDelete');

        titleEl.textContent = title;
        messageEl.innerHTML = message;

        modal.style.display = 'block';

        // Remove old event listeners by cloning buttons
        const newCancelBtn = cancelBtn.cloneNode(true);
        const newDeleteBtn = deleteBtn.cloneNode(true);
        cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
        deleteBtn.parentNode.replaceChild(newDeleteBtn, deleteBtn);

        // Add new event listeners
        newCancelBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });

        newDeleteBtn.addEventListener('click', () => {
            modal.style.display = 'none';
            onConfirm();
        });

        // Close on outside click
        const closeOnOutside = (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
                window.removeEventListener('click', closeOnOutside);
            }
        };
        window.addEventListener('click', closeOnOutside);
    }

    openVisitModal(patientId) {
        this.currentPatientId = patientId;
        const patient = this.patients.find(p => p.id === patientId);
        
        // Update remaining balance display
        if (patient) {
            const balanceDiv = document.getElementById('remainingBalance');
            balanceDiv.innerHTML = `
                <p><strong>Remaining Balance:</strong> 
                <span style="color: ${patient.leftAmount > 0 ? '#ff9800' : '#4caf50'}; font-size: 1.2em; font-weight: bold;">
                    ${patient.leftAmount.toFixed(2)} MAD
                </span></p>
            `;
            
            // Set max attribute for payment input
            document.getElementById('visitPaymentAmount').setAttribute('max', patient.leftAmount);
        }
        
        document.getElementById('visitModal').style.display = 'block';
    }

    openPaymentModal(patientId) {
        this.currentPatientId = patientId;
        const patient = this.patients.find(p => p.id === patientId);
        if (patient && patient.leftAmount <= 0) {
            this.showToast('This patient has no remaining balance.', 'info');
            return;
        }
        document.getElementById('paymentModal').style.display = 'block';
    }

    openAddTreatmentModal(patientId) {
        this.currentPatientId = patientId;
        const patient = this.patients.find(p => p.id === patientId);
        
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('treatmentDate').value = today;
        document.getElementById('treatmentPaymentAmount').value = '0';
        
        // Update balance display
        if (patient) {
            const balanceDiv = document.getElementById('treatmentBalance');
            balanceDiv.innerHTML = `
                <p><strong>Current Balance:</strong> 
                <span style="color: ${patient.leftAmount > 0 ? '#ff9800' : '#4caf50'}; font-size: 1.2em; font-weight: bold;">
                    ${patient.leftAmount.toFixed(2)} MAD
                </span></p>
                <p style="font-size: 0.9em; color: #666; margin-top: 5px;">
                    <em>New balance will increase by treatment cost</em>
                </p>
            `;
        }
        
        document.getElementById('treatmentModal').style.display = 'block';
    }

    addTreatment() {
        const description = document.getElementById('treatmentDescription').value.trim();
        const cost = parseFloat(document.getElementById('treatmentCost').value);
        const date = document.getElementById('treatmentDate').value;
        const notes = document.getElementById('treatmentNotes').value.trim();
        const paymentAmount = parseFloat(document.getElementById('treatmentPaymentAmount').value) || 0;

        if (!description || !cost || cost <= 0 || !date) {
            this.showToast('Please fill in all required fields correctly.', 'warning');
            return;
        }

        if (paymentAmount < 0) {
            this.showToast('Payment amount cannot be negative.', 'error');
            return;
        }

        if (paymentAmount > cost) {
            this.showToast('Payment cannot exceed treatment cost.', 'error');
            return;
        }

        const patient = this.patients.find(p => p.id === this.currentPatientId);
        if (!patient) return;

        // Add new treatment cost to total
        patient.totalAmount += cost;
        patient.leftAmount += cost;

        // Add visit record for this treatment
        const timestamp = Date.now();
        const visit = {
            id: this.getNextId(),
            date: date,
            notes: `🦷 ${description}${notes ? ' - ' + notes : ''} (Cost: ${cost.toFixed(2)} DH)`,
            timestamp: timestamp
        };
        patient.visits.push(visit);

        // Add payment if amount > 0
        if (paymentAmount > 0) {
            const payment = {
                id: this.getNextId(),
                amount: paymentAmount,
                date: date,
                timestamp: timestamp
            };
            patient.payments.push(payment);
            patient.paidAmount += paymentAmount;
            patient.leftAmount -= paymentAmount;
        }

        this.savePatients();
        this.renderPatients();
        this.updateStatistics();
        this.initDragScroll();

        // Close modal and reset form
        document.getElementById('treatmentModal').style.display = 'none';
        document.getElementById('treatmentForm').reset();

        this.showToast(`Treatment added! New total: ${patient.totalAmount.toFixed(2)} DH - Balance: ${patient.leftAmount.toFixed(2)} DH`, 'success');
    }

    viewPatientDetails(patientId) {
        const patient = this.patients.find(p => p.id === patientId);
        if (!patient) return;

        const modal = document.getElementById('patientModal');
        const modalBody = document.getElementById('modalBody');

        // Sort visits and payments by date (most recent first)
        const sortedVisits = [...patient.visits].sort((a, b) => new Date(b.date) - new Date(a.date));
        const sortedPayments = [...patient.payments].sort((a, b) => new Date(b.date) - new Date(a.date));

        const isPaid = patient.leftAmount === 0;
        const totalPayments = sortedPayments.reduce((sum, p) => sum + p.amount, 0);

        modalBody.innerHTML = `
            <div class="patient-details-modal">
                <!-- Patient Header Card -->
                <div class="detail-section patient-header-section">
                    <div class="patient-avatar">👤</div>
                    <div class="patient-main-info">
                        <h3>${patient.fullName}</h3>
                        <p class="cin-badge">CIN: ${patient.cin}</p>
                        ${isPaid ? '<span class="status-badge paid">✓ Fully Paid</span>' : '<span class="status-badge pending">⏳ Payment Pending</span>'}
                    </div>
                </div>

                <!-- Financial Summary Cards -->
                <div class="detail-section">
                    <h3>💰 Financial Summary</h3>
                    <div class="financial-cards">
                        <div class="financial-card total">
                            <div class="financial-icon">💵</div>
                            <div class="financial-info">
                                <div class="financial-label">Total Cost</div>
                                <div class="financial-value">${patient.totalAmount.toFixed(2)} MAD</div>
                            </div>
                        </div>
                        <div class="financial-card paid">
                            <div class="financial-icon">✅</div>
                            <div class="financial-info">
                                <div class="financial-label">Amount Paid</div>
                                <div class="financial-value">${patient.paidAmount.toFixed(2)} MAD</div>
                            </div>
                        </div>
                        <div class="financial-card ${isPaid ? 'completed' : 'pending'}">
                            <div class="financial-icon">${isPaid ? '🎉' : '⚠️'}</div>
                            <div class="financial-info">
                                <div class="financial-label">Amount Left</div>
                                <div class="financial-value">${patient.leftAmount.toFixed(2)} MAD</div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Combined Visit & Payment History -->
                <div class="detail-section">
                    <h3>� Visit & Payment History <span class="count-badge">${patient.visits.length}</span></h3>
                    ${patient.visits.length > 0 ? `
                        <div class="combined-history-list">
                            ${[...patient.visits].sort((a, b) => b.timestamp - a.timestamp).map((visit, index) => {
                                // Find payment for this visit (same date)
                                const visitPayment = patient.payments.find(p => 
                                    p.date === visit.date && 
                                    Math.abs(p.timestamp - visit.timestamp) < 5000
                                );
                                const paymentAmount = visitPayment ? visitPayment.amount : 0;
                                
                                return `
                                    <div class="combined-history-item">
                                        <div class="history-number">#${patient.visits.length - index}</div>
                                        <div class="history-content">
                                            <div class="history-header">
                                                <div class="history-date">� ${this.formatDate(visit.date)} at ${this.formatTime(visit.timestamp)}</div>
                                                <div class="history-payment ${paymentAmount > 0 ? 'paid' : 'unpaid'}">
                                                    💰 ${paymentAmount.toFixed(2)} MAD
                                                </div>
                                            </div>
                                            <div class="history-notes">${visit.notes}</div>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                            <div class="history-summary">
                                <div class="summary-item">
                                    <strong>Total Visits:</strong> ${patient.visits.length}
                                </div>
                                <div class="summary-item">
                                    <strong>Total Payments:</strong> ${totalPayments.toFixed(2)} MAD
                                </div>
                            </div>
                        </div>
                    ` : '<div class="no-data">🦷 No visits recorded yet.</div>'}
                </div>

                <!-- Registration Info -->
                <div class="detail-section registration-info">
                    <small>Patient registered on ${this.formatDate(new Date(patient.createdAt).toISOString().split('T')[0])}</small>
                </div>
            </div>
        `;

        modal.style.display = 'block';
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    }

    formatTime(timestamp) {
        const date = new Date(timestamp);
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    }

    getFilteredPatients() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const filterStatus = document.getElementById('filterStatus').value;

        let filtered = this.patients;

        // Search filter
        if (searchTerm) {
            filtered = filtered.filter(p => 
                p.fullName.toLowerCase().includes(searchTerm) ||
                p.cin.toLowerCase().includes(searchTerm)
            );
        }

        // Status filter
        if (filterStatus === 'paid') {
            filtered = filtered.filter(p => p.leftAmount === 0);
        } else if (filterStatus === 'pending') {
            filtered = filtered.filter(p => p.leftAmount > 0);
        }

        return filtered;
    }

    renderPatients() {
        const patientsList = document.getElementById('patientsList');
        const filtered = this.getFilteredPatients();

        if (filtered.length === 0) {
            patientsList.innerHTML = '<p class="empty-state">No patients found matching your criteria.</p>';
            return;
        }

        // Sort by most recent first
        const sorted = [...filtered].sort((a, b) => b.createdAt - a.createdAt);

        patientsList.innerHTML = sorted.map(patient => {
            const isPaid = patient.leftAmount === 0;

            return `
                <div class="patient-card">
                    <div class="patient-header">
                        <div class="patient-info">
                            <h3>${patient.fullName}</h3>
                            <p class="patient-cin">CIN: ${patient.cin}</p>
                        </div>
                        <div class="patient-actions">
                            <button class="btn btn-secondary" onclick="patientManager.viewPatientDetails(${patient.id})">
                                👁️ View Details
                            </button>
                            <button class="btn btn-success" onclick="patientManager.openVisitModal(${patient.id})">
                                📅 Add Visit & Payment
                            </button>
                            <button class="btn btn-info" onclick="patientManager.openAddTreatmentModal(${patient.id})">
                                🦷 Add Treatment Cost
                            </button>
                            <button class="btn btn-danger" onclick="patientManager.deletePatient(${patient.id})">
                                🗑️ Delete
                            </button>
                        </div>
                    </div>
                    
                    <div class="patient-details">
                        <div class="detail-item">
                            <div class="detail-label">Total Amount</div>
                            <div class="detail-value amount-total">${patient.totalAmount.toFixed(2)} MAD</div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Amount Paid</div>
                            <div class="detail-value amount-paid">${patient.paidAmount.toFixed(2)} MAD</div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Amount Left</div>
                            <div class="detail-value ${isPaid ? 'fully-paid' : 'amount-left'}">
                                ${isPaid ? '✓ Fully Paid' : patient.leftAmount.toFixed(2) + ' MAD'}
                            </div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Total Visits</div>
                            <div class="detail-value">${patient.visits.length}</div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    updateStatistics() {
        const totalPatients = this.patients.length;
        const totalRevenue = this.patients.reduce((sum, p) => sum + p.paidAmount, 0);
        const totalPending = this.patients.reduce((sum, p) => sum + p.leftAmount, 0);

        document.getElementById('totalPatients').textContent = totalPatients;
        document.getElementById('totalRevenue').textContent = totalRevenue.toFixed(2) + ' MAD';
        document.getElementById('totalPending').textContent = totalPending.toFixed(2) + ' MAD';
    }

    showNotification(message, type) {
        this.showToast(message, type || 'info');
    }

    initDragScroll() {
        // Add drag-to-scroll functionality after rendering
        setTimeout(() => {
            const scrollContainers = document.querySelectorAll('.visits-list-scroll');
            scrollContainers.forEach(container => {
                let isDown = false;
                let startX;
                let scrollLeft;

                container.addEventListener('mousedown', (e) => {
                    isDown = true;
                    startX = e.pageX - container.offsetLeft;
                    scrollLeft = container.scrollLeft;
                });

                container.addEventListener('mouseleave', () => {
                    isDown = false;
                });

                container.addEventListener('mouseup', () => {
                    isDown = false;
                });

                container.addEventListener('mousemove', (e) => {
                    if (!isDown) return;
                    e.preventDefault();
                    const x = e.pageX - container.offsetLeft;
                    const walk = (x - startX) * 2; // Scroll speed multiplier
                    container.scrollLeft = scrollLeft - walk;
                });
            });
        }, 100);
    }

    // Page switching
    switchPage(page) {
        this.currentPage = page;
        
        // Update tab styling
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        event.target.classList.add('active');
        
        // Show/hide pages
        document.getElementById('patientsPage').classList.remove('active');
        document.getElementById('queuePage').classList.remove('active');
        document.getElementById('historyPage').classList.remove('active');
        
        if (page === 'patients') {
            document.getElementById('patientsPage').classList.add('active');
        } else if (page === 'queue') {
            document.getElementById('queuePage').classList.add('active');
            this.updateQueueDate();
            this.renderQueue();
            this.updateQueueStats();
        } else if (page === 'history') {
            document.getElementById('historyPage').classList.add('active');
            this.renderHistory();
            this.updateHistoryStats();
        }
    }

    updateQueueDate() {
        const today = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        document.getElementById('queueDate').textContent = today.toLocaleDateString('en-US', options);
    }

    openAddToQueueModal() {
        // Clear previous selections
        document.getElementById('queuePatientSearch').value = '';
        document.getElementById('selectedPatientId').value = '';
        document.getElementById('patientSearchResults').innerHTML = '';
        document.getElementById('patientSearchResults').classList.remove('show');
        
        // Setup search functionality
        this.setupPatientSearch();
        
        document.getElementById('addToQueueModal').style.display = 'block';
    }

    setupPatientSearch() {
        const searchInput = document.getElementById('queuePatientSearch');
        const resultsDiv = document.getElementById('patientSearchResults');
        const hiddenInput = document.getElementById('selectedPatientId');

        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase().trim();
            
            if (searchTerm.length === 0) {
                resultsDiv.innerHTML = '';
                resultsDiv.classList.remove('show');
                hiddenInput.value = '';
                return;
            }

            // Filter patients
            const filteredPatients = this.patients.filter(patient => 
                patient.fullName.toLowerCase().includes(searchTerm) ||
                patient.cin.toLowerCase().includes(searchTerm)
            );

            if (filteredPatients.length === 0) {
                resultsDiv.innerHTML = '<div class="no-results">No patients found</div>';
                resultsDiv.classList.add('show');
                hiddenInput.value = '';
                return;
            }

            // Display results
            resultsDiv.innerHTML = filteredPatients.map(patient => {
                const totalCost = patient.totalCost || patient.totalAmount || 0;
                const paid = patient.paid || 0;
                const balance = totalCost - paid;
                const balanceText = balance > 0 ? `Balance: ${balance} DH` : balance === 0 && totalCost > 0 ? 'Fully Paid ✓' : 'No treatments yet';
                const balanceClass = balance > 0 ? 'search-result-balance' : 'search-result-paid';
                return `
                    <div class="search-result-item" data-id="${patient.id}" data-name="${patient.fullName}">
                        <div class="search-result-name">${patient.fullName}</div>
                        <div class="search-result-details">
                            <span class="search-result-cin">CIN: ${patient.cin}</span>
                            <span class="${balanceClass}">${balanceText}</span>
                        </div>
                    </div>
                `;
            }).join('');

            // Add click handlers
            resultsDiv.querySelectorAll('.search-result-item').forEach(item => {
                item.addEventListener('click', () => {
                    const patientId = item.dataset.id;
                    const patientName = item.dataset.name;
                    
                    searchInput.value = patientName;
                    hiddenInput.value = patientId;
                    resultsDiv.innerHTML = '';
                    resultsDiv.classList.remove('show');
                });
            });

            resultsDiv.classList.add('show');
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!searchInput.contains(e.target) && !resultsDiv.contains(e.target)) {
                resultsDiv.classList.remove('show');
            }
        });
    }

    addToQueue() {
        const patientId = parseInt(document.getElementById('selectedPatientId').value);
        const reason = document.getElementById('queueReason').value.trim() || 'General checkup';
        const notes = document.getElementById('queueNotes').value.trim();

        if (!patientId) {
            this.showToast('Please search and select a patient.', 'warning');
            return;
        }

        const patient = this.patients.find(p => p.id === patientId);
        if (!patient) return;

        // Check if patient already in queue
        if (this.queue.some(q => q.patientId === patientId)) {
            this.showToast('This patient is already in today\'s queue.', 'warning');
            return;
        }

        const queueItem = {
            id: this.getNextId(),
            patientId: patientId,
            patientName: patient.fullName,
            patientCIN: patient.cin,
            reason: reason,
            notes: notes,
            date: new Date().toISOString().split('T')[0],
            addedTime: new Date().toISOString(),
            status: 'waiting', // waiting, in-progress, completed
            position: this.queue.length + 1
        };

        this.queue.push(queueItem);
        this.saveQueue();
        this.renderQueue();
        this.updateQueueStats();

        // Close modal and reset form
        document.getElementById('addToQueueModal').style.display = 'none';
        document.getElementById('addToQueueForm').reset();

        this.showToast(`${patient.fullName} added to queue! Position: #${queueItem.position}`, 'success');
    }

    renderQueue() {
        const queueList = document.getElementById('queueList');
        const waiting = this.queue.filter(q => q.status === 'waiting');
        const completed = this.queue.filter(q => q.status === 'completed');

        if (this.queue.length === 0) {
            queueList.innerHTML = '<p class="empty-state">No patients in queue today.</p>';
            return;
        }

        queueList.innerHTML = `
            ${waiting.length > 0 ? `
                <div class="queue-section">
                    <h3 class="queue-section-title">⏳ Waiting (${waiting.length})</h3>
                    ${waiting.map((item, index) => this.renderQueueItem(item, index + 1)).join('')}
                </div>
            ` : ''}
            
            ${completed.length > 0 ? `
                <div class="queue-section">
                    <h3 class="queue-section-title">✅ Completed (${completed.length})</h3>
                    ${completed.map(item => this.renderQueueItem(item, null)).join('')}
                </div>
            ` : ''}
        `;
    }

    renderQueueItem(item, position) {
        const patient = this.patients.find(p => p.id === item.patientId);
        const addedTime = new Date(item.addedTime);
        const timeStr = `${String(addedTime.getHours()).padStart(2, '0')}:${String(addedTime.getMinutes()).padStart(2, '0')}`;

        return `
            <div class="queue-item ${item.status}">
                <div class="queue-item-header">
                    <div class="queue-position">${position ? `#${position}` : '✓'}</div>
                    <div class="queue-patient-info">
                        <h4>${item.patientName}</h4>
                        <p class="queue-cin">CIN: ${item.patientCIN}</p>
                    </div>
                    <div class="queue-time">${timeStr}</div>
                </div>
                <div class="queue-details">
                    <p><strong>Reason:</strong> ${item.reason}</p>
                    ${item.notes ? `<p><strong>Notes:</strong> ${item.notes}</p>` : ''}
                    ${patient ? `<p><strong>Balance:</strong> <span class="${patient.leftAmount > 0 ? 'amount-left' : 'amount-paid'}">${patient.leftAmount.toFixed(2)} MAD</span></p>` : ''}
                </div>
                <div class="queue-actions">
                    ${item.status === 'waiting' ? `
                        <button class="btn btn-success btn-sm" onclick="patientManager.completeQueueItem(${item.id})">
                            ✓ Mark Complete
                        </button>
                    ` : ''}
                    <button class="btn btn-danger btn-sm" onclick="patientManager.removeFromQueue(${item.id})">
                        Remove
                    </button>
                </div>
            </div>
        `;
    }

    completeQueueItem(id) {
        const item = this.queue.find(q => q.id === id);
        if (!item) return;

        item.status = 'completed';
        item.completedTime = new Date().toISOString();

        this.saveQueue();
        this.renderQueue();
        this.updateQueueStats();

        this.showToast(`${item.patientName} marked as completed!`, 'success');
    }

    removeFromQueue(id) {
        const item = this.queue.find(q => q.id === id);
        if (!item) return;

        if (!confirm(`Remove ${item.patientName} from the queue?`)) {
            return;
        }

        this.queue = this.queue.filter(q => q.id !== id);
        this.saveQueue();
        this.renderQueue();
        this.updateQueueStats();

        this.showToast('Patient removed from queue.', 'info');
    }

    updateQueueStats() {
        const waiting = this.queue.filter(q => q.status === 'waiting');
        const completed = this.queue.filter(q => q.status === 'completed');
        const current = waiting.length > 0 ? `#${1}` : '-';

        document.getElementById('totalInQueue').textContent = waiting.length;
        document.getElementById('completedToday').textContent = completed.length;
        document.getElementById('currentPosition').textContent = current;
    }

    // Patient History Methods
    renderHistory() {
        const historyList = document.getElementById('historyList');
        
        // Collect ALL history: visits, payments, and queue items
        let allHistory = [];
        
        // Add all patient visits
        this.patients.forEach(patient => {
            if (patient.visits) {
                patient.visits.forEach(visit => {
                    allHistory.push({
                        type: 'visit',
                        date: visit.date,
                        time: visit.timestamp,
                        patientName: patient.fullName,
                        patientCIN: patient.cin,
                        notes: visit.notes,
                        id: visit.id
                    });
                });
            }
            
            // Add all patient payments
            if (patient.payments) {
                patient.payments.forEach(payment => {
                    allHistory.push({
                        type: 'payment',
                        date: payment.date,
                        time: payment.timestamp,
                        patientName: patient.fullName,
                        patientCIN: patient.cin,
                        amount: payment.amount,
                        id: payment.id
                    });
                });
            }
        });
        
        // Add queue items (appointments)
        this.allQueueItems.forEach(item => {
            allHistory.push({
                type: 'appointment',
                date: item.date,
                time: new Date(item.addedTime).getTime(),
                patientName: item.patientName,
                patientCIN: item.patientCIN,
                reason: item.reason,
                notes: item.notes,
                status: item.status,
                id: item.id
            });
        });
        
        // Apply date filter if set
        if (this.historyFilter) {
            allHistory = allHistory.filter(item => item.date === this.historyFilter);
        }
        
        if (allHistory.length === 0) {
            historyList.innerHTML = '<p class="empty-state">No history available.</p>';
            return;
        }
        
        // Group by date
        const groupedByDate = allHistory.reduce((acc, item) => {
            if (!acc[item.date]) {
                acc[item.date] = [];
            }
            acc[item.date].push(item);
            return acc;
        }, {});
        
        // Sort dates in descending order (most recent first)
        const sortedDates = Object.keys(groupedByDate).sort((a, b) => new Date(b) - new Date(a));
        
        let html = '';
        sortedDates.forEach(date => {
            const items = groupedByDate[date];
            const dateObj = new Date(date + 'T00:00:00');
            const formattedDate = this.formatDateLong(dateObj);
            
            // Sort items by time within the same date
            items.sort((a, b) => b.time - a.time);
            
            html += `
                <div class="queue-section">
                    <h3 class="queue-section-title">📅 ${formattedDate} (${items.length} records)</h3>
                    ${items.map((item, index) => this.renderHistoryItem(item, index + 1)).join('')}
                </div>
            `;
        });
        
        historyList.innerHTML = html;
    }

    renderHistoryItem(item, position) {
        // Format time
        let timeStr = '-';
        if (item.time) {
            const timeDate = new Date(item.time);
            timeStr = `${String(timeDate.getHours()).padStart(2, '0')}:${String(timeDate.getMinutes()).padStart(2, '0')}`;
        }
        
        // Different rendering based on type
        if (item.type === 'visit') {
            return `
                <div class="queue-item history-visit">
                    <div class="queue-item-header">
                        <div class="queue-position history-visit-icon">🦷</div>
                        <div class="queue-patient-info">
                            <h4>${item.patientName}</h4>
                            <p class="queue-cin">CIN: ${item.patientCIN}</p>
                        </div>
                        <div class="queue-time">⏰ ${timeStr}</div>
                    </div>
                    <div class="queue-details">
                        <p><strong>Type:</strong> <span class="badge-visit">Visit</span></p>
                        <p><strong>Notes:</strong> ${item.notes || 'No notes'}</p>
                    </div>
                </div>
            `;
        } else if (item.type === 'payment') {
            return `
                <div class="queue-item history-payment">
                    <div class="queue-item-header">
                        <div class="queue-position history-payment-icon">💰</div>
                        <div class="queue-patient-info">
                            <h4>${item.patientName}</h4>
                            <p class="queue-cin">CIN: ${item.patientCIN}</p>
                        </div>
                        <div class="queue-time">⏰ ${timeStr}</div>
                    </div>
                    <div class="queue-details">
                        <p><strong>Type:</strong> <span class="badge-payment">Payment</span></p>
                        <p><strong>Amount:</strong> <span class="payment-amount">${item.amount.toFixed(2)} DH</span></p>
                    </div>
                </div>
            `;
        } else if (item.type === 'appointment') {
            const statusClass = item.status === 'completed' ? 'completed' : 'waiting';
            const statusIcon = item.status === 'completed' ? '✅' : '⏳';
            return `
                <div class="queue-item ${statusClass}">
                    <div class="queue-item-header">
                        <div class="queue-position">📋</div>
                        <div class="queue-patient-info">
                            <h4>${item.patientName}</h4>
                            <p class="queue-cin">CIN: ${item.patientCIN}</p>
                        </div>
                        <div class="queue-time">⏰ ${timeStr}</div>
                    </div>
                    <div class="queue-details">
                        <p><strong>Type:</strong> <span class="badge-appointment">Appointment</span></p>
                        <p><strong>Reason:</strong> ${item.reason}</p>
                        ${item.notes ? `<p><strong>Notes:</strong> ${item.notes}</p>` : ''}
                        <p><strong>Status:</strong> ${statusIcon} ${item.status.charAt(0).toUpperCase() + item.status.slice(1)}</p>
                    </div>
                </div>
            `;
        }
    }

    updateHistoryStats() {
        // Collect all history items
        let allHistory = [];
        let allDates = new Set();
        let totalPayments = 0;
        
        // Count visits
        this.patients.forEach(patient => {
            if (patient.visits) {
                patient.visits.forEach(visit => {
                    allHistory.push({ date: visit.date, type: 'visit' });
                    allDates.add(visit.date);
                });
            }
            
            // Count and sum payments
            if (patient.payments) {
                patient.payments.forEach(payment => {
                    allHistory.push({ date: payment.date, type: 'payment' });
                    allDates.add(payment.date);
                    totalPayments++;
                });
            }
        });
        
        // Count queue items
        this.allQueueItems.forEach(item => {
            allHistory.push({ date: item.date, type: 'appointment' });
            allDates.add(item.date);
        });
        
        // Apply filter if set
        if (this.historyFilter) {
            allHistory = allHistory.filter(item => item.date === this.historyFilter);
            const filteredDates = allHistory.map(item => item.date);
            allDates = new Set(filteredDates);
        }
        
        document.getElementById('totalHistoryItems').textContent = allHistory.length;
        document.getElementById('totalCompletedHistory').textContent = totalPayments;
        document.getElementById('totalUniqueDates').textContent = allDates.size;
    }

    clearHistoryFilter() {
        this.historyFilter = null;
        document.getElementById('filterDate').value = '';
        this.renderHistory();
        this.updateHistoryStats();
    }

    formatDateLong(date) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        return date.toLocaleDateString('en-US', options);
    }

    // Toast Notification System
    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icons = {
            success: '✓',
            error: '✕',
            warning: '⚠',
            info: 'ℹ'
        };
        
        toast.innerHTML = `
            <span class="toast-icon">${icons[type]}</span>
            <span class="toast-message">${message}</span>
            <span class="toast-close" onclick="this.parentElement.remove()">×</span>
        `;
        
        container.appendChild(toast);
        
        // Auto remove after 4 seconds
        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }

    // Data Backup & Safety Functions
    createAutoBackup() {
        // Create automatic backup in separate localStorage key
        const backupData = {
            patients: this.patients,
            queue: this.allQueueItems,
            nextId: this.nextId,
            backupDate: new Date().toISOString(),
            version: '1.0'
        };
        
        // Keep last 3 auto-backups
        const backups = [];
        for (let i = 1; i <= 3; i++) {
            const backup = localStorage.getItem(`dentistBackup_${i}`);
            if (backup) backups.push(JSON.parse(backup));
        }
        
        // Add new backup at the beginning
        backups.unshift(backupData);
        
        // Keep only latest 3
        for (let i = 0; i < Math.min(3, backups.length); i++) {
            localStorage.setItem(`dentistBackup_${i + 1}`, JSON.stringify(backups[i]));
        }
    }

    exportData() {
        // Create complete backup file
        const exportData = {
            patients: this.patients,
            queue: this.allQueueItems,
            nextId: this.nextId,
            exportDate: new Date().toISOString(),
            version: '1.0',
            clinicName: 'Dental Clinic'
        };

        // Create downloadable file
        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        // Create download link
        const link = document.createElement('a');
        link.href = url;
        const date = new Date().toISOString().split('T')[0];
        link.download = `dental-clinic-backup-${date}.json`;
        
        // Trigger download
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        this.showToast('Data backed up successfully! File saved to Downloads folder.', 'success');
    }

    importData(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedData = JSON.parse(e.target.result);
                
                // Validate data structure
                if (!importedData.patients || !importedData.queue) {
                    throw new Error('Invalid backup file format');
                }

                // Confirm before restoring
                const confirmed = confirm(
                    `⚠️ RESTORE DATA FROM BACKUP?\n\n` +
                    `This will replace current data with:\n` +
                    `- ${importedData.patients.length} patients\n` +
                    `- ${importedData.queue.length} appointment records\n` +
                    `- Backup date: ${new Date(importedData.exportDate).toLocaleString()}\n\n` +
                    `Current data will be backed up automatically.\n\n` +
                    `Continue?`
                );

                if (!confirmed) return;

                // Backup current data before restoring
                this.createAutoBackup();

                // Restore data
                this.patients = importedData.patients;
                this.allQueueItems = importedData.queue;
                this.queue = this.loadQueue();

                // Restore nextId from backup or recalculate
                if (importedData.nextId) {
                    this.nextId = importedData.nextId;
                } else {
                    this.nextId = this.loadNextId();
                }

                // Save to localStorage
                localStorage.setItem('dentistPatients', JSON.stringify(this.patients));
                localStorage.setItem('dentistQueue', JSON.stringify(this.allQueueItems));
                this.saveNextId();

                // Refresh display
                this.renderPatients();
                this.updateStatistics();
                
                if (this.currentPage === 'history') {
                    this.renderHistory();
                    this.updateHistoryStats();
                }

                this.showToast('Data restored successfully! All your patients and appointments have been recovered.', 'success');
                
                // Reset file input
                event.target.value = '';

            } catch (error) {
                this.showToast('Error restoring data: ' + error.message + '. Please make sure you selected a valid backup file.', 'error');
            }
        };

        reader.readAsText(file);
    }

    recoverFromAutoBackup(backupNumber = 1) {
        // Recover from automatic backup
        const backup = localStorage.getItem(`dentistBackup_${backupNumber}`);
        
        if (!backup) {
            this.showToast('No automatic backup found.', 'warning');
            return;
        }

        const backupData = JSON.parse(backup);
        const backupDate = new Date(backupData.backupDate).toLocaleString();

        const confirmed = confirm(
            `🔄 RECOVER FROM AUTO-BACKUP #${backupNumber}?\n\n` +
            `Backup date: ${backupDate}\n` +
            `Patients: ${backupData.patients.length}\n` +
            `Appointments: ${backupData.queue.length}\n\n` +
            `Continue?`
        );

        if (!confirmed) return;

        // Restore from backup
        this.patients = backupData.patients;
        this.allQueueItems = backupData.queue;
        this.queue = this.loadQueue();

        // Restore nextId from backup or recalculate
        if (backupData.nextId) {
            this.nextId = backupData.nextId;
        } else {
            this.nextId = this.loadNextId();
        }

        // Save to localStorage
        localStorage.setItem('dentistPatients', JSON.stringify(this.patients));
        localStorage.setItem('dentistQueue', JSON.stringify(this.allQueueItems));
        this.saveNextId();

        // Refresh display
        this.renderPatients();
        this.updateStatistics();

        this.showToast('Data recovered successfully from auto-backup!', 'success');
    }
}

// Initialize the app
let patientManager;
document.addEventListener('DOMContentLoaded', () => {
    patientManager = new PatientManager();
    
    // Register service worker for offline support
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('Service Worker registered'))
            .catch(err => console.log('Service Worker registration failed'));
    }
});
