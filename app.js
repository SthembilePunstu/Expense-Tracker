// ════════════════════════════════════════
// SECTION 1 — GRAB ALL HTML ELEMENTS
// ════════════════════════════════════════

// Balance & summary elements
// Theme toggle button
const themeBtn = document.getElementById('theme-btn')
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

// Track which month/year we are currently viewing
// We start on today's month and year
let currentViewMonth = new Date().getMonth()   // 0 = January, 11 = December
let currentViewYear = new Date().getFullYear() // e.g. 2026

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
// SAVINGS GOAL
// ════════════════════════════════════════

// Grab savings goal elements
const goalNameInput = document.getElementById('goal-name')        // what you're saving for
const goalTargetInput = document.getElementById('goal-target')    // how much you need
const goalBtn = document.getElementById('goal-btn')               // Set Goal button
const goalDisplay = document.getElementById('goal-display')       // the display section
const goalTitle = document.getElementById('goal-title')           // goal name text
const goalTargetLabel = document.getElementById('goal-target-label') // target amount text
const goalBar = document.getElementById('goal-bar')               // progress bar fill
const goalLabel = document.getElementById('goal-label')           // progress text
const saveAmountInput = document.getElementById('save-amount')    // add savings input
const saveBtn = document.getElementById('save-btn')               // Add Savings button
const clearGoalBtn = document.getElementById('clear-goal-btn')    // Clear Goal button

// Load saved goal from localStorage — or start with null
let savingsGoal = JSON.parse(localStorage.getItem('savingsGoal')) || null

// Load saved amount from localStorage — or start at 0
let savedAmount = parseFloat(localStorage.getItem('savedAmount')) || 0

// Renders the goal display based on current data
function renderGoal() {

  // If no goal is set, hide the display section and stop
  if (!savingsGoal) {
    goalDisplay.style.display = 'none'
    return
  }

  // Show the display section
  goalDisplay.style.display = 'block'

  // Update goal name and target labels
  goalTitle.textContent = savingsGoal.name
  goalTargetLabel.textContent = `R${savingsGoal.target.toFixed(2)}`

  // Calculate percentage saved — cap at 100%
  const percentage = Math.min((savedAmount / savingsGoal.target) * 100, 100)

  // Update bar width
  goalBar.style.width = `${percentage}%`

  // Update label text
  goalLabel.textContent = `R${savedAmount.toFixed(2)} saved of R${savingsGoal.target.toFixed(2)} (${Math.round(percentage)}%)`

  // Change bar colour based on progress
  goalBar.className = 'budget-bar'

  if (percentage >= 100) {
    goalBar.classList.add('income')          // green when goal reached
    goalLabel.textContent = `🎉 Goal reached! You saved R${savedAmount.toFixed(2)}`
  } else if (percentage >= 75) {
    goalBar.classList.add('warning')         // yellow when close
  }
}

// Set a new savings goal
function setGoal() {

  const name = goalNameInput.value.trim()
  const target = parseFloat(goalTargetInput.value)

  // Validate
  if (name === '' || isNaN(target) || target <= 0) {
    alert('Please enter a goal name and valid target amount!')
    return
  }

  // Build goal object
  savingsGoal = { name, target }

  // Save to localStorage
  localStorage.setItem('savingsGoal', JSON.stringify(savingsGoal))

  // Reset saved amount when new goal is set
  savedAmount = 0
  localStorage.setItem('savedAmount', savedAmount)

  // Clear inputs
  goalNameInput.value = ''
  goalTargetInput.value = ''

  // Render the goal display
  renderGoal()
}

// Add money toward the savings goal
function addSavings() {

  const amount = parseFloat(saveAmountInput.value)

  // Validate
  if (isNaN(amount) || amount <= 0) {
    alert('Please enter a valid amount to save!')
    return
  }

  // Add to saved amount
  savedAmount += amount
  localStorage.setItem('savedAmount', savedAmount)

  // Clear input
  saveAmountInput.value = ''

  // Re-render goal
  renderGoal()
}

// Clear the current goal completely
function clearGoal() {
  if (!confirm('Are you sure you want to clear your savings goal?')) return

  // Reset everything
  savingsGoal = null
  savedAmount = 0

  // Remove from localStorage
  localStorage.removeItem('savingsGoal')
  localStorage.removeItem('savedAmount')

  // Hide the display
  renderGoal()
}
// ════════════════════════════════════════
// MONTHLY VIEW
// ════════════════════════════════════════

