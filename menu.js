const hamburger = document.getElementById('hamburger')
const navLinks = document.getElementById('navLinks')

hamburger.addEventListener('click', () => {
    navLinks.classList.toggle('active')
})

const cartButtons = document.querySelectorAll('.add-to-cart-btn')
const cartCountBtn = document.getElementById('cartCount')
const cart = []

function updateCartCount() {
    cartCountBtn.textContent = `Cart (${cart.length})`
}

function buildWhatsAppLink() {
    const cartLines = cart.map((item) => `${item.name} - #${item.price}`)
    const total = cart.reduce((accumulator, item) => accumulator + item.price, 0)
    const message = `New Order:\n${cartLines.join('\n')}\n\nTotal: #${total}`
    const encodedMessage = encodeURIComponent(message)
    return `https://wa.me/2347049045720?text=${encodedMessage}`
}

cartButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
        const card = btn.closest('.menu1')
        const nameText = card.querySelector('h3').textContent
        const priceText = card.querySelector('p').textContent
        const priceNumber = Number(priceText.replace(/[^0-9]/g, ""))

        cart.push({ name: nameText, price: priceNumber })
        updateCartCount()
    })
})

cartCountBtn.addEventListener('click', () => {
    if (cart.length === 0) {
        alert('Your cart is empty. Add a dish before checking out.')
        return
    }

    const whatsappLink = buildWhatsAppLink()
    window.open(whatsappLink, '_blank')
})