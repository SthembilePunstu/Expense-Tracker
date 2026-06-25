// ════════════════════════════════════════
// SECTION 1 — GRAB ALL HTML ELEMENTS
// ════════════════════════════════════════

const balanceEl = document.getElementById('balance')
const totalIncomeEl = document.getElementById('total-income')
const totalExpenseEl = document.getElementById('total-expense')
const transactionList = document.getElementById('transaction-list')
const descriptionInput = document.getElementById('description')
const amountInput = document.getElementById('amount')
const typeSelect = document.getElementById('type')
const categorySelect = document.getElementById('category')
const dateInput = document.getElementById('date')
const addBtn = document.getElementById('add-btn')
const budgetInput = document.getElementById('budget-input')
const budgetBtn = document.getElementById('budget-btn')
const budgetBar = document.getElementById('budget-bar')
const budgetLabel = document.getElementById('budget-label')
const filterCategory = document.getElementById('filter-category')
const filterType = document.getElementById('filter-type')
const exportBtn = document.getElementById('export-btn')
const themeBtn = document.getElementById('theme-btn')
const logoutBtn = document.getElementById('logout-btn')
const insightsContainer = document.getElementById('insights-container')
const insightsMonthLabel = document.getElementById('insights-month-label')
const prevMonthBtn = document.getElementById('prev-month-btn')
const nextMonthBtn = document.getElementById('next-month-btn')
const currentMonthLabel = document.getElementById('current-month-label')
const monthIncomeEl = document.getElementById('month-income')
const monthExpenseEl = document.getElementById('month-expense')
const monthBalanceEl = document.getElementById('month-balance')
const ctx = document.getElementById('myChart').getContext('2d')

// ════════════════════════════════════════
// SECTION 2 — STATE
// ════════════════════════════════════════

let transactions = []                                    // all transactions
let budget = parseFloat(localStorage.getItem('budget')) || 0  // monthly budget
let currentUser = null                                   // logged in user
let currentViewMonth = new Date().getMonth()             // current month view
let currentViewYear = new Date().getFullYear()           // current year view

const monthNames = [
  'January', 'February', 'March', 'April',
  'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December'
]

// Set today as default date
dateInput.value = new Date().toISOString().split('T')[0]

// Apply saved budget to input
if (budget > 0) budgetInput.value = budget

// Apply saved theme
const savedTheme = localStorage.getItem('theme')
if (savedTheme === 'light') {
  document.body.classList.add('light')
  themeBtn.textContent = '☀️'
}

// ════════════════════════════════════════
// SECTION 3 — AUTH GUARD
// ════════════════════════════════════════

// Check if user is logged in — if not send to login page
async function checkAuth() {
  const { data: { session } } = await supabaseClient.auth.getSession()

  if (!session) {
    // Not logged in — go to login page
    window.location.href = 'login.html'
    return
  }

  // Store logged in user
  currentUser = session.user

  // Load data and start app
  await loadTransactions()
  updateSummary()
  updateChart()
  updateMonthlyView()
  generateInsights()
  renderGoal()
}

// ════════════════════════════════════════
// SECTION 4 — LOAD TRANSACTIONS FROM SUPABASE
// ════════════════════════════════════════

async function loadTransactions() {

  // Fetch all transactions for the logged in user from Supabase
  // .select('*') means get all columns
  // Row Level Security makes sure we only get THIS user's data
  const { data, error } = await supabaseClient
    .from('transactions')
    .select('*')
    .order('date', { ascending: false })  // newest first

  if (error) {
    console.error('Error loading transactions:', error.message)
    return
  }

  // Save to our local array
  transactions = data

  // Render to screen
  renderTransactions()
}

// ════════════════════════════════════════
// SECTION 5 — RENDER TRANSACTIONS
// ════════════════════════════════════════

function renderTransactions() {
  transactionList.innerHTML = ''

  // Read filter values
  const selectedCategory = filterCategory.value
  const selectedType = filterType.value

  // Filter transactions based on selected filters
  const filtered = transactions.filter(t => {
    const categoryMatch = selectedCategory === 'all' || t.category === selectedCategory
    const typeMatch = selectedType === 'all' || t.type === selectedType
    return categoryMatch && typeMatch
  })

  // Show message if no transactions match
  if (filtered.length === 0) {
    transactionList.innerHTML = '<li class="empty-message">No transactions found</li>'
    return
  }

  // Build a list item for each transaction
  filtered.forEach(function(transaction) {
    const li = document.createElement('li')
    li.classList.add(transaction.type)

    // Format date nicely
    const formattedDate = new Date(transaction.date).toLocaleDateString('en-ZA', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })

    li.innerHTML = `
      <div class="transaction-info">
        <span class="description">${transaction.description}</span>
        <span class="transaction-date">${formattedDate}</span>
      </div>
      <span class="transaction-category">${getCategoryLabel(transaction.category)}</span>
      <span class="amount ${transaction.type}">
        ${transaction.type === 'income' ? '+' : '-'} R${Number(transaction.amount).toFixed(2)}
      </span>
      <button class="delete-btn" onclick="deleteTransaction('${transaction.id}')">✕</button>
    `

    transactionList.appendChild(li)
  })
}