// Grab month navigation elements
const prevMonthBtn = document.getElementById('prev-month-btn')       // left arrow
const nextMonthBtn = document.getElementById('next-month-btn')       // right arrow
const currentMonthLabel = document.getElementById('current-month-label') // month name
const monthIncomeEl = document.getElementById('month-income')        // month income
const monthExpenseEl = document.getElementById('month-expense')      // month expense
const monthBalanceEl = document.getElementById('month-balance')      // month balance

// Array of month names so we can display "June 2026" instead of "5 2026"
const monthNames = [
  'January', 'February', 'March', 'April',
  'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December'
]

// Updates the month label and recalculates stats for the viewed month
function updateMonthlyView() {

  // Update the label text e.g. "June 2026"
  currentMonthLabel.textContent = `${monthNames[currentViewMonth]} ${currentViewYear}`

  // Filter transactions to only those in the currently viewed month and year
  const monthTransactions = transactions.filter(t => {

    // Convert the saved date string back to a Date object
    const date = new Date(t.date)

    // Keep only transactions where month AND year match
    return date.getMonth() === currentViewMonth &&
           date.getFullYear() === currentViewYear
  })

  // Add up income for this month only
  const income = monthTransactions
    .filter(t => t.type === 'income')
    .reduce((total, t) => total + t.amount, 0)

  // Add up expenses for this month only
  const expense = monthTransactions
    .filter(t => t.type === 'expense')
    .reduce((total, t) => total + t.amount, 0)

  // Calculate balance for this month
  const balance = income - expense

  // Update the three stat cards on screen
  monthIncomeEl.textContent = `R${income.toFixed(2)}`
  monthExpenseEl.textContent = `R${expense.toFixed(2)}`
  monthBalanceEl.textContent = `R${balance.toFixed(2)}`

  // Green if positive, red if negative
  monthBalanceEl.style.color = balance >= 0 ? '#00c896' : '#ff6b6b'
}

// Go to previous month when left arrow is clicked
function goToPrevMonth() {

  // If we are in January, go back to December of the previous year
  if (currentViewMonth === 0) {
    currentViewMonth = 11   // December
    currentViewYear -= 1    // one year back
  } else {
    currentViewMonth -= 1   // just go back one month
  }

  // Refresh the monthly view with the new month
  updateMonthlyView()
}

// Go to next month when right arrow is clicked
function goToNextMonth() {

  // If we are in December, go forward to January of the next year
  if (currentViewMonth === 11) {
    currentViewMonth = 0    // January
    currentViewYear += 1    // one year forward
  } else {
    currentViewMonth += 1   // just go forward one month
  }

  // Refresh the monthly view with the new month
  updateMonthlyView()
}
// ════════════════════════════════════════
// EXPORT TO CSV
// ════════════════════════════════════════

// Grab the export button
const exportBtn = document.getElementById('export-btn')

function exportToCSV() {

  // If no transactions exist, warn the user and stop
  if (transactions.length === 0) {
    alert('No transactions to export!')
    return
  }

  // CSV files are just plain text where each value is separated by a comma
  // The first row is always the column headers
  const headers = ['Date', 'Description', 'Category', 'Type', 'Amount (R)']

  // Build each row from our transactions array
  // .map() transforms each transaction object into a comma separated string
  const rows = transactions.map(t => {

    // Format the date nicely for the spreadsheet
    const date = new Date(t.date).toLocaleDateString('en-ZA', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })

    // Get the readable category label without emoji for cleaner spreadsheet
    // We strip emojis by taking everything after the first space
    const category = getCategoryLabel(t.category).split(' ').slice(1).join(' ')

    // Capitalize the type — "income" becomes "Income"
    const type = t.type.charAt(0).toUpperCase() + t.type.slice(1)

    // Return the row as a comma separated string
    // We wrap description in quotes in case it contains commas
    return `${date},"${t.description}",${category},${type},${t.amount.toFixed(2)}`
  })

  // Add a summary section at the bottom of the CSV
  // Calculate totals
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((total, t) => total + t.amount, 0)

  const totalExpense = transactions
    .filter(t => t.type === 'expense')
    .reduce((total, t) => total + t.amount, 0)

  const balance = totalIncome - totalExpense

  // Empty row then summary rows
  const summary = [
    '',                                           // blank line
    `Total Income,,,, R${totalIncome.toFixed(2)}`,
    `Total Expenses,,,, R${totalExpense.toFixed(2)}`,
    `Balance,,,, R${balance.toFixed(2)}`
  ]

  // Join everything together into one big string
  // \n is a newline character — starts a new row in the CSV
  const csvContent = [
    headers.join(','),   // header row
    ...rows,             // all transaction rows
    ...summary           // summary rows
  ].join('\n')

  // Create a Blob — a file-like object in memory
  // 'text/csv' tells the browser what kind of file this is
  const blob = new Blob([csvContent], { type: 'text/csv' })

  // Create a temporary invisible download link
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  // Set the download filename with today's date
  const today = new Date().toISOString().split('T')[0]  // e.g. "2026-06-25"
  link.download = `expense-tracker-${today}.csv`

  // Point the link at our blob URL
  link.href = url

  // Add link to page, click it programmatically, then remove it
  // This triggers the file download without the user seeing the link
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  // Release the blob URL from memory — good practice to clean up
  URL.revokeObjectURL(url)
}

