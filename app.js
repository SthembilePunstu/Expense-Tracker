// ════════════════════════════════════════
// SECTION 1 — GRAB ALL HTML ELEMENTS
// ════════════════════════════════════════

// Balance & summary elements
const balanceEl = document.getElementById('balance')
const totalIncomeEl = document.getElementById('total-income')
const totalExpenseEl = document.getElementById('total-expense')

// Transaction list
const transactionList = document.getElementById('transaction-list')

// Form inputs
const descriptionInput = document.getElementById('description')
const amountInput = document.getElementById('amount')
const typeSelect = document.getElementById('type')
const categorySelect = document.getElementById('category')    // NEW — category dropdown
const dateInput = document.getElementById('date')             // NEW — date picker
const addBtn = document.getElementById('add-btn')

// Budget elements
const budgetInput = document.getElementById('budget-input')   // NEW — budget number input
const budgetBtn = document.getElementById('budget-btn')       // NEW — Set button
const budgetBar = document.getElementById('budget-bar')       // NEW — progress bar fill
const budgetLabel = document.getElementById('budget-label')   // NEW — text below bar

// Filter elements
const filterCategory = document.getElementById('filter-category')  // NEW — category filter
const filterType = document.getElementById('filter-type')          // NEW — type filter

// Chart canvas
const ctx = document.getElementById('myChart').getContext('2d')


// ════════════════════════════════════════
// SECTION 2 — LOAD SAVED DATA
// ════════════════════════════════════════

// Load transactions array from localStorage — or start with empty array
let transactions = JSON.parse(localStorage.getItem('transactions')) || []

// Load saved budget number from localStorage — or start with 0
let budget = parseFloat(localStorage.getItem('budget')) || 0

// Set today's date as the default value in the date picker
// new Date().toISOString() gives us "2024-03-15T10:30:00.000Z"
// .split('T')[0] keeps only the "2024-03-15" part which is what <input type="date"> needs
dateInput.value = new Date().toISOString().split('T')[0]

// If a budget was saved, show it in the input field
if (budget > 0) {
  budgetInput.value = budget
}


// ════════════════════════════════════════
// SECTION 3 — RENDER TRANSACTIONS
// ════════════════════════════════════════

function renderTransactions() {

  // Clear the list before re-rendering to avoid duplicates
  transactionList.innerHTML = ''

  // Read current filter values
  const selectedCategory = filterCategory.value   // e.g. 'food' or 'all'
  const selectedType = filterType.value           // e.g. 'expense' or 'all'

  // Filter the transactions array based on what the user selected
  // We start with all transactions and narrow down
  const filtered = transactions.filter(t => {

    // Check category — if filter is 'all', keep everything. Otherwise match exactly
    const categoryMatch = selectedCategory === 'all' || t.category === selectedCategory

    // Check type — same logic
    const typeMatch = selectedType === 'all' || t.type === selectedType

    // Only keep this transaction if BOTH conditions are true
    return categoryMatch && typeMatch
  })

  // If no transactions match the filter, show a friendly message
  if (filtered.length === 0) {
    transactionList.innerHTML = '<li class="empty-message">No transactions found</li>'
    return // stop here, nothing more to render
  }

  // Loop through filtered transactions and build an <li> for each
  filtered.forEach(function(transaction) {

    // Create a new list item element
    const li = document.createElement('li')

    // Add the type as a class for CSS colour coding (income = green, expense = red)
    li.classList.add(transaction.type)

    // Format the date nicely — e.g. "15 Mar 2024"
    // new Date(transaction.date) converts the string back to a Date object
    // toLocaleDateString with options formats it the way we want
    const formattedDate = new Date(transaction.date).toLocaleDateString('en-ZA', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })

    // Build the inner HTML of the list item
    // We now show: description + date on the left, category badge in middle, amount + delete on right
    li.innerHTML = `

      <div class="transaction-info">
        <span class="description">${transaction.description}</span>
        <span class="transaction-date">${formattedDate}</span>
      </div>

      <span class="transaction-category">${getCategoryLabel(transaction.category)}</span>

      <span class="amount ${transaction.type}">
        ${transaction.type === 'income' ? '+' : '-'} R${transaction.amount.toFixed(2)}
      </span>

      <button class="delete-btn" onclick="deleteTransaction('${transaction.id}')">✕</button>
    `

    // Add the finished <li> to the <ul> on screen
    transactionList.appendChild(li)
  })
}


