// ════════════════════════════════════════
// AUTH PAGE LOGIC
// ════════════════════════════════════════

// Grab tab buttons
const loginTab = document.getElementById('login-tab')
const signupTab = document.getElementById('signup-tab')

// Grab forms
const loginForm = document.getElementById('login-form')
const signupForm = document.getElementById('signup-form')

// Grab login inputs
const loginEmail = document.getElementById('login-email')
const loginPassword = document.getElementById('login-password')
const loginBtn = document.getElementById('login-btn')
const loginError = document.getElementById('login-error')

// Grab signup inputs
const signupEmail = document.getElementById('signup-email')
const signupPassword = document.getElementById('signup-password')
const signupConfirm = document.getElementById('signup-confirm')
const signupBtn = document.getElementById('signup-btn')
const signupError = document.getElementById('signup-error')
const signupSuccess = document.getElementById('signup-success')

// ── Check if already logged in ──
async function checkSession() {
  const { data: { session } } = await supabaseClient.auth.getSession()
  if (session) {
    window.location.href = 'index.html'
  }
}
checkSession()

// ── Tab switching ──
loginTab.addEventListener('click', () => {
  loginTab.classList.add('active')
  signupTab.classList.remove('active')
  loginForm.classList.remove('hidden')
  signupForm.classList.add('hidden')
  loginError.textContent = ''
})

signupTab.addEventListener('click', () => {
  signupTab.classList.add('active')
  loginTab.classList.remove('active')
  signupForm.classList.remove('hidden')
  loginForm.classList.add('hidden')
  signupError.textContent = ''
})

// ── Login ──
async function login() {
  const email = loginEmail.value.trim()
  const password = loginPassword.value

  if (email === '' || password === '') {
    loginError.textContent = 'Please fill in all fields.'
    return
  }

  loginBtn.disabled = true
  loginBtn.textContent = 'Logging in...'
  loginError.textContent = ''

  const { error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  })

  if (error) {
    loginError.textContent = error.message
    loginBtn.disabled = false
    loginBtn.textContent = 'Login'
    return
  }

  window.location.href = 'index.html'
}

loginBtn.addEventListener('click', login)
loginPassword.addEventListener('keydown', e => {
  if (e.key === 'Enter') login()
})

// ── Sign Up ──
async function signup() {
  const email = signupEmail.value.trim()
  const password = signupPassword.value
  const confirm = signupConfirm.value

  signupError.textContent = ''
  signupSuccess.textContent = ''

  if (email === '') {
    signupError.textContent = 'Please enter your email.'
    return
  }

  if (password.length < 6) {
    signupError.textContent = 'Password must be at least 6 characters.'
    return
  }

  if (password !== confirm) {
    signupError.textContent = 'Passwords do not match.'
    return
  }

  signupBtn.disabled = true
  signupBtn.textContent = 'Creating account...'

  const { error } = await supabaseClient.auth.signUp({ email, password })

  if (error) {
    signupError.textContent = error.message
    signupBtn.disabled = false
    signupBtn.textContent = 'Create Account'
    return
  }

  signupSuccess.textContent = 'Account created! Redirecting...'
  setTimeout(() => {
    window.location.href = 'index.html'
  }, 1500)
}

signupBtn.addEventListener('click', signup)
signupConfirm.addEventListener('keydown', e => {
  if (e.key === 'Enter') signup()
})