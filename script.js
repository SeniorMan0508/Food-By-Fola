const hamburger = document.getElementById('hamburger')
const navLinks = document.getElementById('main-nav')

hamburger.addEventListener('click', () => {
    navLinks.classList.toggle('active')
})