// ════════════════════════════════════════
// SECTION 4 — HELPER: GET CATEGORY LABEL
// ════════════════════════════════════════

// Takes a category value like 'food' and returns the emoji label '🍔 Food'
// We use this when rendering each transaction
function getCategoryLabel(category) {

  // An object that maps each value to its display label
  const labels = {
    general: '📦 General',
    food: '🍔 Food',
    transport: '🚌 Transport',
    airtime: '📱 Airtime & Data',
    fees: '🎓 Fees & Books',
    entertainment: '🎮 Entertainment',
    salary: '💼 Salary / Allowance',
    bursary: '🏦 Bursary / Loan'
  }

  // Return the matching label, or 'General' if nothing matches
  return labels[category] || '📦 General'
}


// ════════════════════════════════════════
// SECTION 5 — UPDATE BALANCE & SUMMARY
// ════════════════════════════════════════

function updateSummary() {

  // Add up all income transactions
  const income = transactions
    .filter(t => t.type === 'income')
    .reduce((total, t) => total + t.amount, 0)

  // Add up all expense transactions
  const expense = transactions
    .filter(t => t.type === 'expense')
    .reduce((total, t) => total + t.amount, 0)

  // Balance = income minus expenses
  const balance = income - expense

  // Update the text on screen
  balanceEl.textContent = `R${balance.toFixed(2)}`
  totalIncomeEl.textContent = `R${income.toFixed(2)}`
  totalExpenseEl.textContent = `R${expense.toFixed(2)}`

  // Green if positive or zero, red if negative
  balanceEl.style.color = balance >= 0 ? '#00c896' : '#ff6b6b'

  // Update the budget progress bar with the latest expense total
  updateBudgetBar(expense)
}


// ════════════════════════════════════════
// SECTION 6 — BUDGET LOGIC
// ════════════════════════════════════════

// Called when user clicks the Set button
function setBudget() {

  // Read the number from the budget input
  const value = parseFloat(budgetInput.value)

  // Validate — must be a real positive number
  if (isNaN(value) || value <= 0) {
    alert('Please enter a valid budget amount!')
    return
  }

  // Save to our variable and to localStorage
  budget = value
  localStorage.setItem('budget', budget)

  // Recalculate expenses and update the bar immediately
  const expense = transactions
    .filter(t => t.type === 'expense')
    .reduce((total, t) => total + t.amount, 0)

  updateBudgetBar(expense)
}

// Updates the progress bar width and colour based on spending vs budget
function updateBudgetBar(totalExpense) {

  // If no budget is set, show default message and stop
  if (budget === 0) {
    budgetLabel.textContent = 'No budget set'
    budgetLabel.className = 'budget-label'  // reset any warning/danger classes
    budgetBar.style.width = '0%'
    return
  }

  // Calculate what percentage of the budget has been spent
  // Math.min makes sure it never goes above 100% visually
  const percentage = Math.min((totalExpense / budget) * 100, 100)

  // Update the bar width — CSS transition makes this animate smoothly
  budgetBar.style.width = `${percentage}%`

  // Update the label text
  budgetLabel.textContent = `R${totalExpense.toFixed(2)} of R${budget.toFixed(2)} used (${Math.round(percentage)}%)`

  // Reset classes first, then add the right one based on percentage
  budgetBar.className = 'budget-bar'
  budgetLabel.className = 'budget-label'

  if (percentage >= 100) {
    // Over budget — red
    budgetBar.classList.add('danger')
    budgetLabel.classList.add('danger')
    budgetLabel.textContent += ' ⚠️ Over budget!'
  } else if (percentage >= 75) {
    // Getting close — yellow warning
    budgetBar.classList.add('warning')
    budgetLabel.classList.add('warning')
    budgetLabel.textContent += ' ⚠️ Getting close!'
  }
}