// ════════════════════════════════════════
// SECTION 6 — CATEGORY LABEL HELPER
// ════════════════════════════════════════

function getCategoryLabel(category) {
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
  return labels[category] || '📦 General'
}

// ════════════════════════════════════════
// SECTION 7 — UPDATE SUMMARY
// ════════════════════════════════════════

function updateSummary() {
  const income = transactions
    .filter(t => t.type === 'income')
    .reduce((total, t) => total + Number(t.amount), 0)

  const expense = transactions
    .filter(t => t.type === 'expense')
    .reduce((total, t) => total + Number(t.amount), 0)

  const balance = income - expense

  balanceEl.textContent = `R${balance.toFixed(2)}`
  totalIncomeEl.textContent = `R${income.toFixed(2)}`
  totalExpenseEl.textContent = `R${expense.toFixed(2)}`
  balanceEl.style.color = balance >= 0 ? '#00c896' : '#ff6b6b'

  updateBudgetBar(expense)
}

// ════════════════════════════════════════
// SECTION 8 — BUDGET
// ════════════════════════════════════════

function setBudget() {
  const value = parseFloat(budgetInput.value)

  if (isNaN(value) || value <= 0) {
    alert('Please enter a valid budget amount!')
    return
  }

  budget = value
  localStorage.setItem('budget', budget)

  const expense = transactions
    .filter(t => t.type === 'expense')
    .reduce((total, t) => total + Number(t.amount), 0)

  updateBudgetBar(expense)
}

function updateBudgetBar(totalExpense) {
  if (budget === 0) {
    budgetLabel.textContent = 'No budget set'
    budgetLabel.className = 'budget-label'
    budgetBar.style.width = '0%'
    return
  }

  const percentage = Math.min((totalExpense / budget) * 100, 100)
  budgetBar.style.width = `${percentage}%`
  budgetLabel.textContent = `R${totalExpense.toFixed(2)} of R${budget.toFixed(2)} used (${Math.round(percentage)}%)`

  budgetBar.className = 'budget-bar'
  budgetLabel.className = 'budget-label'

  if (percentage >= 100) {
    budgetBar.classList.add('danger')
    budgetLabel.classList.add('danger')
    budgetLabel.textContent += ' ⚠️ Over budget!'
  } else if (percentage >= 75) {
    budgetBar.classList.add('warning')
    budgetLabel.classList.add('warning')
    budgetLabel.textContent += ' ⚠️ Getting close!'
  }
}

budgetBtn.addEventListener('click', setBudget)

// ════════════════════════════════════════
// SECTION 9 — ADD TRANSACTION TO SUPABASE
// ════════════════════════════════════════

async function addTransaction() {
  const description = descriptionInput.value.trim()
  const amount = parseFloat(amountInput.value)
  const type = typeSelect.value
  const category = categorySelect.value
  const date = dateInput.value

  if (description === '' || isNaN(amount) || amount <= 0) {
    alert('Please enter a valid description and amount!')
    return
  }

  if (!date) {
    alert('Please select a date!')
    return
  }

  // Disable button while saving
  addBtn.disabled = true
  addBtn.textContent = 'Saving...'

  // Insert into Supabase — user_id links it to the logged in user
  const { data, error } = await supabaseClient
    .from('transactions')
    .insert([{
      user_id: currentUser.id,   // links transaction to logged in user
      description,
      amount,
      type,
      category,
      date
    }])
    .select()  // returns the inserted row

  // Re-enable button
  addBtn.disabled = false
  addBtn.textContent = 'Add Transaction'

  if (error) {
    alert('Error saving transaction: ' + error.message)
    return
  }

  // Add new transaction to local array
  transactions.unshift(data[0])  // unshift adds to beginning of array

  // Clear form
  descriptionInput.value = ''
  amountInput.value = ''
  dateInput.value = new Date().toISOString().split('T')[0]

  // Refresh UI
  renderTransactions()
  updateSummary()
  updateChart()
  updateMonthlyView()
  generateInsights()
}