// ════════════════════════════════════════
// LIGHT / DARK THEME TOGGLE
// ════════════════════════════════════════

// Check if user previously chose light mode and saved it
// localStorage.getItem returns 'light' or null
const savedTheme = localStorage.getItem('theme')

// If they chose light mode before, apply it immediately on load
// This prevents a flash of dark mode before switching
if (savedTheme === 'light') {
  document.body.classList.add('light')  // add 'light' class to <body>
  themeBtn.textContent = '☀️'           // change icon to sun
}

// Toggle between light and dark when button is clicked
function toggleTheme() {

  // Check if light mode is currently active
  const isLight = document.body.classList.contains('light')

  if (isLight) {
    // Switch to dark mode
    document.body.classList.remove('light')   // remove light class
    themeBtn.textContent = '🌙'               // moon icon
    localStorage.setItem('theme', 'dark')     // remember preference
  } else {
    // Switch to light mode
    document.body.classList.add('light')      // add light class
    themeBtn.textContent = '☀️'               // sun icon
    localStorage.setItem('theme', 'light')    // remember preference
  }
}

// Listen for button click
themeBtn.addEventListener('click', toggleTheme)

// Listen for export button click
exportBtn.addEventListener('click', exportToCSV)
// ════════════════════════════════════════
// SPENDING INSIGHTS
// ════════════════════════════════════════

// Grab insights elements
const insightsContainer = document.getElementById('insights-container')
const insightsMonthLabel = document.getElementById('insights-month-label')

