// ===== Variables =====
let header = document.querySelector('header');
let menu = document.querySelector('#menu-icon');
let navbar = document.querySelector('.navbar');
let cartIcon = document.querySelector('#cart-icon');
let cartItemsContainer;
let cart = [];

// ===== Header Scroll =====
window.addEventListener('scroll', () => {
    header.classList.toggle('shadow', window.scrollY > 0);
});

// ===== Menu Mobile =====
menu.onclick = () => {
    menu.classList.toggle('bx-x');
    navbar.classList.toggle('active');
}
window.onscroll = () => {
    menu.classList.remove('bx-x');
    navbar.classList.remove('active');
}

// ===== Panier =====
document.querySelectorAll('.shop-container .box .bx-cart-alt').forEach((btn) => {
    btn.addEventListener('click', (e) => {
        const box = e.target.closest('.box');
        const name = box.querySelector('h2').innerText;
        const price = parseFloat(box.querySelector('span').innerText.replace('$',''));
        const image = box.querySelector('img').src;

        addToCart({ name, price, image, quantity: 1 });
    });
});

// ===== Ajouter au panier =====
function addToCart(product) {
    const exist = cart.find(item => item.name === product.name);
    if(exist){
        exist.quantity += 1;
    } else {
        cart.push(product);
    }
    updateCart();
}

// ===== Mettre à jour le panier =====
function updateCart() {
    if(!cartItemsContainer){
        cartItemsContainer = document.createElement('div');
        cartItemsContainer.classList.add('cart-items-container');
        cartItemsContainer.style.position = 'fixed';
        cartItemsContainer.style.top = '80px';
        cartItemsContainer.style.right = '20px';
        cartItemsContainer.style.width = '300px';
        cartItemsContainer.style.maxHeight = '400px';
        cartItemsContainer.style.overflowY = 'auto';
        cartItemsContainer.style.backgroundColor = '#fff';
        cartItemsContainer.style.boxShadow = '0 0 10px rgba(0,0,0,0.2)';
        cartItemsContainer.style.padding = '15px';
        cartItemsContainer.style.borderRadius = '10px';
        cartItemsContainer.style.zIndex = '999';
        document.body.appendChild(cartItemsContainer);
    } else {
        cartItemsContainer.innerHTML = '';
    }

    cart.forEach((item,i)=>{
        const div = document.createElement('div');
        div.style.display='flex';
        div.style.justifyContent='space-between';
        div.style.alignItems='center';
        div.style.marginBottom='10px';
        div.innerHTML=`
            <img src="${item.image}" style="width:50px; height:50px; object-fit:cover; border-radius:5px;">
            <div style="flex:1; margin-left:10px;">
                <p style="margin:0">${item.name}</p>
                <p style="margin:0; font-size:0.9rem; color:#ff7c03;">$${item.price} x ${item.quantity}</p>
            </div>
            <button class="remove-btn" data-index="${i}" style="background:#ff7c03; border:none; color:#fff; border-radius:5px; padding:3px 6px; cursor:pointer;">X</button>
        `;
        cartItemsContainer.appendChild(div);
    });

    const total = cart.reduce((acc,item)=>acc+item.price*item.quantity,0);
    const totalDiv = document.createElement('div');
    totalDiv.style.textAlign='right';
    totalDiv.style.marginTop='10px';
    totalDiv.style.fontWeight='600';
    totalDiv.innerText=`Total: $${total.toFixed(2)}`;
    cartItemsContainer.appendChild(totalDiv);

    cartIcon.setAttribute('data-quantity',cart.reduce((acc,item)=>acc+item.quantity,0));

    document.querySelectorAll('.remove-btn').forEach(btn=>{
        btn.addEventListener('click', (e)=>{
            const index = e.target.getAttribute('data-index');
            cart.splice(index,1);
            updateCart();
        });
    });
}

// ===== Afficher / cacher panier =====
cartIcon.addEventListener('click', ()=>{
    if(cartItemsContainer){
        cartItemsContainer.style.display = cartItemsContainer.style.display==='none'?'block':'none';
    }
});

// ===== Tracking produits consultés =====
document.querySelectorAll('.shop-container .box img, .shop-container .box h2').forEach(el=>{
    el.addEventListener('click', (e)=>{
        const box = e.target.closest('.box');
        const name = box.querySelector('h2').innerText;
        trackProductView(name);
    });
});

function trackProductView(productName){
    // LocalStorage
    let viewed = JSON.parse(localStorage.getItem('viewedProducts')) || [];
    if(!viewed.includes(productName)){
        viewed.push(productName);
        localStorage.setItem('viewedProducts', JSON.stringify(viewed));
    }

    // Backend (optionnel)
    fetch('http://localhost:5000/api/views',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({ productName, userId: 'user1' })
    });
}