addBtn.addEventListener('click', addTransaction)

// ════════════════════════════════════════
// SECTION 10 — DELETE TRANSACTION FROM SUPABASE
// ════════════════════════════════════════

async function deleteTransaction(id) {

  // Delete from Supabase by id
  const { error } = await supabaseClient
    .from('transactions')
    .delete()
    .eq('id', id)  // only delete the row where id matches

  if (error) {
    alert('Error deleting transaction: ' + error.message)
    return
  }

  // Remove from local array
  transactions = transactions.filter(t => t.id !== id)

  // Refresh UI
  renderTransactions()
  updateSummary()
  updateChart()
  updateMonthlyView()
  generateInsights()
}

// ════════════════════════════════════════
// SECTION 11 — FILTERS
// ════════════════════════════════════════

filterCategory.addEventListener('change', renderTransactions)
filterType.addEventListener('change', renderTransactions)

// ════════════════════════════════════════
// SECTION 12 — MONTHLY VIEW
// ════════════════════════════════════════

function updateMonthlyView() {
  currentMonthLabel.textContent = `${monthNames[currentViewMonth]} ${currentViewYear}`

  const monthTransactions = transactions.filter(t => {
    const date = new Date(t.date)
    return date.getMonth() === currentViewMonth &&
           date.getFullYear() === currentViewYear
  })

  const income = monthTransactions
    .filter(t => t.type === 'income')
    .reduce((total, t) => total + Number(t.amount), 0)

  const expense = monthTransactions
    .filter(t => t.type === 'expense')
    .reduce((total, t) => total + Number(t.amount), 0)

  const balance = income - expense

  monthIncomeEl.textContent = `R${income.toFixed(2)}`
  monthExpenseEl.textContent = `R${expense.toFixed(2)}`
  monthBalanceEl.textContent = `R${balance.toFixed(2)}`
  monthBalanceEl.style.color = balance >= 0 ? '#00c896' : '#ff6b6b'
}

function goToPrevMonth() {
  if (currentViewMonth === 0) {
    currentViewMonth = 11
    currentViewYear -= 1
  } else {
    currentViewMonth -= 1
  }
  updateMonthlyView()
  generateInsights()
}

function goToNextMonth() {
  if (currentViewMonth === 11) {
    currentViewMonth = 0
    currentViewYear += 1
  } else {
    currentViewMonth += 1
  }
  updateMonthlyView()
  generateInsights()
}

prevMonthBtn.addEventListener('click', goToPrevMonth)
nextMonthBtn.addEventListener('click', goToNextMonth)

// ════════════════════════════════════════
// SECTION 13 — EXPORT TO CSV
// ════════════════════════════════════════