// Generates all insights based on current month transactions
function generateInsights() {

  // Update the month label in the header
  insightsMonthLabel.textContent = `${monthNames[currentViewMonth]} ${currentViewYear}`

  // Filter to only this month's transactions
  const monthTransactions = transactions.filter(t => {
    const date = new Date(t.date)
    return date.getMonth() === currentViewMonth &&
           date.getFullYear() === currentViewYear
  })

  // Clear previous insights
  insightsContainer.innerHTML = ''

  // If no transactions this month show default message and stop
  if (monthTransactions.length === 0) {
    insightsContainer.innerHTML = '<p class="no-insights">Add transactions to see insights</p>'
    return
  }

  // ── Calculate base numbers ──

  // Total income this month
  const income = monthTransactions
    .filter(t => t.type === 'income')
    .reduce((total, t) => total + t.amount, 0)

  // Total expenses this month
  const expense = monthTransactions
    .filter(t => t.type === 'expense')
    .reduce((total, t) => total + t.amount, 0)

  // Balance this month
  const balance = income - expense

  // Array to collect all insights we want to show
  const insights = []

  // ── INSIGHT 1 — Top spending category ──

  // Get only expense transactions
  const expenses = monthTransactions.filter(t => t.type === 'expense')

  if (expenses.length > 0) {

    // Group expenses by category and add up totals per category
    // .reduce() builds an object like { food: 300, transport: 150 }
    const categoryTotals = expenses.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount
      return acc
    }, {})

    // Find the category with the highest total
    // Object.entries converts { food: 300 } to [['food', 300]]
    // .sort() sorts by amount descending
    const topCategory = Object.entries(categoryTotals)
      .sort((a, b) => b[1] - a[1])[0]  // [0] gets the first (highest) one

    // Get the readable label for that category
    const topLabel = getCategoryLabel(topCategory[0])

    insights.push({
      icon: '📊',
      title: `Top Spending: ${topLabel}`,
      description: `You spent R${topCategory[1].toFixed(2)} on ${topLabel.split(' ').slice(1).join(' ')} this month — your biggest expense category.`,
      type: 'info'
    })
  }

  // ── INSIGHT 2 — Income vs Expense check ──

  if (income === 0 && expense > 0) {
    // Spending with no income recorded
    insights.push({
      icon: '⚠️',
      title: 'No Income Recorded',
      description: `You have R${expense.toFixed(2)} in expenses but no income recorded this month. Make sure to log your allowance or salary.`,
      type: 'warning'
    })
  } else if (expense > income && income > 0) {
    // Spending more than earning
    insights.push({
      icon: '🚨',
      title: 'Expenses Exceed Income',
      description: `You are spending R${(expense - income).toFixed(2)} more than you earn this month. Consider reducing expenses.`,
      type: 'danger'
    })
  } else if (income > 0 && expense <= income) {
    // Spending within means
    insights.push({
      icon: '✅',
      title: 'Spending Within Income',
      description: `You have R${balance.toFixed(2)} left from your income this month. Great discipline!`,
      type: 'success'
    })
  }

  // ── INSIGHT 3 — Budget check ──

  if (budget > 0) {

    // Calculate how much of budget is used
    const budgetPercent = (expense / budget) * 100

    if (budgetPercent >= 100) {
      insights.push({
        icon: '🔴',
        title: 'Over Budget!',
        description: `You have exceeded your monthly budget of R${budget.toFixed(2)} by R${(expense - budget).toFixed(2)}. Try to cut back.`,
        type: 'danger'
      })
    } else if (budgetPercent >= 75) {
      insights.push({
        icon: '🟡',
        title: 'Approaching Budget Limit',
        description: `You have used ${Math.round(budgetPercent)}% of your R${budget.toFixed(2)} budget. You have R${(budget - expense).toFixed(2)} remaining.`,
        type: 'warning'
      })
    } else {
      insights.push({
        icon: '🎯',
        title: 'Budget On Track',
        description: `You have used ${Math.round(budgetPercent)}% of your budget. R${(budget - expense).toFixed(2)} still available this month.`,
        type: 'success'
      })
    }
  }

  // ── INSIGHT 4 — Savings rate ──

  if (income > 0) {

    // Savings rate = what percentage of income is NOT spent
    const savingsRate = ((income - expense) / income) * 100

    if (savingsRate >= 20) {
      insights.push({
        icon: '🌟',
        title: `Saving ${Math.round(savingsRate)}% of Income`,
        description: `You are saving R${(income - expense).toFixed(2)} this month. Financial experts recommend saving at least 20% — you are doing great!`,
        type: 'success'
      })
    } else if (savingsRate > 0) {
      insights.push({
        icon: '💡',
        title: `Saving ${Math.round(savingsRate)}% of Income`,
        description: `You are saving R${(income - expense).toFixed(2)} this month. Try to work toward saving 20% of your income.`,
        type: 'info'
      })
    }
  }

  // ── INSIGHT 5 — Transaction count ──

  insights.push({
    icon: '🧾',
    title: `${monthTransactions.length} Transaction${monthTransactions.length !== 1 ? 's' : ''} This Month`,
    description: `${expenses.length} expense${expenses.length !== 1 ? 's' : ''} and ${monthTransactions.length - expenses.length} income${(monthTransactions.length - expenses.length) !== 1 ? 's' : ''} recorded in ${monthNames[currentViewMonth]}.`,
    type: 'info'
  })

  // ── Render all collected insights ──

  // Loop through insights array and create a card for each
  insights.forEach(insight => {

    // Create a div for the card
    const card = document.createElement('div')

    // Add base class + colour variant class
    card.classList.add('insight-card', insight.type)

    // Fill the card with icon and text
    card.innerHTML = `
      <span class="insight-icon">${insight.icon}</span>
      <div class="insight-content">
        <span class="insight-title">${insight.title}</span>
        <span class="insight-description">${insight.description}</span>
      </div>
    `

    // Add card to the container on screen
    insightsContainer.appendChild(card)
  })
}

// Listen for arrow button clicks
prevMonthBtn.addEventListener('click', goToPrevMonth)
nextMonthBtn.addEventListener('click', goToNextMonth)

// Run on page load to show current month stats immediately
updateMonthlyView()

// Button listeners
goalBtn.addEventListener('click', setGoal)
saveBtn.addEventListener('click', addSavings)
clearGoalBtn.addEventListener('click', clearGoal)

// Render goal on page load
renderGoal()
// ════════════════════════════════════════
// SECTION 11 — START THE APP
// ════════════════════════════════════════

// Run these when the page first loads so saved data appears immediately
renderTransactions()
updateSummary()
updateChart()
updateMonthlyView()
generateInsights()