// Listen for click on the Set button
budgetBtn.addEventListener('click', setBudget)


// ════════════════════════════════════════
// SECTION 7 — ADD TRANSACTION
// ════════════════════════════════════════

function addTransaction() {

  // Read all form values
  const description = descriptionInput.value.trim()
  const amount = parseFloat(amountInput.value)
  const type = typeSelect.value
  const category = categorySelect.value   // NEW — read category
  const date = dateInput.value            // NEW — read date e.g. "2024-03-15"

  // Validate inputs
  if (description === '' || isNaN(amount) || amount <= 0) {
    alert('Please enter a valid description and amount!')
    return
  }

  // Make sure a date was selected
  if (!date) {
    alert('Please select a date!')
    return
  }

  // Build the transaction object — now includes category and date
  const transaction = {
    id: Date.now().toString(),   // unique id
    description: description,    // what was it
    amount: amount,              // how much
    type: type,                  // income or expense
    category: category,          // NEW — which category
    date: date                   // NEW — when it happened
  }

  // Add to array
  transactions.push(transaction)

  // Save updated array to localStorage
  localStorage.setItem('transactions', JSON.stringify(transactions))

  // Clear form inputs
  descriptionInput.value = ''
  amountInput.value = ''

  // Reset date to today again for convenience
  dateInput.value = new Date().toISOString().split('T')[0]

  // Refresh everything on screen
  renderTransactions()
  updateSummary()
  updateChart()
}

// Listen for button click
addBtn.addEventListener('click', addTransaction)


// ════════════════════════════════════════
// SECTION 8 — DELETE TRANSACTION
// ════════════════════════════════════════

function deleteTransaction(id) {

  // Remove the transaction with matching id from the array
  transactions = transactions.filter(t => t.id !== id)

  // Save updated array to localStorage
  localStorage.setItem('transactions', JSON.stringify(transactions))

  // Refresh everything
  renderTransactions()
  updateSummary()
  updateChart()
}


// ════════════════════════════════════════
// SECTION 9 — FILTERS
// ════════════════════════════════════════

// When either filter dropdown changes, re-render the list
// We don't need to recalculate money — just redraw the visible list
filterCategory.addEventListener('change', renderTransactions)
filterType.addEventListener('change', renderTransactions)


// ════════════════════════════════════════
// SECTION 10 — CHART
// ════════════════════════════════════════

// Create the doughnut chart
const myChart = new Chart(ctx, {
  type: 'doughnut',
  data: {
    labels: ['Income', 'Expenses'],
    datasets: [{
      data: [0, 0],                              // start at zero
      backgroundColor: ['#00c896', '#ff6b6b'],   // green and red
      borderColor: ['#00c896', '#ff6b6b'],
      borderWidth: 1
    }]
  },
  options: {
    plugins: {
      legend: {
        labels: {
          color: '#e0e0e0'   // white legend text for dark theme
        }
      }
    }
  }
})

// Update chart data with latest income and expense totals
function updateChart() {

  const income = transactions
    .filter(t => t.type === 'income')
    .reduce((total, t) => total + t.amount, 0)

  const expense = transactions
    .filter(t => t.type === 'expense')
    .reduce((total, t) => total + t.amount, 0)

  // Push new values into chart data
  myChart.data.datasets[0].data = [income, expense]

  // Tell Chart.js to redraw
  myChart.update()
}


// ════════════════════════════════════════
// SECTION 11 — START THE APP
// ════════════════════════════════════════

// Run these when the page first loads so saved data appears immediately
renderTransactions()
updateSummary()
updateChart()