function exportToCSV() {
  if (transactions.length === 0) {
    alert('No transactions to export!')
    return
  }

  const headers = ['Date', 'Description', 'Category', 'Type', 'Amount (R)']

  const rows = transactions.map(t => {
    const date = new Date(t.date).toLocaleDateString('en-ZA', {
      day: 'numeric', month: 'short', year: 'numeric'
    })
    const category = getCategoryLabel(t.category).split(' ').slice(1).join(' ')
    const type = t.type.charAt(0).toUpperCase() + t.type.slice(1)
    return `${date},"${t.description}",${category},${type},${Number(t.amount).toFixed(2)}`
  })

  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((total, t) => total + Number(t.amount), 0)

  const totalExpense = transactions
    .filter(t => t.type === 'expense')
    .reduce((total, t) => total + Number(t.amount), 0)

  const summary = [
    '',
    `Total Income,,,, R${totalIncome.toFixed(2)}`,
    `Total Expenses,,,, R${totalExpense.toFixed(2)}`,
    `Balance,,,, R${(totalIncome - totalExpense).toFixed(2)}`
  ]

  const csvContent = [headers.join(','), ...rows, ...summary].join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const today = new Date().toISOString().split('T')[0]
  link.download = `expense-tracker-${today}.csv`
  link.href = url
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

exportBtn.addEventListener('click', exportToCSV)

// ════════════════════════════════════════
// SECTION 14 — SPENDING INSIGHTS
// ════════════════════════════════════════

function generateInsights() {
  insightsMonthLabel.textContent = `${monthNames[currentViewMonth]} ${currentViewYear}`

  const monthTransactions = transactions.filter(t => {
    const date = new Date(t.date)
    return date.getMonth() === currentViewMonth &&
           date.getFullYear() === currentViewYear
  })

  insightsContainer.innerHTML = ''

  if (monthTransactions.length === 0) {
    insightsContainer.innerHTML = '<p class="no-insights">Add transactions to see insights</p>'
    return
  }

  const income = monthTransactions
    .filter(t => t.type === 'income')
    .reduce((total, t) => total + Number(t.amount), 0)

  const expense = monthTransactions
    .filter(t => t.type === 'expense')
    .reduce((total, t) => total + Number(t.amount), 0)

  const balance = income - expense
  const insights = []
  const expenses = monthTransactions.filter(t => t.type === 'expense')

  // Top spending category
  if (expenses.length > 0) {
    const categoryTotals = expenses.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + Number(t.amount)
      return acc
    }, {})

    const topCategory = Object.entries(categoryTotals)
      .sort((a, b) => b[1] - a[1])[0]

    const topLabel = getCategoryLabel(topCategory[0])
    insights.push({
      icon: '📊',
      title: `Top Spending: ${topLabel}`,
      description: `You spent R${topCategory[1].toFixed(2)} on ${topLabel.split(' ').slice(1).join(' ')} this month.`,
      type: 'info'
    })
  }

  // Income vs expense check
  if (income === 0 && expense > 0) {
    insights.push({
      icon: '⚠️',
      title: 'No Income Recorded',
      description: `You have R${expense.toFixed(2)} in expenses but no income recorded this month.`,
      type: 'warning'
    })
  } else if (expense > income && income > 0) {
    insights.push({
      icon: '🚨',
      title: 'Expenses Exceed Income',
      description: `You are spending R${(expense - income).toFixed(2)} more than you earn this month.`,
      type: 'danger'
    })
  } else if (income > 0 && expense <= income) {
    insights.push({
      icon: '✅',
      title: 'Spending Within Income',
      description: `You have R${balance.toFixed(2)} left from your income this month.`,
      type: 'success'
    })
  }

  // Budget check
  if (budget > 0) {
    const budgetPercent = (expense / budget) * 100
    if (budgetPercent >= 100) {
      insights.push({
        icon: '🔴',
        title: 'Over Budget!',
        description: `You exceeded your R${budget.toFixed(2)} budget by R${(expense - budget).toFixed(2)}.`,
        type: 'danger'
      })
    } else if (budgetPercent >= 75) {
      insights.push({
        icon: '🟡',
        title: 'Approaching Budget Limit',
        description: `You have used ${Math.round(budgetPercent)}% of your budget. R${(budget - expense).toFixed(2)} remaining.`,
        type: 'warning'
      })
    } else {
      insights.push({
        icon: '🎯',
        title: 'Budget On Track',
        description: `You have used ${Math.round(budgetPercent)}% of your budget. R${(budget - expense).toFixed(2)} still available.`,
        type: 'success'
      })
    }
  }

  // Savings rate
  if (income > 0) {
    const savingsRate = ((income - expense) / income) * 100
    if (savingsRate >= 20) {
      insights.push({
        icon: '🌟',
        title: `Saving ${Math.round(savingsRate)}% of Income`,
        description: `You are saving R${(income - expense).toFixed(2)} this month. Amazing work!`,
        type: 'success'
      })
    } else if (savingsRate > 0) {
      insights.push({
        icon: '💡',
        title: `Saving ${Math.round(savingsRate)}% of Income`,
        description: `You are saving R${(income - expense).toFixed(2)} this month. Try to work toward 20%.`,
        type: 'info'
      })
    }
  }

  // Transaction count
  insights.push({
    icon: '🧾',
    title: `${monthTransactions.length} Transaction${monthTransactions.length !== 1 ? 's' : ''} This Month`,
    description: `${expenses.length} expense${expenses.length !== 1 ? 's' : ''} and ${monthTransactions.length - expenses.length} income${(monthTransactions.length - expenses.length) !== 1 ? 's' : ''} recorded.`,
    type: 'info'
  })

  // Render insight cards
  insights.forEach(insight => {
    const card = document.createElement('div')
    card.classList.add('insight-card', insight.type)
    card.innerHTML = `
      <span class="insight-icon">${insight.icon}</span>
      <div class="insight-content">
        <span class="insight-title">${insight.title}</span>
        <span class="insight-description">${insight.description}</span>
      </div>
    `
    insightsContainer.appendChild(card)
  })
}

// ════════════════════════════════════════
// SECTION 15 — SAVINGS GOAL
// ════════════════════════════════════════

const goalNameInput = document.getElementById('goal-name')
const goalTargetInput = document.getElementById('goal-target')
const goalBtn = document.getElementById('goal-btn')
const goalDisplay = document.getElementById('goal-display')
const goalTitle = document.getElementById('goal-title')
const goalTargetLabel = document.getElementById('goal-target-label')
const goalBar = document.getElementById('goal-bar')
const goalLabel = document.getElementById('goal-label')
const saveAmountInput = document.getElementById('save-amount')
const saveBtn = document.getElementById('save-btn')
const clearGoalBtn = document.getElementById('clear-goal-btn')

let savingsGoal = JSON.parse(localStorage.getItem('savingsGoal')) || null
let savedAmount = parseFloat(localStorage.getItem('savedAmount')) || 0

function renderGoal() {
  if (!savingsGoal) {
    goalDisplay.style.display = 'none'
    return
  }

  goalDisplay.style.display = 'block'
  goalTitle.textContent = savingsGoal.name
  goalTargetLabel.textContent = `R${savingsGoal.target.toFixed(2)}`

  const percentage = Math.min((savedAmount / savingsGoal.target) * 100, 100)
  goalBar.style.width = `${percentage}%`
  goalLabel.textContent = `R${savedAmount.toFixed(2)} saved of R${savingsGoal.target.toFixed(2)} (${Math.round(percentage)}%)`

  goalBar.className = 'budget-bar'
  if (percentage >= 100) {
    goalBar.classList.add('income')
    goalLabel.textContent = `🎉 Goal reached! You saved R${savedAmount.toFixed(2)}`
  } else if (percentage >= 75) {
    goalBar.classList.add('warning')
  }
}

function setGoal() {
  const name = goalNameInput.value.trim()
  const target = parseFloat(goalTargetInput.value)

  if (name === '' || isNaN(target) || target <= 0) {
    alert('Please enter a goal name and valid target amount!')
    return
  }

  savingsGoal = { name, target }
  localStorage.setItem('savingsGoal', JSON.stringify(savingsGoal))
  savedAmount = 0
  localStorage.setItem('savedAmount', savedAmount)
  goalNameInput.value = ''
  goalTargetInput.value = ''
  renderGoal()
}

function addSavings() {
  const amount = parseFloat(saveAmountInput.value)
  if (isNaN(amount) || amount <= 0) {
    alert('Please enter a valid amount!')
    return
  }
  savedAmount += amount
  localStorage.setItem('savedAmount', savedAmount)
  saveAmountInput.value = ''
  renderGoal()
}

function clearGoal() {
  if (!confirm('Are you sure you want to clear your savings goal?')) return
  savingsGoal = null
  savedAmount = 0
  localStorage.removeItem('savingsGoal')
  localStorage.removeItem('savedAmount')
  renderGoal()
}

goalBtn.addEventListener('click', setGoal)
saveBtn.addEventListener('click', addSavings)
clearGoalBtn.addEventListener('click', clearGoal)

// ════════════════════════════════════════
// SECTION 16 — CHART
// ════════════════════════════════════════

const myChart = new Chart(ctx, {
  type: 'doughnut',
  data: {
    labels: ['Income', 'Expenses'],
    datasets: [{
      data: [0, 0],
      backgroundColor: ['#00c896', '#ff6b6b'],
      borderColor: ['#00c896', '#ff6b6b'],
      borderWidth: 1
    }]
  },
  options: {
    plugins: {
      legend: {
        labels: { color: '#e0e0e0' }
      }
    }
  }
})

function updateChart() {
  const income = transactions
    .filter(t => t.type === 'income')
    .reduce((total, t) => total + Number(t.amount), 0)

  const expense = transactions
    .filter(t => t.type === 'expense')
    .reduce((total, t) => total + Number(t.amount), 0)

  myChart.data.datasets[0].data = [income, expense]
  myChart.update()
}

// ════════════════════════════════════════
// SECTION 17 — THEME TOGGLE
// ════════════════════════════════════════

function toggleTheme() {
  const isLight = document.body.classList.contains('light')
  if (isLight) {
    document.body.classList.remove('light')
    themeBtn.textContent = '🌙'
    localStorage.setItem('theme', 'dark')
  } else {
    document.body.classList.add('light')
    themeBtn.textContent = '☀️'
    localStorage.setItem('theme', 'light')
  }
}

themeBtn.addEventListener('click', toggleTheme)

// ════════════════════════════════════════
// SECTION 18 — LOGOUT
// ════════════════════════════════════════

async function logout() {
  await supabaseClient.auth.signOut()
  window.location.href = 'login.html'
}

logoutBtn.addEventListener('click', logout)

// ════════════════════════════════════════
// SECTION 19 — START APP
// ════════════════════════════════════════

// Everything starts here — checks login first
checkAuth()